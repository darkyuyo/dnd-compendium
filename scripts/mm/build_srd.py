"""Write the Monster Manual monsters that are in the free SRD 5.2.1 to content/monsters.

usage: python -X utf8 build_srd.py <SRD_CC_v5.2.1.pdf> <SP_SRD_CC_v5.2.1.pdf>

Both PDFs come from https://www.dndbeyond.com/srd (CC-BY-4.0). The two editions sort
everything alphabetically in their own language, so monsters are paired by their
numbers and the entries inside each section by numbers plus how often two names meet.
Replaces only the files it writes (source "mm").
"""
import collections, itertools, json, os, re, sys, unicodedata
from srd_parse import parse

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
OUT = os.path.join(ROOT, "content/monsters")
# Name pairs the numbers alone get wrong.
FORCED = {"Guiding Light": "Luz guía", "Pounce": "Abalanzarse"}
SECS = ["traits", "actions", "bonusActions", "reactions", "legendaryActions"]


def slugify(s):
    s = unicodedata.normalize("NFD", s.lower().replace("’", "").replace("'", ""))
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in s if unicodedata.category(c) != "Mn")).strip("-")


def up(s):
    return s[:1].upper() + s[1:]


def sig(m):
    return (m["ac"].split()[0], re.sub(r"\s", "", m["hp"]), tuple(m["scores"]), m["cr"].split()[0])


def nums(text):
    """Language-independent fingerprint: dice, DCs/bonuses; distances are left out."""
    t = text.replace("−", "-").replace("\u00a0", " ")
    dice = re.findall(r"\d+d\d+(?: ?[+-] ?\d+)?", t)
    dcs = re.findall(r"(?:DC|CD) (\d+)", t)
    att = re.findall(r"[+-]\d+", re.sub(r"\([^)]*d\d[^)]*\)", "", t))
    return tuple(sorted(re.sub(" ", "", d) for d in dice)), tuple(sorted(dcs)), tuple(sorted(att))


def paren(n):
    return tuple(re.findall(r"\d+", n))


def align(pairs):
    seen = collections.Counter()

    def score(a, b):
        base = lambda n: re.sub(r"\s*\(.*", "", n)
        s = 0
        if (base(a["name"]) in FORCED) and FORCED[base(a["name"])] != base(b["name"]):
            s -= 50
        s += 6 if nums(a["text"]) == nums(b["text"]) else -6
        s += 3 if paren(a["name"]) == paren(b["name"]) else -5
        s += min(seen[base(a["name"]), base(b["name"])], 8) * 1.5
        s -= abs(len(a["text"]) * 1.1 - len(b["text"])) / 60
        return s, (base(a["name"]), base(b["name"]))

    result = {}
    for round_ in range(4):
        new = collections.Counter()
        for i, (e, s) in enumerate(pairs):
            for sec in SECS:
                A, B = e["sections"].get(sec, []), s["sections"].get(sec, [])
                if len(A) != len(B):
                    if round_ == 0:
                        print("COUNT", e["name"], sec, [x["name"] for x in A], [x["name"] for x in B])
                    continue
                if not A:
                    continue
                sc = [[score(a, b)[0] for b in B] for a in A]
                # Exact assignment: sections are short enough (n <= 8).
                best = max(itertools.permutations(range(len(B))), key=lambda p: sum(sc[k][p[k]] for k in range(len(A))))
                result[i, sec] = best
                w = 1 if len(A) > 1 else 3
                for k, j in enumerate(best):
                    new[score(A[k], B[j])[1]] += w
        seen = new
    return result, seen


def split_en(sub):
    head, al = sub.rsplit(", ", 1)
    m = re.match(r"((?:Tiny|Small|Medium|Large|Huge|Gargantuan)(?: or (?:Tiny|Small|Medium|Large|Huge|Gargantuan))?) (.*)", head)
    return m.group(1), m.group(2), al


SZ = r"(?:Diminut[oa]|Pequeñ[oa]|Median[oa]|Grande|Enorme|Gargantues[a-z]+)"


