/**
 * Rebuild content/equipment.json (adventuring gear) from the Spanish PHB 2024
 * (chapter 6, "Equipo de aventureros", PDF pages 224–231).
 *
 * Item names come from a canonical list (the OCR of the small-caps headings is
 * noisy, e.g. "Mocnhiza", "CorRE"); prices come from each heading; weights
 * follow the book's table (1 lb = 0,5 kg). Item tables that the OCR scrambles
 * are written by hand from the page images.
 *
 *   npx tsx scripts/reparse-phb-gear.ts
 */
import { promises as fs } from "fs";
import path from "path";
import {
  deaccent,
  isNoiseLine,
  joinLines,
  loadLayoutLines,
  slugify,
  type Line,
} from "./lib/phb-layout";

const OUT = path.join(process.cwd(), "content", "equipment.json");

/** [es, en, weight in lb (null = varies, 0 = none)] */
const ITEMS: Array<[string, string, number | null]> = [
  ["Abrojos", "Caltrops", 2],
  ["Aceite", "Oil", 1],
  ["Ácido", "Acid", 1],
  ["Agua bendita", "Holy Water", 1],
  ["Aljaba", "Quiver", 1],
  ["Antitoxina", "Antitoxin", 0],
  ["Antorcha", "Torch", 1],
  ["Ariete portátil", "Portable Ram", 35],
  ["Barril", "Barrel", 70],
  ["Bolas de metal", "Ball Bearings", 2],
  ["Bolsa", "Pouch", 1],
  ["Botella de cristal", "Glass Bottle", 2],
  ["Cadena", "Chain", 10],
  ["Campana", "Bell", 0],
  ["Canalizador arcano", "Arcane Focus", null],
  ["Canalizador druídico", "Druidic Focus", null],
  ["Cantimplora", "Waterskin", 5],
  ["Catalejo", "Spyglass", 1],
  ["Cerradura", "Lock", 1],
  ["Cesta", "Basket", 2],
  ["Cofre", "Chest", 25],
  ["Cordel", "String", 0],
  ["Cubo", "Bucket", 2],
  ["Cuerda", "Rope", 5],
  ["Disfraz", "Costume", 4],
  ["Escalera", "Ladder", 25],
  ["Espejo", "Mirror", 0.5],
  ["Esposas", "Manacles", 6],
  ["Estuche para mapas o pergaminos", "Map or Scroll Case", 1],
  ["Estuche para virotes de ballesta", "Crossbow Bolt Case", 1],
  ["Frasco", "Flask", 1],
  ["Fuego de alquimista", "Alchemist's Fire", 1],
  ["Garfio de escalada", "Grappling Hook", 4],
  ["Jarro", "Jug", 4],
  ["Lámpara", "Lamp", 1],
  ["Libro", "Book", 5],
  ["Linterna de ojo de buey", "Bullseye Lantern", 2],
  ["Linterna sorda", "Hooded Lantern", 2],
  ["Lupa", "Magnifying Glass", 0],
  ["Manta", "Blanket", 3],
  ["Mapa", "Map", 0],
  ["Mochila", "Backpack", 5],
  ["Munición", "Ammunition", null],
  ["Olla de hierro", "Iron Pot", 10],
  ["Pala", "Shovel", 5],
  ["Palanqueta", "Crowbar", 5],
  ["Papel", "Paper", 0],
  ["Paquete de artista", "Entertainer's Pack", 58.5],
  ["Paquete de diplomático", "Diplomat's Pack", 39],
  ["Paquete de erudito", "Scholar's Pack", 22],
  ["Paquete de explorador", "Explorer's Pack", 55],
  ["Paquete de explorador de mazmorras", "Dungeoneer's Pack", 55],
  ["Paquete de ladrón", "Burglar's Pack", 42],
  ["Paquete de sacerdote", "Priest's Pack", 29],
  ["Perfume", "Perfume", 0],
  ["Pergamino", "Parchment", 0],
  ["Pergamino de conjuro", "Spell Scroll", 0],
  ["Petate", "Bedroll", 7],
  ["Pluma", "Ink Pen", 0],
  ["Poción de curación", "Potion of Healing", 0.5],
  ["Polipasto", "Block and Tackle", 5],
  ["Puntas de hierro", "Iron Spikes", 5],
  ["Raciones", "Rations", 2],
  ["Red", "Net", 3],
  ["Ropas de calidad", "Fine Clothes", 6],
  ["Ropas de viaje", "Traveler's Clothes", 4],
  ["Saco", "Sack", 0.5],
  ["Saquito de componentes", "Component Pouch", 2],
  ["Silbato de supervivencia", "Signal Whistle", 0],
  ["Símbolo sagrado", "Holy Symbol", null],
  ["Tienda", "Tent", 20],
  ["Tinta", "Ink", 0],
  ["Trampa para cazar", "Hunting Trap", 25],
  ["Túnica", "Robe", 4],
  ["Útiles de escalada", "Climber's Kit", 12],
  ["Útiles de sanador", "Healer's Kit", 3],
  ["Vara", "Pole", 7],
  ["Vela", "Candle", 0],
  ["Veneno básico", "Basic Poison", 0],
  ["Vial", "Vial", 0],
  ["Yesquero", "Tinderbox", 1],
];

