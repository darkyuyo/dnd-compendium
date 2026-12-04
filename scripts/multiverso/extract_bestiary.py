"""Monstruos del Multiverso, capítulo 2 (Bestiario) → content/monsters/*.json.

Source "multiverso". The book is already in Spanish; English fields are left
empty so the site falls back to the Spanish text. Idempotent: deletes earlier
multiverso monsters before writing.

Run: python -X utf8 scripts/multiverso/extract_bestiary.py "<ruta al PDF>" [--debug out.json]
"""
import json
import os
import re
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(__file__))
from ocr_fix import Corrector, fix, join_lines  # noqa: E402
from overrides import MONSTER_FIXES, apply_fixes, tidy_entry_names  # noqa: E402
from pdf_lines import read_lines  # noqa: E402

FIRST, LAST = 38, 283
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(ROOT, "content", "monsters")

TYPE_RE = re.compile(
    r"^(Aberraci.n|Aut.mata|Bestia|Celestial|Cieno|Drag.n|Elemental|Enjambre|Fe.{1,2}ico|Gigante"
    r"|Hum.no.de|Infernal|Monstruosidad|Muerto viviente|Planta)\b"
)
SIZE_RE = re.compile(r"\b(Diminut[oa]s?|Peque\S*|Median[oa]|Grande|Enorme|Gargantu\S*)")


def section_of(text):
    """'ACCIONES ADICIONALES' (and OCR variants) → section key, else None."""
    k = norm(fix(text)).replace(" ", "")
    if not k or len(k) > 22 or not text.strip()[:1].isupper() or re.search(r"[a-z]{3}", text.replace("cci", "")):
        return None
    if k.startswith("REACC"):
        return "reactions"
    if k.startswith("ACCI") or k.startswith("ACC1"):
        if "ADIC" in k:
            return "bonusActions"
        if "LEGEN" in k or "MITIC" in k:
            return "legendaryActions"
        if len(k) <= 9:
            return "actions"
    return None


class _SectionRe:
    @staticmethod
    def match(text):
        return section_of(text)


SECTION_RE = _SectionRe()
FOOTER_RE = re.compile(r"^(CAP.TULO\s*'?\s*2|AP.NDICE|\d{1,3}$)")
LABEL_RE = re.compile(r"^([A-ZÁÉÍÓÚÑÜ¿][^.:!?()]{0,70}?(?: ?\([^)]{1,70}\))?)\.\s+(.*)$")
FIELD_RE = re.compile(
    r"^(Clase de [Aa]rmadura|Puntos de golpe|Velocidad|Tiradas de salvaci.n|Habilidades"
    r"|Vulnerabilidad(?:es)? a da\S*|Resistencia a da\S*|Inmunidad a da\S*|Inmunidad a estados"
    r"|Sentidos|Idiomas|[DO]\s?es\s?a\S{1,3}|Bonificador por competencia)\s*[:;]\s*(.*)$"
)
SCORE_RE = re.compile(r"([\dSlO]{1,2}|\d \d)\s*[({]\s*([+\-−–]?\s*[\dOSl]{1,2})\s*[)}]")


def norm(s):
    s = unicodedata.normalize("NFD", s.upper())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^A-Z0-9]+", " ", s).strip()


def slugify(s):
    return norm(s).lower().replace(" ", "-")


def is_junk(l):
    t = l.text
    if re.match(r"^CAP.TULO\s*'?\s*2|^AP.NDICE", t) or (l.y > 725 and re.fullmatch(r"[\dlO]{1,3}", t)):
        return True
    if is_noise(t):
        return True
    return len(re.sub(r"[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]", "", t)) < 2


def is_noise(t):
    """OCR of handwriting (Tasha's margin notes) and art: symbol soup, mixed case."""
    odd = len(re.findall(r"[\\^<>&=$|@#~_\[\]{}•ЌІЇ\x00-\x1f\x80-\x9f]", t))
    mixed = len(re.findall(r"\b\w*[a-záéíóúñ][A-ZÁÉÍÓÚÑ]\w*", t))
    words = len(t.split())
    if len(t.strip()) <= 5 and not re.search(r"[a-záéíóúñ]{2}|\d|^(FUE|DES|CON|INT|SAB|CAR)$", t.strip()):
        return True  # stray marks such as "IOI", "I IЌ"
    return odd >= 2 or (words and (odd + mixed) / words > 0.3 and odd + mixed >= 2)


