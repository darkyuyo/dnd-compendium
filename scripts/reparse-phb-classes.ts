/**
 * Re-parse PHB 2024 (ES) classes and subclasses (chapter 3) from the
 * `pdftotext -layout` dump into content/classes/*.json and
 * content/subclasses/*.json.
 *
 * - Core traits (primary ability, saves, proficiencies, equipment) are
 *   transcribed by hand in CORE below: the OCR of those tables is unreliable.
 * - Class description = intro text before "Convertirse en <clase>".
 * - Class features = "NIVEL N: NOMBRE" sections up to "SUBCLASES DE <CLASE>".
 * - Subclass features are grouped by level runs (a new subclass starts when
 *   the feature level goes down) and named by the last heading that matches
 *   a known subclass name before the group.
 *
 * Usage: npx tsx scripts/reparse-phb-classes.ts
 */
import { promises as fs } from "fs";
import path from "path";
import {
  ClassSchema,
  SubclassSchema,
  type Class,
  type LocalizedString,
  type Subclass,
} from "../src/lib/types";
import {
  deaccent,
  isNoiseLine,
  joinLines,
  loadLayoutLines,
  sentenceCase,
  slugify,
  upperRatio,
  type Line,
} from "./lib/phb-layout";

const CONTENT = path.join(process.cwd(), "content");
const FIRST_PAGE = 51;
const LAST_PAGE = 178;

const L = (es: string, en = ""): LocalizedString => ({ es, en });

type Core = {
  heading: string;
  primaryAbility: LocalizedString;
  hitDie: string;
  savingThrows: LocalizedString;
  skills: LocalizedString;
  weapons: LocalizedString;
  tools?: LocalizedString;
  armor: LocalizedString;
  startingEquipment: LocalizedString;
};

