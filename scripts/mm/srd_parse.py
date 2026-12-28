"""Read the monster stat blocks of an SRD 5.2.1 PDF (English or Spanish edition).

The SRD text is clean, so fonts tell the parts apart:
  GillSans-SemiBold 14.8  stat block name      Optima-Italic 9     size/type line
  Optima-Bold 9           "AC", "HP"... labels  GillSans 12         section heading
  Optima-BoldItalic 9.5   entry name            Optima-Regular 9.5  body text
"""
import re
import pymupdf

KEYS = {
    "AC": "ac", "CA": "ac", "Initiative": "init", "Iniciativa": "init", "HP": "hp", "PG": "hp",
    "Speed": "speed", "Velocidad": "speed", "Skills": "skills", "Habilidades": "skills",
    "Vulnerabilities": "vul", "Vulnerabilidades": "vul", "Resistances": "res", "Resistencias": "res",
    "Immunities": "imm", "Inmunidades": "imm", "Gear": "gear", "Equipo": "gear",
    "Senses": "senses", "Sentidos": "senses", "Languages": "lang", "Idiomas": "lang",
    "CR": "cr", "VD": "cr",
}
SECTIONS = {
    "traits": "traits", "atributos": "traits", "rasgos": "traits", "actions": "actions", "acciones": "actions",
    "bonus actions": "bonusActions", "acciones adicionales": "bonusActions",
    "reactions": "reactions", "reacciones": "reactions",
    "legendary actions": "legendaryActions", "acciones legendarias": "legendaryActions",
}


def lines(doc, first, last):
    for pno in range(first, last):
        page = doc[pno]
        rows = []
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                spans = [s for s in l["spans"] if s["text"]]
                x0, y0, x1, y1 = l["bbox"]
                if not spans or y0 > 740 or not "".join(s["text"] for s in spans).strip():
                    continue
                rows.append((0 if x0 < 305 else 1, round(y1), x0, spans))
        rows.sort(key=lambda r: (r[0], r[1], r[2]))
        # Lines whose baselines differ by a point are one printed line.
        merged = []
        for r in rows:
            if merged and merged[-1][0] == r[0] and abs(merged[-1][1] - r[1]) <= 2:
                merged[-1][3].append((r[2], r[3]))
            else:
                merged.append([r[0], r[1], r[2], [(r[2], r[3])]])
        for col, y, x, parts in merged:
            parts.sort(key=lambda p: p[0])
            spans = []
            for i, (_, sp) in enumerate(parts):
                if i:
                    spans.append({"text": " ", "font": sp[0]["font"], "size": sp[0]["size"]})
                spans += sp
            yield pno + 1, parts[0][0] - (63 if col == 0 else 313), spans


def clean(t):
    t = t.replace("\t", " ").replace("\u200b", "")
    t = re.sub(r"[ \u00a0]+", " ", t)
    return re.sub(r" +([,.;:)])", r"\1", t).strip()


def join(a, b):
    """Append a printed line, undoing end-of-line hyphenation."""
    a = a.rstrip(" ")
    if a.endswith("\u00ad"):
        return a[:-1] + b.lstrip()
    if a.endswith("-") and re.search(r"[a-záéíóúñ]-$", a) and re.match(r"[a-z]", b.lstrip()):
        return a + "\u0001" + b.lstrip()  # maybe a real hyphen: decided in dehyphen()
    return a + (" " if a and not a.endswith("\n\n") else "") + b.lstrip()


def dehyphen(t, vocab):
    def fix(m):
        a, b = m.group(1), m.group(2)
        if f"{a}-{b}".lower() in vocab:
            return f"{a}-{b}"
        return a + b
    t = re.sub(r"([A-Za-zÀ-ÿ’']+)-\u0001([A-Za-zÀ-ÿ]+)", fix, t)
    return t.replace("-\u0001", "-").replace("\u0001", "")


