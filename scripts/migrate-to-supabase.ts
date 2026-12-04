/**
 * One-off migration: Neon Postgres → Supabase (Postgres + Storage).
 *
 *   npm run migrate:supabase -- --dry-run   # read Neon, report, write nothing
 *   npm run migrate:supabase                # copy everything
 *
 * Needs in .env:
 *   DATABASE_URL               old Neon connection string (read only)
 *   SUPABASE_URL               https://<project>.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY  service role key
 * and supabase/schema.sql already run in the Supabase SQL editor.
 *
 * Users keep their id and bcrypt hash, so passwords and existing session
 * cookies keep working. Base64 images inside characters/maps are uploaded
 * to Storage and replaced by their public URL. Re-running is safe: rows are
 * upserted and images overwrite the same object path.
 */
import { neon } from "@neondatabase/serverless";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env");
} catch {
  /* variables may come from the shell */
}

const dryRun = process.argv.includes("--dry-run");

const NEON_URL = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!NEON_URL) throw new Error("Falta DATABASE_URL (Neon) en .env");
if (!dryRun && (!SUPABASE_URL || !SERVICE_KEY)) {
  throw new Error("Faltan SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY en .env");
}

const neonSql = neon(NEON_URL);
const sb = dryRun
  ? null
  : createClient(SUPABASE_URL!, SERVICE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

const BUCKET = { maps: "map-images", characters: "character-photos" } as const;
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(2)} MB`;

/** Upload a data: URL to Storage and return its public URL. */
async function moveDataUrl(
  bucket: string,
  userId: string,
  itemId: string,
  dataUrl: string,
): Promise<{ url: string; bytes: number }> {
  const m = dataUrl.match(/^data:([^;,]+);base64,([\s\S]*)$/);
  if (!m) throw new Error(`data URL no reconocida en ${itemId}`);
  const [, contentType, b64] = m;
  const buffer = Buffer.from(b64, "base64");
  const path = `${userId}/${itemId}/migrated.${EXT[contentType] ?? "jpg"}`;
  if (dryRun || !sb) return { url: `(dry-run) ${bucket}/${path}`, bytes: buffer.length };
  const { error } = await sb.storage
    .from(bucket)
    .upload(path, buffer, { contentType, upsert: true, cacheControl: "31536000" });
  if (error) throw new Error(`Storage ${bucket}/${path}: ${error.message}`);
  return { url: sb.storage.from(bucket).getPublicUrl(path).data.publicUrl, bytes: buffer.length };
}

async function upsert(table: string, rows: Record<string, unknown>[]) {
  if (dryRun || !sb || rows.length === 0) return;
  const { error } = await sb.from(table).upsert(rows);
  if (error) throw new Error(`${table}: ${error.message}`);
}

async function migrateItems(
  table: "characters" | "maps",
  imageField: "photoUrl" | "imageUrl",
  bucket: string,
) {
  const rows = (await neonSql.query(
    `SELECT id, user_id, data, updated_at FROM ${table}`,
  )) as { id: string; user_id: string; data: Record<string, unknown>; updated_at: string }[];

  let moved = 0;
  let movedBytes = 0;
  // One row at a time: a map row can be >10 MB before its image is moved.
  for (const row of rows) {
    const data = { ...row.data };
    const image = typeof data[imageField] === "string" ? (data[imageField] as string) : "";
    if (image.startsWith("data:")) {
      const { url, bytes } = await moveDataUrl(bucket, row.user_id, row.id, image);
      data[imageField] = url;
      moved++;
      movedBytes += bytes;
    } else if (image.startsWith("/uploads/")) {
      console.warn(`  ! ${table} ${row.id}: imagen local (${image}); no existe en producción, se deja tal cual`);
    }
    await upsert(table, [
      {
        id: row.id,
        user_id: row.user_id,
        data,
        updated_at: new Date(row.updated_at).toISOString(),
      },
    ]);
    console.log(`  ✓ ${table} ${row.id} ${String(data.name ?? "")}`);
  }
  console.log(`  ${table}: ${rows.length} filas, ${moved} imágenes a Storage (${mb(movedBytes)})`);
  return rows.length;
}

async function count(table: string): Promise<number> {
  if (!sb) return -1;
  const { count: n, error } = await sb.from(table).select("id", { count: "exact", head: true });
  if (error) throw new Error(`${table}: ${error.message}`);
  return n ?? 0;
}

async function main() {
  console.log(dryRun ? "== SIMULACIÓN (no se escribe nada) ==" : "== Migrando Neon → Supabase ==");

  const users = (await neonSql`
    SELECT id, email, name, password_hash, created_at FROM users ORDER BY created_at
  `) as { id: string; email: string; name: string; password_hash: string; created_at: string }[];
  for (const u of users) {
    if (u.email !== u.email.trim().toLowerCase()) {
      console.warn(`  ! email con mayúsculas/espacios: ${u.id}; se guarda en minúsculas`);
    }
  }
  await upsert(
    "users",
    users.map((u) => ({
      id: u.id,
      email: u.email.trim().toLowerCase(),
      name: u.name,
      password_hash: u.password_hash,
      created_at: new Date(u.created_at).toISOString(),
    })),
  );
  console.log(`  users: ${users.length}`);

  const nChars = await migrateItems("characters", "photoUrl", BUCKET.characters);
  const nMaps = await migrateItems("maps", "imageUrl", BUCKET.maps);

  if (!dryRun) {
    const got = {
      users: await count("users"),
      characters: await count("characters"),
      maps: await count("maps"),
    };
    const want = { users: users.length, characters: nChars, maps: nMaps };
    console.log("\nComprobación (Neon → Supabase):");
    let ok = true;
    for (const k of Object.keys(want) as (keyof typeof want)[]) {
      const same = got[k] >= want[k];
      ok &&= same;
      console.log(`  ${same ? "✓" : "✗"} ${k}: ${want[k]} → ${got[k]}`);
    }
    if (!ok) {
      process.exitCode = 1;
      console.error("Faltan filas en Supabase; revisa los errores de arriba.");
    } else {
      console.log("Migración completa.");
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