/** Earlier slugs, kept so existing links and character sheets still resolve. */
const OLD_SLUGS: Record<string, string> = {
  Rope: "cuerda-de-canamo",
  "Healer's Kit": "kit-de-sanador",
  "Hooded Lantern": "linterna",
  Bedroll: "saco-de-dormir",
  Tinderbox: "yesca",
  Chain: "cadenas",
  Mirror: "espejo-de-acero",
  Waterskin: "cantimplora",
};

/** The OCR reads small-caps "pc" as "PO"; checked against the page images. */
const PRICE_FIXES: Record<string, string> = {
  Frasco: "2 pc",
  Jarro: "2 pc",
  Vara: "5 pc",
  Vela: "1 pc",
  "Silbato de supervivencia": "5 pc",
};

/** Litres the OCR turned into "1" or "|" ("60 1", "volumen de 61."). */
const TEXT_FIXES: Array<[RegExp, string]> = [
  [/(\d) [1|](?= de (líquido|contenido|mercancías))/g, "$1 l"],
  [/volumen de (60|120|30) 1\b/g, "volumen de $1 l"],
  [/volumen de 61\./g, "volumen de 6 l."],
  [/volumen de 301\./g, "volumen de 30 l."],
  [/hasta 41\./g, "hasta 4 l."],
  [/hasta 2 1 de/g, "hasta 2 l de"],
  [/0,5 1 de/g, "0,5 l de"],
];

/** Headings the OCR mangled beyond fuzzy matching: raw text → [name, price]. */
const HEADING_FIXES: Record<string, [string, string]> = {
  "P(1A2QPUOE)TE DE EXPLORADOR DE MAZMORRAS": ["Paquete de explorador de mazmorras", "12 po"],
  "NPIEVREGLAM1,I5N0O PDOE) CONJURO (TRUCO, 30 PO;": [
    "Pergamino de conjuro",
    "30 po (truco) o 50 po (nivel 1)",
  ],
  "ESTUCHE PARA MAPAS O PERGAMINOS a PO)": ["Estuche para mapas o pergaminos", "1 po"],
};

/** Tables the OCR scrambles, transcribed from the page images. */
const TABLES: Record<string, string> = {
  "Canalizador arcano": [
    "Canalizadores arcanos (peso, precio):",
    "• Bastón (también un bastón como arma): 2 kg, 5 po",
    "• Cristal: 0,5 kg, 10 po",
    "• Orbe: 1,5 kg, 20 po",
    "• Vara: 1 kg, 10 po",
    "• Varita: 0,5 kg, 10 po",
  ].join("\n"),
  "Canalizador druídico": [
    "Canalizadores druídicos (peso, precio):",
    "• Bastón de madera (también un bastón como arma): 2 kg, 5 po",
    "• Rama de muérdago: —, 1 po",
    "• Varita de tejo: 0,5 kg, 10 po",
  ].join("\n"),
  Munición: [
    "Munición (cantidad, recipiente, peso, precio):",
    "• Balas de arma de fuego: 10, bolsa, 1 kg, 3 po",
    "• Dardos: 50, bolsa, 0,5 kg, 1 po",
    "• Flechas: 20, aljaba, 0,5 kg, 1 po",
    "• Proyectiles de honda: 20, bolsa, 0,75 kg, 4 pc",
    "• Virotes: 20, estuche, 0,75 kg, 1 po",
  ].join("\n"),
  "Símbolo sagrado": [
    "Símbolos sagrados (peso, precio):",
    "• Amuleto (puesto o sostenido): 0,5 kg, 5 po",
    "• Emblema (en tela o en escudo): —, 5 po",
    "• Relicario (sostenido): 1 kg, 5 po",
  ].join("\n"),
};

/** A table title ends the prose of these items. */
const TABLE_TITLE = /^(CANALIZADORES ARCANOS|CANALIZADORES DRUÍDICOS|MUNICIÓN\s+Cantidad|SÍMBOLOS SAGRADOS)/;