/** Transcribed from the "Atributos básicos de …" tables (checked against the page images). */
const CORE: Record<string, Core> = {
  barbaro: {
    heading: "BARBARO",
    primaryAbility: L("Fuerza", "Strength"),
    hitDie: "d12",
    savingThrows: L("Fuerza y Constitución", "Strength and Constitution"),
    skills: L(
      "Elige dos: Atletismo, Intimidación, Naturaleza, Percepción, Supervivencia o Trato con animales",
      "Choose 2: Animal Handling, Athletics, Intimidation, Nature, Perception, or Survival",
    ),
    weapons: L("Armas sencillas y marciales", "Simple and Martial weapons"),
    armor: L("Armaduras ligeras y medias y escudos", "Light and Medium armor and Shields"),
    startingEquipment: L(
      "Elige A o B: (A) hacha a dos manos, 4 hachas de mano, paquete de explorador y 15 po, o (B) 75 po",
      "Choose A or B: (A) Greataxe, 4 Handaxes, Explorer's Pack, and 15 GP; or (B) 75 GP",
    ),
  },
  bardo: {
    heading: "BARDO",
    primaryAbility: L("Carisma", "Charisma"),
    hitDie: "d8",
    savingThrows: L("Destreza y Carisma", "Dexterity and Charisma"),
    skills: L("Elige tres cualesquiera (consulta el capítulo 1)", "Choose any 3 skills (see chapter 1)"),
    weapons: L("Armas sencillas", "Simple weapons"),
    tools: L(
      "Elige tres instrumentos musicales (consulta el capítulo 6)",
      "Choose 3 Musical Instruments (see chapter 6)",
    ),
    armor: L("Armaduras ligeras", "Light armor"),
    startingEquipment: L(
      "Elige A o B: (A) armadura de cuero, 2 dagas, instrumento musical de tu elección, paquete de artista y 19 po, o (B) 90 po",
      "Choose A or B: (A) Leather Armor, 2 Daggers, Musical Instrument of your choice, Entertainer's Pack, and 19 GP; or (B) 90 GP",
    ),
  },
  brujo: {
    heading: "BRUJO",
    primaryAbility: L("Carisma", "Charisma"),
    hitDie: "d8",
    savingThrows: L("Sabiduría y Carisma", "Wisdom and Charisma"),
    skills: L(
      "Elige dos: Conocimiento arcano, Engaño, Historia, Intimidación, Investigación, Naturaleza o Religión",
      "Choose 2: Arcana, Deception, History, Intimidation, Investigation, Nature, or Religion",
    ),
    weapons: L("Armas sencillas", "Simple weapons"),
    armor: L("Armaduras ligeras", "Light armor"),
    startingEquipment: L(
      "Elige A o B: (A) armadura de cuero, hoz, 2 dagas, canalizador arcano (orbe), libro (de conocimiento oculto), paquete de erudito y 15 po, o (B) 100 po",
      "Choose A or B: (A) Leather Armor, Sickle, 2 Daggers, Arcane Focus (orb), Book (occult lore), Scholar's Pack, and 15 GP; or (B) 100 GP",
    ),
  },
  clerigo: {
    heading: "CLERIGO",
    primaryAbility: L("Sabiduría", "Wisdom"),
    hitDie: "d8",
    savingThrows: L("Sabiduría y Carisma", "Wisdom and Charisma"),
    skills: L(
      "Elige dos: Historia, Medicina, Perspicacia, Persuasión o Religión",
      "Choose 2: History, Insight, Medicine, Persuasion, or Religion",
    ),
    weapons: L("Armas sencillas", "Simple weapons"),
    armor: L("Armaduras ligeras y medias y escudos", "Light and Medium armor and Shields"),
    startingEquipment: L(
      "Elige A o B: (A) camisa de malla, escudo, maza, paquete de sacerdote, símbolo sagrado y 7 po, o (B) 110 po",
      "Choose A or B: (A) Chain Shirt, Shield, Mace, Holy Symbol, Priest's Pack, and 7 GP; or (B) 110 GP",
    ),
  },
  druida: {
    heading: "DRUIDA",
    primaryAbility: L("Sabiduría", "Wisdom"),
    hitDie: "d8",
    savingThrows: L("Inteligencia y Sabiduría", "Intelligence and Wisdom"),
    skills: L(
      "Elige dos: Conocimiento arcano, Medicina, Naturaleza, Percepción, Perspicacia, Religión, Supervivencia o Trato con animales",
      "Choose 2: Arcana, Animal Handling, Insight, Medicine, Nature, Perception, Religion, or Survival",
    ),
    weapons: L("Armas sencillas", "Simple weapons"),
    tools: L("Útiles de herborista", "Herbalism Kit"),
    armor: L("Armaduras ligeras y escudos", "Light armor and Shields"),
    startingEquipment: L(
      "Elige A o B: (A) armadura de cuero, escudo, hoz, canalizador druídico (bastón), paquete de explorador, útiles de herborista y 9 po, o (B) 50 po",
      "Choose A or B: (A) Leather Armor, Shield, Sickle, Druidic Focus (Quarterstaff), Explorer's Pack, Herbalism Kit, and 9 GP; or (B) 50 GP",
    ),
  },
  explorador: {
    heading: "EXPLORADOR",
    primaryAbility: L("Destreza y Sabiduría", "Dexterity and Wisdom"),
    hitDie: "d10",
    savingThrows: L("Fuerza y Destreza", "Strength and Dexterity"),
    skills: L(
      "Elige tres: Atletismo, Investigación, Naturaleza, Percepción, Perspicacia, Sigilo, Supervivencia o Trato con animales",
      "Choose 3: Animal Handling, Athletics, Insight, Investigation, Nature, Perception, Stealth, or Survival",
    ),
    weapons: L("Armas sencillas y marciales", "Simple and Martial weapons"),
    armor: L("Armaduras ligeras y medias y escudos", "Light and Medium armor and Shields"),
    startingEquipment: L(
      "Elige A o B: (A) armadura de cuero tachonado, cimitarra, espada corta, arco largo, 20 flechas, aljaba, canalizador druídico (rama de muérdago), paquete de explorador y 7 po, o (B) 150 po",
      "Choose A or B: (A) Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Druidic Focus (sprig of mistletoe), Explorer's Pack, and 7 GP; or (B) 150 GP",
    ),
  },
  guerrero: {
    heading: "GUERRERO",
    primaryAbility: L("Fuerza o Destreza", "Strength or Dexterity"),
    hitDie: "d10",
    savingThrows: L("Fuerza y Constitución", "Strength and Constitution"),
    skills: L(
      "Elige dos: Acrobacias, Atletismo, Historia, Intimidación, Percepción, Perspicacia, Persuasión, Supervivencia o Trato con animales",
      "Choose 2: Acrobatics, Animal Handling, Athletics, History, Insight, Intimidation, Persuasion, Perception, or Survival",
    ),
    weapons: L("Armas sencillas y marciales", "Simple and Martial weapons"),
    armor: L("Armaduras ligeras, medias y pesadas y escudos", "Light, Medium, and Heavy armor and Shields"),
    startingEquipment: L(
      "Elige A, B o C: (A) cota de malla, espadón, mangual, 3 jabalinas, paquete de explorador de mazmorras y 4 po; (B) armadura de cuero tachonado, cimitarra, espada corta, arco largo, 20 flechas, aljaba, paquete de explorador de mazmorras y 1 po, o (C) 155 po",
      "Choose A, B, or C: (A) Chain Mail, Greatsword, Flail, 8 Javelins, Dungeoneer's Pack, and 4 GP; (B) Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Dungeoneer's Pack, and 11 GP; or (C) 155 GP",
    ),
  },
  hechicero: {
    heading: "HECHICERO",
    primaryAbility: L("Carisma", "Charisma"),
    hitDie: "d6",
    savingThrows: L("Constitución y Carisma", "Constitution and Charisma"),
    skills: L(
      "Elige dos: Conocimiento arcano, Engaño, Intimidación, Perspicacia, Persuasión o Religión",
      "Choose 2: Arcana, Deception, Insight, Intimidation, Persuasion, or Religion",
    ),
    weapons: L("Armas sencillas", "Simple weapons"),
    armor: L("Ninguna", "None"),
    startingEquipment: L(
      "Elige A o B: (A) lanza, 2 dagas, canalizador arcano (cristal), paquete de explorador de mazmorras y 28 po, o (B) 50 po",
      "Choose A or B: (A) Spear, 2 Daggers, Arcane Focus (crystal), Dungeoneer's Pack, and 28 GP; or (B) 50 GP",
    ),
  },
  mago: {
    heading: "MAGO",
    primaryAbility: L("Inteligencia", "Intelligence"),
    hitDie: "d6",
    savingThrows: L("Inteligencia y Sabiduría", "Intelligence and Wisdom"),
    skills: L(
      "Elige dos: Conocimiento arcano, Historia, Investigación, Medicina, Naturaleza, Perspicacia o Religión",
      "Choose 2: Arcana, History, Insight, Investigation, Medicine, Nature, or Religion",
    ),
    weapons: L("Armas sencillas", "Simple weapons"),
    armor: L("Ninguna", "None"),
    startingEquipment: L(
      "Elige A o B: (A) 2 dagas, canalizador arcano (bastón), libro de conjuros, paquete de erudito, túnica y 5 po, o (B) 55 po",
      "Choose A or B: (A) 2 Daggers, Arcane Focus (Quarterstaff), Robe, Spellbook, Scholar's Pack, and 5 GP; or (B) 55 GP",
    ),
  },
  monje: {
    heading: "MONJE",
    primaryAbility: L("Destreza y Sabiduría", "Dexterity and Wisdom"),
    hitDie: "d8",
    savingThrows: L("Fuerza y Destreza", "Strength and Dexterity"),
    skills: L(
      "Elige dos: Acrobacias, Atletismo, Historia, Perspicacia, Religión o Sigilo",
      "Choose 2: Acrobatics, Athletics, History, Insight, Religion, or Stealth",
    ),
    weapons: L(
      "Armas sencillas, además de marciales que tengan la propiedad “ligera”",
      "Simple weapons and Martial weapons that have the Light property",
    ),
    tools: L(
      "Elige un tipo de herramientas de artesano o instrumento musical (consulta el capítulo 6)",
      "Choose one type of Artisan's Tools or Musical Instrument (see chapter 6)",
    ),
    armor: L("Ninguna", "None"),
    startingEquipment: L(
      "Elige A o B: (A) lanza, 5 dagas, herramientas de artesano o instrumento musical que has elegido para la competencia con herramientas, paquete de explorador y 11 po, o (B) 50 po",
      "Choose A or B: (A) Spear, 5 Daggers, Artisan's Tools or Musical Instrument chosen for the tool proficiency above, Explorer's Pack, and 11 GP; or (B) 50 GP",
    ),
  },
  paladin: {
    heading: "PALADIN",
    primaryAbility: L("Fuerza y Carisma", "Strength and Charisma"),
    hitDie: "d10",
    savingThrows: L("Sabiduría y Carisma", "Wisdom and Charisma"),
    skills: L(
      "Elige dos: Atletismo, Intimidación, Medicina, Perspicacia, Persuasión o Religión",
      "Choose 2: Athletics, Insight, Intimidation, Medicine, Persuasion, or Religion",
    ),
    weapons: L("Armas sencillas y marciales", "Simple and Martial weapons"),
    armor: L("Armaduras ligeras, medias y pesadas y escudos", "Light, Medium, and Heavy armor and Shields"),
    startingEquipment: L(
      "Elige A o B: (A) cota de malla, escudo, espada larga, 6 jabalinas, símbolo sagrado, paquete de sacerdote y 9 po, o (B) 150 po",
      "Choose A or B: (A) Chain Mail, Shield, Longsword, 6 Javelins, Holy Symbol, Priest's Pack, and 9 GP; or (B) 150 GP",
    ),
  },
  picaro: {
    heading: "PICARO",
    primaryAbility: L("Destreza", "Dexterity"),
    hitDie: "d8",
    savingThrows: L("Destreza e Inteligencia", "Dexterity and Intelligence"),
    skills: L(
      "Elige cuatro: Acrobacias, Atletismo, Engaño, Intimidación, Investigación, Juego de manos, Percepción, Perspicacia, Persuasión o Sigilo",
      "Choose 4: Acrobatics, Athletics, Deception, Insight, Intimidation, Investigation, Perception, Persuasion, Sleight of Hand, or Stealth",
    ),
    weapons: L(
      "Armas sencillas, además de marciales que tengan las propiedades “ligera” o “sutil”",
      "Simple weapons and Martial weapons that have the Finesse or Light property",
    ),
    tools: L("Herramientas de ladrón", "Thieves' Tools"),
    armor: L("Armaduras ligeras", "Light armor"),
    startingEquipment: L(
      "Elige A o B: (A) armadura de cuero, 2 dagas, espada corta, arco corto, 20 flechas, aljaba, herramientas de ladrón, paquete de ladrón y 8 po, o (B) 100 po",
      "Choose A or B: (A) Leather Armor, 2 Daggers, Shortsword, Shortbow, 20 Arrows, Quiver, Thieves' Tools, Burglar's Pack, and 8 GP; or (B) 100 GP",
    ),
  },
};

