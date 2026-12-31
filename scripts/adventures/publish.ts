/**
 * Check an adventure book and upload it to the private "adventures" bucket.
 *
 *   npm run adventures:publish -- brujaluz --check   # only check, upload nothing
 *   npm run adventures:publish -- brujaluz           # check and upload
 *   npm run adventures:publish -- brujaluz --pull    # get the local files back from Supabase
 *
 * The local files live in /adventures/<slug>, which git ignores: the repository
 * is public and the books are full of secrets.
 *
 *   book.yaml          name, chapters (ids in order)
 *   chapters/<id>.yaml title, summary, places
 *   npcs.yaml          list of people. Where they appear comes from the chapters
 *   maps.yaml          list of maps
 *   maps/<id>.webp, npcs/<id>.webp
 *
 * Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (.env), and
 * supabase/schema.sql already run. Variables of the shell win over .env.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";
import {
  AdventureMapSchema,
  AdventureSchema,
  AdventureSlugSchema,
  ChapterSchema,
  NpcSchema,
  type AdventureCreature,
} from "../../src/lib/adventureTypes";
import { mapPath, portraitPath } from "../../src/lib/adventures";
import { BUCKETS, supabase } from "../../src/lib/supabase";

try {
  process.loadEnvFile(".env");
} catch {
  /* variables may come from the shell */
}

const args = process.argv.slice(2);
const slug = AdventureSlugSchema.parse(args.find((a) => !a.startsWith("--")));
const root = path.join("adventures", slug);
const MONSTERS = path.join("content", "monsters");

type File = { path: string; body: Buffer; type: string };

const bucket = () => supabase().storage.from(BUCKETS.adventures);

/** gray-matter already brings a YAML parser. */
const yaml = (file: string): unknown =>
  matter(`---\nvalue:\n${indent(readFileSync(path.join(root, file), "utf8"))}\n---\n`).data.value;
const indent = (s: string) => s.replace(/\r/g, "").replace(/^(?=.)/gm, "  ");

/** Every file under the book's folder, with "/" separators. */
function localFiles(dir = ""): string[] {
  return readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? localFiles(`${dir}${f.name}/`) : [`${dir}${f.name}`],
  );
}

