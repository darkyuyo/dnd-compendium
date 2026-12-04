"""Monstruos del Multiverso, capítulo 1 (Razas fantásticas) → content/species.json.

Adds 33 species with source "multiverso". The book is in Spanish; English
fields stay empty so the site falls back to the Spanish text. Idempotent:
replaces the earlier multiverso entries and keeps every other species.

Run: python -X utf8 scripts/multiverso/extract_races.py "<ruta al PDF>"
"""
import difflib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from extract_bestiary import ROOT, es_strings, is_noise, norm, slugify, table_text  # noqa: E402
from ocr_fix import Corrector, fix, join_lines  # noqa: E402
from pdf_lines import read_lines  # noqa: E402

FIRST, LAST = 6, 37
OUT = os.path.join(ROOT, "content", "species.json")

RACES = [
    "Aarakocra", "Aasimar", "Cambiante", "Centauro", "Duergar", "Eladrin", "Elfo marino", "Firbolg",
    "Genasí de agua", "Genasí de aire", "Genasí de fuego", "Genasí de tierra", "Githyanki", "Githzerai",
    "Gnomo de las profundidades", "Goblin", "Goliat", "Hada", "Hobgoblin", "Hombre lagarto", "Kenku",
    "Kobold", "Liebrén", "Minotauro", "Orco", "Osgo", "Replicante", "Sátiro", "Shadar-kai", "Tabaxi",
    "Tortoga", "Tritón", "Yuan-ti",
]
TRAIT_RE = re.compile(r"^([A-ZÁÉÍÓÚÑ][^.:;,!?()]{1,45}?(?: ?\([^)]{1,40}\))?)\.\s+(.+)$")
TOP_SIZE = 17
# Choices inside a trait ("elige una de las siguientes opciones"): kept in that trait.
OPTIONS = {
    "Alma Radiante", "Consunción Radiante", "Mortaja Necrótica",  # aasimar
    "Caza salvaje", "Dientes largos", "Paso rápido", "Piel de bestia",  # cambiante
    "Otoño", "Invierno", "Primavera", "Verano",  # eladrin
    "Hospitalidad", "Pasaje", "Rencor",  # hobgoblin
    "Talento artesano", "Tenacidad", "Hechicería Dracónica",  # kobold
}
# OCR slips in this chapter that the generic fixer and corrector miss.
RACE_FIXES = [
    ("Lin;Ve", "Linaje"), ("Linlfie", "Linaje"), ("LinajeFeérico", "Linaje Feérico"), ("MortYa", "Mortaja"),
    ("Camulllfie", "Camuflaje"), ("MáĤica", "Mágica"), ("MáÑica", "Mágica"), ("T nteligencia", "Inteligencia"),
    ("brillantq", "brillante"), ("Mandlbulas", "Mandíbulas"), ("Martil/eantes", "Martilleantes"),
    ("Psfquica", "Psíquica"), ("dɹño", "daño"), ("juego de Pies", "Juego de Pies"),
    ("Manual del]u¡jador", "Manual del jugador"), ("fueé<J feérico", "fuego feérico"), ("aáJ'andar", "agrandar"),
    (" òs ", " es "), ("Jos colores", "los colores"), ("resoluci9n", "resolución"), ("frro", "frío"),
    ("oxfgeno", "oxígeno"), ("entre sf.", "entre sí."), ("col or", "color"), ("arcoí ris", "arcoíris"),
    ("distintas en l.", "distintas en 1."), ("es O.", "es 0."), ("que O.", "que 0."), ("será O", "será 0"),
    ("Investigación,Juego", "Investigación, Juego"), ("gen así", "genasí"), ("La inteligencia", "La Inteligencia"),
    ("Jos ", "los "), ("cua9do", "cuando"), ("normaL", "normal"), ("muevas O m", "muevas 0 m"),
    ("mágica mente", "mágicamente"), ("lolth", "Lolth"), (". la mayoría", ". La mayoría"), ("shadar-kaí", "shadar-kai"),
    (" aJ ", " al "), ("cuaJ", "cual"), ("Manual deljtJ8ador", "Manual del jugador"), ("maraviiJas", "maravillas"),
    ("+tu", "+ tu"), ("competencia+ tu", "competencia + tu"), ("3m", "3 m"),
]