TABLE_WORDS = re.compile(r"EFECTOS REGIONALES|GUARIDA|VARIANTE|CONTENIDO|PECULIARIDAD|TABLA|BOT.N|TESORO|OBJETOS|RASGOS|SECTA")


def is_caption(lines, i):
    """Upper-case art labels that the OCR set in the stat block font."""
    t = lines[i].text
    letters = re.findall(r"[A-Za-zÁÉÍÓÚÑÜáéíóúñü]", t)
    upper = sum(c.isupper() for c in letters)
    if SECTION_RE.match(t) or len(t) > 45 or len(letters) < 4 or upper / len(letters) < 0.7:
        return False
    return not is_table_title(lines, i)


def is_table_title(lines, i):
    t = fix(lines[i].text)
    if t.upper() != t or len(re.findall(r"[A-ZÁÉÍÓÚÑ]{3,}", t)) < 2 or is_noise(t):
        return False
    nxt = " ".join(x.text for x in lines[i + 1 : i + 3])
    return bool(TABLE_WORDS.search(norm(t)) or re.search(r"(^|\s)[dl]\s?[\dlO]{1,3}\b", nxt))


# ---------------------------------------------------------------- segmenting

# Stat block names that have no text in the PDF's OCR layer (read from the page).
MISSING_NAMES = {
    (50, 171): "ALKILITH", (52, 179): "ARCHIDRUIDA", (53, 335): "ARMANITE", (55, 333): "AULLADOR",
    (63, 282): "BARDO", (106, 286): "MATRONA DROW", (123, 370): "ESTRANGULADOR",
    (145, 297): "KITH'RAK GITHYANKI", (155, 227): "GUARDIA NEGRO", (175, 313): "MAESTRO LADRÓN", (148, 370): "GNOLL CAZADOR", (178, 268): "MAGO ADIVINO",
    (178, 332): "MAGO ENCANTADOR", (191, 335): "MEENLOCK", (196, 388): "MOLIDEO",
    (199, 407): "MONTURAÑA MACHO", (230, 385): "RONDADOR", (234, 300): "SACERDOTE GUERRERO",
    (244, 224): "SEÑOR DE LA GUERRA", (256, 301): "TITIVILUS", (260, 329): "TROLL ESPIRITUAL",
    (261, 483): "TROLL PONZOÑOSO", (270, 425): "YAGNOLOTH",
}

# OCR misreads in stat block names (the initial C/O often comes out as "Ü").
NAME_FIXES = {
    "Üanoloth": "Canoloth", "Üatoblepas": "Catoblepas", "Üblex adulto": "Oblex adulto",
    "Üblex anciano": "Oblex anciano", "Ügro houdah": "Ogro houdah", "Ügro lanzavirotes": "Ogro lanzavirotes",
    "Üholdrith": "Choldrith", "Üinoloth": "Oinoloth", "Üobra de hierro mecánica": "Cobra de hierro mecánica",
    "Ürcus": "Orcus", "Ürthon": "Orthon", "Üscurecedor": "Oscurecedor", "Üscurecedor anciano": "Oscurecedor anciano",
    "Üuentapesadillas yuan -ti": "Cuentapesadillas yuan-ti", "Fraz-urb1luu": "Fraz-Urb'luu", "Graz1zt": "Graz'zt",
    "Lroll terrible": "Troll terrible", "Kruthikjoven": "Kruthik joven", "Nabas su": "Nabassu",
    "Penumbrista s hadar-kai": "Penumbrista shadar-kai", "Reclamante de almas shadar-k.ai": "Reclamante de almas shadar-kai",
    "Guardaestirpe yuan -ti": "Guardaestirpe yuan-ti", "Zara tan": "Zaratán", "Túmulario brujo de la muerte": "Tumulario brujo de la muerte",
    "Baba u": "Babau", "Acorazado Astral": "Acorazado astral", "Danzarín Sombrío shadar-kai": "Danzarín sombrío shadar-kai",
    "Mastín Sombrío": "Mastín sombrío", "Mastín Sombrío alfa": "Mastín sombrío alfa", "Eladrin de Verano": "Eladrin de verano",
    "Brujo del infernal": "Brujo del Infernal", "Brujo del señor feérico": "Brujo del Señor Feérico",
    "Salamandra flamígera hechicera de imix": "Salamandra flamígera hechicera de Imix", "Kith'rak githyanki": "Kith'rak githyanki",
}


