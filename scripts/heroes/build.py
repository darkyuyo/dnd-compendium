"""Write the Forgotten Realms: Heroes of Faerûn content (spells, subclasses, backgrounds, feats, equipment).

usage: python -X utf8 scripts/heroes/build.py

Same .txt formats as scripts/arcana (its functions are reused). Safe to run again: it replaces its own entries.
"""
import importlib.util, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("arcana_build", os.path.join(HERE, "../arcana/build.py"))
ab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ab)
eb = ab.eb

ab.HERE = HERE
ab.SRC = eb.SRC = {"source": "heroes"}
eb.src, eb.replace = ab.src, ab.replace
ab.CLASS.update({"bardo": ("Bardo", "Bard"), "paladin": ("Paladín", "Paladin"), "explorador": ("Explorador", "Ranger"),
                 "picaro": ("Pícaro", "Rogue"), "hechicero": ("Hechicero", "Sorcerer")})
eb.TOOL.update({"cue": ("Herramientas de peletero", "Leatherworker's Tools"), "smi": ("Herramientas de herrero", "Smith's Tools"),
                "tal": ("Herramientas de tallista de madera", "Woodcarver's Tools"), "pin": ("Suministros de pintor", "Painter's Supplies"),
                "alb": ("Herramientas de albañil", "Mason's Tools"), "joy": ("Herramientas de joyero", "Jeweler's Tools"),
                "fal": ("Útiles para falsificar", "Forgery Kit")})
ab.EN.update({"8 horas": "8 hours", "Acción o ritual": "Action or Ritual",
              "Reacción, que llevas a cabo en respuesta a recibir daño": "Reaction, which you take in response to taking damage"})


def add_equipment():
    out = []
    for r in ab.src("equipment.txt").split("\n")[1:]:
        es, en, cost, weight, desc = [x.strip() for x in r.split(" | ")]
        slug = ab.slugify(es)
        e = {"id": "equipment-" + slug, "slug": slug, "name": eb.loc(es, en), "category": eb.loc("Equipo de aventurero", "Adventuring Gear"), "cost": cost}
        if weight != "-":
            e["weight"] = weight
        out.append(e | {"description": eb.loc(eb.text(desc)), **ab.SRC})
    p = os.path.join(eb.ROOT, "equipment.json")  # keeps the order of the other items
    rows = [e for e in eb.load("equipment.json") if e["source"] != "heroes"] + out
    with open(p, "w", encoding="utf8", newline="\n") as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    ab.add_spells(); ab.add_subclasses(); ab.add_feats(); eb.add_backgrounds(); add_equipment()