def race_fix(t):
    for a, b in RACE_FIXES:
        t = t.replace(a, b)
    return t


def race_name(heading):
    key = norm(fix(heading)).replace("U", "O") if heading.strip()[:1] in "ÜüU" else norm(fix(heading))
    key = key.replace("ATRIBUTOS DE LOS ", "").replace("ATRIBUTOS DE LAS ", "")
    cands = {norm(r): r for r in RACES}
    plural = {norm(r) + "S": r for r in RACES} | {norm(r) + "ES": r for r in RACES}
    plural |= {"GENASIES DE " + k.split(" DE ")[1]: v for k, v in cands.items() if k.startswith("GENASI DE")}
    plural |= {"HOMBRES LAGARTO": "Hombre lagarto", "ELFOS MARINOS": "Elfo marino", "LIEBRENES": "Liebrén",
               "GNOMOS DE LAS PROFUNDIDADES": "Gnomo de las profundidades", "TRITONES": "Tritón", "SHADAR KAI": "Shadar-kai"}
    if key in cands:
        return cands[key]
    if key in plural:
        return plural[key]
    best = difflib.get_close_matches(key, list(cands) + list(plural), n=1, cutoff=0.75)
    if best:
        return cands.get(best[0]) or plural[best[0]]
    return None


def is_junk(l):
    t = l.text.strip()
    if re.match(r"^CAP.TULO\s*[l1]", t) or (l.y > 725 and re.fullmatch(r"[\dlO]{1,3}", t)):
        return True
    if is_noise(t):
        return True
    return len(re.sub(r"[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]", "", t)) < 2


def is_heading(l):
    t = l.text.strip()
    if not (12.5 <= l.size < 13.6 or l.size >= TOP_SIZE) or not re.search(r"[A-Z]{2}", t):
        return False
    # OCR lowercases some capitals in headings ("KüBOLD", "YuAN-TI")
    lower = re.findall(r"[a-záéíóúñü]", t)
    return len(lower) <= 1


def is_table_title(lines, i):
    t = fix(lines[i].text)
    if t.upper() != t or len(re.findall(r"[A-ZÁÉÍÓÚÑ]{3,}", t)) < 2 or lines[i].size >= 12.5:
        return False
    nxt = " ".join(x.text for x in lines[i + 1 : i + 4])
    return bool(re.search(r"(^|\s)[dl]\s?[\dlO]{1,3}\b", nxt))


def collect(lines):
    """Rules intro, then per race: lore lines, tables and attribute lines."""
    rules = {}  # heading → lines of "Creación de tu personaje"
    races = []  # {"name", "lore": [lines|table], "own": {genasí kind: lines}, "attrs": [lines]}
    group = None  # current top-level heading block
    target = None  # list receiving lines
    table = None
    i, n = 0, len(lines)
    while i < n:
        l = lines[i]
        t = l.text.strip()
        if table is not None and (l.page, l.col) == table["at"] and re.fullmatch(r"[\dlOS]{1,3}", t):
            table["lines"].append(l)
            i += 1
            continue
        if not is_heading(l) and is_junk(l):
            i += 1
            continue
        if is_heading(l):
            title = t
            while i + 1 < n and is_heading(lines[i + 1]) and abs(lines[i + 1].size - l.size) < 0.5 and lines[i + 1].y - lines[i].y < 22:
                i += 1
                title += " " + lines[i].text.strip()
            table = None
            key = norm(fix(title))
            if l.size >= TOP_SIZE and not key.startswith("ATRIBUTOS"):
                name = race_name(title)
                if name or key.startswith("GENASI"):
                    group = {"name": name, "lore": [], "attrs": None, "title": title}
                    races.append(group)
                    target = group["lore"]
                else:
                    target = None  # chapter title
            elif key.startswith("ATRIBUTOS"):
                name = race_name(title)
                if group is not None and (group["name"] is None or group["attrs"] is not None):
                    # genasíes: one block per element, sharing the group lore
                    base = group if group["name"] is None else group.get("base", group)
                    group = {"name": name, "lore": [], "attrs": [], "title": title, "base": base}
                    races.append(group)
                elif group is not None:
                    group["attrs"] = []
                target = group["attrs"] if group is not None else None
            elif group is None:
                rules[title] = []
                target = rules[title]
            else:
                target = group["lore"]
                target.append(("heading", title))
            i += 1
            continue
        if is_table_title(lines, i):
            title = t
            while i + 1 < n and lines[i + 1].text.upper() == lines[i + 1].text and re.search(r"[A-Z]{3}", lines[i + 1].text) \
                    and not re.match(r"^[dl][\dlO]{1,3}\b", lines[i + 1].text) and lines[i + 1].y - lines[i].y < 14:
                i += 1
                title += " " + lines[i].text.strip()
            table = {"title": title, "lines": [], "at": (l.page, l.col)}
            if group is not None:
                group["lore"].append(("table", table))
            i += 1
            continue
        if table is not None:
            if (l.page, l.col) == table["at"] and not TRAIT_RE.match(fix(t)) and not t.startswith("Como "):
                if len(t) < 70 or re.fullmatch(r"[\dlOS]{1,3}", t):
                    table["lines"].append(l)
                    i += 1
                    continue
            table = None
        # art captions: short upper-case lines
        letters = re.findall(r"[A-Za-zÁÉÍÓÚÑÜáéíóúñü]", t)
        if letters and sum(c.isupper() for c in letters) / len(letters) > 0.7 and len(letters) > 3:
            i += 1
            continue
        if target is not None:
            target.append(l)
        i += 1
    return rules, races