def find_headers(lines):
    """start index → (name, type line indices, index after the header).

    A header is the type line ('Infernal Mediano…', possibly wrapped) that is
    followed by 'Clase de Armadura', plus the upper-case name lines above it.
    """
    out = {}
    n = len(lines)
    for t, l in enumerate(lines):
        txt = fix(l.text)
        if not (TYPE_RE.match(txt) and SIZE_RE.search(txt)):
            continue
        ac = next(
            (k for k in range(t + 1, min(t + 4, n)) if re.match(r"Clase de [Aa]rmadura", fix(lines[k].text))),
            None,
        )
        if ac is None or lines[ac].page != l.page:
            continue
        names = []
        k = t - 1
        while k >= 0 and len(names) < 2:
            p = lines[k]
            if (p.page, p.col) != (l.page, l.col) or l.y - p.y > 40 or p.size <= 11:
                break
            if p.text[1:].upper() != p.text[1:]:
                break
            names.insert(0, k)
            k -= 1
        if names:
            name = " ".join(lines[k].text for k in names)
            start = names[0]
        else:
            name = MISSING_NAMES.get((l.page, round(l.y)), f"?? p{l.page} y{round(l.y)}")
            start = t
        out[start] = (name, list(range(t, ac)), ac)
    return out


def segment(lines):
    """Split the reading-order lines into stat blocks and lore sections."""
    monsters, lore = [], []
    i = 0
    n = len(lines)
    current = None  # last monster opened
    heading = None
    page_headers = {}  # page -> [(col, y, monster)]
    headers = find_headers(lines)
    monster_names = {norm(fix(h[0])) for h in headers.values()}
    sidebar = None  # lore heading whose box is set in the stat block font
    while i < n:
        l = lines[i]
        if sidebar is not None and (
            i in headers
            or l.page != sidebar["page"]
            or SECTION_RE.match(fix(l.text))
            # the line is level with a stat block that started in an earlier column
            or any(c < l.col and sidebar["y"] < y <= l.y + 6 for c, y, _ in page_headers.get(l.page, []))
        ):
            sidebar = None
        if i in headers:
            name, type_idx, end = headers[i]
            type_text = " ".join(lines[k].text for k in type_idx)
            current = {"name": name, "page": l.page, "type": type_text, "lines": [], "order": len(lore)}
            monsters.append(current)
            page_headers.setdefault(l.page, []).append((l.col, l.y, current))
            i = end
            continue
        if (
            sidebar is not None
            and sidebar.get("table")
            and (l.page, l.col) == (sidebar["page"], sidebar["col"])
            and re.fullmatch(r"[\dlOS]{1,3}(\s*[-–—]\s*[\dlOS]{1,3})?", l.text.strip())
            and l.y < 725
        ):
            sidebar["paras"].append(l)  # a row number of the table
            i += 1
            continue
        if is_junk(l):
            i += 1
            continue
        if l.size >= 12.5 and l.text[1:].upper() == l.text[1:] and l.cls != "stat" or l.size >= 17:
            if heading and heading["size"] == l.size and not heading["paras"] and lines[i - 1].size == l.size:
                heading["title"] += " " + l.text  # wrapped heading
            else:
                heading = {"title": l.text, "level": "top" if l.size >= 17 else "sub", "size": l.size, "paras": [], "page": l.page, "col": l.col, "y": l.y}
                lore.append(heading)
                if heading["level"] == "sub" and norm(fix(l.text)) not in monster_names:
                    sidebar = heading
            i += 1
            continue
        if sidebar is not None and (l.page, l.col) == (sidebar["page"], sidebar["col"]):
            sidebar["paras"].append(l)
            i += 1
            continue
        if l.cls == "stat" and is_caption(lines, i):
            i += 1
            continue
        if not SECTION_RE.match(l.text) and is_table_title(lines, i):
            # a dice table title, often set in the stat block font (e.g. "PECULIARIDADES DE …")
            heading = {"title": l.text, "level": "sub", "size": l.size, "paras": [], "page": l.page, "col": l.col, "y": l.y, "table": True}
            lore.append(heading)
            sidebar = heading
            i += 1
            # wrapped title: "PECULIARIDADES DE LOS DESGARRADORES" / "GRISES"
            while i < n and lines[i].text.upper() == lines[i].text and re.search(r"[A-Z]{3}", lines[i].text) \
                    and not re.match(r"^[dl][\dlO]{1,3}\b", lines[i].text) and lines[i].y - lines[i - 1].y < 14:
                heading["title"] += " " + lines[i].text
                i += 1
            continue
        if (
            l.cls == "stat"
            or (SECTION_RE.match(fix(l.text)) and l.size < 12)
            or re.fullmatch(r"(?:\s*" + SCORE_RE.pattern + r")+\s*", l.text)
            or re.fullmatch(r"(FUE|DES|CON|INT|SAB|CAR)", l.text)
        ):
            owner = None
            for col, y, m in page_headers.get(l.page, []):
                if col <= l.col and y <= l.y + 6:
                    if owner is None or (col, y) >= owner[:2]:
                        owner = (col, y, m)
            m = owner[2] if owner else current
            if m is not None:
                m["lines"].append(l)
            i += 1
            continue
        # lore line; drop art captions (short upper-case lines)
        if l.text.upper() == l.text and len(l.text) < 40 and re.search(r"[A-Z]{3}", l.text):
            i += 1
            continue
        if heading is not None:
            heading["paras"].append(l)
        i += 1
    return monsters, lore