/** Proper nouns kept capitalised when sentence-casing headings. */
const PROPER = [
  "Árbol del Mundo", "Yggdrasil", "Feywild", "Parajes Feéricos", "Planos Exteriores",
  "Páramo Sombrío", "Mejora de característica", "Don épico",
];

const norm = (s: string) =>
  deaccent(s).toUpperCase().replace(/[^A-Z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const HEADING_RE = /^N[a-zA-Z1]{2,5}L ?([0-9lIO]{1,2})\s*:\s*(.+)$/;

function parseHeading(text: string): { level: number; name: string } | null {
  const m = text.match(HEADING_RE);
  if (!m) return null;
  const shortTitle = /^[A-ZÁÉÍÓÚÑ][\p{L} ]{2,25}$/u.test(m[2].trim());
  if (upperRatio(m[2]) < 0.6 && !shortTitle) return null;
  const level = Number(m[1].replace(/[lI]/g, "1").replace(/O/g, "0"));
  if (!(level >= 1 && level <= 20)) return null;
  return { level, name: m[2].replace(/\s+\|.*$/, "").trim() };
}

/** Table rows / headers of the class tables that leak into the text. */
function isTableLine(t: string): boolean {
  if (/^\S{1,3}\s+\+\d\b/.test(t)) return true; // "1 +2 Furia, …"
  if (/(^|\s)\+\d\s+[A-ZÁÉÍÓÚ]/.test(t)) return true; // "+5 Mejora de característica 3"
  if (/^(Bonificador por|Nivel competencia|Nivel Bonificador|Rasgos de clase\b|—Espacios de conjuro|Espacios de conjuro por cada)/.test(t)) return true;
  const tokens = t.split(/\s+/);
  // Short grid fragments: "6 16", "A O", "5 2)"
  if (tokens.length <= 3 && !/\p{Ll}{2,}/u.test(t) && !/[.,;:]$/.test(t)) return true;
  const numeric = tokens.filter((x) => /^[+—–-]?\d+[)º]?$|^—$/.test(x)).length;
  if (tokens.length >= 3 && numeric / tokens.length >= 0.6) return true;
  // Garbled spell-slot grids: few real words among many short tokens
  const words = tokens.filter(
    (x) =>
      (/^[“"(¿¡]?(\p{L}{3,}|de|la|el|en|un|se|su|lo|al|le|es|tu|si|ya|no|ni|os|te|me|mi)[”"),.;:!?]*$/iu.test(x) &&
        /[aeiouáéíóú]/i.test(x)) ||
      /^\(?\d+d\d+\)?[.,;]?$/.test(x) ||
      /^[yoe]$/.test(x),
  ).length;
  return tokens.length >= 4 && words / tokens.length < 0.45;
}