def lore_paragraphs(items):
    out, buf, prev = [], [], None

    def flush():
        if buf:
            out.append(fix(join_lines([x.text for x in buf])))
            buf.clear()

    for it in items:
        if isinstance(it, tuple):
            flush()
            kind, val = it
            if kind == "heading":
                out.append(sentence(fix(val)))
            else:
                out.append(sentence(fix(val["title"])))
                out.append(table_text(val["lines"]))
            prev = None
            continue
        l = it
        if prev is not None:
            same = (l.page, l.col) == (prev.page, prev.col)
            ended = prev.text.rstrip()[-1:] in ".:!?\"»”)"
            if (same and (l.y - prev.y > 14.5 or (l.x - prev.x > 4 and ended))) or (not same and ended and l.text[:1].isupper()):
                flush()
        buf.append(l)
        prev = l
    flush()
    return [p for p in out if p]


def traits_from(lines):
    """Attribute lines → (own lore paragraphs, [[name, text]])."""
    paras = []
    prev = None
    for l in lines:
        t = fix(l.text)
        ended = prev is not None and prev.text.rstrip()[-1:] in ".:)"
        new = prev is None or (ended and (TRAIT_RE.match(t) or t.startswith("Como ") or t.startswith("La Inteligencia")))
        if ended and (l.page, l.col) == (prev.page, prev.col) and l.y - prev.y > 14.5:
            new = True
        if ended and (l.page, l.col) != (prev.page, prev.col) and t[:1].isupper():
            new = True
        if new:
            paras.append([l])
        else:
            paras[-1].append(l)
        prev = l
    paras = [fix(join_lines([x.text for x in p])) for p in paras]
    own, traits, started, options = [], [], False, False
    option_names = {norm(o) for o in OPTIONS}
    for p in paras:
        if re.match(r"^Como .{2,40}, tienes los siguientes atributos", p):
            started = True
            continue
        m = TRAIT_RE.match(p)
        if not started:
            if m and m[1] in ("Tipo de criatura", "Tamaño"):
                started = True
            else:
                own.append(p)
                continue
        if traits and traits[-1][1].rstrip().endswith(":"):
            options = True
        if m and options and norm(m[1]) in option_names:
            traits[-1][1] += "\n\n" + p
        elif m:
            options = False
            traits.append([m[1], m[2]])
        elif traits and (len(p.split()) < 4 or (len(p) < 60 and re.search(r"[a-z]\d|\d[a-z]|[a-z][A-Z]", p))):
            continue  # page numbers and handwriting scraps
        elif traits and len(p) > 400 and traits[-1][1].rstrip()[-1:] in ".)" and not options:
            own.append(p)  # an untitled sidebar (e.g. the origin of the elves)
        elif traits:
            ended = traits[-1][1].rstrip()[-1:] in ".:)!?"
            traits[-1][1] += ("\n\n" if ended else " ") + p
        else:
            own.append(p)
    return own, traits


def sentence(upper):
    s = upper.strip().lower()
    return s[:1].upper() + s[1:]