# ---------------------------------------------------------------- paragraphs


def paragraphs(lines, lore=False):
    """Group lines into paragraphs by vertical gaps and first-line indents."""
    paras = []
    prev = None
    for l in lines:
        new = prev is None
        if prev is not None:
            if (l.page, l.col) != (prev.page, prev.col):
                new = bool(LABEL_RE.match(fix(l.text))) and prev.text.rstrip()[-1:] in ".:)"
                if lore:
                    new = prev.text.rstrip()[-1:] in ".:!?\"»”"
            else:
                gap = l.y - prev.y
                new = (
                    gap > (14.5 if lore else 12.2)
                    or FIELD_RE.match(fix(l.text)) is not None
                    or (not lore and FIELD_RE.match(fix(prev.text)) is not None and LABEL_RE.match(fix(l.text)) is not None)
                ) or (lore and l.x - prev.x > 4 and prev.text.rstrip()[-1:] in ".:!?\"»”")
            if SECTION_RE.match(fix(l.text)) or SECTION_RE.match(fix(prev.text)):
                new = True
        if new:
            paras.append([l])
        else:
            paras[-1].append(l)
        prev = l
    return [fix(join_lines([x.text for x in p])) for p in paras]


# ---------------------------------------------------------------- stat block


def mod(score):
    return (score - 10) // 2


def parse_scores(lines):
    """Six ability scores from the row of 'NN (+N)' cells under FUE…CAR, in x order."""
    labels = [l for l in lines if re.fullmatch(r"(FUE|DES|CON|INT|SAB|CAR)", l.text.strip())]
    cells = [(l, m) for l in lines for m in SCORE_RE.finditer(l.text)]
    if not cells:
        return None, lines
    if labels:
        ref = labels[0]
        row = [(l, m) for l, m in cells if l.page == ref.page and l.col == ref.col and 3 < l.y - ref.y < 20]
    else:
        first = cells[0][0]
        row = [(l, m) for l, m in cells if l.page == first.page and abs(l.y - first.y) < 8]
    used = {id(l) for l, _ in row} | {id(l) for l in labels}
    row.sort(key=lambda c: c[0].x)
    scores = []
    for _, m in row:
        raw = m.group(1)
        s = int(raw.replace(" ", "").translate(str.maketrans("SlO", "510")))
        sign = -1 if m.group(2).strip()[:1] in "-−–" else 1
        md = sign * int(re.sub(r"[^\dOSl]", "", m.group(2)).translate(str.maketrans("OSl", "051")))
        if mod(s) != md and not raw.isdigit():
            # OCR garbled the score: take the closest score with that modifier
            s = min((v for v in range(1, 31) if mod(v) == md), key=lambda v: abs(v - s), default=s)
        scores.append(s)
    rest = [l for l in lines if id(l) not in used]
    return scores, rest