/** OCR typos in feature names, checked against the book. */
const NAME_FIXES: Record<string, string> = {
  "Druípico": "Druídico",
  "Resistenciaa conjuros": "Resistencia a conjuros",
  "Labrón de conjuros": "Ladrón de conjuros",
};

/** Lines where two OCR text boxes overlap ("dPeuetdueizsntaecrcizoerd…"). */
function isGarbled(t: string): boolean {
  return /[\p{L}$]{24,}/u.test(t);
}

function realWordRatio(p: string): number {
  const tokens = p.split(/\s+/).filter(Boolean);
  const words = tokens.filter(
    (x) =>
      /^[“"(¿¡]?(\p{L}{3,}|de|la|el|en|un|se|su|lo|al|le|es|tu|si|ya|no|ni|os|te|me|mi|a|o|y)[”"),.;:!?]*$/iu.test(x) &&
      /[aeiouáéíóúy]/i.test(x),
  ).length;
  return tokens.length ? words / tokens.length : 0;
}

/** Drop short paragraphs that are leftovers of tables ("Conjuros nivel de conjuro— preparados www n 24"). */
function dropJunkParagraphs(text: string): string {
  return text
    .split("\n\n")
    .filter((p) => p.length >= 150 || realWordRatio(p) >= 0.6)
    .filter((p) => {
      if (/^N\. de Daño/.test(p)) return false;
      // Table row crumbs such as "Ataque furtivo Maestría con armas, Pericia 1d6 ro 2d6"
      if (p.length < 80 && /\d+d\d+$/.test(p)) return false;
      if (p.length >= 40) return true;
      if (/ubclase|nivel de conjuro—/i.test(p)) return false;
      if ((p.match(/\p{L}/gu) ?? []).length < 4) return false;
      // Option names look like "Armadura de sombras"; crumbs like "?E] obcargados…" don't.
      return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(p);
    })
    .join("\n\n");
}

