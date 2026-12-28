"""Write the D&D: World of Warcraft content (spells, subclasses, feats, species).

usage: python -X utf8 scripts/warcraft/build.py

Same .txt formats as scripts/arcana and scripts/eberron (their functions are reused). Safe to run again: it
replaces its own entries. Run it before monsters.py and scripts/magic-items/build.py.
"""
import importlib.util, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("arcana_build", os.path.join(HERE, "../arcana/build.py"))
ab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ab)
eb = ab.eb

ab.HERE = HERE
ab.SRC = eb.SRC = {"source": "warcraft"}
ab.CLASS.update({"paladin": ("Paladín", "Paladin"), "explorador": ("Explorador", "Ranger"), "picaro": ("Pícaro", "Rogue"),
                 "barbaro": ("Bárbaro", "Barbarian"), "monje": ("Monje", "Monk"), "clerigo": ("Clérigo", "Cleric")})
CAST = {"@golpe": ("Acción adicional, que llevas a cabo justo después de acertar a un objetivo con un arma cuerpo a cuerpo o un ataque sin armas",
                   "Bonus Action, which you take immediately after hitting a target with a Melee weapon or an Unarmed Strike"),
        "@arma": ("Acción adicional, que llevas a cabo justo después de acertar a una criatura con un arma",
                  "Bonus Action, which you take immediately after hitting a creature with a weapon"),
        "@dilata": ("Reacción, que llevas a cabo en respuesta a que tú o una criatura que puedas ver a 18 m o menos de ti reciba daño",
                    "Reaction, which you take in response to you or a creature you can see within 60 feet of yourself taking damage"),
        "@plegaria": ("Reacción, que llevas a cabo cuando quedas maltrecho o recibes daño estando maltrecho",
                      "Reaction, which you take when you become Bloodied or take damage while Bloodied"),
        "@entropia": ("Reacción, que llevas a cabo cuando haces una prueba con d20 con ventaja o desventaja y sacas el mismo número en los dos dados",
                      "Reaction, which you take when you make a D20 Test with Advantage or Disadvantage and roll the same number on both dice")}
ab.EN.update(dict(CAST.values()))
ab.EN.update({"1 asalto": "1 round", "Reacción, que llevas a cabo en respuesta a recibir daño": "Reaction, which you take in response to taking damage"})
WHO = {"@dk ": "Solo para paladines con el Juramento de la Espada de Ébano.//", "@dh ": "Solo para exploradores con la subclase Cazador de demonios.//"}
plain_src = ab.src


def src(name):
    t = plain_src(name)
    if name == "spells.txt":
        for k, v in CAST.items():
            t = t.replace(f"| {k} |", f"| {v[0]} |")
        for k, v in WHO.items():
            t = re.sub("(?m)^" + k, v, t)
    return t


def add_species():
    """eb.add_species only knows Medium and "Medium or Small"; S (Small) is rewritten here."""
    small = set(re.findall(r"(?m)^== ([a-z-]+) \|.*\| S [\d,]+ ", plain_src("species.txt")))

    def write(name, new, key=None):
        for x in new:
            if x["slug"] in small:
                x["size"] = {k: v.replace("Mediano", "Pequeño").replace("Medium", "Small") for k, v in x["size"].items()}
            for k, v in x["size"].items():  # "entre 2,1 y 2,1 m", "about 4–4 feet"
                x["size"][k] = re.sub(r"(\d)–\1 feet", r"\1 feet", re.sub(r"entre ([\d,]+) y \1 m", r"unos \1 m", v))
        ab.replace(name, new, key)

    eb.replace = write
    eb.add_species()
    eb.replace = ab.replace


ab.src = eb.src = src
eb.replace = ab.replace

if __name__ == "__main__":
    ab.add_spells(); ab.add_subclasses(); ab.add_feats(); add_species()
