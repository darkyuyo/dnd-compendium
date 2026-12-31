"""Write the magic items and backgrounds of The Wild Beyond the Witchlight.

usage: python -X utf8 scripts/witchlight/build.py

Safe to run again: it replaces its own entries. The items are in scripts/magic-items/extra/witchlight.txt,
so scripts/magic-items/build.py (which needs the SRD PDFs) writes them too. Iggwilv's Cauldron is left out
on purpose: it gives away the end of the adventure, and it belongs to the private texts.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(HERE, "../magic-items"))
import build as items

SRC = "witchlight"
CONTENT = os.path.join(HERE, "../../content")


def loc(es, en):
    return {"es": es, "en": en}


def replace(name, new, sort=False):
    path = os.path.join(CONTENT, name)
    raw = open(path, encoding="utf8", newline="").read()
    old = [x for x in json.loads(raw) if x["source"] != SRC]
    assert not {x["slug"] for x in old} & {x["slug"] for x in new}, "repeated slug"
    out = old + new
    if sort:
        out.sort(key=lambda x: x["slug"])
    text = json.dumps(out, ensure_ascii=False, indent=2) + ("\n" if raw.endswith("\n") else "")
    with open(path, "w", encoding="utf8", newline="\r\n" if "\r\n" in raw else "\n") as fh:
        fh.write(text)
    print(name, len(new))


def magic_items():
    en = json.load(open(os.path.join(HERE, "../magic-items/types-en.json"), encoding="utf8"))
    out = []
    for block in re.split(r"^## ", open(os.path.join(HERE, "../magic-items/extra/witchlight.txt"), encoding="utf8").read(), flags=re.M)[1:]:
        head, *lines = block.strip().split("\n")
        name, english, kind = [x.strip() for x in head.split(" | ")]
        out.append(items.item(name, english, kind, en[english], "\n\n".join(lines), "", SRC))
    return out


# The book predates the 2024 rules: ability scores and feat follow the PHB 2024 advice for older backgrounds.
OLD = {
    "abilityScores": loc("A tu elección: aumenta una en 2 y otra en 1, o tres en 1", "Your choice: increase one by 2 and another by 1, or three by 1"),
    "feat": loc("Una dote de origen a tu elección", "An Origin feat of your choice"),
    "source": SRC,
}


def background(slug, name, skills, tools, equipment, description):
    return {"id": f"bg-{slug}", "slug": slug, "name": name, "abilityScores": OLD["abilityScores"], "feat": OLD["feat"],
            "skillProficiencies": skills, "toolProficiencies": tools, "equipment": equipment,
            "description": loc(description, ""), "source": SRC}


def backgrounds():
    return [
        background("extraviado-feerico", loc("Extraviado feérico", "Feylost"), loc("Engaño y Supervivencia", "Deception and Survival"),
                   loc("Un tipo de instrumento musical", "One kind of Musical Instrument"),
                   loc("Un instrumento musical a tu elección, ropas de viaje, tres bagatelas de los Parajes Feéricos y una bolsa con 8 po",
                       "A Musical Instrument of your choice, Traveler's Clothes, three Feywild trinkets, and a pouch with 8 GP"),
                   "Desapareciste de tu mundo siendo muy pequeño y creciste en los Parajes Feéricos. Volviste, pero algo en ti había cambiado, y los recuerdos se borran un poco más cada día.\n\n"
                   "Idioma. Aprendes elfo, gnomo, goblin o silvano.\n\n"
                   "Marca feérica (1d8): 1, ojos iridiscentes; 2, olor dulce, como a miel; 3, bigotes de gato; 4, orejas cubiertas de pelo suave; 5, piel que brilla a la luz de la luna; "
                   "6, las flores se abren o se marchitan en tu presencia; 7, cabello de enredaderas que recupera su largo 1 hora después de cortarlo; 8, cola de animal.\n\n"
                   "Visitante feérico. Durante un descanso largo, si el DM quiere, un espíritu inofensivo puede visitarte en sueños y darte consejos, mensajes o pistas falsas.\n\n"
                   "Conexión con los Parajes Feéricos. Las criaturas feéricas amistosas te consideran de los suyos y suelen ayudarte si te pierdes o lo necesitas en su plano."),
        background("peon-de-brujaluz", loc("Peón de Brujaluz", "Witchlight Hand"), loc("Interpretación y Juego de manos", "Performance and Sleight of Hand"),
                   loc("Útiles para disfrazarse o un tipo de instrumento musical", "Disguise Kit or one kind of Musical Instrument"),
                   loc("Útiles para disfrazarse o un instrumento musical a tu elección, una baraja de cartas, un uniforme o disfraz de la feria, una bagatela de los Parajes Feéricos y una bolsa con 8 po",
                       "A Disguise Kit or a Musical Instrument of your choice, a deck of cards, a carnival uniform or costume, one Feywild trinket, and a pouch with 8 GP"),
                   "Llegaste de joven a la feria Brujaluz y te ganaste un sitio entre quienes trabajan entre bastidores. Has pasado por muchos mundos, pero apenas los conoces, y la rutina empieza a pesarte.\n\n"
                   "Idioma. Aprendes uno a tu elección.\n\n"
                   "Compañero de la feria (1d8): 1, un peón viejo y cascarrabias; 2, un peón joven e impresionable; 3, un artista; 4, un artista retirado; 5, un entrenador de animales; "
                   "6, un perro intermitente viejo; 7, un duende alegre; 8, una lucecita voladora e inofensiva. Te ayuda en la feria, pero no sale de ella por su voluntad.\n\n"
                   "Integrante de la feria. Tienes comida y alojamiento modestos gratis en la feria, y puedes disfrutar de sus atracciones sin pagar si no molestas."),
    ]


if __name__ == "__main__":
    replace("magic-items.json", magic_items(), sort=True)
    replace("backgrounds.json", backgrounds())