def build(races, rules, corrector):
    rules_text = []
    for title in ("MEJORAS DE CARACTERÍSTICAS", "IDIOMAS"):
        k = next((k for k in rules if norm(k) == norm(title)), None)
        if k:
            rules_text.append(sentence(title))
            rules_text.append(" ".join(lore_paragraphs(rules[k])))
    out = []
    for r in races:
        if r["name"] is None:
            continue
        base_lore = lore_paragraphs(r["base"]["lore"]) if "base" in r else []
        own_lore = lore_paragraphs(r["lore"]) if "base" not in r else []
        attr_own, traits = traits_from(r["attrs"] or [])
        fields = {}
        rest = []
        for name, text in traits:
            if name in ("Tipo de criatura", "Tamaño", "Velocidad"):
                fields[name] = text
            else:
                rest.append([name, text])
        ctype_text = fields.get("Tipo de criatura", "Eres humanoide.")
        ctype = re.sub(r"^Eres (un |una )?", "", ctype_text).split(".")[0]
        ctype = ctype[:1].upper() + ctype[1:]
        if re.search(r"\.\s+\S", ctype_text):  # "También se te considera elfo…"
            rest.insert(0, ["Tipo de criatura", ctype_text])
        size_text = re.sub(r"^Eres (de tamaño )?", "", fields.get("Tamaño", "")).strip()
        size = size_text.split(".")[0]
        if re.search(r"\.\s+\S", size_text):  # "Eliges el tamaño cuando seleccionas esta raza."
            rest.insert(0, ["Tamaño", fields["Tamaño"]])
        speed_text = fields.get("Velocidad", "")
        sm = re.search(r"(\d+(?:,\d+)?) ?m", speed_text)
        speed = f"{sm[1]} m" if sm else speed_text
        if speed_text and not re.fullmatch(r"Tu velocidad caminando es de \d+(,\d+)? ?m\.", speed_text):
            rest.insert(0, ["Velocidad", speed_text])
        desc = base_lore + own_lore + attr_own + rules_text
        slug = slugify(r["name"])
        sp = {
            "id": f"species-{slug}",
            "slug": slug,
            "name": {"es": r["name"], "en": ""},
            "creatureType": {"es": ctype, "en": ""},
            "size": {"es": size, "en": ""},
            "speed": {"es": speed, "en": ""},
            "description": {"es": "\n\n".join(desc), "en": ""},
            "traits": [{"name": {"es": a, "en": ""}, "description": {"es": b, "en": ""}} for a, b in rest],
            "source": "multiverso",
        }
        for s in [sp]:
            fix_strings(s, corrector)
        out.append(sp)
    return out


def fix_strings(o, corrector):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "es" and isinstance(v, str):
                o[k] = race_fix(corrector.text(race_fix(v)))
            else:
                fix_strings(v, corrector)
    elif isinstance(o, list):
        for x in o:
            fix_strings(x, corrector)


def main():
    pdf = sys.argv[1]
    lines = read_lines(pdf, FIRST, LAST)
    for l in lines:
        l.text = race_fix(l.text)
    rules, races = collect(lines)
    with open(OUT, encoding="utf8") as fh:
        species = json.load(fh)
    others = [s for s in species if s.get("source") != "multiverso"]
    extra = [s for d in others for s in es_strings(d)]
    corrector = Corrector([fix(l.text) for l in lines] + [fix(l.text) for l in read_lines(pdf, 38, 120)], extra)
    built = build(races, rules, corrector)
    taken = {s["slug"] for s in others}
    for s in built:
        if s["slug"] in taken:
            s["slug"] += "-multiverso"
            s["id"] = f"species-{s['slug']}"
    names = [s["name"]["es"] for s in built]
    missing = [r for r in RACES if r not in names]
    if "--debug" in sys.argv:
        json.dump(built, open(sys.argv[sys.argv.index("--debug") + 1], "w", encoding="utf8"), ensure_ascii=False, indent=1)
        print(len(built), "razas; faltan:", missing)
        return
    with open(OUT, "w", encoding="utf8", newline="\n") as fh:
        fh.write(json.dumps(others + built, ensure_ascii=False, indent=2) + "\n")
    print(f"Multiverso cap. 1: {len(built)} razas" + (f" (faltan: {missing})" if missing else ""))


if __name__ == "__main__":
    main()