def parse_type(t):
    t = fix(t)
    m = SIZE_RE.search(t)
    typ = t[: m.start()].strip()
    rest = t[m.end():].strip()
    size = m.group(1)
    size = {"Pequeña": "Pequeño", "Mediana": "Mediano"}.get(size, size)
    if typ.lower().startswith("enjambre"):
        # "Enjambre Mediano de bestias Diminutas, sin alineamiento"
        swarm, _, align = rest.partition(",")
        return f"{typ} {swarm.strip()}", size, align.strip()
    tags = ""
    if rest.startswith("("):
        close = rest.find(")")
        tags = " " + rest[: close + 1]
        rest = rest[close + 1 :]
    align = rest.lstrip(", ").strip()
    return typ + tags, size, align


def hp_ok(hp):
    m = re.match(r"(\d+) \((\d+)d(\d+)(?: ?([+-]) ?(\d+))?\)", hp)
    if not m:
        return False
    total, n, die = int(m[1]), int(m[2]), int(m[3])
    bonus = int(m[5] or 0) * (-1 if m[4] == "-" else 1)
    return total == (n * (die + 1)) // 2 + bonus


def entries(paras, section):
    out = []
    options = 0  # labelled sub-options after an entry ending in ':'
    for p in paras:
        m = LABEL_RE.match(p)
        if out and m and out[-1][1].rstrip().endswith(":") or options and m and "Ataque con" not in p and options < 6:
            if "Ataque con" not in p and len(p) < 3000:
                out[-1][1] += " " + p
                options += 1
                continue
        options = 0
        label_ok = m and len(re.sub(r"\(.*\)", "", m[1]).split()) <= 8 and not re.match(r"^(A voluntad|\d+/día)", p)
        if label_ok:
            out.append([m[1], m[2]])
        elif out and section != "legendaryActions":
            sep = " " if out[-1][1].endswith(":") or re.match(r"^(A voluntad|\d+/día)", p) else " "
            out[-1][1] += sep + p
        elif section == "legendaryActions" and not out:
            out.append(["Acciones legendarias", p])
        elif out:
            out[-1][1] += " " + p
        else:
            out.append(["", p])
    return out


def parse_monster(raw):
    lines = raw["lines"]
    scores, lines = parse_scores(lines)
    paras = paragraphs(lines)
    fields, sections = {}, {"traits": [], "actions": [], "bonusActions": [], "reactions": [], "legendaryActions": []}
    cur = "traits"
    pending = []
    in_fields = True
    for p in paras:
        sm = SECTION_RE.match(p)
        if sm:
            sections[cur] += entries(pending, cur)
            pending = []
            cur = sm
            in_fields = False
            continue
        fm = FIELD_RE.match(p)
        if in_fields and fm:
            key = field_key(fm[1])
            # several fields can share one paragraph when the gap is small
            fields[key] = fm[2]
            continue
        if in_fields and fields and not LABEL_RE.match(p) and not pending and list(fields)[-1]:
            last = list(fields)[-1]
            fields[last] += " " + p
            continue
        in_fields = False
        if cur == "traits" and re.match(r"^(Ataque m.ltiple|[^.]{1,60}\. Ataque (con arma|de conjuro)|Lanzamiento de conjuros)", p):
            # the ACCIONES heading has no text in the PDF: attacks start the actions
            sections[cur] += entries(pending, cur)
            pending = []
            cur = "actions"
        pending.append(p)
    sections[cur] += entries(pending, cur)
    return scores, fields, sections


def field_key(label):
    k = norm(label)
    return "DESAFIO" if re.match(r"^[DO] ?ES ?A", k) else k


XP_CR = {
    10: "0", 25: "1/8", 50: "1/4", 100: "1/2", 200: "1", 450: "2", 700: "3", 1100: "4", 1800: "5",
    2300: "6", 2900: "7", 3900: "8", 5000: "9", 5900: "10", 7200: "11", 8400: "12", 10000: "13",
    11500: "14", 13000: "15", 15000: "16", 18000: "17", 20000: "18", 22000: "19", 25000: "20",
    33000: "21", 41000: "22", 50000: "23", 62000: "24", 75000: "25", 90000: "26", 105000: "27",
    120000: "28", 135000: "29", 155000: "30",
}


def ocr_digits(s):
    """A purely numeric OCR token: 'lOS', '1 S' → '105', '15'."""
    return s.replace(" ", "").translate(str.maketrans("lIOS", "1105"))


