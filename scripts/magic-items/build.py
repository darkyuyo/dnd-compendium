"""Write content/magic-items.json.

usage: python -X utf8 build.py <SRD_CC_v5.2.1.pdf> <SP_SRD_CC_v5.2.1.pdf>

- 258 items come verbatim from the SRD 5.2.1 (CC-BY-4.0), both editions, paired with names.json.
- extra/*.txt: items that are only in the DMG 2024, the Eberron book or Adventures in Faerûn, summarised in Spanish.
  Block: "## Nombre | English Name | Tipo, rareza (requiere sintonización…)" and one paragraph per line.
"""
import glob, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from srd_items import parse
from srd_parse import dehyphen
from tables import flatten
sys.path.insert(0, os.path.join(HERE, "../mm"))
from build_srd import slugify

# DMG name of the items that the SRD renames
AKA = {"Apparatus of the Crab": "Apparatus of Kwalish", "Dragon Orb": "Orb of Dragonkind", "Efficient Quiver": "Quiver of Ehlonna",
       "Feather Token": "Quaal's Feather Token", "Handy Haversack": "Heward's Handy Haversack", "Instant Fortress": "Daern's Instant Fortress",
       "Iron Bands": "Iron Bands of Bilarro", "Marvelous Pigments": "Nolzur's Marvelous Pigments", "Mysterious Deck": "Deck of Many Things"}
CATS = {"Objeto maravilloso": ("wondrous", "Wondrous Item"), "Arma": ("weapon", "Weapon"), "Armadura": ("armor", "Armor"), "Poción": ("potion", "Potion"),
        "Anillo": ("ring", "Ring"), "Varita": ("wand", "Wand"), "Bastón": ("staff", "Staff"), "Vara": ("rod", "Rod"), "Pergamino": ("scroll", "Scroll")}
RAR = [("infrecuente", "uncommon"), ("común", "common"), ("muy rar[oa]", "very-rare"), ("rar[oa]", "rare"),
       ("legendari[oa]", "legendary"), ("artefacto", "artifact"), ("rareza variable", "varies")]
ORDER = ["common", "uncommon", "rare", "very-rare", "legendary", "artifact", "varies"]
ENSPELLED = ["Nivel, rareza, CD de salvación y bonificador de ataque"] + [
    f"• {n} — {r}, CD {cd}, {b}" for n, r, cd, b in (
        ("Truco o nivel 1", "infrecuente", 13, "+5"), ("Nivel 2", "rara", 13, "+5"), ("Nivel 3", "rara", 15, "+7"),
        ("Nivel 4", "muy rara", 15, "+7"), ("Nivel 5", "muy rara", 17, "+9"), ("Nivel 6", "legendaria", 17, "+9"),
        ("Niveles 7 y 8", "legendaria", 18, "+10"))]
END = re.compile(r"[.:!?)”»]$")


def rarities(t):
    t = re.sub(r"\(requiere.*", "", t)
    t = re.sub(r"^[^,(]*(\([^)]*\))?,", "", t, count=1)
    out = set()
    for pat, key in RAR:
        t, n = re.subn(r"\b" + pat + r"\b", " ", t)
        if n:
            out.add(key)
    return sorted(out, key=ORDER.index)


def tidy(lines, vocab):
    """Undo line breaks that the hanging indents and column breaks left behind."""
    out = []
    for l in lines:
        l = re.sub(r"\s+", " ", dehyphen(l, vocab)).strip()
        l = re.sub(r"^• (\d\d–\d\d) (?!—)", r"• \1 — ", l)
        if out:
            p, bare = out[-1], re.sub(r"^• ", "", l)
            open_ = not END.search(p) and len(p) > 30
            if open_ and (bare[:1].islower() or (not l.startswith("•") and (". " in p or len(p) > 60 or p.count("(") > p.count(")")))) \
                    and not re.match(r"(CA:|AC \d|PG:|HP|Vel|Speed|Inm|Imm|Sent|Sens|Idi|Lang|VD|CR )", l):
                out[-1] = p[:-1] + bare if re.search(r"[a-z]-$", p) else p + " " + bare
                continue
        out.append(l)
    return out