def parse(path, first, last):
    doc = pymupdf.open(path)
    vocab = set()
    for p in doc:
        for w in re.findall(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)+(?!-)", p.get_text()):
            vocab.add(w.lower())
    out, cur, sec, key, entry = [], None, None, None, None
    group = ""
    prev_name = False
    for page, indent, spans in lines(doc, first, last):
        text = "".join(s["text"] for s in spans)
        s0 = next(s for s in spans if s["text"].strip())
        font, size = s0["font"], s0["size"]
        big = "GillSans-SemiBold" in font and "SC700" not in font
        if big and size > 16:
            group = clean(text); cur = None; prev_name = False
            continue
        if big and 14 < size < 16:
            if prev_name and cur:
                cur["name"] = clean(join(cur["name"], text))
                continue
            cur = {"name": clean(text), "group": group, "page": page, "sub": "", "f": {}, "abil": "",
                   "sections": {}, "legend": ""}
            out.append(cur); sec = key = entry = None; prev_name = True
            continue
        prev_name = False
        if cur is None:
            continue
        if "GillSans" in font and 11.5 < size < 12.5:
            name = clean(text).lower()
            if name not in SECTIONS:
                raise SystemExit(f"p{page}: section {name!r} in {cur['name']}")
            sec, entry, key = SECTIONS[name], None, None
            cur["sections"].setdefault(sec, [])
            continue
        if "GillSans" in font:
            if size > 8 and sec is None:
                cur["abil"] += " " + text
            continue
        if sec is None:
            if "Italic" in font and not cur["f"]:
                cur["sub"] = join(cur["sub"], text)
                continue
            for s in spans:
                if "Bold" in s["font"] and s["text"].strip():
                    k = s["text"].strip().rstrip(":").strip()
                    if k not in KEYS:
                        raise SystemExit(f"p{page}: label {k!r} in {cur['name']}")
                    key = KEYS[k]; cur["f"][key] = ""
                elif key:
                    cur["f"][key] = join(cur["f"][key], s["text"]) if s is s0 else cur["f"][key] + s["text"]
            continue
        # body of a section
        bold = "BoldItalic" in font
        if bold:
            name = ""; i = 0
            for i, s in enumerate(spans):
                if "BoldItalic" in s["font"] or not s["text"].strip():
                    name += s["text"]
                else:
                    break
            else:
                i = len(spans)
            rest = "".join(s["text"] for s in spans[i:])
            if entry and not entry["closed"]:
                entry["name"] = join(entry["name"], name)
            elif True:
                entry = {"name": name, "text": "", "closed": False}
                cur["sections"][sec].append(entry)
            entry["closed"] = bool(rest.strip()) or bool(re.search(r"[.:]\s*$", name))
            entry["text"] = join(entry["text"], rest) if rest.strip() else entry["text"]
        elif entry is None:
            cur["legend"] = join(cur["legend"], text)
        else:
            entry["closed"] = True
            if indent > 4 and entry["text"].rstrip()[-1:] in ".:”)" :
                entry["text"] = entry["text"].rstrip() + "\n\n"
            entry["text"] = join(entry["text"], text)
    fin = lambda t: "\n\n".join(clean(dehyphen(p, vocab)) for p in t.split("\n\n")).strip()
    res = []
    for m in out:
        if not m["f"].get("ac"):
            continue
        nums = re.findall(r"[+−-]?\d+", m["abil"])
        if len(nums) != 18:
            print("ABIL", m["name"], m["page"], m["abil"])
        res.append({
            "name": m["name"], "group": m["group"], "page": m["page"], "sub": fin(m["sub"]),
            **{k: fin(v) for k, v in m["f"].items()},
            "scores": [int(n) for n in nums[0::3]], "mods": nums[1::3], "saves": nums[2::3],
            "legend": fin(m["legend"]),
            "sections": {k: [{"name": re.sub(r"[.:]$", "", fin(e["name"])), "text": fin(e["text"])} for e in v]
                         for k, v in m["sections"].items()},
        })
    return res