def parse_hp(hp):
    m = re.match(r"^\s*([\dlIOS ]+?)\s*\((.*)\)", hp)
    if not m:
        return hp.strip()
    total = ocr_digits(m[1]).replace(" ", "")
    inner = m[2].replace(" ", "")
    inner = re.sub(r"[lI](?=[\dd])", "1", inner)
    inner = inner.translate(str.maketrans("lIOS", "1105"))
    inner = re.sub(r"(\d+)d(\d+)([+-]\d+)?", lambda x: f"{x[1]}d{x[2]}" + (f" {x[3][0]} {x[3][1:]}" if x[3] else ""), inner)
    return f"{total} ({inner})"


def parse_cr(raw):
    xp = re.search(r"\(([\dlIOS @.,]+)\s*PX", raw)
    if xp:
        v = re.sub(r"[ .,]", "", ocr_digits(xp[1])).replace("@", "0")
        if v.isdigit() and int(v) in XP_CR:
            return XP_CR[int(v)]
    m = re.match(r"\s*([\dlIO]{1,2}\s*/\s*[248]|[\dlIO]{1,2})\b", raw)
    if m:
        return re.sub(r"\s", "", m[1]).translate(str.maketrans("lIO", "110"))
    return "?"


def split_fields(fields):
    """Some field paragraphs swallow the next field ('… Desafío: 9 …')."""
    out = {}
    for k, v in fields.items():
        parts = re.split(
            r"\s(?=(?:Clase de Armadura|Puntos de golpe|Velocidad|Tiradas de salvaci.n|Habilidades|Vulnerabilidad"
            r"|Resistencia a da|Inmunidad a|Sentidos|Idiomas|[DO]\s?es\s?a\S{1,3}|Bonificador por competencia)\s*:)",
            v,
        )
        out[k] = parts[0].strip()
        for p in parts[1:]:
            fm = FIELD_RE.match(p)
            if fm:
                out[field_key(fm[1])] = fm[2].strip()
    return out


def title_name(upper, proper):
    words = fix(upper).replace("1\\J", "TÚ").split()
    out = []
    for i, w in enumerate(words):
        lw = w.lower()
        key = norm(w)
        if key in proper:
            out.append(proper[key])
        elif i == 0:
            out.append(lw[:1].upper() + lw[1:])
        else:
            out.append(lw)
    return " ".join(out)


CR_PB = {"0": 2, "1/8": 2, "1/4": 2, "1/2": 2}


def cr_pb(cr):
    if cr in CR_PB:
        return 2
    c = int(cr)
    return 2 + (max(c, 1) - 1) // 4


def build(raw, proper, lore_text):
    scores, fields, sections = parse_monster(raw)
    fields = split_fields(fields)
    typ, size, align = parse_type(raw["type"])
    name = title_name(raw["name"], proper)
    name = NAME_FIXES.get(name, name)
    problems = []
    g = lambda *keys: next((fields[k] for k in fields for kk in keys if k.startswith(kk)), None)  # noqa: E731
    ac = g("CLASE DE ARMADURA") or ""
    acm = re.match(r"(\d+)", ac)
    hp = parse_hp(g("PUNTOS DE GOLPE") or "")
    if not hp_ok(hp):
        problems.append(f"hp {hp!r}")
    if not scores or len(scores) != 6:
        problems.append(f"scores {scores}")
    cr_raw = g("DESAFIO") or ""
    cr = parse_cr(cr_raw)
    pbm = re.search(r"\+\s*([\dS])", g("BONIFICADOR") or "")
    pb = f"+{pbm[1].replace('S', '5')}" if pbm else ""
    if cr == "?" or (pb and pb != f"+{cr_pb(cr)}"):
        problems.append(f"cr {cr_raw!r} pb {pb!r}")
    imm = "; ".join(x for x in (g("INMUNIDAD A DA"), g("INMUNIDAD A ESTADOS")) if x)

    def ent(lst):
        return [{"name": {"es": n, "en": ""}, "description": {"es": d, "en": ""}} for n, d in lst]

    for sec, lst in sections.items():
        for n, d in lst:
            if not n:
                problems.append(f"{sec}: unlabeled {d[:40]!r}")

    L = lambda v: {"es": v, "en": ""} if v else None  # noqa: E731
    out = {
        "id": "",
        "slug": "",
        "name": {"es": name, "en": ""},
        "size": {"es": size, "en": ""},
        "type": {"es": typ, "en": ""},
        "alignment": {"es": align, "en": ""},
        "armorClass": int(acm[1]) if acm else 0,
        "armorNote": None,
        "hitPoints": hp,
        "speed": L(g("VELOCIDAD") or ""),
        "abilityScores": dict(zip(["str", "dex", "con", "int", "wis", "cha"], scores or [10] * 6)),
        "savingThrows": L(g("TIRADAS")),
        "skills": L(g("HABILIDADES")),
        "vulnerabilities": L(g("VULNERABILIDAD")),
        "resistances": L(g("RESISTENCIA")),
        "immunities": L(imm),
        "senses": L(g("SENTIDOS") or ""),
        "languages": L(g("IDIOMAS") or "—"),
        "challengeRating": cr,
        "proficiencyBonus": pb or f"+{cr_pb(cr)}" if cr != "?" else pb,
        "traits": ent(sections["traits"]),
        "actions": ent(sections["actions"]),
        "bonusActions": ent(sections["bonusActions"]),
        "reactions": ent(sections["reactions"]),
        "legendaryActions": ent(sections["legendaryActions"]),
        "description": L(lore_text),
        "source": "multiverso",
    }
    note = re.match(r"\d+\s*\((.+)\)", ac)
    if note:
        out["armorNote"] = {"es": note[1], "en": ""}
    if not acm:
        problems.append(f"ac {ac!r}")
    return {k: v for k, v in out.items() if v is not None}, problems


