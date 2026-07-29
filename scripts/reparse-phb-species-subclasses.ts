/**
 * Re-parse species and subclasses from raw/phb into content/.
 *
 * Usage: npx tsx scripts/reparse-phb-species-subclasses.ts
 */
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import {
  SpeciesSchema,
  SubclassSchema,
  type LocalizedString,
  type Species,
  type Subclass,
} from "../src/lib/types";

const ROOT = process.cwd();
const PHB = path.join(ROOT, "raw", "phb");
const CONTENT = path.join(ROOT, "content");

function L(es: string, en = ""): LocalizedString {
  return { es: es.trim(), en: en.trim() };
}

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "item";
}

function normalizeFeatureName(name: string): string {
  const lowerParticles = new Set([
    "de",
    "del",
    "la",
    "las",
    "el",
    "los",
    "y",
    "o",
    "a",
    "con",
    "en",
  ]);
  return name
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) =>
      i > 0 && lowerParticles.has(w)
        ? w
        : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}

async function loadPages(from: number, to: number): Promise<string> {
  const parts: string[] = [];
  for (let i = from; i <= to; i++) {
    const file = path.join(PHB, `page-${String(i).padStart(4, "0")}.txt`);
    try {
      parts.push(await fs.readFile(file, "utf-8"));
    } catch {
      /* skip */
    }
  }
  return parts.join("\n");
}

async function writeJson(filePath: string, data: unknown) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2) + "\n", "utf-8");
}

// ─── SPECIES ───────────────────────────────────────────────

const SPECIES_DEFS: {
  slug: string;
  nameEs: string;
  nameEn: string;
  headers: string[];
}[] = [
  { slug: "aasimar", nameEs: "Aasimar", nameEn: "Aasimar", headers: ["AASIMAR"] },
  {
    slug: "draconido",
    nameEs: "Dracónido",
    nameEn: "Dragonborn",
    headers: ["DRACÓNIDO", "DRACONIDO"],
  },
  { slug: "elfo", nameEs: "Elfo", nameEn: "Elf", headers: ["ELFO"] },
  { slug: "enano", nameEs: "Enano", nameEn: "Dwarf", headers: ["ENANO"] },
  { slug: "gnomo", nameEs: "Gnomo", nameEn: "Gnome", headers: ["GNOMO"] },
  { slug: "goliat", nameEs: "Goliat", nameEn: "Goliath", headers: ["GOLIAT"] },
  { slug: "humano", nameEs: "Humano", nameEn: "Human", headers: ["HUMANO"] },
  { slug: "mediano", nameEs: "Mediano", nameEn: "Halfling", headers: ["MEDIANO"] },
  { slug: "orco", nameEs: "Orco", nameEn: "Orc", headers: ["ORCO", "Orco"] },
  { slug: "tiefling", nameEs: "Tiefling", nameEn: "Tiefling", headers: ["TIEFLING"] },
];

function parseSpeciesTraits(block: string): Species["traits"] {
  const specialIdx = block.search(
    /Como \w+, tienes estos atributos especiales:/i,
  );
  if (specialIdx < 0) return [];

  let traitText = block.slice(specialIdx).replace(/^[^\n]+\n/, "");
  const endIdx = traitText.search(/\nCAPÍTULO \d/i);
  if (endIdx >= 0) traitText = traitText.slice(0, endIdx);

  const flat = traitText.replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  const traits: Species["traits"] = [];

  const re =
    /([A-ZÁÉÍÓÚÜÑ][A-Za-záéíóúüñ\s]{2,50}?)\.\s+([\s\S]*?)(?=\s[A-ZÁÉÍÓÚÜÑ][A-Za-záéíóúüñ\s]{2,50}?\.\s+|$)/g;

  for (const m of flat.matchAll(re)) {
    const name = m[1].trim();
    const desc = m[2].trim();
    if (
      name.length < 3 ||
      /^(Tipo|Tamaño|Velocidad|Como|Nivel|Legado|Atributos)/i.test(name)
    ) {
      continue;
    }
    if (desc.length < 8) continue;

    const continuation =
      /^(El |La |Los |Las |Tienes |Cuando |Si |Una |Un |Cada |Además |por |de )/i.test(
        name,
      );
    if (continuation && traits.length > 0) {
      const last = traits[traits.length - 1];
      last.description.es = `${last.description.es} ${name}. ${desc}`.trim();
      continue;
    }

    traits.push({
      name: L(name),
      description: L(desc.slice(0, 1500)),
    });
  }
  return traits;
}

