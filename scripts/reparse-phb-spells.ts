/**
 * Re-parse PHB 2024 (ES) spells from raw/phb/full-layout.txt into content/spells.json.
 *
 * Anchors on every "Tiempo de lanzamiento:" line, walks back to the school
 * line (which may wrap onto two lines) and the spell name, and reads the
 * description up to the next spell's name. Cleans OCR noise (page headers,
 * image captions, broken dice like "148" → "1d8", hyphenation) and keeps
 * paragraph breaks as "\n\n".
 *
 * English fields that already exist in content/spells.json are preserved by
 * slug; run `npm run fill:i18n` afterwards to fill the rest.
 *
 * Usage: npx tsx scripts/reparse-phb-spells.ts
 */
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { SpellSchema, type Spell } from "../src/lib/types";
import {
  deaccent,
  fixOcrCommon,
  isNoiseLine,
  joinLines,
  loadLayoutLines,
  sentenceCase,
  slugify,
  upperRatio,
  type Line,
} from "./lib/phb-layout";

const ROOT = process.cwd();
// Generated with: pdftotext -enc UTF-8 -layout "<PHB.pdf>" raw/phb/full-layout.txt
const FIRST_PAGE = 241;
const LAST_PAGE = 345;

/** Names whose OCR is unreadable in the PDF text layer. */
const OVERRIDE_NAMES: Record<string, string> = {};

// ─── ES → EN for the short header fields ─────────────────────────────────

const METERS_TO_FEET: Record<string, string> = {
  "1,5": "5", "3": "10", "4,5": "15", "6": "20", "9": "30", "12": "40",
  "18": "60", "27": "90", "30": "100", "36": "120", "45": "150", "90": "300",
  "150": "500",
};

const CAST_EN: Record<string, string> = {
  "Acción": "Action",
  "Acción adicional": "Bonus Action",
  "Acción o ritual": "Action or Ritual",
  "Acción adicional, que realizas de inmediato tras acertar a una criatura con un arma cuerpo a cuerpo o un ataque sin armas":
    "Bonus Action, which you take immediately after hitting a creature with a Melee weapon or an Unarmed Strike",
  "Acción adicional, que realizas de inmediato tras acertar a un objetivo con un arma cuerpo a cuerpo o un ataque sin armas":
    "Bonus Action, which you take immediately after hitting a target with a Melee weapon or an Unarmed Strike",
  "Acción adicional, que realizas de inmediato tras acertar a una criatura con un arma":
    "Bonus Action, which you take immediately after hitting a creature with a weapon",
  "Acción adicional, que realizas de inmediato tras acertar a una criatura con un arma a distancia":
    "Bonus Action, which you take immediately after hitting a creature with a Ranged weapon",
  "Acción adicional, que realizas de inmediato tras acertar o fallar un ataque a distancia con un arma contra un objetivo":
    "Bonus Action, which you take immediately after hitting or missing a target with a ranged attack using a weapon",
  "Reacción, que llevas a cabo cuando tú o una criatura que puedas ver a 18 m o menos de ti caigáis":
    "Reaction, which you take when you or a creature you can see within 60 feet of you falls",
  "Reacción, que llevas a cabo cuando una criatura que puedas ver a 18 m o menos de ti lance un conjuro usando componentes verbales, somáticos o materiales":
    "Reaction, which you take when you see a creature within 60 feet of yourself casting a spell with Verbal, Somatic, or Material components",
  "Reacción, que llevas a cabo cuando te acierta una tirada de ataque o eres el objetivo del conjuro proyectil mágico":
    "Reaction, which you take when you are hit by an attack roll or targeted by the Magic Missile spell",
  "Reacción, que llevas a cabo en respuesta a recibir daño de una criatura que puedas ver a 18 m o menos de ti":
    "Reaction, which you take in response to taking damage from a creature that you can see within 60 feet of yourself",
  "Acción (sobrecrecimiento) u 8 horas (fertilización)": "Action (Overgrowth) or 8 hours (Enrichment)",
};

function timeEn(es: string): string {
  return es
    .replace(/\b1 minuto\b/g, "1 minute")
    .replace(/\bminutos\b/g, "minutes")
    .replace(/\b1 hora\b/g, "1 hour")
    .replace(/\bhoras\b/g, "hours")
    .replace(/\b1 asalto\b/g, "1 round")
    .replace(/\basaltos\b/g, "rounds")
    .replace(/\b1 día\b/g, "1 day")
    .replace(/\bdías\b/g, "days");
}

function castingEn(es: string): string {
  if (CAST_EN[es]) return CAST_EN[es];
  const ritual = es.match(/^(.+) o un ritual$/);
  if (ritual) return `${timeEn(ritual[1])} or Ritual`;
  if (/^\d+ (minutos?|horas?)$/.test(es)) return timeEn(es);
  return "";
}