# ---------------------------------------------------------------- lore


def lore_for(monsters, lore):
    """Description text per monster: its group intro, own section and sidebars."""
    names = {norm(fix(m["name"])) for m in monsters}
    # group index of each lore section
    group_of, g = [], -1
    for i, s in enumerate(lore):
        if s["level"] == "top":
            g = i
        group_of.append(g)
    texts = []
    for m in monsters:
        key = norm(fix(m["name"]))
        own = next((i for i, s in enumerate(lore) if norm(fix(s["title"])) == key), None)
        grp = group_of[own] if own is not None else group_of[m["order"] - 1] if m["order"] else -1
        parts = []
        if grp >= 0:
            j = grp
            while j < len(lore) and (j == grp or lore[j]["level"] != "top"):
                s = lore[j]
                title = norm(fix(s["title"]))
                body = table_text(s["paras"]) if s.get("table") else "\n\n".join(paragraphs(s["paras"], lore=True))
                if j == grp:
                    if body:
                        parts.append(body)
                elif j == own or title not in names:
                    head = s["title"] if j == own else s["title"]
                    if body:
                        parts.append(f"{sentence(fix(head))}\n\n{body}")
                j += 1
        if own is not None and own != grp and group_of[own] != grp:
            parts.append("\n\n".join(paragraphs(lore[own]["paras"], lore=True)))
        texts.append("\n\n".join(p for p in parts if p).strip())
    return texts


def table_text(lines):
    """A dice table as paragraphs: the die header, then '• n. text' per row."""
    rows = []
    for l in sorted(lines, key=lambda x: (x.page, x.col, x.y)):
        if rows and l.page == rows[-1][2] and abs(l.y - rows[-1][0]) < 5:
            rows[-1][1].append(l)
        else:
            rows.append([l.y, [l], l.page])
    out = []
    for _, cells, _ in rows:
        cells.sort(key=lambda x: x.x)
        first = cells[0].text.strip()
        num = re.fullmatch(r"[\dlOS]{1,3}(?:\s*[-–—]\s*[\dlOS]{1,3})?", first)
        rest = fix(join_lines([c.text for c in (cells[1:] if num else cells)]))
        die = re.match(r"^(?:(.*?)\s)?[dl]([\dlO]{1,3})\b\s*(.*)$", rest)
        if num and rest:
            n = first.translate(str.maketrans("lOS", "105")).replace(" ", "")
            out.append(f"• {n}. {rest}")
        elif die and not out:
            head = " ".join(x for x in (die[1], die[3]) if x)
            out.append(f"d{die[2].translate(str.maketrans('lO', '10'))}: {head}")
        elif len(out) == 1 and out[0].startswith("d") and rest:
            out.append(f"• 1. {rest}")  # the OCR often loses the first row's "1"
        elif out and out[-1].startswith("•"):
            out[-1] += " " + rest
        elif rest:
            out.append(rest)
    return "\n\n".join(out)