async function parseSpecies(): Promise<Species[]> {
  const text = await loadPages(188, 199);
  const species: Species[] = [];

  for (let i = 0; i < SPECIES_DEFS.length; i++) {
    const def = SPECIES_DEFS[i];
    let start = -1;
    for (const header of def.headers) {
      const re = new RegExp(
        `(?:^|\\n)${header.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\n`,
        "im",
      );
      const m = text.match(re);
      if (m?.index !== undefined) {
        start = m.index;
        break;
      }
    }
    if (start < 0) continue;

    let end = text.length;
    for (let j = i + 1; j < SPECIES_DEFS.length; j++) {
      for (const header of SPECIES_DEFS[j].headers) {
        const re = new RegExp(
          `(?:^|\\n)${header.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\n`,
          "im",
        );
        const m = text.slice(start + 1).match(re);
        if (m?.index !== undefined) {
          end = Math.min(end, start + 1 + m.index);
        }
      }
    }
    const cap = text.slice(start).search(/\nCAPÍTULO \d/i);
    if (cap >= 0) end = Math.min(end, start + cap);

    const block = text.slice(start, end);

    const creatureType =
      block.match(/Tipo de criatura:\s*([^\n]+)/i)?.[1]?.trim() || "humanoide";
    const size =
      block.match(/Tamaño:\s*([^\n]+)/i)?.[1]?.trim() || "Mediano";
    const speed =
      block.match(/Velocidad:\s*([^\n]+)/i)?.[1]?.trim() || "9 m";

    const attrIdx = block.search(/ATRIBUTOS DE/i);
    let description = "";
    if (attrIdx > 0) {
      description = block
        .slice(0, attrIdx)
        .replace(new RegExp(`^${def.headers[0]}\\s*`, "i"), "")
        .replace(/\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }
    if (!description) {
      description = block
        .split(/ATRIBUTOS DE/i)[0]
        .replace(/^[^\n]+\n/, "")
        .replace(/\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 800);
    }
    description = description
      .replace(new RegExp(`^${def.nameEs}\\s*`, "i"), "")
      .replace(new RegExp(`^${def.headers[0]}\\s*`, "i"), "")
      .trim();

    const traits = parseSpeciesTraits(block);

    species.push({
      id: `species-${def.slug}`,
      slug: def.slug,
      name: L(def.nameEs, def.nameEn),
      creatureType: L(creatureType, "Humanoid"),
      size: L(size, size.includes("Pequeño") ? "Small" : "Medium"),
      speed: L(speed, speed.replace("9 m", "30 feet")),
      description: L(description.slice(0, 1200)),
      traits,
      source: "phb2024",
    });
  }

  return z.array(SpeciesSchema).parse(species);
}

// ─── SUBCLASSES ────────────────────────────────────────────

const CLASS_PAGES: Record<string, [number, number]> = {
  barbaro: [53, 60],
  bardo: [61, 70],
  brujo: [71, 82],
  clerigo: [83, 92],
  druida: [93, 104],
  explorador: [105, 114],
  guerrero: [115, 124],
  hechicero: [125, 138],
  mago: [139, 152],
  monje: [151, 158],
  paladin: [159, 168],
  picaro: [169, 176],
};

const CLASS_NAMES: Record<string, { es: string; en: string }> = {
  barbaro: { es: "Bárbaro", en: "Barbarian" },
  bardo: { es: "Bardo", en: "Bard" },
  brujo: { es: "Brujo", en: "Warlock" },
  clerigo: { es: "Clérigo", en: "Cleric" },
  druida: { es: "Druida", en: "Druid" },
  explorador: { es: "Explorador", en: "Ranger" },
  guerrero: { es: "Guerrero", en: "Fighter" },
  hechicero: { es: "Hechicero", en: "Sorcerer" },
  mago: { es: "Mago", en: "Wizard" },
  monje: { es: "Monje", en: "Monk" },
  paladin: { es: "Paladín", en: "Paladin" },
  picaro: { es: "Pícaro", en: "Rogue" },
};

const SUBCLASS_DEFS: {
  classSlug: string;
  slug: string;
  nameEs: string;
  nameEn: string;
  headers: string[];
}[] = [
  {
    classSlug: "barbaro",
    slug: "senda-del-arbol-del-mundo",
    nameEs: "Senda del Árbol del Mundo",
    nameEn: "Path of the World Tree",
    headers: ["SENDA DEL ÁRBOL DEL MUNDO", "SENDA DEL ARBOL DEL MUNDO"],
  },
  {
    classSlug: "barbaro",
    slug: "senda-del-berserker",
    nameEs: "Senda del Berserker",
    nameEn: "Path of the Berserker",
    headers: ["SENDA DEL BERSERKER"],
  },
  {
    classSlug: "barbaro",
    slug: "senda-del-corazon-salvaje",
    nameEs: "Senda del Corazón Salvaje",
    nameEn: "Path of the Wild Heart",
    headers: ["SENDA DEL CORAZÓN SALVAJE", "SENDA DEL CORAZON SALVAJE"],
  },
  {
    classSlug: "barbaro",
    slug: "senda-del-fanatico",
    nameEs: "Senda del Fanático",
    nameEn: "Path of the Zealot",
    headers: ["SENDA DEL FANÁTICO", "SENDA DEL FANATICO"],
  },
  {
    classSlug: "bardo",
    slug: "colegio-de-la-danza",
    nameEs: "Colegio de la Danza",
    nameEn: "College of Dance",
    headers: ["COLEGIO DE LA DANZA"],
  },
  {
    classSlug: "bardo",
    slug: "colegio-del-conocimiento",
    nameEs: "Colegio del Conocimiento",
    nameEn: "College of Lore",
    headers: ["COLEGIO DEL CONOCIMIENTO"],
  },
  {
    classSlug: "bardo",
    slug: "colegio-del-glamour",
    nameEs: "Colegio del Glamour",
    nameEn: "College of Glamour",
    headers: ["COLEGIO DEL GLAMOUR"],
  },
  {
    classSlug: "bardo",
    slug: "colegio-del-valor",
    nameEs: "Colegio del Valor",
    nameEn: "College of Valor",
    headers: ["COLEGIO DEL VALOR"],
  },
  {
    classSlug: "brujo",
    slug: "patron-celestial",
    nameEs: "Patrón Celestial",
    nameEn: "Celestial Patron",
    headers: ["PATRÓN CELESTIAL", "PATRON CELESTIAL"],
  },
  {
    classSlug: "brujo",
    slug: "patron-feérico",
    nameEs: "Patrón Feérico",
    nameEn: "Archfey Patron",
    headers: ["PATRÓN FEÉRICO", "PATRON FEERICO"],
  },
  {
    classSlug: "brujo",
    slug: "patron-infernal",
    nameEs: "Patrón Infernal",
    nameEn: "Fiend Patron",
    headers: ["PATRÓN INFERNAL", "PATRON INFERNAL"],
  },
  {
    classSlug: "brujo",
    slug: "patron-primigenio",
    nameEs: "Patrón Primigenio",
    nameEn: "Great Old One Patron",
    headers: ["PATRÓN PRIMIGENIO", "PATRON PRIMIGENIO"],
  },
  {
    classSlug: "clerigo",
    slug: "dominio-de-la-guerra",
    nameEs: "Dominio de la Guerra",
    nameEn: "War Domain",
    headers: ["DOMINIO DE LA GUERRA"],
  },
  {
    classSlug: "clerigo",
    slug: "dominio-de-la-luz",
    nameEs: "Dominio de la Luz",
    nameEn: "Light Domain",
    headers: ["DOMINIO DE LA LUZ"],
  },
  {
    classSlug: "clerigo",
    slug: "dominio-de-la-vida",
    nameEs: "Dominio de la Vida",
    nameEn: "Life Domain",
    headers: ["DOMINIO DE LA VIDA"],
  },
  {
    classSlug: "clerigo",
    slug: "dominio-del-engaño",
    nameEs: "Dominio del Engaño",
    nameEn: "Trickery Domain",
    headers: ["DOMINIO DEL ENGAÑO", "DOMINIO DEL ENGANO"],
  },
  {
    classSlug: "druida",
    slug: "circulo-de-la-luna",
    nameEs: "Círculo de la Luna",
    nameEn: "Circle of the Moon",
    headers: ["CÍRCULO DE LA LUNA", "CIRCULO DE LA LUNA"],
  },
  {
    classSlug: "druida",
    slug: "circulo-de-la-tierra",
    nameEs: "Círculo de la Tierra",
    nameEn: "Circle of the Land",
    headers: ["CÍRCULO DE LA TIERRA", "CIRCULO DE LA TIERRA"],
  },
  {
    classSlug: "druida",
    slug: "circulo-de-las-estrellas",
    nameEs: "Círculo de las Estrellas",
    nameEn: "Circle of Stars",
    headers: ["CÍRCULO DE LAS ESTRELLAS", "CIRCULO DE LAS ESTRELLAS"],
  },
  {
    classSlug: "druida",
    slug: "circulo-del-mar",
    nameEs: "Círculo del Mar",
    nameEn: "Circle of the Sea",
    headers: ["CÍRCULO DEL MAR", "CIRCULO DEL MAR"],
  },
  {
    classSlug: "explorador",
    slug: "acechador-en-la-penumbra",
    nameEs: "Acechador en la Penumbra",
    nameEn: "Gloom Stalker",
    headers: ["ACECHADOR EN LA PENUMBRA"],
  },
  {
    classSlug: "explorador",
    slug: "cazador",
    nameEs: "Cazador",
    nameEn: "Hunter",
    headers: ["CAZADOR"],
  },
  {
    classSlug: "explorador",
    slug: "errante-feérico",
    nameEs: "Errante Feérico",
    nameEn: "Fey Wanderer",
    headers: ["ERRANTE FEÉRICO", "ERRANTE FEERICO"],
  },
  {
    classSlug: "explorador",
    slug: "señor-de-las-bestias",
    nameEs: "Señor de las Bestias",
    nameEn: "Beast Master",
    headers: ["SEÑOR DE LAS BESTIAS", "SEÑOR DE LAS BESTIAS"],
  },
  {
    classSlug: "guerrero",
    slug: "caballero-arcano",
    nameEs: "Caballero Arcano",
    nameEn: "Eldritch Knight",
    headers: ["CABALLERO ARCANO"],
  },
  {
    classSlug: "guerrero",
    slug: "campeon",
    nameEs: "Campeón",
    nameEn: "Champion",
    headers: ["CAMPEÓN", "CAMPEON"],
  },
  {
    classSlug: "guerrero",
    slug: "guerrero-psionico",
    nameEs: "Guerrero Psiónico",
    nameEn: "Psi Warrior",
    headers: ["GUERRERO PSIÓNICO", "GUERRERO PSIONICO"],
  },
  {
    classSlug: "guerrero",
    slug: "maestro-del-combate",
    nameEs: "Maestro del Combate",
    nameEn: "Battle Master",
    headers: ["MAESTRO DEL COMBATE"],
  },
  {
    classSlug: "hechicero",
    slug: "hechiceria-aberrante",
    nameEs: "Hechicería Aberrante",
    nameEn: "Aberrant Sorcery",
    headers: ["HECHICERÍA ABERRANTE", "HECHICERIA ABERRANTE"],
  },
  {
    classSlug: "hechicero",
    slug: "hechiceria-de-magia-salvaje",
    nameEs: "Hechicería de Magia Salvaje",
    nameEn: "Wild Magic Sorcery",
    headers: ["HECHICERÍA DE MAGIA SALVAJE", "HECHICERIA DE MAGIA SALVAJE"],
  },
  {
    classSlug: "hechicero",
    slug: "hechiceria-draconica",
    nameEs: "Hechicería Dracónica",
    nameEn: "Draconic Sorcery",
    headers: ["HECHICERÍA DRACÓNICA", "HECHICERIA DRACONICA"],
  },
  {
    classSlug: "hechicero",
    slug: "hechiceria-mecanica",
    nameEs: "Hechicería Mecánica",
    nameEn: "Clockwork Sorcery",
    headers: ["HECHICERÍA MECÁNICA", "HECHICERIA MECANICA"],
  },
  {
    classSlug: "mago",
    slug: "abjurador",
    nameEs: "Abjurador",
    nameEn: "Abjurer",
    headers: ["ABJURADOR"],
  },
  {
    classSlug: "mago",
    slug: "adivino",
    nameEs: "Adivino",
    nameEn: "Diviner",
    headers: ["ADIVINO", "ÁDIVINO"],
  },
  {
    classSlug: "mago",
    slug: "evocador",
    nameEs: "Evocador",
    nameEn: "Evoker",
    headers: ["EVOCADOR"],
  },
  {
    classSlug: "mago",
    slug: "ilusionista",
    nameEs: "Ilusionista",
    nameEn: "Illusionist",
    headers: ["ILUSIONISTA"],
  },
  {
    classSlug: "monje",
    slug: "guerrero-de-la-mano-abierta",
    nameEs: "Guerrero de la Mano Abierta",
    nameEn: "Warrior of the Open Hand",
    headers: ["GUERRERO DE LA MANO ABIERTA"],
  },
  {
    classSlug: "monje",
    slug: "guerrero-de-la-misericordia",
    nameEs: "Guerrero de la Misericordia",
    nameEn: "Warrior of Mercy",
    headers: ["GUERRERO DE LA MISERICORDIA"],
  },
  {
    classSlug: "monje",
    slug: "guerrero-de-la-sombra",
    nameEs: "Guerrero de la Sombra",
    nameEn: "Warrior of Shadow",
    headers: ["GUERRERO DE LA SOMBRA"],
  },
  {
    classSlug: "monje",
    slug: "guerrero-de-los-elementos",
    nameEs: "Guerrero de los Elementos",
    nameEn: "Warrior of the Elements",
    headers: ["GUERRERO DE LOS ELEMENTOS"],
  },
  {
    classSlug: "paladin",
    slug: "juramento-de-entrega",
    nameEs: "Juramento de Entrega",
    nameEn: "Oath of Devotion",
    headers: ["JURAMENTO DE ENTREGA"],
  },
  {
    classSlug: "paladin",
    slug: "juramento-de-gloria",
    nameEs: "Juramento de Gloria",
    nameEn: "Oath of Glory",
    headers: ["JURAMENTO DE GLORIA"],
  },
  {
    classSlug: "paladin",
    slug: "juramento-de-los-antiguos",
    nameEs: "Juramento de los Antiguos",
    nameEn: "Oath of the Ancients",
    headers: ["JURAMENTO DE LOS ANCIUGOS", "JURAMENTO DE LOS ANTIGUOS"],
  },
  {
    classSlug: "paladin",
    slug: "juramento-de-venganza",
    nameEs: "Juramento de Venganza",
    nameEn: "Oath of Vengeance",
    headers: ["JURAMENTO DE VENGANZA"],
  },
  {
    classSlug: "picaro",
    slug: "asesino",
    nameEs: "Asesino",
    nameEn: "Assassin",
    headers: ["ASESINO"],
  },
  {
    classSlug: "picaro",
    slug: "embaucador-arcano",
    nameEs: "Embaucador Arcano",
    nameEn: "Arcane Trickster",
    headers: ["EMBAUCADOR ARCANO"],
  },
  {
    classSlug: "picaro",
    slug: "ladron",
    nameEs: "Ladrón",
    nameEn: "Thief",
    headers: ["LADRÓN", "LADRON"],
  },
  {
    classSlug: "picaro",
    slug: "rebanaalmas",
    nameEs: "Rebanaalmas",
    nameEn: "Soulknife",
    headers: ["REBANAALMAS"],
  },
];

function parseSubclassFeatures(block: string): Subclass["features"] {
  const features: Subclass["features"] = [];
  const featRe =
    /N[IiÍí]vEL\s+(\d+|l|I):\s*([^\n]+)\n([\s\S]*?)(?=\nN[IiÍí]vEL\s+\d|\nNIvEL\s+\d|\nNrIveL|\nCAPÍTULO \d|$)/gi;
  for (const m of block.matchAll(featRe)) {
    let level = m[1] === "l" || m[1] === "I" ? 1 : Number(m[1]);
    if (!Number.isFinite(level)) level = 1;
    const fname = normalizeFeatureName(m[2].trim());
    const fdesc = m[3]
      .replace(/\n+/g, " ")
      .replace(/\s+/g, " ")
      .split(/\s+SUBCLASE DE /i)[0]
      .trim();
    if (fdesc.length < 15) continue;
    features.push({
      level,
      name: L(fname),
      description: L(fdesc.slice(0, 2500)),
    });
  }
  return features;
}

function findHeaderIndex(text: string, headers: string[]): number {
  for (const header of headers) {
    const escaped = header.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?:^|\\n)${escaped}(?:\\s*\\n|$)`, "im");
    const m = text.match(re);
    if (m?.index !== undefined) return m.index;
  }
  return -1;
}

async function parseSubclasses(): Promise<Subclass[]> {
  const classTexts: Record<string, string> = {};
  for (const [slug, pages] of Object.entries(CLASS_PAGES)) {
    classTexts[slug] = await loadPages(pages[0], pages[1]);
  }

  const subclasses: Subclass[] = [];

  for (const def of SUBCLASS_DEFS) {
    const classText = classTexts[def.classSlug] || "";
    const subSectionIdx = classText.search(/SUBCLASES DE /i);
    const searchText = subSectionIdx >= 0 ? classText.slice(subSectionIdx) : classText;

    const start = findHeaderIndex(searchText, def.headers);
    if (start < 0) continue;

    // Find end: next subclass header from same class or CAPÍTULO
    const otherHeaders = SUBCLASS_DEFS
      .filter((s) => s.classSlug === def.classSlug && s.slug !== def.slug)
      .flatMap((s) => s.headers);

    let end = searchText.length;
    for (const h of otherHeaders) {
      const idx = findHeaderIndex(searchText.slice(start + 1), [h]);
      if (idx >= 0) {
        end = Math.min(end, start + 1 + idx);
      }
    }
    const capMatch = searchText.slice(start).search(/\nCAPÍTULO \d/i);
    if (capMatch >= 0) end = Math.min(end, start + capMatch);

    const block = searchText.slice(start, end);
    const featIdx = block.search(/N[IiÍí]vEL\s+\d/i);
    const description =
      featIdx > 0
        ? block
            .slice(0, featIdx)
            .replace(/^[^\n]+\n/, "")
            .replace(/\n+/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        : block
            .replace(/^[^\n]+\n/, "")
            .replace(/\n+/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 600);

    const className = CLASS_NAMES[def.classSlug];
    const cleanDesc = description
      .replace(new RegExp(`^${def.nameEs}\\s*`, "i"), "")
      .replace(new RegExp(`^${def.headers[0]}\\s*`, "i"), "")
      .trim();

    subclasses.push({
      id: `subclass-${def.slug}`,
      slug: def.slug,
      name: L(def.nameEs, def.nameEn),
      classSlug: def.classSlug,
      className: L(className.es, className.en),
      description: L(cleanDesc.slice(0, 1200)),
      features: parseSubclassFeatures(block),
      source: "phb2024",
    });
  }

  return z.array(SubclassSchema).parse(subclasses);
}

async function main() {
  console.log("Parsing species (pages 188–199)…");
  const species = await parseSpecies();
  await writeJson(path.join(CONTENT, "species.json"), species);
  console.log(`  → ${species.length} species`);

  console.log("Parsing subclasses…");
  const subclasses = await parseSubclasses();
  await fs.rm(path.join(CONTENT, "subclasses"), {
    recursive: true,
    force: true,
  });
  await fs.mkdir(path.join(CONTENT, "subclasses"), { recursive: true });
  for (const sc of subclasses) {
    await writeJson(
      path.join(CONTENT, "subclasses", `${sc.slug}.json`),
      sc,
    );
  }
  console.log(`  → ${subclasses.length} subclasses`);

  console.log("\nDone. Run: npm run content:validate");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
