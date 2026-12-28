"""Write the Arcana Unleashed content (spells, subclasses, backgrounds, feats).

usage: python -X utf8 scripts/arcana/build.py

The .txt files beside this script are our own Spanish wording of the rules. "*Spell Name*" becomes the Spanish
name in content/spells.json and "//" a new paragraph. Safe to run again: it replaces its own entries.
Run it before monsters.py and scripts/magic-items/build.py, which use the names of these spells.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../../content")
sys.dont_write_bytecode = True
sys.path[:0] = [os.path.join(HERE, "../mm"), os.path.join(HERE, "../eberron")]
sys.modules.pop("build", None)
import build as eb
from build_srd import slugify

SRC = {"source": "arcana"}
loc, text, low, sp = eb.loc, eb.text, eb.low, eb.sp
eb.TOOL.update({"vid": ("Herramientas de soplador de vidrio", "Glassblower's Tools"), "tej": ("Herramientas de tejedor", "Weaver's Tools")})
SCHOOL = {"Abjuración": "Abjuration", "Adivinación": "Divination", "Conjuración": "Conjuration", "Encantamiento": "Enchantment",
          "Evocación": "Evocation", "Ilusionismo": "Illusion", "Nigromancia": "Necromancy", "Transmutación": "Transmutation"}
EN = {"Acción": "Action", "Acción adicional": "Bonus Action", "10 minutos o un ritual": "10 minutes or Ritual", "10 minutos": "10 minutes", "1 hora": "1 hour",
      "1 minuto": "1 minute", "Instantáneo": "Instantaneous", "Lanzador": "Self", "Toque": "Touch", "3 m": "10 feet", "9 m": "30 feet", "18 m": "60 feet",
      "27 m": "90 feet", "36 m": "120 feet", "150 m": "500 feet", "Concentración, hasta 1 minuto": "Concentration, up to 1 minute",
      "Concentración, hasta 10 minutos": "Concentration, up to 10 minutes", "Concentración, hasta 1 hora": "Concentration, up to 1 hour",
      "Reacción, que llevas a cabo cuando fallas una prueba con d20 o cuando una criatura te acierta con una tirada de ataque":
          "Reaction, which you take when you fail a D20 Test or when a creature hits you with an attack roll",
      "Reacción, que llevas a cabo cuando una criatura que puedes ver a 18 m o menos de ti falla una prueba con d20":
          "Reaction, which you take when a creature you can see within 60 feet of you fails a D20 Test"}
ALLY = ("Es tu aliado y el de tus aliados. En combate comparte tu iniciativa y actúa justo después de ti. Obedece tus órdenes verbales sin que gastes ninguna acción; "
        "si no le das ninguna, esquiva y se mueve para evitar el peligro.")
CLASS = {"clerigo": ("Clérigo", "Cleric"), "guerrero": ("Guerrero", "Fighter"), "monje": ("Monje", "Monk"), "brujo": ("Brujo", "Warlock"), "mago": ("Mago", "Wizard")}


def src(name):
    return open(os.path.join(HERE, name), encoding="utf8").read().strip()


def replace(name, new, key=None):
    old = [x for x in eb.load(name) if x["source"] != SRC["source"]]
    slugs = [x["slug"] for x in old + new]
    assert len(set(slugs)) == len(slugs), [s for s in slugs if slugs.count(s) > 1]
    eb.save(name, sorted(old + new, key=key) if key else old + new)
    print(name, len(new))


def add_spells():
    out = []
    lines = src("spells.txt").split("\n")[1:]
    head = re.compile(r"^[a-z-]+ \| .+ \| .+ \| \d \| ")
    starts = [i for i, l in enumerate(lines) if head.match(l)]
    for a, b in zip(starts, starts[1:] + [len(lines)]):
        slug, es, en, lv, school, classes, cast, rng, comp, dur = [x.strip() for x in lines[a].split(" | ")]
        assert slug == slugify(es), (slug, es)
        body = "\n".join(lines[a + 1:b])
        up = re.search(r"\n\^(.+)$", body)
        if up:
            body = body[:up.start()] + "//Con un espacio de conjuro de nivel superior. " + up[1]
        out.append({"id": "spell-" + slug, "slug": slug, "name": loc(es, en), "level": int(lv), "school": loc(school, SCHOOL[school]), "castingTime": loc(cast, EN[cast]),
                    "range": loc(rng, EN[rng]), "components": comp, "duration": loc(dur, EN[dur]), "description": loc(body), "classes": classes.split(), **SRC})
    eb.spells = [s for s in eb.load("spells.json") if s["source"] != SRC["source"]] + out
    eb.names()
    for s in out:
        s["description"]["es"] = text(s["description"]["es"].replace("@aliado", ALLY))
    replace("spells.json", out, key=lambda s: slugify(s["name"]["es"]))


def monk():
    prep = dict(zip(range(3, 21), (3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13)))
    slots = lambda n: next(s for lv, s in ((19, "4/3/3/1"), (16, "4/3/3"), (13, "4/3/2"), (10, "4/3"), (7, "4/2"), (4, "3"), (3, "2")) if n >= lv)
    return "\n" + "\n".join(f"• Nivel {n} — {p} conjuros preparados; espacios de nivel 1 en adelante: {slots(n)}" for n, p in prep.items())


def feature_body(t):
    m = re.match(r"@spells (\w+) ([\d ]+): (.+)$", t)
    if m:
        return f"Al alcanzar cada nivel de {m[1]} de la lista, a partir de entonces siempre tienes preparados esos conjuros:\n\n" + eb.levels(m[3], [int(x) for x in m[2].split()])
    m = re.match(r"@savant (.+)$", t)
    if m:
        return (f"Elige dos conjuros de mago de la escuela de {m[1]}, de nivel 2 como máximo, y añádelos gratis a tu libro de conjuros.\n\n"
                f"Además, cada vez que obtengas acceso a un nuevo nivel de espacios de conjuro de esta clase, puedes añadir gratis a tu libro un conjuro de mago de la escuela de {m[1]}. "
                "Debe ser de un nivel para el que tengas espacios.")
    return text(t.replace("@monk", monk()).replace("\n\n\n", "\n\n"))


def add_subclasses():
    n = 0
    for b in re.split(r"^== ", src("subclasses.txt"), flags=re.M)[1:]:
        head, body = b.split("\n", 1)
        slug, es, en, cls, tag = [x.strip() for x in head.split(" | ")]
        intro, *feats = re.split(r"^#(?=\d)", body.strip(), flags=re.M)
        fs = []
        for f in feats:
            h, t = f.strip().split("\n", 1)
            lv, title = h.split(" ", 1)
            fes, fen = title.split(" | ")
            fs.append({"level": int(lv), "name": loc(fes, fen), "description": loc(feature_body(t))})
        path = os.path.join(ROOT, f"subclasses/{slug}.json")
        if os.path.exists(path):
            assert json.load(open(path, encoding="utf8"))["source"] == SRC["source"], slug
        eb.save(f"subclasses/{slug}.json", {"id": "subclass-" + slug, "slug": slug, "name": loc(es, en), "classSlug": cls, "className": loc(*CLASS[cls]),
                                            "description": loc(text(intro), tag), "features": fs, **SRC})
        n += 1
    print("subclasses", n)


CAT = {"O": ("Origen", "Origin"), "G": ("General", "General"), "E": ("Estilo de combate", "Fighting Style"), "D": ("Don épico", "Epic Boon")}
PRE = {"L": "nivel 4 o más, rasgo Lanzamiento de conjuros o Magia del pacto ~ Level 4+, Spellcasting or Pact Magic Feature",
       "F": "nivel 4 o más, dote Amigo familiar ~ Level 4+, Familiar Friend Feat"}
PB = "Puedes hacerlo tantas veces como tu bonificador por competencia y recuperas todos los usos tras finalizar un descanso largo."


def add_feats():
    out = []
    lines = src("feats.txt").split("\n")[1:]
    head = re.compile(r"^[a-z-]+ \| .+ \| .+ \| [OGED] \|")
    starts = [i for i, l in enumerate(lines) if head.match(l)]
    for a, b in zip(starts, starts[1:] + [len(lines)]):
        slug, es, en, cat, pre, inc = [x.strip() for x in lines[a].split("|")]
        assert slug == slugify(es), (slug, es)
        body = "\n".join(lines[a + 1:b]).replace("@pb", PB)
        body = re.sub(r"@truco ([A-Z][A-Za-z' ]+?)(?= Puedes|//)", lambda m: f"Truco. Conoces *{m[1]}*. Inteligencia, Sabiduría o Carisma (a elegir al obtener esta dote) es tu aptitud mágica para él.", body)
        m = re.match(r"@adept (.+?)//", body)
        if m:
            school = es.split(" ", 1)[1]
            body = (f"Conjuros de {re.sub('^(de la|del) ', '', school)}. Cuando tienes espacios de conjuro de un nivel de la lista, a partir de entonces siempre tienes preparados los conjuros de ese nivel y de los inferiores:\n\n"
                    f"{eb.levels(m[1], (1, 2, 3, 4, 5), 'Espacio de nivel')}//") + body[m.end():]
        cap = 30 if cat == "D" else 20
        asi = {"3": f"Mejora de característica. Aumenta en 1 tu Inteligencia, Sabiduría o Carisma, hasta un máximo de {cap}.//",
               "1": f"Mejora de característica. Aumenta en 1 una puntuación de característica a tu elección, hasta un máximo de {cap}.//",
               "DC": f"Mejora de característica. Aumenta en 1 tu Destreza o Constitución, hasta un máximo de {cap}.//", "": ""}.get(inc, f"Mejora de característica. Aumenta en 1 tu {inc}, hasta un máximo de {cap}.//")
        if cat != "E":
            body = "Obtienes los siguientes beneficios.//" + asi + body
        f = {"id": "feat-" + slug, "slug": slug, "name": loc(es, en), "category": loc(*CAT[cat])}
        if pre:
            f["prerequisite"] = loc(*PRE.get(pre, pre).split(" ~ "))
        out.append(f | {"description": loc(text(body)), **SRC})
    replace("feats.json", out)


if __name__ == "__main__":
    add_spells(); add_subclasses(); eb_bg = eb.add_backgrounds; add_feats()
    eb.SRC, eb.src, eb.replace = SRC, src, replace
    eb_bg()
