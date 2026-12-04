// Ravenloft: The Horrors Within — Chapter 5 (Denizens of the Mists), Spanish translation.
// Writes one file per monster to content/monsters/, source "ravenloft". Idempotent.
// Run: node scripts/ravenloft/ch5-bestiary.mjs
import fs from "fs";
import path from "path";

const root = path.resolve(import.meta.dirname, "../..");
const dir = path.join(root, "content", "monsters");

const monsters = [];
for (let i = 1; i <= 14; i++) {
  const mod = await import(`./bestiary/b${i}.mjs`);
  monsters.push(...mod.default);
}

const slugs = new Set();
for (const m of monsters) {
  if (slugs.has(m.slug)) throw new Error(`Slug duplicado: ${m.slug}`);
  slugs.add(m.slug);
}

// Remove earlier Ravenloft monsters so renamed entries don't linger.
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".json")) continue;
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  if (data.source === "ravenloft") fs.unlinkSync(path.join(dir, f));
}

for (const m of monsters) {
  const file = path.join(dir, `${m.slug}.json`);
  if (fs.existsSync(file)) throw new Error(`Ya existe un monstruo no-Ravenloft con slug ${m.slug}`);
  fs.writeFileSync(file, JSON.stringify(m, null, 2) + "\n");
}

console.log(`Ravenloft cap. 5: ${monsters.length} monstruos`);