function featureText(lines: Line[]): string {
  const body = lines.filter(
    (l, i) => !isNoiseLine(l.text, lines[i + 1]?.text) && !isTableLine(l.text) && !isGarbled(l.text),
  );
  return dropJunkParagraphs(joinLines(body));
}

type Feature = { level: number; name: LocalizedString; description: LocalizedString };

/** Split a range of lines at "NIVEL N: …" headings. */
function collectFeatures(lines: Line[], from: number, to: number) {
  const heads: { idx: number; level: number; name: string }[] = [];
  for (let i = from; i < to; i++) {
    const ln = lines[i];
    const overflow = ln.overflow && upperRatio(ln.overflow) > 0.8 ? ln.overflow : "";
    // The heading may share its row with a margin caption ("SUBCLASE DEL   NIVEL 3: …")
    const direct = parseHeading(ln.text + overflow);
    const h = direct ?? ln.text.split(/\s{2,}/).slice(1).map(parseHeading).find(Boolean) ?? null;
    if (!h) continue;
    // Drop trailing OCR crumbs: "EVASIÓN DIRIGIDA a", "ARMONÍA CON LOS ELEMENTOS 1|"
    h.name = h.name.replace(/(\s+(?![A-ZÁÉÍÓÚÑ]{2,})\S{1,2})+$/u, "").trim();
    // Heading wrapped onto the next line ("NIVEL 3: CONJUROS DEL" / "JURAMENTO DE ENTREGA")
    const next = lines[i + 1]?.text ?? "";
    const shortCaps =
      upperRatio(next) > 0.8 &&
      !/\d/.test(next) &&
      !/UBCLASE/.test(next) &&
      Math.abs((lines[i + 1]?.indent ?? 0) - ln.indent) <= 3 &&
      /^[A-ZÁÉÍÓÚÑ ]+$/.test(next) &&
      next.split(/\s+/).length <= 2;
    if (
      direct &&
      (/\b(DEL?|LA|LOS|LAS|Y|EN|CON)$/.test(h.name) || shortCaps) &&
      upperRatio(next) > 0.8 &&
      !parseHeading(next)
    ) {
      h.name += " " + next;
      lines[i + 1] = { ...lines[i + 1], text: "" };
    }
    heads.push({ idx: i, ...h });
  }
  return heads.map((h, k) => ({
    ...h,
    end: k + 1 < heads.length ? heads[k + 1].idx : to,
  }));
}