function lev(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

const key = (s: string) => deaccent(s).toLowerCase().replace(/[^a-z ]/g, "").trim();

function matchItem(raw: string): (typeof ITEMS)[number] | undefined {
  const k = key(raw);
  let best: (typeof ITEMS)[number] | undefined;
  let bestD = Infinity;
  for (const it of ITEMS) {
    const d = lev(k, key(it[0]));
    if (d < bestD) {
      bestD = d;
      best = it;
    }
  }
  return bestD <= Math.max(2, Math.floor(k.length / 4)) ? best : undefined;
}

function parsePrice(raw: string): string {
  const t = raw.trim();
  if (/variable/i.test(t)) return "Variable";
  const m = t.match(/^(\d+)\s*P\s*([a-zA-Z])?/i);
  if (!m) return t;
  const u = (m[2] ?? "o").toLowerCase();
  const unit = u === "c" ? "pc" : u === "o" ? "po" : "pp"; // "Pp", "Pr" → pp
  return `${m[1]} ${unit}`;
}

function weightOf(lb: number | null): string {
  if (lb === null) return "Variable";
  if (lb === 0) return "—";
  const kg = lb / 2;
  return kg < 1 && kg * 1000 % 250 === 0 && kg !== 0.5
    ? `${kg * 1000} g`
    : `${String(kg).replace(".", ",")} kg`;
}

type Head = { idx: number; name: string; price: string };

function findHeadings(lines: Line[]): Head[] {
  const heads: Head[] = [];
  lines.forEach((l, idx) => {
    const t = l.text.replace(/\s*\|\s*$/, "").trim();
    if (HEADING_FIXES[t]) {
      const [name, price] = HEADING_FIXES[t];
      heads.push({ idx, name, price });
      return;
    }
    const m = t.match(/^(.{3,45}?)\s*\(([^()]*)\)$/);
    // Small-caps headings OCR as mixed case ("BoLsa (5 Pp)"), so key on the price.
    if (!m || !/^\s*(\d+\s*P\s*\w?|VARIABLE)\s*$/i.test(m[2]) || !/^\p{Lu}/u.test(m[1])) return;
    const it = matchItem(m[1]);
    if (!it) {
      console.warn(`! unmatched heading: ${t}`);
      return;
    }
    heads.push({ idx, name: it[0], price: PRICE_FIXES[it[0]] ?? parsePrice(m[2]) });
  });
  return heads;
}

async function main() {
  const all = await loadLayoutLines(224, 231);
  const end = all.findIndex((l) => /^MONTURAS Y VEH/.test(l.text));
  const lines = all
    .slice(0, end < 0 ? undefined : end)
    // Page 225 holds only the "Equipo de aventureros" price table.
    .filter((l) => l.page !== 225)
    .map((l) => ({
      ...l,
      text: l.text.replace(/^\d{3}\s{2,}/, ""), // page number glued to a line
    }));
  const heads = findHeadings(lines);

  const prev = JSON.parse(await fs.readFile(OUT, "utf-8").catch(() => "[]")) as Array<{
    slug: string;
    name: { en: string };
    description: { en: string };
  }>;

  const out = heads.map((h, k) => {
    const item = ITEMS.find((i) => i[0] === h.name)!;
    let body = lines.slice(h.idx + 1, heads[k + 1]?.idx ?? lines.length);
    const cut = body.findIndex((l) => TABLE_TITLE.test(l.text));
    if (cut >= 0) body = body.slice(0, cut);
    body = body.filter((l, i) => !isNoiseLine(l.text, body[i + 1]?.text));
    let es = joinLines(body, {
      fix: (s) =>
        TEXT_FIXES.reduce((acc, [re, r]) => acc.replace(re, r), s)
          .replace(/\ba1,5 m\b/g, "a 1,5 m")
          .replace(/\ba O\b/g, "a 0")
          .replace(/\s+([,.;:])/g, "$1")
          .replace(/\s{2,}/g, " ")
          .trim(),
    })
      // A short all-caps line such as "CD 15." is not a heading here.
      .replace(/\)\s*(?=CD \d+\.)/g, ") con ")
      .replace(/\n\n(?=CD \d+\.)/g, " ")
      .replace(/ 2 modo de señal/, " a modo de señal")
      .replace(/ ¡\| \|\|l /, " ");
    if (TABLES[h.name]) es = `${es}\n\n${TABLES[h.name]}`;
    const slug = OLD_SLUGS[item[1]] ?? prev.find((p) => p.name.en === item[1])?.slug ?? slugify(h.name);
    const old = prev.find((p) => p.slug === slug);
    return {
      id: `equipment-${slug}`,
      slug,
      name: { es: h.name, en: item[1] },
      category: { es: "Equipo de aventurero", en: "Adventuring Gear" },
      cost: h.price,
      weight: weightOf(item[2]),
      description: { es, en: old?.description.en ?? "" },
      source: "phb2024",
    };
  });

  const missing = ITEMS.filter((i) => !out.some((o) => o.name.es === i[0]));
  if (missing.length) console.warn("! missing items:", missing.map((m) => m[0]).join(", "));
  const empty = out.filter((o) => o.description.es.length < 20);
  if (empty.length) console.warn("! short descriptions:", empty.map((o) => o.slug).join(", "));

  await fs.writeFile(OUT, JSON.stringify(out, null, 2) + "\n");
  console.log(`${out.length} items written to ${path.relative(process.cwd(), OUT)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