function rangeEn(es: string): string {
  const fixed: Record<string, string> = {
    Lanzador: "Self", Toque: "Touch", Vista: "Sight", Especial: "Special",
    Ilimitado: "Unlimited", "1,5 km": "1 mile", "750 km": "500 miles",
  };
  if (fixed[es]) return fixed[es];
  const m = es.match(/^([\d,]+) m$/);
  return m && METERS_TO_FEET[m[1]] ? `${METERS_TO_FEET[m[1]]} feet` : "";
}

function durationEn(es: string): string {
  if (es === "Instantáneo") return "Instantaneous";
  if (es === "Especial") return "Special";
  if (es === "Hasta que sea disipado") return "Until dispelled";
  if (es === "Hasta que sea disipado o se active") return "Until dispelled or triggered";
  const conc = es.match(/^Concentración, hasta (.+)$/);
  if (conc) return `Concentration, up to ${timeEn(conc[1])}`;
  const upTo = es.match(/^Hasta (.+)$/);
  if (upTo) return `Up to ${timeEn(upTo[1])}`;
  if (/^\d+ (minutos?|horas?|asaltos?|días?)$/.test(es)) return timeEn(es);
  return "";
}

/** Small OCR fixes in the header fields. */
const HEADER_FIXES: Array<[RegExp, string]> = [
  [/adicionál/g, "adicional"],
  [/(\d) mo menos/g, "$1 m o menos"],
  [/cuando tú una criatura/g, "cuando tú o una criatura"],
  [/^36m \*$/, "36 m"],
  [/^18 m 3$/, "18 m"],
  [/^limitado$/, "Ilimitado"],
];

function fixHeader(s: string): string {
  let out = fixOcr(s);
  for (const [re, rep] of HEADER_FIXES) out = out.replace(re, rep);
  return out;
}

const NAME_EN_FALLBACK: Record<string, string> = {
  "palabra-de-poder-fortalecer": "Power Word Fortify",
  "presencia-regia-de-yolande": "Yolande's Regal Presence",
  "castigo-atronador": "Thunderous Smite",
};

type SpellFix = {
  castingTime?: string;
  range?: string;
  components?: string;
  duration?: string;
  description?: string;
};

const SMITE_CAST =
  "Acción adicional, que realizas de inmediato tras acertar a una criatura con un arma cuerpo a cuerpo o un ataque sin armas";

/**
 * Hand-checked against the page images where the PDF's OCR layer has
 * overlapping text boxes (p. 254, 330, 339 of the book).
 */
const MANUAL_FIXES: Record<string, SpellFix> = {
  "castigo-abrumador": {
    castingTime: SMITE_CAST,
    range: "Lanzador",
    components: "V",
    duration: "Instantáneo",
    description:
      "El objetivo recibirá 4d6 de daño psíquico adicional del ataque y deberá superar una tirada de salvación de Sabiduría o tendrá el estado de aturdido hasta el final de tu siguiente turno.\n\nCon un espacio de conjuro de nivel superior. El daño adicional aumenta en 1d6 por cada nivel por encima de 4 que tenga el espacio.",
  },
  "castigo-brillante": {
    description:
      "El objetivo del golpe recibe 2d6 de daño radiante adicional del ataque. Hasta que el conjuro termine, el objetivo emitirá luz brillante en un radio de 1,5 m, las tiradas de ataque contra él tendrán ventaja y no podrá beneficiarse del estado de invisible.\n\nCon un espacio de conjuro de nivel superior. El daño aumenta en 1d6 por cada nivel por encima de 2 que tenga el espacio.",
  },
  "rociada-venenosa": {
    castingTime: "Acción",
    range: "9 m",
    components: "V, S",
    duration: "Instantáneo",
    description:
      "Rocías a una criatura dentro del alcance con una niebla tóxica. Haz un ataque de conjuro a distancia contra el objetivo. Si acierta, el objetivo recibe 1d12 de daño de veneno.\n\nMejora de truco. El daño aumenta en 1d12 cuando alcanzas los niveles 5 (2d12), 11 (3d12) y 17 (4d12).",
  },
  "tormenta-de-espinas": {
    castingTime:
      "Acción adicional, que realizas de inmediato tras acertar a una criatura con un arma a distancia",
    range: "Lanzador",
    components: "V",
  },
};