def sentence(upper):
    s = upper.strip().lower()
    return s[:1].upper() + s[1:]


def proper_nouns(lore):
    """Words that the lore text capitalises mid-sentence (Tiamat, Orcus…)."""
    counts = {}
    for s in lore:
        for p in s["paras"]:
            for m in re.finditer(r"(?<=[a-záéíóúñ,;] )([A-ZÁÉÍÓÚÑ][\w'-]+|[a-záéíóúñ][\w'-]+)", p.text):
                w = m[1]
                k = norm(w)
                up, low = counts.get(k, (0, 0, w))[:2]
                if w[0].isupper():
                    counts[k] = (up + 1, low, w)
                else:
                    counts[k] = (up, low + 1, counts.get(k, (0, 0, w))[2])
    return {k: w for k, (up, low, w) in counts.items() if up >= 2 and up > low * 2}


# ---------------------------------------------------------------- spelling


def es_strings(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "es" and isinstance(v, str):
                yield v
            else:
                yield from es_strings(v)
    elif isinstance(o, list):
        for x in o:
            yield from es_strings(x)


def make_corrector(lines):
    extra = []
    content = os.path.join(ROOT, "content")
    for dirpath, _, files in os.walk(content):
        for f in files:
            if f.endswith(".json"):
                with open(os.path.join(dirpath, f), encoding="utf8") as fh:
                    data = json.load(fh)
                if isinstance(data, dict) and data.get("source") == "multiverso":
                    continue
                extra.extend(es_strings(data))
    return Corrector([fix(l.text) for l in lines], extra)


def correct(o, corrector, changes):
    """Spell-correct every Spanish string in place."""
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "es" and isinstance(v, str):
                new = corrector.text(v)
                if new != v:
                    for a, b in zip(v.split(" "), new.split(" ")):
                        if a != b:
                            changes[f"{a} → {b}"] = changes.get(f"{a} → {b}", 0) + 1
                o[k] = new
            else:
                correct(v, corrector, changes)
    elif isinstance(o, list):
        for x in o:
            correct(x, corrector, changes)


# ---------------------------------------------------------------- main


def main():
    pdf = sys.argv[1]
    debug = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == "--debug" else None
    lines = read_lines(pdf, FIRST, LAST)
    raw_monsters, lore = segment(lines)
    proper = proper_nouns(lore)
    texts = lore_for(raw_monsters, lore)
    taken = {}
    for f in os.listdir(OUT_DIR):
        if f.endswith(".json"):
            with open(os.path.join(OUT_DIR, f), encoding="utf8") as fh:
                taken[f[:-5]] = json.load(fh)["source"]
    corrector = make_corrector(lines)
    changes = {}
    built, report = [], []
    seen = set()
    for raw, text in zip(raw_monsters, texts):
        mon, problems = build(raw, proper, text)
        slug = slugify(mon["name"]["es"])
        if slug in seen or (taken.get(slug) not in (None, "multiverso")):
            slug += "-multiverso"
        seen.add(slug)
        mon["slug"], mon["id"] = slug, f"monster-{slug}"
        correct(mon, corrector, changes)
        mon = tidy_entry_names(apply_fixes(mon, MONSTER_FIXES.get(slug)))
        built.append(mon)
        if problems and slug not in MONSTER_FIXES:  # fixed by hand in overrides.py
            report.append((raw["page"], slug, problems))
    if debug:
        with open(debug, "w", encoding="utf8") as fh:
            json.dump({"monsters": built, "report": report, "changes": changes}, fh, ensure_ascii=False, indent=1)
        print(f"{len(built)} monstruos, {len(report)} con avisos → {debug}")
        return
    for f, src in taken.items():
        if src == "multiverso":
            os.remove(os.path.join(OUT_DIR, f + ".json"))
    for mon in built:
        with open(os.path.join(OUT_DIR, mon["slug"] + ".json"), "w", encoding="utf8", newline="\n") as fh:
            fh.write(json.dumps(mon, ensure_ascii=False, indent=2) + "\n")
    print(f"Multiverso cap. 2: {len(built)} monstruos ({len(report)} con avisos)")
    for r in report:
        print("  aviso", r)


if __name__ == "__main__":
    main()
