/**
 * Re-parse feats, classes, weapons, and equipment from raw/phb into content/.
 * Run after extract-pdf.ts. Does not touch spells or monsters.
 *
 * Usage: npx tsx scripts/reparse-phb-core.ts
 */
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import {
  ClassSchema,
  EquipmentItemSchema,
  FeatSchema,
  WeaponSchema,
  type Class,
  type EquipmentItem,
  type Feat,
  type LocalizedString,
  type Weapon,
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

function normalizeFeatName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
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

function fixHitDie(raw: string): string {
  const m = raw.match(/1d(\d+)/i);
  if (!m) return "d8";
  const n = m[1];
  // Common OCR: 1d3 on bardo/druida should be 1d8
  const die = n === "3" ? "8" : n;
  return `d${die}`;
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

const FEAT_CATEGORIES: Record<string, { es: string; en: string }> = {
  origen: { es: "Origen", en: "Origin" },
  general: { es: "General", en: "General" },
  "estilo de combate": { es: "Estilo de combate", en: "Fighting Style" },
  "don épico": { es: "Don épico", en: "Epic Boon" },
};

function parseFeats(text: string): Feat[] {
  const cleaned = text
    .replace(/CAPÍTULO 5 \| DOTES\s*\d*/g, "\n")
    .replace(/\f/g, "\n");

  const headerRe =
    /^([A-Za-zÁÉÍÓÚÜÑ][A-Za-záéíóúüñÁÉÍÓÚÜÑ ']*(?:\s+[A-Za-zÁÉÍÓÚÜÑ][A-Za-záéíóúüñ]*)*)\nDote (?:de )?(origen|general|estilo de combate|don épico)(?:\s*\(([^)]+)\))?/gim;

  const matches = [...cleaned.matchAll(headerRe)];
  const feats: Feat[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const rawName = m[1].trim();
    if (
      rawName.includes("DESCRIPCIONES") ||
      rawName.includes("PARTES") ||
      rawName.includes("LISTA")
    ) {
      continue;
    }

    const catKey = m[2].toLowerCase();
    const prereqRaw = m[3]?.trim();
    const start = (m.index ?? 0) + m[0].length;
    const end =
      i + 1 < matches.length ? matches[i + 1].index! : cleaned.length;
    let desc = cleaned
      .slice(start, end)
      .replace(/\n+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    desc = desc.split(/DOTES DE |CAPÍTULO \d/i)[0].trim();
    desc = desc.replace(/\b1420\b/g, "1d20");
    if (desc.length < 10) continue;

    const name = normalizeFeatName(rawName);
    const slug = slugify(name);
    if (seen.has(slug)) continue;
    seen.add(slug);

    const cat = FEAT_CATEGORIES[catKey] ?? { es: catKey, en: catKey };
    const feat: Feat = {
      id: `feat-${slug}`,
      slug,
      name: L(name),
      category: L(cat.es, cat.en),
      description: L(desc),
      source: "phb2024",
    };
    if (prereqRaw) {
      const prereq = prereqRaw.replace(/^requisitos?:?\s*/i, "").trim();
      feat.prerequisite = L(prereq);
    }
    feats.push(feat);
  }

  return z.array(FeatSchema).parse(feats);
}

const CLASS_DEFS: { name: string; en: string; pages: [number, number] }[] = [
  { name: "Bárbaro", en: "Barbarian", pages: [53, 60] },
  { name: "Bardo", en: "Bard", pages: [61, 70] },
  { name: "Brujo", en: "Warlock", pages: [71, 82] },
  { name: "Clérigo", en: "Cleric", pages: [83, 92] },
  { name: "Druida", en: "Druid", pages: [93, 104] },
  { name: "Explorador", en: "Ranger", pages: [105, 114] },
  { name: "Guerrero", en: "Fighter", pages: [115, 124] },
  { name: "Hechicero", en: "Sorcerer", pages: [125, 138] },
  { name: "Mago", en: "Wizard", pages: [139, 150] },
  { name: "Monje", en: "Monk", pages: [151, 158] },
  { name: "Paladín", en: "Paladin", pages: [159, 168] },
  { name: "Pícaro", en: "Rogue", pages: [169, 176] },
];

function extractBetween(
  text: string,
  startRe: RegExp,
  endRe: RegExp,
): string {
  const start = text.search(startRe);
  if (start < 0) return "";
  const slice = text.slice(start);
  const end = slice.search(endRe);
  const block = end > 0 ? slice.slice(0, end) : slice;
  return block
    .replace(startRe, "")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseClassProficiencies(text: string): {
  skills: string;
  weapons: string;
  armor: string;
} {
  const attrBlock = text.split(/RASGOS DE CLASE|OS [A-ZÁÉÍÓÚÜÑ]{3,}/i)[0];

  const skills = extractBetween(
    attrBlock,
    /Competencias\s*\n?en habilidades\s*\n/i,
    /\nCompetencias\s|\nEntrenamiento|\nEquipo inicial/i,
  );

  let weapons = "";
  const weaponsM2 = attrBlock.match(
    /Competencias\s+(Armas\s+[^\n]+)\s*\ncon armas/i,
  );
  if (weaponsM2) {
    weapons = weaponsM2[1].trim();
  }
  if (!weapons) {
    weapons =
      attrBlock.match(/Competencias con armas\s+([^\n]+)/i)?.[1]?.trim() || "";
  }
  if (!weapons) {
    weapons = attrBlock.match(/con armas\s*\n([^\n]+)/i)?.[1]?.trim() || "";
  }

  let armor = extractBetween(
    attrBlock,
    /Entrenamiento\s*\ncon armaduras\s*\n/i,
    /\nElige [ABC]|Equipo inicial|\nEquipo inicial/i,
  );
  armor = armor.split(/\s+Elige\s+[ABC(,]/i)[0].trim();

  return {
    skills: skills || "—",
    weapons: weapons || "—",
    armor: armor || "—",
  };
}

function extractClassDescription(text: string): string {
  const idx = text.search(/RASGOS DE CLASE|CONVERTIRSE EN/i);
  const block = idx > 0 ? text.slice(0, idx) : text;
  const narrativeMatch = block.match(
    /(?:^|\n)((?:OS [A-ZÁÉÍÓÚÜÑ][^\n]+|L [a-z][^\n]+)(?:\n[^\n]+)*)/im,
  );
  if (narrativeMatch) {
    return narrativeMatch[1]
      .replace(/\n/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s*[\-+]\s*Obtienes.*$/i, "")
      .replace(/\s+en combatientes supremos\.?\s*$/i, ".")
      .trim()
      .slice(0, 1200);
  }
  const lines = block.split("\n");
  const narrative = lines
    .filter(
      (l) =>
        l.length > 35 &&
        !/ATRIBUTOS|Característica|Dado de|Competencias|Entrenamiento|Equipo inicial|Elige [ABC]/i.test(
          l,
        ),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return narrative.slice(0, 1200);
}

async function parseClasses(): Promise<Class[]> {
  const classes: Class[] = [];

  for (const def of CLASS_DEFS) {
    const text = await loadPages(def.pages[0], def.pages[1]);
    const primary =
      text.match(/Característica principal\s+([^\n]+)/i)?.[1]?.trim() || "";
    const hitDieRaw =
      text.match(/Dado de puntos de golpe\s+(1d\d+)/i)?.[1] || "1d8";
    const saves =
      text.match(
        /Competencias en\s*\n?tiradas de salvación\s*\n?([^\n]+)/i,
      )?.[1]?.trim() ||
      text.match(/tiradas de salvación\s*\n([^\n]+)/i)?.[1]?.trim() ||
      "";

    const prof = parseClassProficiencies(text);
    const description = extractClassDescription(text);

    const features: Class["features"] = [];
    const featRe =
      /N[IiÍí]vEL\s+(\d+|l|I):\s*([^\n]+)\n([\s\S]*?)(?=\nN[IiÍí]vEL\s+\d|\nNIvEL\s+\d|\nSUBCLASE|\nCAPÍTULO \d|$)/gi;
    for (const m of text.matchAll(featRe)) {
      let level = m[1] === "l" || m[1] === "I" ? 1 : Number(m[1]);
      if (!Number.isFinite(level)) level = 1;
      const fname = normalizeFeatureName(m[2].trim());
      const fdesc = m[3].replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
      if (fdesc.length < 15) continue;
      features.push({
        level,
        name: L(fname),
        description: L(fdesc.slice(0, 2500)),
      });
    }

    const slug = slugify(def.name);
    classes.push({
      id: `class-${slug}`,
      slug,
      name: L(def.name, def.en),
      hitDie: fixHitDie(hitDieRaw),
      primaryAbility: L(primary || "—"),
      savingThrows: L(saves || "—"),
      armor: L(prof.armor),
      weapons: L(prof.weapons),
      skills: L(prof.skills),
      description: L(description || `Clase ${def.name}.`),
      features: features.slice(0, 50),
      source: "phb2024",
    });
  }

  return z.array(ClassSchema).parse(classes);
}

const MASTERY_EN: Record<string, string> = {
  Derribar: "Topple",
  Mellar: "Nick",
  Ralentizar: "Slow",
  Empujar: "Push",
  Molestar: "Vex",
  Debilitar: "Sap",
  Hender: "Cleave",
  Rozar: "Graze",
};

const WEAPON_EN: Record<string, string> = {
  Bastón: "Quarterstaff",
  Daga: "Dagger",
  Garrote: "Club",
  "Garrote grande": "Greatclub",
  "Hacha de mano": "Handaxe",
  Hoz: "Sickle",
  Jabalina: "Javelin",
  Lanza: "Spear",
  "Martillo ligero": "Light Hammer",
  Maza: "Mace",
  "Arco corto": "Shortbow",
  "Ballesta ligera": "Light Crossbow",
  Dardo: "Dart",
  Honda: "Sling",
  Alabarda: "Glaive",
  Cimitarra: "Scimitar",
  "Espada corta": "Shortsword",
  "Espada larga": "Longsword",
  Espadón: "Greatsword",
  Estoque: "Rapier",
  Guja: "Halberd",
  "Hacha a dos manos": "Greataxe",
  "Hacha de guerra": "Battleaxe",
  "Lanza de caballería": "Pike",
  Látigo: "Whip",
  "Lucero del alba": "Morningstar",
  Mangual: "Flail",
  "Martillo de guerra": "Warhammer",
  "Maza a dos manos": "Maul",
  Pica: "Pike",
  "Pico de guerra": "War Pick",
  Tridente: "Trident",
  "Arco largo": "Longbow",
  "Ballesta de mano": "Hand Crossbow",
  "Ballesta pesada": "Heavy Crossbow",
  Cerbatana: "Blowgun",
  Mosquete: "Musket",
  Pistola: "Pistol",
};

function parseWeaponProperties(raw: string): LocalizedString[] {
  if (!raw.trim()) return [];
  return raw.split(",").map((p) => {
    const es = p.trim();
    const en = es
      .replace(/Versátil/gi, "Versatile")
      .replace(/Arrojadiza/gi, "Thrown")
      .replace(/Arrojadizo/gi, "Thrown")
      .replace(/ligera/gi, "light")
      .replace(/Ligera/gi, "Light")
      .replace(/sutil/gi, "finesse")
      .replace(/Sutil/gi, "Finesse")
      .replace(/A dos manos/gi, "Two-handed")
      .replace(/munición/gi, "ammunition")
      .replace(/Munición/gi, "Ammunition")
      .replace(/recarga/gi, "loading")
      .replace(/Recarga/gi, "Loading")
      .replace(/pesada/gi, "heavy")
      .replace(/Pesada/gi, "Heavy")
      .replace(/pesado/gi, "heavy")
      .replace(/Pesado/gi, "Heavy")
      .replace(/gran alcance/gi, "reach")
      .replace(/Gran alcance/gi, "Reach")
      .replace(/salvo montado/gi, "unless mounted")
      .replace(/alcance/gi, "range");
    return L(es, en);
  });
}

function parseWeapons(): Weapon[] {
  const data: {
    name: string;
    category: string;
    categoryEn: string;
    damage: string;
    dtype: string;
    dtypeEn: string;
    properties: string;
    mastery: string;
    weight: string;
    cost: string;
  }[] = [
    { name: "Bastón", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d6", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "Versátil (1d8)", mastery: "Derribar", weight: "2 kg", cost: "2 pp" },
    { name: "Daga", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d4", dtype: "Perforante", dtypeEn: "Piercing", properties: "Arrojadiza (alcance 6/18), ligera, sutil", mastery: "Mellar", weight: "0,5 kg", cost: "2 po" },
    { name: "Garrote", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d4", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "Ligera", mastery: "Ralentizar", weight: "1 kg", cost: "1 pp" },
    { name: "Garrote grande", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d8", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "A dos manos", mastery: "Empujar", weight: "5 kg", cost: "2 pp" },
    { name: "Hacha de mano", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d6", dtype: "Cortante", dtypeEn: "Slashing", properties: "Arrojadiza (alcance 6/18), ligera", mastery: "Molestar", weight: "1 kg", cost: "5 po" },
    { name: "Hoz", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d4", dtype: "Cortante", dtypeEn: "Slashing", properties: "Ligera", mastery: "Mellar", weight: "1 kg", cost: "1 po" },
    { name: "Jabalina", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d6", dtype: "Perforante", dtypeEn: "Piercing", properties: "Arrojadiza (alcance 9/36)", mastery: "Ralentizar", weight: "1 kg", cost: "5 pp" },
    { name: "Lanza", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d6", dtype: "Perforante", dtypeEn: "Piercing", properties: "Arrojadiza (alcance 6/18), versátil (1d8)", mastery: "Debilitar", weight: "1,5 kg", cost: "1 po" },
    { name: "Martillo ligero", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d4", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "Arrojadiza (alcance 6/18), ligera", mastery: "Mellar", weight: "1 kg", cost: "2 po" },
    { name: "Maza", category: "Simple cuerpo a cuerpo", categoryEn: "Simple Melee", damage: "1d6", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "—", mastery: "Debilitar", weight: "2 kg", cost: "5 po" },
    { name: "Arco corto", category: "Simple a distancia", categoryEn: "Simple Ranged", damage: "1d6", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos, munición (alcance 24/96; flecha)", mastery: "Molestar", weight: "1 kg", cost: "25 po" },
    { name: "Ballesta ligera", category: "Simple a distancia", categoryEn: "Simple Ranged", damage: "1d8", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos, munición (alcance 24/96; virote), recarga", mastery: "Ralentizar", weight: "2,5 kg", cost: "25 po" },
    { name: "Dardo", category: "Simple a distancia", categoryEn: "Simple Ranged", damage: "1d4", dtype: "Perforante", dtypeEn: "Piercing", properties: "Arrojadizo (alcance 6/18), sutil", mastery: "Molestar", weight: "125 g", cost: "5 pc" },
    { name: "Honda", category: "Simple a distancia", categoryEn: "Simple Ranged", damage: "1d4", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "Munición (alcance 9/36; proyectil)", mastery: "Ralentizar", weight: "—", cost: "1 pp" },
    { name: "Alabarda", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d10", dtype: "Cortante", dtypeEn: "Slashing", properties: "A dos manos, gran alcance, pesada", mastery: "Hender", weight: "3 kg", cost: "20 po" },
    { name: "Cimitarra", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d6", dtype: "Cortante", dtypeEn: "Slashing", properties: "Ligera, sutil", mastery: "Mellar", weight: "1,5 kg", cost: "25 po" },
    { name: "Espada corta", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d6", dtype: "Perforante", dtypeEn: "Piercing", properties: "Ligera, sutil", mastery: "Molestar", weight: "1 kg", cost: "10 po" },
    { name: "Espada larga", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Cortante", dtypeEn: "Slashing", properties: "Versátil (1d10)", mastery: "Debilitar", weight: "1,5 kg", cost: "15 po" },
    { name: "Espadón", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "2d6", dtype: "Cortante", dtypeEn: "Slashing", properties: "A dos manos, pesado", mastery: "Rozar", weight: "3 kg", cost: "50 po" },
    { name: "Estoque", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Perforante", dtypeEn: "Piercing", properties: "Sutil", mastery: "Molestar", weight: "1 kg", cost: "25 po" },
    { name: "Guja", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d10", dtype: "Cortante", dtypeEn: "Slashing", properties: "A dos manos, gran alcance, pesada", mastery: "Rozar", weight: "3 kg", cost: "20 po" },
    { name: "Hacha a dos manos", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d12", dtype: "Cortante", dtypeEn: "Slashing", properties: "A dos manos, pesada", mastery: "Hender", weight: "3,5 kg", cost: "30 po" },
    { name: "Hacha de guerra", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Cortante", dtypeEn: "Slashing", properties: "Versátil (1d10)", mastery: "Derribar", weight: "2 kg", cost: "10 po" },
    { name: "Lanza de caballería", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d12", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos (salvo montado), gran alcance, pesada", mastery: "Derribar", weight: "3 kg", cost: "10 po" },
    { name: "Látigo", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d4", dtype: "Cortante", dtypeEn: "Slashing", properties: "Gran alcance, sutil", mastery: "Ralentizar", weight: "1,5 kg", cost: "2 po" },
    { name: "Lucero del alba", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Perforante", dtypeEn: "Piercing", properties: "Versátil (1d10)", mastery: "Debilitar", weight: "2 kg", cost: "15 po" },
    { name: "Mangual", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "—", mastery: "Debilitar", weight: "1 kg", cost: "10 po" },
    { name: "Martillo de guerra", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "Versátil (1d10)", mastery: "Empujar", weight: "2,5 kg", cost: "15 po" },
    { name: "Maza a dos manos", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "2d6", dtype: "Contundente", dtypeEn: "Bludgeoning", properties: "A dos manos, pesada", mastery: "Derribar", weight: "5 kg", cost: "10 po" },
    { name: "Pica", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d10", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos, gran alcance, pesada", mastery: "Empujar", weight: "9 kg", cost: "5 po" },
    { name: "Pico de guerra", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Perforante", dtypeEn: "Piercing", properties: "Versátil (1d10)", mastery: "Debilitar", weight: "1 kg", cost: "5 po" },
    { name: "Tridente", category: "Marcial cuerpo a cuerpo", categoryEn: "Martial Melee", damage: "1d8", dtype: "Perforante", dtypeEn: "Piercing", properties: "Arrojadizo (alcance 6/18), versátil (1d10)", mastery: "Derribar", weight: "2 kg", cost: "5 po" },
    { name: "Arco largo", category: "Marcial a distancia", categoryEn: "Martial Ranged", damage: "1d8", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos, munición (alcance 45/180; flecha), pesado", mastery: "Ralentizar", weight: "1 kg", cost: "50 po" },
    { name: "Ballesta de mano", category: "Marcial a distancia", categoryEn: "Martial Ranged", damage: "1d6", dtype: "Perforante", dtypeEn: "Piercing", properties: "Ligera, munición (alcance 9/36; virote), recarga", mastery: "Molestar", weight: "1,5 kg", cost: "75 po" },
    { name: "Ballesta pesada", category: "Marcial a distancia", categoryEn: "Martial Ranged", damage: "1d10", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos, munición (alcance 30/120; virote), pesada, recarga", mastery: "Empujar", weight: "9 kg", cost: "50 po" },
    { name: "Cerbatana", category: "Marcial a distancia", categoryEn: "Martial Ranged", damage: "1", dtype: "Perforante", dtypeEn: "Piercing", properties: "Munición (alcance 7,5/30; dardo), recarga", mastery: "Molestar", weight: "0,5 kg", cost: "10 po" },
    { name: "Mosquete", category: "Marcial a distancia", categoryEn: "Martial Ranged", damage: "1d12", dtype: "Perforante", dtypeEn: "Piercing", properties: "A dos manos, munición (alcance 12/36; bala), recarga", mastery: "Ralentizar", weight: "5 kg", cost: "500 po" },
    { name: "Pistola", category: "Marcial a distancia", categoryEn: "Martial Ranged", damage: "1d10", dtype: "Perforante", dtypeEn: "Piercing", properties: "Munición (alcance 9/27; bala), recarga", mastery: "Molestar", weight: "1,5 kg", cost: "250 po" },
  ];

  const weapons: Weapon[] = data.map((w) => {
    const slug = slugify(w.name);
    const props =
      w.properties === "—" ? [] : parseWeaponProperties(w.properties);
    return {
      id: `weapon-${slug}`,
      slug,
      name: L(w.name, WEAPON_EN[w.name] ?? w.name),
      category: L(w.category, w.categoryEn),
      damage: w.damage,
      damageType: L(w.dtype, w.dtypeEn),
      properties: props,
      weight: w.weight === "—" ? undefined : w.weight,
      cost: w.cost,
      mastery: L(w.mastery, MASTERY_EN[w.mastery] ?? w.mastery),
      source: "phb2024" as const,
    };
  });

  return z.array(WeaponSchema).parse(weapons);
}

type EquipmentDef = {
  slug: string;
  nameEs: string;
  nameEn: string;
  cost: string;
  weight: string;
  pdfHeaders: string[];
  descEs: string;
  descEn?: string;
};

const EQUIPMENT_DEFS: EquipmentDef[] = [
  {
    slug: "mochila",
    nameEs: "Mochila",
    nameEn: "Backpack",
    cost: "2 po",
    weight: "2,5 kg",
    pdfHeaders: ["MOCHILA", "MOCNHIZA"],
    descEs:
      "Una mochila soporta hasta 15 kg en un volumen de 30 l. También puede servir de alforja.",
    descEn:
      "A backpack holds up to 15 kg in a volume of 30 liters. It can also serve as a saddlebag.",
  },
  {
    slug: "cuerda-de-canamo",
    nameEs: "Cuerda de cáñamo",
    nameEn: "Hempen Rope",
    cost: "1 po",
    weight: "2,5 kg",
    pdfHeaders: ["CUERDA"],
    descEs:
      "Como acción de utilizar, puedes hacer un nudo con una cuerda si superas una prueba de Destreza (Juego de manos) con CD 10. Para romper la cuerda, se debe superar una prueba de Fuerza (Atletismo) con CD 20. Puedes atar a una criatura no voluntaria con la cuerda solo si tiene el estado de agarrada, apresada o incapacitada.",
    descEn:
      "As a Utilize action, you can tie a knot with rope if you succeed on a DC 10 Dexterity (Sleight of Hand) check. Breaking the rope requires a DC 20 Strength (Athletics) check.",
  },
  {
    slug: "antorcha",
    nameEs: "Antorcha",
    nameEn: "Torch",
    cost: "1 pc",
    weight: "0,5 kg",
    pdfHeaders: ["ANTORCHA"],
    descEs:
      "Una antorcha arde durante 1 hora y emite luz brillante en un radio de 6 m y luz tenue 6 m más allá. Cuando llevas a cabo la acción de atacar, puedes hacerlo con la antorcha como si fuera un arma cuerpo a cuerpo sencilla. Si acierta, el objetivo sufre 1 de daño de fuego.",
    descEn:
      "A torch burns for 1 hour and sheds bright light in a 6-meter radius and dim light 6 meters beyond. When you take the Attack action, you can attack with the torch as if it were a simple melee weapon. On a hit, the target takes 1 fire damage.",
  },
  {
    slug: "kit-de-sanador",
    nameEs: "Kit de sanador",
    nameEn: "Healer's Kit",
    cost: "5 po",
    weight: "1,5 kg",
    pdfHeaders: ["ÚTILES DE SANADOR"],
    descEs:
      "Los útiles de sanador tienen diez usos. Como acción de utilizar, puedes gastar uno de ellos para estabilizar a una criatura inconsciente que tenga 0 puntos de golpe sin necesidad de hacer una prueba de Sabiduría (Medicina).",
    descEn:
      "A healer's kit has ten uses. As a Utilize action, you can expend one use to stabilize an unconscious creature that has 0 hit points without needing a Wisdom (Medicine) check.",
  },
  {
    slug: "linterna",
    nameEs: "Linterna",
    nameEn: "Hooded Lantern",
    cost: "5 po",
    weight: "1 kg",
    pdfHeaders: ["LINTERNA SORDA"],
    descEs:
      "Una linterna sorda quema aceite como combustible para emitir luz brillante en un radio de 9 m y luz tenue 9 m más allá. Como acción adicional, puedes cubrir la abertura con la tapa y hacer que solo emita luz tenue en un radio de 1,5 m, o abrirla de nuevo.",
    descEn:
      "A hooded lantern burns oil as fuel to shed bright light in a 9-meter radius and dim light 9 meters beyond. As a Bonus Action, you can lower the hood so it sheds only dim light in a 1.5-meter radius, or raise it again.",
  },
  {
    slug: "raciones",
    nameEs: "Raciones",
    nameEn: "Rations",
    cost: "5 pp",
    weight: "1 kg",
    pdfHeaders: ["RACIONES"],
    descEs:
      "Las raciones se componen de alimentos propicios para viajar, como cecina, fruta deshidratada, galletas y frutos secos.",
    descEn:
      "Rations consist of travel-friendly food such as jerky, dried fruit, hardtack, and nuts.",
  },
  {
    slug: "saco-de-dormir",
    nameEs: "Saco de dormir",
    nameEn: "Bedroll",
    cost: "1 po",
    weight: "2,5 kg",
    pdfHeaders: ["PETATE"],
    descEs:
      "En un petate puede dormir una criatura Pequeña o Mediana. Mientras estés en un petate, superarás automáticamente las tiradas de salvación contra el frío extremo.",
    descEn:
      "A bedroll fits one Small or Medium creature. While in a bedroll, you automatically succeed on saving throws against extreme cold.",
  },
  {
    slug: "tienda",
    nameEs: "Tienda",
    nameEn: "Tent",
    cost: "2 po",
    weight: "6 kg",
    pdfHeaders: ["TIENDA"],
    descEs:
      "En una tienda pueden dormir hasta dos criaturas Pequeñas o Medianas.",
    descEn: "A tent sleeps up to two Small or Medium creatures.",
  },
  {
    slug: "yesca",
    nameEs: "Yesca",
    nameEn: "Tinderbox",
    cost: "5 pp",
    weight: "0,5 kg",
    pdfHeaders: ["YESQUERO"],
    descEs:
      "Un yesquero es un pequeño recipiente que contiene un yesquero, una mecha y una mecha encendida. Con él puedes encender una antorcha, lámpara, linterna o vela.",
    descEn:
      "A tinderbox is a small container holding tinder, a flint, and an ignited wick. With it you can light a torch, lamp, lantern, or candle.",
  },
  {
    slug: "pala",
    nameEs: "Pala",
    nameEn: "Shovel",
    cost: "2 po",
    weight: "2,5 kg",
    pdfHeaders: ["PALA"],
    descEs:
      "Con 1 hora de trabajo, puedes usar una pala para cavar un agujero cúbico de 1,5 m de lado en la tierra o en un material similar.",
    descEn:
      "With 1 hour of work, you can use a shovel to dig a cube of earth 1.5 meters on each side or similar material.",
  },
  {
    slug: "palanqueta",
    nameEs: "Palanqueta",
    nameEn: "Crowbar",
    cost: "2 po",
    weight: "2,5 kg",
    pdfHeaders: ["PALANQUETA"],
    descEs:
      "Una palanqueta te da ventaja en las pruebas de Fuerza en las que se pueda hacer palanca.",
    descEn:
      "A crowbar grants advantage on Strength checks where leverage can be applied.",
  },
  {
    slug: "cadenas",
    nameEs: "Cadenas",
    nameEn: "Chain",
    cost: "5 po",
    weight: "5 kg",
    pdfHeaders: ["CADENA"],
    descEs:
      "Como acción de utilizar, puedes atar con una cadena a una criatura no voluntaria a 1,5 m o menos de ti que tenga el estado de agarrada, apresada o incapacitada si superas una prueba de Fuerza (Atletismo) con CD 13.",
    descEn:
      "As a Utilize action, you can bind a non-willing creature within 1.5 meters that is grappled, restrained, or incapacitated if you succeed on a DC 13 Strength (Athletics) check.",
  },
  {
    slug: "espejo-de-acero",
    nameEs: "Espejo de acero",
    nameEn: "Steel Mirror",
    cost: "5 po",
    weight: "0,5 kg",
    pdfHeaders: ["ESPEJO"],
    descEs:
      "Un espejito de acero portátil resulta útil para arreglarse, pero también para mirar por las esquinas y reflejar la luz a modo de señal.",
    descEn:
      "A steel hand mirror is useful for grooming and for peering around corners or reflecting light as a signal.",
  },
  {
    slug: "frasco",
    nameEs: "Frasco",
    nameEn: "Flask",
    cost: "2 pp",
    weight: "0,5 kg",
    pdfHeaders: ["FRASCO"],
    descEs: "En un frasco caben hasta 0,5 l de líquido.",
    descEn: "A flask holds up to 0.5 liters of liquid.",
  },
  {
    slug: "aceite",
    nameEs: "Aceite",
    nameEn: "Oil",
    cost: "1 pp",
    weight: "0,5 kg",
    pdfHeaders: ["ACEITE"],
    descEs:
      "Puedes empapar de aceite a una criatura, un objeto o un espacio o utilizarlo como combustible. El aceite sirve de combustible para lámparas y linternas.",
    descEn:
      "You can douse a creature, object, or space with oil or use it as fuel. Oil fuels lamps and lanterns.",
  },
  {
    slug: "pergamino",
    nameEs: "Pergamino",
    nameEn: "Parchment",
    cost: "1 pp",
    weight: "250 g",
    pdfHeaders: ["PERGAMINO"],
    descEs: "En una hoja de pergamino caben unas 250 palabras escritas a mano.",
    descEn: "One sheet of parchment holds about 250 handwritten words.",
  },
  {
    slug: "tinta",
    nameEs: "Tinta",
    nameEn: "Ink",
    cost: "10 po",
    weight: "0,5 kg",
    pdfHeaders: ["TINTA"],
    descEs:
      "La tinta viene en un frasco de 30 ml que basta para escribir unas 500 páginas.",
    descEn:
      "Ink comes in a 30 ml bottle sufficient to write about 500 pages.",
  },
  {
    slug: "pluma",
    nameEs: "Pluma",
    nameEn: "Ink Pen",
    cost: "2 pc",
    weight: "—",
    pdfHeaders: ["PLUMA"],
    descEs: "Una pluma sirve para escribir o dibujar con tinta.",
    descEn: "An ink pen is used to write or draw with ink.",
  },
  {
    slug: "odres",
    nameEs: "Odres",
    nameEn: "Waterskin",
    cost: "2 pp",
    weight: "0,5 kg",
    pdfHeaders: [],
    descEs: "En un odre caben hasta 4 l de líquido.",
    descEn: "A waterskin holds up to 4 liters of liquid.",
  },
  {
    slug: "cantimplora",
    nameEs: "Cantimplora",
    nameEn: "Waterskin",
    cost: "2 pp",
    weight: "0,5 kg (llena)",
    pdfHeaders: ["CANTIMPLORA"],
    descEs:
      "En una cantimplora caben hasta 2 l de líquido. Si no bebes suficiente agua, te arriesgas a sufrir deshidratación.",
    descEn:
      "A waterskin holds up to 2 liters of liquid. If you do not drink enough water, you risk dehydration.",
  },
];

function parseEquipment(): EquipmentItem[] {
  const items: EquipmentItem[] = [];
  for (const def of EQUIPMENT_DEFS) {
    items.push({
      id: `eq-${def.slug}`,
      slug: def.slug,
      name: L(def.nameEs, def.nameEn),
      category: L("Equipo de aventurero", "Adventuring Gear"),
      cost: def.cost,
      weight: def.weight === "—" ? undefined : def.weight,
      description: L(def.descEs, def.descEn ?? ""),
      source: "phb2024",
    });
  }
  return z.array(EquipmentItemSchema).parse(items);
}

const FEAT_NAME_EN: Record<string, string> = {
  "afortunado": "Lucky",
  "alerta": "Alert",
  "atacante-salvaje": "Savage Attacker",
  "duro": "Durable",
  "fabricante": "Crafter",
  "habilidoso": "Skilled",
  "iniciado-en-la-magia": "Magic Initiate",
  "maton-de-taberna": "Tavern Brawler",
  "musico": "Musician",
  "sanador": "Healer",
  "combate-con-armas-a-dos-manos": "Great Weapon Fighting",
  "combate-con-armas-arrojadizas": "Thrown Weapon Fighting",
  "combate-con-dos-armas": "Two-Weapon Fighting",
  "combate-sin-armas": "Unarmed Fighting",
  "defensa": "Defense",
  "duelo": "Dueling",
  "intercepcion": "Interception",
  "lucha-a-ciegas": "Blind Fighting",
  "proteccion": "Protection",
  "tiro-con-arco": "Archery",
  "don-de-la-fortaleza": "Boon of Fortitude",
  "don-de-la-habilidad": "Boon of Skill",
  "don-de-la-pericia-en-combate": "Boon of Combat Prowess",
  "don-de-la-recuperacion": "Boon of Recovery",
  "don-de-la-resistencia-a-energias": "Boon of Energy Resistance",
  "don-de-la-velocidad": "Boon of Speed",
  "don-de-la-vision-verdadera": "Boon of True Sight",
  "don-del-ataque-imparable": "Boon of Irresistible Offense",
  "don-del-destino": "Boon of Fate",
  "don-del-espiritu-de-la-noche": "Boon of Night Spirit",
  "don-del-viaje-dimensional": "Boon of Dimensional Travel",
  "acechador": "Stalker",
  "actor": "Actor",
  "apresador": "Grappler",
  "atacante-a-la-carga": "Charger",
  "atleta": "Athlete",
  "azote-de-magos": "Mage Slayer",
  "centinela": "Sentinel",
  "chef": "Chef",
  "combatiente-con-dos-armas": "Dual Wielder",
  "combatiente-montado": "Mounted Combatant",
  "duelista-defensivo": "Defensive Duelist",
  "entrenamiento-con-armas-marciales": "Martial Weapon Training",
  "envenenador": "Poisoner",
  "experto-en-ballestas": "Crossbow Expert",
  "experto-en-habilidades": "Skill Expert",
  "influencia-feérica": "Fey-Touched",
  "influencia-sombria": "Shadow-Touched",
  "lanzador-en-combate": "War Caster",
  "lanzador-preciso": "Spell Sniper",
  "lanzador-ritual": "Ritual Caster",
  "lider-inspirador": "Inspiring Leader",
  "ligeramente-acorazado": "Lightly Armored",
  "maestro-de-armas": "Weapon Master",
  "maestro-en-armaduras-medias": "Medium Armor Master",
  "maestro-en-armaduras-pesadas": "Heavy Armor Master",
  "maestro-en-armas-de-asta": "Polearm Master",
  "maestro-en-armas-pesadas": "Heavy Weapon Master",
  "maestro-en-escudos": "Shield Master",
  "mejora-de-caracteristica": "Ability Score Improvement",
  "mente-aguda": "Keen Mind",
  "moderadamente-acorazado": "Moderately Armored",
  "muy-acorazado": "Heavily Armored",
  "observador": "Observant",
  "perforador": "Piercer",
  "rebanador": "Slasher",
  "resiliente": "Resilient",
  "resistente": "Tough",
  "telepático": "Telepathic",
  "telequinético": "Telekinetic",
  "tirador-de-primera": "Sharpshooter",
  "triturador": "Crusher",
  "veloz": "Mobile",
  "versado-en-un-elemento": "Elemental Adept",
};

function applyFeatEnglish(feats: Feat[]): Feat[] {
  for (const f of feats) {
    if (FEAT_NAME_EN[f.slug]) {
      f.name.en = FEAT_NAME_EN[f.slug];
    }
  }
  return feats;
}

async function main() {
  console.log("Parsing feats (pages 202–216)…");
  const featText = await loadPages(202, 216);
  const feats = applyFeatEnglish(parseFeats(featText));
  await writeJson(path.join(CONTENT, "feats.json"), feats);
  console.log(`  → ${feats.length} feats`);

  console.log("Parsing classes…");
  const classes = await parseClasses();
  await fs.rm(path.join(CONTENT, "classes"), { recursive: true, force: true });
  await fs.mkdir(path.join(CONTENT, "classes"), { recursive: true });
  for (const c of classes) {
    await writeJson(path.join(CONTENT, "classes", `${c.slug}.json`), c);
  }
  console.log(`  → ${classes.length} classes`);

  console.log("Parsing weapons…");
  const weapons = parseWeapons();
  await writeJson(path.join(CONTENT, "weapons.json"), weapons);
  console.log(`  → ${weapons.length} weapons`);

  console.log("Parsing equipment…");
  const equipment = parseEquipment();
  await writeJson(path.join(CONTENT, "equipment.json"), equipment);
  console.log(`  → ${equipment.length} equipment`);

  console.log("\nDone. Run: npm run content:validate");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