/** Spells whose header is unreadable in the OCR layer (book p. 254). */
const MANUAL_SPELLS: Array<Omit<Spell, "id" | "source">> = [
  {
    slug: "castigo-atronador",
    name: { es: "Castigo atronador", en: "Thunderous Smite" },
    level: 1,
    school: { es: "Evocación", en: "Evocation" },
    castingTime: {
      es: "Acción adicional, que realizas de inmediato tras acertar a un objetivo con un arma cuerpo a cuerpo o un ataque sin armas",
      en: "",
    },
    range: { es: "Lanzador", en: "Self" },
    components: "V",
    duration: { es: "Instantáneo", en: "Instantaneous" },
    description: {
      es: "Tu golpe resuena con un trueno audible a 90 m de ti y el objetivo sufre 2d6 de daño de trueno adicional del ataque. Además, si el objetivo es una criatura, deberá superar una tirada de salvación de Fuerza o la empujarás 3 m respecto a ti y tendrá el estado de derribada.\n\nCon un espacio de conjuro de nivel superior. El daño aumenta en 1d6 por cada nivel por encima de 1 que tenga el espacio.",
      en: "",
    },
    classes: ["paladin"],
  },
];
const OUT = path.join(ROOT, "content", "spells.json");

const SCHOOLS: Record<string, { es: string; en: string }> = {
  abjur: { es: "Abjuración", en: "Abjuration" },
  adivin: { es: "Adivinación", en: "Divination" },
  conjur: { es: "Conjuración", en: "Conjuration" },
  encant: { es: "Encantamiento", en: "Enchantment" },
  evoc: { es: "Evocación", en: "Evocation" },
  ilus: { es: "Ilusionismo", en: "Illusion" },
  nigro: { es: "Nigromancia", en: "Necromancy" },
  transm: { es: "Transmutación", en: "Transmutation" },
};

const CLASS_MAP: Record<string, string> = {
  bardo: "bard",
  brujo: "warlock",
  clerigo: "cleric",
  druida: "druid",
  explorador: "ranger",
  hechicero: "sorcerer",
  mago: "wizard",
  paladin: "paladin",
};

/** Proper nouns that keep their capital letter inside spell names. */
const PROPER = [
  "Tenser", "Bigby", "Otiluke", "Mordenkainen", "Leomund", "Evard", "Melf",
  "Tasha", "Rary", "Nystul", "Drawmij", "Hadar", "Agathys", "Jallarzi",
  "Snilloc", "Aganazzar", "Maximilian", "Yolande",
];

function cleanName(raw: string): string {
  return sentenceCase(raw, PROPER);
}

function isSchoolLine(line: string): boolean {
  const n = deaccent(line).toLowerCase().replace(/^h/, "i");
  return /^(truco de |(abjur|adivin|conjur|encant|evoc|ilus|nigro|transm)\w* de nivel)/.test(
    n,
  );
}

function parseSchool(line: string): { level: number; school: { es: string; en: string } } {
  const n = deaccent(line).toLowerCase().replace(/^h/, "i");
  const lvl = n.match(/de nivel ?(\d)/);
  const level = lvl ? Number(lvl[1]) : 0;
  const key = Object.keys(SCHOOLS).find((k) =>
    lvl ? n.startsWith(k) : n.replace(/^truco de /, "").startsWith(k),
  );
  if (!key) throw new Error(`Unknown school: ${line}`);
  return { level, school: SCHOOLS[key] };
}

function parseClasses(line: string): string[] {
  const inside = line.match(/\(([^)]*)\)?/)?.[1] ?? "";
  return inside
    .split(",")
    .map((c) => deaccent(c).toLowerCase().trim())
    .filter(Boolean)
    .map((c) => CLASS_MAP[c] ?? c);
}

function fixOcr(s: string): string {
  return fixOcrCommon(
    s
      .replace(/lanzamieñto/g, "lanzamiento")
      .replace(/tira 18 para/g, "tira 1d8 para")
      .replace(/la tabla \] “/g, "la tabla “")
      .replace(/9 ma un/g, "9 m a un")
      .replace(/cuando yal1c7an\(z4ads8 loos4dn1i2v\)e\.les/g, "cuando alcanzas los niveles"),
  );
}

const SPELL_BREAKS = [/^Con un espacio de conjuro de nivel superior\./, /^Mejora de truco\./];

