/**
 * Helpers to read the Spanish PHB 2024 from a `pdftotext -layout` dump.
 *
 * The PDF only has an OCR text layer. Plain extraction (unpdf / pdftotext
 * without -layout) interleaves the two columns on many pages, so we extract
 * with -layout, split every page at its column gutter and keep each line's
 * indentation (a first-line indent marks a new paragraph in the book).
 *
 * Generate the dump with:
 *   pdftotext -enc UTF-8 -layout "<Manual del Jugador 2024.pdf>" raw/phb/full-layout.txt
 */
import { promises as fs } from "fs";
import path from "path";

export const RAW_LAYOUT = path.join(process.cwd(), "raw", "phb", "full-layout.txt");

export type Line = {
  text: string;
  indent: number;
  base: number;
  page: number;
  /** Column index on the page (0 = left or single column, 1 = right). */
  col?: number;
  /** Whole original row (both columns), trimmed. */
  full?: string;
  /** Text continuing this left-column line across the gutter mid-word. */
  overflow?: string;
};

export function deaccent(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function slugify(s: string): string {
  return deaccent(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function upperRatio(line: string): number {
  const letters = line.match(/\p{L}/gu) ?? [];
  if (!letters.length) return 0;
  const up = letters.filter(
    (c) => c === c.toLocaleUpperCase("es") && c !== c.toLocaleLowerCase("es"),
  );
  return up.length / letters.length;
}

/** "SENDA DEL ÁRBOL DEL MUNDO" → "Senda del árbol del mundo" */
export function sentenceCase(raw: string, proper: string[] = []): string {
  let s = raw.replace(/^[“"'‘«\s]+|[”"'’»\s]+$/g, "").replace(/\s+/g, " ");
  s = s.toLocaleLowerCase("es");
  s = s.charAt(0).toLocaleUpperCase("es") + s.slice(1);
  for (const p of proper) {
    s = s.replace(new RegExp(`(^|[^\\p{L}])${p.toLocaleLowerCase("es")}(?![\\p{L}])`, "gu"), `$1${p}`);
  }
  return s;
}

/**
 * Split a `pdftotext -layout` page into left/right columns by finding the
 * gutter: a position that is blank in (almost) every line and where the most
 * lines start text.
 */
export function splitColumns(page: string): string[][] {
  return splitColumnsWithCut(page).cols;
}

function splitColumnsWithCut(page: string): { cols: string[][]; rows: string[]; cut: number } {
  const lines = page.split(/\r?\n/);
  const nonEmpty = lines.filter((l) => l.trim());
  const width = Math.max(0, ...lines.map((l) => l.length));
  const blank = (l: string, i: number) => (l[i] ?? " ") === " ";
  let best = -1;
  let bestScore = -1;
  for (let c = Math.floor(width * 0.3); c < Math.ceil(width * 0.7); c++) {
    const clear = nonEmpty.filter((l) => blank(l, c - 1) && blank(l, c - 2)).length;
    const starts = nonEmpty.filter((l) => !blank(l, c) && blank(l, c - 1)).length;
    if (starts < 5) continue;
    // A real gutter is clear in most rows and has text on both sides
    // (single-column pages with artwork must not be split).
    if (clear < nonEmpty.length * 0.7) continue;
    const lefts = nonEmpty.map((l) => l.slice(0, c - 1).trim()).filter(Boolean);
    const rights = nonEmpty.map((l) => l.slice(c - 1).trim()).filter(Boolean);
    if (lefts.length < 3 || rights.length < 3) continue;
    const avg = (a: string[]) => a.reduce((n, s) => n + s.length, 0) / a.length;
    if (avg(lefts) < 20 || avg(rights) < 20) continue;
    // Most-clear gutter wins; more line starts breaks ties.
    const score = clear * 1000 + starts;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  if (best < 0) return { cols: [lines], rows: lines, cut: -1 };
  const cut = best - 1;
  return {
    cols: [lines.map((l) => l.slice(0, cut)), lines.map((l) => l.slice(cut))],
    rows: lines,
    cut,
  };
}

function columnLines(
  col: string[],
  page: number,
  rows: string[],
  cut: number,
  left: boolean,
): Line[] {
  const indents = col.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length);
  const freq = new Map<number, number>();
  for (const i of indents) freq.set(i, (freq.get(i) ?? 0) + 1);
  const base = [...freq.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  const out: Line[] = [];
  col.forEach((l, i) => {
    if (!l.trim()) return;
    const row = rows[i] ?? l;
    const line: Line = {
      text: l.trim(),
      indent: l.match(/^ */)![0].length,
      base,
      page,
      col: left || cut < 0 ? 0 : 1,
      full: row.trim(),
    };
    // Large headings sometimes run across the gutter: "…DESLUMBRANT|E"
    if (left && cut > 0 && row[cut - 1] && row[cut - 1] !== " " && row[cut] && row[cut] !== " ") {
      line.overflow = row.slice(cut).match(/^\S+(?: \S+)*/)?.[0];
    }
    out.push(line);
  });
  return out;
}

/** Column-ordered lines for PDF pages [first, last], with page markers. */
export async function loadLayoutLines(first: number, last: number): Promise<Line[]> {
  const layout = await fs.readFile(RAW_LAYOUT, "utf-8").catch(() => {
    throw new Error(
      `Missing ${RAW_LAYOUT}. Generate it with: pdftotext -enc UTF-8 -layout "<PHB.pdf>" raw/phb/full-layout.txt`,
    );
  });
  const pages = layout.split("\f");
  const lines: Line[] = [];
  for (let p = first; p <= last; p++) {
    lines.push({ text: `===== PAGE ${p} =====`, indent: 0, base: 0, page: p });
    const { cols, rows, cut } = splitColumnsWithCut(pages[p - 1] ?? "");
    cols.forEach((col, k) =>
      lines.push(...columnLines(col, p, rows, cut, k === 0 && cols.length > 1)),
    );
  }
  return lines;
}

export const STATBLOCK_HEADERS = new Set([
  "ATRIBUTOS",
  "ACCIONES",
  "ACCIONES ADICIONALES",
  "REACCIONES",
]);

/** Page markers, running headers, page numbers, captions and OCR crumbs. */
export function isNoiseLine(line: string, next?: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^=====\s*PAGE/.test(t)) return true;
  if (/CAP[IÍ]TULO ?\d/i.test(t)) return true;
  if (/^\d{1,3}$/.test(t)) return true;
  if (STATBLOCK_HEADERS.has(t)) return false;
  const letters = (t.match(/\p{L}/gu) ?? []).length;
  if (letters < 4 && !/\d/.test(t)) return true;
  if (/^[a-z]{1,4} [A-Z]$/.test(t)) return true;
  // Stat-block title (e.g. "ESPÍRITU BESTIAL") is followed by a type line
  if (
    upperRatio(t) > 0.7 &&
    !/:$/.test(t) &&
    next &&
    /^(Bestia|Celestial|Constructo|Dragón|Elemental|Feérico|Feérica|Infernal|Aberración|Muerto viviente|No muerto|Monstruosidad|Planta|Cieno|Gigante)\b/.test(
      next.trim(),
    )
  ) {
    return false;
  }
  // Image captions: mostly upper-case lines
  if (letters >= 5 && upperRatio(t) > 0.7) return true;
  return false;
}

/** OCR fixes that are safe everywhere in the book. */
export function fixOcrCommon(s: string): string {
  return (
    s
      // dice: "148" → "1d8", "1412" → "1d12", "10412" → "10d12"
      .replace(/\b(\d{1,2})4(4|6|8|10|12|20)\b/g, "$1d$2")
      .replace(/\b(\d{0,2})dl(0|2)\b/g, "$1d1$2")
      .replace(/\ba O\b/g, "a 0")
      .replace(/\(O PX/g, "(0 PX")
      .replace(/\bmary\b/g, "mar y")
      .replace(/\bvalory\b/g, "valor y")
      .replace(/\btormentay\b/g, "tormenta y")
      .replace(/\bsigiloy\b/g, "sigilo y")
      .replace(/\bGolpeary\b/g, "Golpear y")
      .replace(/\bD8D\b|\bDD\b/g, "D&D")
      .replace(/\bSifalla\b/g, "Si falla")
      .replace(/\bN\.\?/g, "N.º")
      .replace(/\s+([,.;:])/g, "$1")
      .replace(/^[+•·-]\s+/g, "• ")
      .replace(/[|[\]]+\s*$/g, "")
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}

export type JoinOptions = {
  /** Extra regexes that always start a new paragraph. */
  breakBefore?: RegExp[];
  fix?: (s: string) => string;
};

/** Join wrapped lines into paragraphs (first-line indent starts a paragraph). */
export function joinLines(lines: Line[], opts: JoinOptions = {}): string {
  const fix = opts.fix ?? fixOcrCommon;
  const paras: string[] = [];
  let cur = "";
  let prevTitle = false;
  for (const ln of lines) {
    const raw = ln.text.replace(/^[|\s]+/, "").replace(/[|\s]+$/, "");
    if (!raw) continue;
    const isTitle = upperRatio(raw) > 0.7 && raw.length < 40;
    const endsSentence = /[.:!?)”»]$/.test(cur);
    const isBullet = /^[+•·-] \S/.test(raw);
    const startsNew =
      !cur ||
      (ln.indent >= ln.base + 2 && endsSentence) ||
      (isBullet && (endsSentence || /:$/.test(cur) || cur.startsWith("• "))) ||
      // Bold run-in label such as "Burlón. El espíritu…" or table rows "3 Amarillo. …"
      (endsSentence && /^(\d\.? )?[A-ZÁÉÍÓÚÑ][\p{L}()]*(?: [\p{L}()]+){0,3}\. \S/u.test(raw)) ||
      isTitle ||
      prevTitle ||
      (opts.breakBefore ?? []).some((re) => re.test(raw));
    if (startsNew) {
      if (cur) paras.push(cur);
      cur = raw;
    } else if (/\p{L}-$/u.test(cur) && /^\p{Ll}/u.test(raw)) {
      cur = cur.slice(0, -1) + raw;
    } else {
      cur += " " + raw;
    }
    prevTitle = isTitle;
  }
  if (cur) paras.push(cur);
  return (
    paras
      .map(fix)
      // Stray OCR fragments from artwork at the end of a paragraph ("… arder. mE")
      .map((p) => p.replace(/([.)!?:”])\s+[^\s.]{1,3}$/u, "$1"))
      .filter(Boolean)
      .join("\n\n")
  );
}