function featureName(raw: string): string {
  const name = sentenceCase(raw, PROPER);
  return NAME_FIXES[name] ?? name;
}

/** "OPCIONES DE …" blocks belong to the feature that grants the options. */
const OPTION_TARGETS: Array<[RegExp, string]> = [
  [/^OPCIONES DE INVOCACION/, "Invocaciones sobrenaturales"],
  [/^OPCIONES DE METAMAGIA/, "Metamagia"],
  [/^OPCIONES DE MANIOBRAS/, "Supremacía en combate"],
];

/** Text of an options list: keeps the option names (short caps lines) as titles. */
function optionText(input: Line[]): string {
  // OCR lost the small caps of one option name.
  const lines = input.map((l) =>
    l.text.trim() === "Hoja DEVORADORA" ? { ...l, text: "HOJA DEVORADORA" } : l,
  );
  const keep = lines.filter((l, i) => {
    const t = l.text.trim();
    const isName = upperRatio(t) > 0.8 && !/\d/.test(t) && t.split(/\s+/).length <= 6;
    return isName || (!isNoiseLine(t, lines[i + 1]?.text) && !isTableLine(t));
  });
  const paras = joinLines(keep)
    .split("\n\n")
    .map((p) => (upperRatio(p) > 0.8 ? sentenceCase(p) : p));
  // Wrapped options heading ("OPCIONES DE INVOCACIÓN" / "SOBRENATURAL")
  if (paras[0] && /^\p{L}+$/u.test(paras[0])) paras.shift();
  return dropJunkParagraphs(
    paras.filter((p) => !/^(Subclase de|Maestro del combate)$/i.test(p)).join("\n\n"),
  );
}

function buildFeatures(
  lines: Line[],
  feats: ReturnType<typeof collectFeatures>,
  oldFeatures: Feature[],
): Feature[] {
  const extras: Array<{ target: string; text: string }> = [];
  for (const f of feats) {
    for (let i = f.idx + 1; i < f.end; i++) {
      const t = norm(lines[i].text);
      if (/^LISTA DE CONJUROS DE/.test(t)) {
        f.end = i;
        break;
      }
      const opt = OPTION_TARGETS.find(([re]) => re.test(t));
      if (opt) {
        let stop = f.end;
        for (let j = i + 1; j < f.end; j++) {
          if (/^LISTA DE CONJUROS DE/.test(norm(lines[j].text))) {
            stop = j;
            break;
          }
        }
        extras.push({ target: opt[1], text: optionText(lines.slice(i + 1, stop)) });
        f.end = i;
        break;
      }
    }
  }
  const out: Feature[] = feats.map((f) => {
    const name = featureName(f.name);
    return {
      level: f.level,
      name: L(name, oldFeatures.find((o) => slugify(o.name.es) === slugify(name))?.name.en ?? ""),
      description: L(featureText(lines.slice(f.idx + 1, f.end))),
    };
  });
  for (const ex of extras) {
    const target = out.find((f) => f.name.es === ex.target);
    if (!target) {
      console.warn(`  ! no feature "${ex.target}" for options block`);
      continue;
    }
    target.description.es += "\n\n" + ex.text;
  }
  return out;
}

/**
 * The "Rasgos de <clase>" tables span the full page width, so the column
 * split leaves table rows at the top of both columns. Blank them: from the
 * table title (and from the top of the other column on that page) until the
 * prose resumes — a long line or a "NIVEL N:" heading.
 */