async function main() {
  const lines = await loadLayoutLines(FIRST_PAGE, LAST_PAGE);
  const endIdx = lines.length;

  type Head = { nameIdx: number; schoolLine: string; castIdx: number };
  const heads: Head[] = [];
  for (let i = 0; i < endIdx; i++) {
    if (!/^Tiempo de lanza/.test(lines[i].text)) continue;
    let s = i - 1;
    let schoolLine = lines[s].text;
    if (!isSchoolLine(schoolLine)) {
      s = i - 2;
      if (!isSchoolLine(lines[s].text)) throw new Error(`No school line before: ${lines[i].text}`);
      schoolLine = `${lines[s].text} ${lines[i - 1].text}`;
    }
    let n = s - 1;
    while (n > 0 && (/^=====/.test(lines[n].text) || /CAP[IÍ]TULO/.test(lines[n].text) || /^\d{1,3}$/.test(lines[n].text))) n--;
    heads.push({ nameIdx: n, schoolLine, castIdx: i });
  }

  const old: Spell[] = JSON.parse(await fs.readFile(OUT, "utf-8"));
  const oldBySlug = new Map(old.map((o) => [o.slug, o]));

  const spells: Spell[] = [];
  for (let h = 0; h < heads.length; h++) {
    const { nameIdx, schoolLine, castIdx } = heads[h];
    const end = h + 1 < heads.length ? heads[h + 1].nameIdx : endIdx;
    let nameRaw = lines[nameIdx].text;
    // Two-line names ("SANCTASANCTÓRUM PRIVADO" / "DE MORDENKAINEN")
    if (/^(DE|DEL)\b/.test(nameRaw) && upperRatio(lines[nameIdx - 1].text) > 0.7) {
      nameRaw = `${lines[nameIdx - 1].text} ${nameRaw}`;
    }
    const name = cleanName(OVERRIDE_NAMES[nameRaw] ?? nameRaw);
    const { level, school } = parseSchool(schoolLine);

    const fields: Record<string, string> = {};
    let i = castIdx;
    let current = "";
    for (; i < end; i++) {
      const l = lines[i].text;
      if (/^=====/.test(l) || /CAP[IÍ]TULO/.test(l)) continue;
      const m = l.match(/^(Tiempo de lanza\S*|Alcance|Componentes|Duración):\s*(.*)$/);
      if (m) {
        current = m[1].startsWith("Tiempo") ? "casting" : m[1];
        fields[current] = m[2].trim();
      } else if (current && current !== "Duración" && lines[i].indent > lines[i].base) {
        fields[current] += " " + l;
      } else if (current === "Duración" || !current) {
        break;
      } else {
        fields[current] += " " + l;
      }
    }

    const body: Line[] = [];
    for (let j = i; j < end; j++) {
      if (isNoiseLine(lines[j].text, lines[j + 1]?.text)) continue;
      body.push(lines[j]);
    }
    const description = joinLines(body, { breakBefore: SPELL_BREAKS, fix: fixOcr });

    const slug = slugify(name);
    const prev = oldBySlug.get(slug);
    const castingTime = fixHeader(fields.casting ?? "");
    const range = fixHeader(fields["Alcance"] ?? "");
    const duration = fixHeader(fields["Duración"] ?? "");

    spells.push({
      id: `spell-${slug}`,
      slug,
      name: { es: name, en: prev?.name.en || NAME_EN_FALLBACK[slug] || "" },
      level,
      school,
      castingTime: { es: castingTime, en: "" },
      range: { es: range, en: "" },
      components: fixOcr(fields["Componentes"] ?? ""),
      duration: { es: duration, en: "" },
      description: { es: description, en: prev?.description.en ?? "" },
      classes: parseClasses(schoolLine),
      source: "phb2024",
    });
  }

  for (const sp of spells) {
    const fix = MANUAL_FIXES[sp.slug];
    if (!fix) continue;
    if (fix.castingTime !== undefined) sp.castingTime = { es: fix.castingTime, en: "" };
    if (fix.range !== undefined) sp.range = { es: fix.range, en: "" };
    if (fix.duration !== undefined) sp.duration = { es: fix.duration, en: "" };
    if (fix.components !== undefined) sp.components = fix.components;
    if (fix.description !== undefined) sp.description = { es: fix.description, en: "" };
  }
  for (const m of MANUAL_SPELLS) {
    if (!spells.some((sp) => sp.slug === m.slug)) {
      spells.push({ ...m, id: `spell-${m.slug}`, source: "phb2024" });
    }
  }

  for (const sp of spells) {
    sp.castingTime.en = castingEn(sp.castingTime.es);
    sp.range.en = rangeEn(sp.range.es);
    sp.duration.en = durationEn(sp.duration.es);
    const missing = [sp.castingTime, sp.range, sp.duration].filter((f) => f.es && !f.en);
    if (missing.length) console.warn(`  no EN for ${sp.slug}: ${missing.map((f) => f.es).join(" | ")}`);
    if (!sp.name.en) console.warn(`  no EN name for ${sp.slug}`);
  }

  spells.sort((a, b) => a.name.es.localeCompare(b.name.es, "es"));
  const parsed = z.array(SpellSchema).parse(spells);
  await fs.writeFile(OUT, JSON.stringify(parsed, null, 2) + "\n", "utf-8");
  console.log(`Wrote ${parsed.length} spells (was ${old.length}).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