def split_es(sub):
    head, al = sub.rsplit(", ", 1)
    m = re.search(rf"\s*\b({SZ}(?: [ou] {SZ})?)\b", head)
    size = re.sub(r"(Diminut|Pequeñ|Median|Gargantuesc)a", r"\1o", m.group(1))
    typ = (head[:m.start()] + head[m.end():]).strip()
    al = al.replace("legal malvada", "legal malvado").replace("caótica", "caótico").replace("malvada", "malvado").replace("buena", "bueno")
    return size, up(typ), up(al)


AB = {"en": ["Str", "Dex", "Con", "Int", "Wis", "Cha"], "es": ["Fue", "Des", "Con", "Int", "Sab", "Car"]}


def saves(m, lang):
    return ", ".join(f"{AB[lang][i]} {s}" for i, (md, s) in enumerate(zip(m["mods"], m["saves"])) if md != s)


# "At Will:", "2/Day Each:", "1/Day:" start a new line of a spell list.
def spells(t, lang):
    if lang == "en":
        return re.sub(r"\s+((?:At Will|\d/Day(?: Each)?):)", r"\n\1", t)
    return re.sub(r"\s+((?:A voluntad|\d/día(?: cada uno)?):)", r"\n\1", t)


def build(e, s, order):
    f = lambda k, fn=lambda x: x: {"es": up(fn(s[k])), "en": fn(e[k])}
    se, te, ae = split_en(e["sub"]); ss, ts, as_ = split_es(s["sub"])
    slug = slugify(e["name"])
    m = {
        "id": f"monster-{slug}", "slug": slug, "name": {"es": s["name"], "en": e["name"].replace("’", "'")},
        "size": {"es": ss, "en": se}, "type": {"es": ts, "en": te}, "alignment": {"es": as_, "en": ae},
        "armorClass": int(e["ac"].split()[0]), "hitPoints": e["hp"], "initiative": e["init"], "speed": f("speed"),
        "abilityScores": dict(zip(["str", "dex", "con", "int", "wis", "cha"], e["scores"])),
    }
    if saves(e, "en"):
        m["savingThrows"] = {"es": saves(s, "es"), "en": saves(e, "en")}
    for k, name in [("skills", "skills"), ("vul", "vulnerabilities"), ("res", "resistances"), ("imm", "immunities"), ("gear", "gear")]:
        if e.get(k):
            m[name] = f(k)
        assert bool(e.get(k)) == bool(s.get(k)), (e["name"], k)
    m["senses"] = f("senses"); m["languages"] = f("lang")
    m["challengeRating"] = e["cr"].split()[0]
    m["proficiencyBonus"] = re.search(r"PB (\+\d+)", e["cr"]).group(1)
    for sec in SECS:
        A, B = e["sections"].get(sec, []), s["sections"].get(sec, [])
        p = order.get(sec) or range(len(A))
        # Spanish order rules: it is the site's main language.
        items = [(B[j], A[k]) for k, j in enumerate(p)]
        items.sort(key=lambda it: B.index(it[0]))
        m[sec] = [{"name": {"es": b["name"], "en": a["name"]},
                   "description": {"es": spells(b["text"], "es"), "en": spells(a["text"], "en")}} for b, a in items]
    if e["legend"]:
        he, te_ = e["legend"].split(". ", 1); hs, ts_ = s["legend"].split(". ", 1)
        m["legendaryActions"].insert(0, {"name": {"es": hs, "en": he}, "description": {"es": ts_, "en": te_}})
    m["source"] = "mm"
    return m


if __name__ == "__main__":
    en = parse(sys.argv[1], 253, 364); es = parse(sys.argv[2], 278, 398)
    by = {sig(m): m for m in es}
    pairs = [(m, by[sig(m)]) for m in en]
    assert len(pairs) == len(by) == 330
    result, seen = align(pairs)
    if "--names" in sys.argv:
        d = collections.defaultdict(list)
        for (a, b), n in seen.items():
            d[a].append(f"{b}×{n}")
        for a in sorted(d):
            print(a, "=", " | ".join(d[a]))
    if "--write" in sys.argv:
        for i, (e, s) in enumerate(pairs):
            m = build(e, s, {sec: result.get((i, sec)) for sec in SECS})
            with open(os.path.join(OUT, m["slug"] + ".json"), "w", encoding="utf8", newline="\n") as fh:
                fh.write(json.dumps(m, ensure_ascii=False, indent=2).replace("\u00ad", "") + "\n")
        print("written", len(pairs))