def fix(name, lines, lang):
    es = lang == "es"
    out = []
    skip = False
    for l in lines:  # stat blocks inside an item become one short paragraph
        if re.match(r"(CA: 20|AC 20) ", l):
            skip = True
            out += ["Avatar de la muerte",
                    "• Muerto viviente Mediano, neutral malvado — CA 20; Iniciativa +3 (13); PG: la mitad de los máximos de su invocador; velocidad 18 m, volar 18 m (levitar); todas las características 16 (+3)",
                    "• Inmunidades — necrótico, veneno; asustado, cansancio, envenenado, hechizado, inconsciente, paralizado, petrificado",
                    "• Sentidos e idiomas — visión verdadera 18 m, Percepción pasiva 13; todos los idiomas que conozca su invocador"] if es else [
                    "Avatar of Death",
                    "• Medium Undead, Neutral Evil — AC 20; Initiative +3 (13); HP half the HP maximum of its summoner; Speed 60 ft., Fly 60 ft. (hover); all ability scores 16 (+3)",
                    "• Immunities — Necrotic, Poison; Charmed, Exhaustion, Frightened, Paralyzed, Petrified, Poisoned, Unconscious",
                    "• Senses and languages — Truesight 60 ft., Passive Perception 13; all languages known to its summoner"]
        elif re.match(r"(CA: 11|AC 11) ", l):
            skip = True
            out.append("• Mosca gigante (bestia Grande, sin alineamiento) — CA 11; Iniciativa +1 (11); PG 19 (3d10 + 3); velocidad 9 m, volar 18 m; Fue 14 (+2), Des 13 (+1), Con 13 (+1), Int 2 (−4), Sab 10 (+0), Car 3 (−4); visión en la oscuridad 18 m, Percepción pasiva 10; VD 0" if es else
                       "• Giant Fly (Large Beast, Unaligned) — AC 11; Initiative +1 (11); HP 19 (3d10 + 3); Speed 30 ft., Fly 60 ft.; Str 14 (+2), Dex 13 (+1), Con 13 (+1), Int 2 (−4), Wis 10 (+0), Cha 3 (−4); Darkvision 60 ft., Passive Perception 10; CR 0")
        if not skip:
            out.append(l)
        if re.match(r"(VD: |CR )", l):
            skip = False
    out = [re.sub(r" (Muerto viviente Mediano, neutral malvado|Medium Undead, Neutral evil|Bestia Grande, sin alineamiento|Large Beast, Unaligned)$", "", l, flags=re.I) for l in out]
    out = [l for l in out if l not in ("• Atributos", "• Acciones", "• Traits", "• Actions")]
    two = {"Bastón de escarcha", "Bastón de fuego", "Staff of Frost", "Staff of Fire"}
    if name in two:
        out = [x for l in out for x in ([f"• {a.strip()} — {n}" for a, n in re.findall(r"([^\d—•]+?) (?:— )?(\d)(?= |$)", l[2:])] if l.startswith("•") else [l])]
    if name == "Munición asesina":
        rows = [re.findall(r"(\d\d–\d\d) ([^\d]+)", l) for l in out if l.startswith("•")]
        out = [l for l in out if not l.startswith("•")] + [f"• {r[k][0]} — {r[k][1].replace('—', '').strip()}" for k in (0, 1) for r in rows if len(r) > k]
    if name == "Alfombra voladora":
        out = [re.sub(r"^• (\S+) (?:— )?(.+? m) (\d+ kg) (\d+ m)$", r"• \1 — Tamaño: \2; Capacidad: \3; Velocidad volando: \4", l) for l in out]
    if name == "Pergamino de conjuro":
        out = [re.sub(r"^• (Truco|\d) (.+?) — CD de: (\d+); Bonificador: (\S+)", r"• \1 — Rareza: \2; CD de salvación: \3; Bonificador de ataque: \4", l) for l in out]
    if name in ("Baraja misteriosa", "Mysterious Deck"):
        out = [re.sub(r"^• (—|\d\d–\d\d) — (\d\d–\d\d) ([^:]+)$", (r"• \3 — 13 cartas: \1; 22 cartas: \2" if es else r"• \3 — 13 cards: \1; 22 cards: \2"), l) for l in out]
    if name == "Túnica de objetos útiles":
        out = [x for l in out for x in (["• Vara", l[7:]] if l.startswith("• Vara Además") else [l])]
    return out