/** Read and check the whole book. Lists every mistake, not only the first. */
async function build(): Promise<File[]> {
  const problems: string[] = [];
  const parse = <T>(
    where: string,
    schema: { safeParse: (d: unknown) => { success: boolean; data?: T; error?: { issues: { path: PropertyKey[]; message: string }[] } } },
    data: unknown,
  ): T[] => {
    const res = schema.safeParse(data);
    if (res.success) return [res.data as T];
    for (const i of res.error!.issues) problems.push(`${where}: ${i.path.join(".")} ${i.message}`);
    return [];
  };

  const book = yaml("book.yaml") as { name: string; chapters: string[] };
  const chapters = book.chapters.flatMap((id) => {
    const data = yaml(`chapters/${id}.yaml`) as object;
    return parse(`chapters/${id}.yaml`, ChapterSchema, { id, ...data });
  });
  const npcs = (yaml("npcs.yaml") as { id: string }[]).flatMap((n) =>
    parse(`npcs.yaml ${n.id}`, NpcSchema, {
      ...n,
      places: chapters.flatMap((c) =>
        c.places
          .filter((p) => p.creatures.some((x) => "npc" in x && x.npc === n.id))
          .map((p) => `${c.id}/${p.id}`),
      ),
      portrait: existsSync(path.join(root, "npcs", `${n.id}.webp`)),
    }),
  );
  const maps = (
    await Promise.all(
      (yaml("maps.yaml") as { id: string }[]).map(async (m) => {
        const image = path.join(root, "maps", `${m.id}.webp`);
        if (!existsSync(image)) {
          problems.push(`maps.yaml ${m.id}: falta ${image}`);
          return [];
        }
        const { width, height } = await sharp(image).metadata();
        return parse(`maps.yaml ${m.id}`, AdventureMapSchema, { ...m, width, height });
      }),
    )
  ).flat();

  const repeated = (what: string, ids: string[]) =>
    ids.forEach((x, i) => ids.indexOf(x) !== i && problems.push(`${what}: «${x}» está repetido`));
  repeated("npcs.yaml", npcs.map((n) => n.id));
  repeated("maps.yaml", maps.map((m) => m.id));
  const places = new Set(chapters.flatMap((c) => c.places.map((p) => `${c.id}/${p.id}`)));
  const mapIds = new Set(maps.map((m) => m.id));
  const npcIds = new Set(npcs.map((n) => n.id));
  const need = (ok: boolean, where: string, what: string) => {
    if (!ok) problems.push(`${where}: no existe ${what}`);
  };
  const monster = (where: string, id: string) =>
    need(existsSync(path.join(MONSTERS, `${id}.json`)), where, `la criatura «${id}»`);
  const creature = (where: string, c: AdventureCreature) => {
    if ("npc" in c) need(npcIds.has(c.npc), where, `el PNJ «${c.npc}»`);
    else monster(where, c.monster);
  };

  for (const c of chapters) {
    repeated(`chapters/${c.id}.yaml`, c.places.map((p) => p.id));
    for (const p of c.places) {
      const where = `${c.id}/${p.id}`;
      p.creatures.forEach((x) => creature(where, x));
      if (p.map) need(mapIds.has(p.map), where, `el mapa «${p.map}»`);
      for (const t of p.tables) repeated(`${where} «${t.title}»`, t.rows.map(([r]) => r));
    }
  }
  for (const n of npcs) {
    monster(`npcs.yaml ${n.id}`, n.monster);
    if (n.places.length === 0) problems.push(`npcs.yaml ${n.id}: no aparece en ningún lugar`);
  }
  for (const m of maps) {
    need(chapters.some((c) => c.id === m.chapter), `maps.yaml ${m.id}`, `el capítulo «${m.chapter}»`);
  }
  for (const f of localFiles("npcs/")) {
    need(npcIds.has(path.basename(f, ".webp")), f, "ese PNJ en npcs.yaml");
  }

  const adventure = parse("adventure.json", AdventureSchema, {
    slug,
    name: book.name,
    chapters: chapters.map((c) => ({
      id: c.id,
      title: c.title,
      summary: c.summary,
      places: c.places.map(({ id, code, title, group }) => ({ id, code, title, group })),
    })),
    npcs,
    maps,
  });

  if (problems.length > 0) {
    throw new Error(`Hay ${problems.length} errores:\n- ${problems.join("\n- ")}`);
  }
  console.log(
    `${book.name}: ${chapters.length} capítulos, ${places.size} lugares, ${npcs.length} PNJ ` +
      `(${npcs.filter((n) => n.portrait).length} con retrato), ${maps.length} mapas. Sin errores.`,
  );

  const json = (file: string, data: unknown): File => ({
    path: `${slug}/${file}`,
    body: Buffer.from(JSON.stringify(data)),
    type: "application/json",
  });
  const image = (to: string, from: string): File => ({
    path: to,
    body: readFileSync(path.join(root, from)),
    type: "image/webp",
  });
  return [
    ...maps.map((m) => image(mapPath(slug, m.id), `maps/${m.id}.webp`)),
    ...npcs
      .filter((n) => n.portrait)
      .map((n) => image(portraitPath(slug, n.id), `npcs/${n.id}.webp`)),
    ...chapters.map((c) => json(`chapters/${c.id}.json`, c)),
    // The files a person edits, so that --pull can bring them back.
    ...localFiles()
      .filter((f) => f.endsWith(".yaml"))
      .map((f) => ({
        path: `${slug}/source/${f}`,
        body: readFileSync(path.join(root, f)),
        type: "text/plain",
      })),
    // Last: from here on the site sees the new version.
    json("adventure.json", adventure[0]),
  ];
}

async function publish(files: File[]) {
  const put = async (f: File) => {
    const { error } = await bucket().upload(f.path, f.body, {
      contentType: f.type,
      upsert: true,
      cacheControl: "60",
    });
    if (error) throw new Error(`${f.path}: ${error.message}`);
  };
  const index = files[files.length - 1];
  const rest = files.slice(0, -1);
  // A few at a time: quick, without flooding the server.
  for (let i = 0; i < rest.length; i += 6) await Promise.all(rest.slice(i, i + 6).map(put));
  await put(index);
  console.log(`${files.length} archivos subidos a ${new URL(process.env.SUPABASE_URL!).host}.`);
}

/** Every object under a folder of the bucket. */
async function remoteFiles(prefix: string): Promise<string[]> {
  const { data, error } = await bucket().list(prefix, { limit: 1000 });
  if (error) throw error;
  const found = await Promise.all(
    data.map((f) => (f.id ? [`${prefix}/${f.name}`] : remoteFiles(`${prefix}/${f.name}`))),
  );
  return found.flat();
}

async function pull() {
  const groups = await Promise.all(
    ["source", "maps", "npcs"].map(async (dir) => ({
      dir,
      files: await remoteFiles(`${slug}/${dir}`),
    })),
  );
  let written = 0;
  for (const { dir, files } of groups) {
    for (const file of files) {
      const name = file.slice(slug.length + 1);
      const to = path.join(root, dir === "source" ? name.slice("source/".length) : name);
      // Never lose local work: what exists stays.
      if (existsSync(to)) {
        console.log(`Se conserva ${to}`);
        continue;
      }
      const { data, error } = await bucket().download(file);
      if (error) throw error;
      mkdirSync(path.dirname(to), { recursive: true });
      writeFileSync(to, Buffer.from(await data.arrayBuffer()));
      written++;
    }
  }
  console.log(`${written} archivos traídos a ${root}.`);
}

async function main() {
  if (args.includes("--pull")) return pull();
  const files = await build();
  if (!args.includes("--check")) await publish(files);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