function blankClassTables(lines: Line[]) {
  const titleRe = new RegExp(
    `^RASGOS DE (${Object.values(CORE).map((c) => c.heading).join("|")})$`,
  );
  const isTableish = (t: string) =>
    !parseHeading(t) && (t.length < 45 || /^\S{1,3}\s+[+\d]/.test(t) || isTableLine(t));
  for (let i = 0; i < lines.length; i++) {
    if (!titleRe.test(norm(lines[i].text))) continue;
    const { page, col } = lines[i];
    const blankFrom = (start: number) => {
      for (let j = start; j < lines.length && lines[j].page === page && lines[j].col === lines[start].col; j++) {
        if (!isTableish(lines[j].text)) break;
        lines[j] = { ...lines[j], text: "" };
      }
    };
    blankFrom(i + 1);
    const other = lines.findIndex((l) => l.page === page && l.col !== col && l.text.trim());
    if (other >= 0) blankFrom(other);
  }
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await fs.readFile(file, "utf-8")) as T;
}

async function writeJson(file: string, data: unknown) {
  await fs.writeFile(file, JSON.stringify(data, null, 2) + "\n", "utf-8");
}

async function main() {
  const lines = await loadLayoutLines(FIRST_PAGE, LAST_PAGE);
  const findIdx = (re: RegExp, from = 0, useFullRow = false) => {
    for (let i = from; i < lines.length; i++) {
      if (re.test(norm(lines[i].text))) return i;
      if (useFullRow && re.test(norm(lines[i].full ?? ""))) return i;
    }
    return -1;
  };

  blankClassTables(lines);

  const classFiles = await fs.readdir(path.join(CONTENT, "classes"));
  const subFiles = await fs.readdir(path.join(CONTENT, "subclasses"));
  const subclasses: Subclass[] = await Promise.all(
    subFiles.map((f) => readJson<Subclass>(path.join(CONTENT, "subclasses", f))),
  );

  // Class blocks in book order
  const order = Object.keys(CORE)
    .map((slug) => ({ slug, start: findIdx(new RegExp(`ATRIBUTOS BASICOS DE ${CORE[slug].heading}$`)) }))
    .sort((a, b) => a.start - b.start);

  for (let c = 0; c < order.length; c++) {
    const { slug, start } = order[c];
    const core = CORE[slug];
    const end = c + 1 < order.length ? order[c + 1].start : lines.length;
    const file = path.join(CONTENT, "classes", `${slug}.json`);
    if (!classFiles.includes(`${slug}.json`)) throw new Error(`Missing ${file}`);
    const old = await readJson<Class>(file);

    // ── Description: from the drop-cap line to "CONVERTIRSE EN …"
    const becomeIdx = findIdx(new RegExp(`CONVERTIRSE EN ${core.heading}`), start);
    let introStart = start + 1;
    while (introStart < becomeIdx && !/^(L )?[A-ZÁÉÍÓÚÑ]{2,}[ ,]/.test(lines[introStart].text.replace(/^[|'\s]+/, "")) ) introStart++;
    // The intro heading (all caps) may span several lines after the table
    const introLines = lines.slice(introStart, becomeIdx).filter((l) => !isNoiseLine(l.text) || /^(L )?[A-ZÁÉÍÓÚÑ]{2}/.test(l.text));
    const capsIdx = introLines.findIndex((l) => upperRatio(l.text) > 0.8 && l.text.length > 15);
    const intro = introLines.slice(capsIdx >= 0 ? capsIdx : 0);
    let first = intro[0]?.text ?? "";
    let rest = intro.slice(1);
    // Drop cap "L": either "L OS BÁRBAROS…" or "OS BARDOS…" + next line "L la música…"
    first = first.replace(/^L\s+/, "L");
    if (!/^L/.test(first)) {
      first = "L" + first;
      if (rest[0]) rest = [{ ...rest[0], text: rest[0].text.replace(/^L\s+/, "") }, ...rest.slice(1)];
    }
    // Lead-in sentence in caps may continue on following caps lines
    while (rest[0] && upperRatio(rest[0].text) > 0.8) {
      first += " " + rest[0].text;
      rest = rest.slice(1);
    }
    first = sentenceCase(first);
    const description = joinLines([
      { ...intro[0], text: first, indent: 0, base: 0 },
      ...rest.filter((l, i) => !isNoiseLine(l.text, rest[i + 1]?.text) && !isTableLine(l.text)),
    ]);

    // ── Class features
    const subStart = (() => {
      const i = findIdx(new RegExp(`SUBCLASES DE ${core.heading}`), becomeIdx, true);
      return i > 0 && i < end ? i : end;
    })();
    const classFeats = collectFeatures(lines, becomeIdx, subStart);
    const features = buildFeatures(lines, classFeats, old.features);

    const updated: Class = ClassSchema.parse({
      ...old,
      hitDie: core.hitDie,
      primaryAbility: core.primaryAbility,
      savingThrows: core.savingThrows,
      armor: core.armor,
      weapons: core.weapons,
      skills: core.skills,
      tools: core.tools,
      startingEquipment: core.startingEquipment,
      description: L(description, old.description.en),
      features,
    });
    await writeJson(file, updated);
    console.log(`${slug}: ${features.length} class features (${features.map((f) => f.level).join(",")})`);

    // ── Subclasses
    const mine = subclasses.filter((s) => s.classSlug === slug);
    const subFeats = collectFeatures(lines, subStart, end);
    const groups: (typeof subFeats)[] = [];
    for (const f of subFeats) {
      const g = groups[groups.length - 1];
      if (!g || f.level < g[g.length - 1].level) groups.push([f]);
      else g.push(f);
    }
    let prevEnd = subStart;
    for (const g of groups) {
      // Find the subclass heading: last line before the group's first feature
      // that matches a known subclass name.
      // Image captions repeat the name, so prefer a heading followed by real text.
      let found: Subclass | undefined;
      let headIdx = -1;
      for (let i = g[0].idx - 1; i >= prevEnd; i--) {
        const seg = (s: string | undefined) => (s ?? "").split(/\s{3,}/).map(norm);
        const cands = [
          ...seg(lines[i].text),
          ...seg(lines[i].full),
          norm(`${seg(lines[i].text)[0]} ${seg(lines[i + 1]?.text)[0] ?? ""}`),
        ];
        const match = mine.find((s) => cands.includes(norm(s.name.es)) && (!found || s === found));
        if (!match) continue;
        found = match;
        headIdx = i;
        const textAfter = lines
          .slice(i + 1, g[0].idx)
          .filter((l) => !isNoiseLine(l.text))
          .map((l) => l.text)
          .join(" ");
        if (textAfter.length >= 40) break;
      }
      if (!found) {
        console.warn(`  ! could not name subclass group starting at ${g[0].name} (${slug})`);
        prevEnd = g[g.length - 1].idx + 1;
        continue;
      }
      // Previous group's last feature must stop at this heading
      const prevGroup = groups[groups.indexOf(g) - 1];
      if (prevGroup) {
        const last = prevGroup[prevGroup.length - 1];
        if (last.end > headIdx) last.end = headIdx;
      }
      (found as Subclass & { _head?: number })._head = headIdx;
      (found as Subclass & { _group?: typeof g })._group = g;
      prevEnd = g[g.length - 1].idx + 1;
    }
    for (const s of mine) {
      const ext = s as Subclass & { _head?: number; _group?: typeof subFeats };
      if (ext._head === undefined || !ext._group) {
        console.warn(`  ! subclass not found in PDF: ${s.slug}`);
        continue;
      }
      const g = ext._group;
      const descLines = lines
        .slice(ext._head + 1, g[0].idx)
        .filter((l, i, arr) => !isNoiseLine(l.text, arr[i + 1]?.text) && !isTableLine(l.text));
      const subDescription = joinLines(descLines);
      const feats = buildFeatures(lines, g, s.features);
      delete ext._head;
      delete ext._group;
      const out = SubclassSchema.parse({
        ...s,
        description: L(subDescription, s.description.en),
        features: feats,
      });
      const fname = subFiles.find((f) => f.normalize("NFC") === `${s.slug}.json`.normalize("NFC")) ?? `${s.slug}.json`;
      await writeJson(path.join(CONTENT, "subclasses", fname), out);
      console.log(`  ${s.slug}: ${feats.map((f) => `${f.level}:${f.name.es}`).join(", ")}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