def crab(items, lang):
    """In both PDFs the last column of this table falls inside another item."""
    by = {i["name"]: i for i in items}
    a, e = (by["Aparato del crustáceo"], by["Arco de energía"]) if lang == "es" else (by["Apparatus of the Crab"], by["Armor of Resistance"])
    words = ("Arriba", "Abajo") if lang == "es" else ("Up", "Down")
    down = [l for l in e["lines"] if l.startswith("•") and not re.match(r"• \d", l)]
    e["lines"] = [l for l in e["lines"] if l not in down]
    if lang == "es":
        k = next(i for i, l in enumerate(e["lines"]) if l.startswith("daño. Si la flecha"))
        e["lines"][k - 1] += " " + e["lines"].pop(k)
    ups = [i for i, l in enumerate(a["lines"]) if re.match(r"• \d+ — ", l)]
    assert len(down) == len(ups) == 10, (len(down), len(ups))
    for i, d in zip(ups, down):
        n, up = a["lines"][i].split(" — ", 1)
        a["lines"][i] = f"{n} — {words[0]}: {up} {words[1]}: {d[2:]}"
    tail = a["lines"][-1]
    if tail[0].islower():
        j = next(i for i in range(len(a["lines"]) - 2, -1, -1) if not a["lines"][i].startswith("•") and not END.search(a["lines"][i]) and len(a["lines"][i]) > 40)
        a["lines"][j] += " " + a["lines"].pop()


def srd(path, title, first, last, lang):
    items, vocab = parse(path, title, first, last)
    items = items[:258]
    for i in items:
        i["lines"] = flatten(i["body"])
    crab(items, lang)
    for i in items:
        i["name"] = i["name"].replace("\u00ad", "").replace("’", "'"); i["type"] = i["type"].replace("\u00ad", "")
        m = re.match(r"(.*?(?:Common|Uncommon|Rare|Legendary|Varies|Artifact)(?: \([^)]*\))*) ([A-Z].*)$", i["type"]) if lang == "en" else None
        if m and not m[2].startswith(("Rare", "or ", "(")):  # first body line set in the type's font
            i["type"] = m[1]
            i["lines"][0] = m[2] + " " + i["lines"][0]
        i["text"] = "\n\n".join(fix(i["name"], tidy(i["lines"], vocab), lang))
    return {i["name"]: i for i in items}


def item(es, en, tes, ten, des, den, source, aka=None):
    cat = CATS[re.match(r"[^,(]+", tes).group().strip()][0]
    out = {"id": "magic-" + slugify(es), "slug": slugify(es), "name": {"es": es, "en": en}}
    if aka:
        out["aka"] = aka
    r = rarities(tes)
    assert r, tes
    return out | {"category": cat, "type": {"es": tes, "en": ten}, "rarity": r, "attunement": "requiere sintonización" in tes,
                  "description": {"es": des, "en": den}, "source": source}


def main(en_pdf, es_pdf):
    en = srd(en_pdf, "Magic Items A", 208, 254, "en")
    es = srd(es_pdf, "Objetos mágicos de la A", 226, 278, "es")
    names = {k.replace("’", "'"): v.replace("\u00ad", "") for k, v in json.load(open(os.path.join(HERE, "names.json"), encoding="utf8")).items()}
    out = [item(v, k, es[v]["type"], en[k]["type"], es[v]["text"], en[k]["text"], "dmg2024", AKA.get(k)) for k, v in names.items()]
    ten = json.load(open(os.path.join(HERE, "types-en.json"), encoding="utf8"))
    spells = {x["name"]["en"].replace("’", "'").lower(): x["name"]["es"][0].lower() + x["name"]["es"][1:]  # "*Spell Name*" in extra/
              for x in json.load(open(os.path.join(HERE, "../../content/spells.json"), encoding="utf8"))}
    for f in sorted(glob.glob(os.path.join(HERE, "extra", "*.txt"))):
        src = next((s for s in ("eberron", "faerun", "arcana", "heroes", "warcraft", "lorwyn", "witchlight") if s in os.path.basename(f)), "dmg2024")
        for b in re.split(r"^## ", open(f, encoding="utf8").read(), flags=re.M)[1:]:
            head, *lines = b.strip().split("\n")
            n, e, t = [x.strip() for x in head.split(" | ")]
            body = [x for l in lines for x in (ENSPELLED if l == "@enspelled" else [l])]
            body = [re.sub(r"\*([A-Z][^*]+)\*", lambda m: spells[m[1].lower()], l) for l in body]
            out.append(item(n, e, t, ten[e], "\n\n".join(body), "", src))
    out.sort(key=lambda i: i["slug"])
    assert len({i["slug"] for i in out}) == len(out), "slug repetido"
    p = os.path.join(HERE, "../../content/magic-items.json")
    json.dump(out, open(p, "w", encoding="utf8", newline="\n"), ensure_ascii=False, indent=2)
    print(len(out), "objetos")


if __name__ == "__main__":
    main(*sys.argv[1:3])
