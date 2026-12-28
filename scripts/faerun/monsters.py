"""Write the Forgotten Realms: Adventures in Faerûn stat blocks to content/monsters.

usage: python -X utf8 scripts/faerun/monsters.py

Source: monsters/*.txt, same format as scripts/mm/extra (see scripts/mm/build_extra.py).
"""
import glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(HERE, "../mm"))
import build_extra as mm

mm.TAGS.update({"humano": "Human", "elfo": "Elf", "licántropo": "Lycanthrope"})
mm.COMMON.update({
    "FEER": ("Linaje feérico", "Fey Ancestry", "$$ tiene ventaja en las tiradas de salvación que haga para evitar o poner fin al estado de hechizado, y la magia no puede dormir a $."),
    "SOLA": ("Sensibilidad a la luz solar", "Sunlight Sensitivity", "Bajo la luz del sol, $ tiene desventaja en las tiradas de ataque."),
    "EVA": ("Evasión", "Evasion", "Si un efecto permite a $ hacer una tirada de salvación de Destreza para sufrir solo la mitad del daño, no recibe daño si la supera y solo la mitad si la falla. No puede usar este atributo si tiene el estado de incapacitado."),
})

n = 0
for f in sorted(glob.glob(os.path.join(HERE, "monsters/*.txt"))):
    for block in re.split(r"(?m)^# ", open(f, encoding="utf8").read())[1:]:
        try:
            m, warn = mm.parse_block(block)
        except Exception as e:
            raise SystemExit(f"{block.splitlines()[0]}: {e!r}")
        if warn:
            print("WARN", m["name"]["en"], warn)
        path = os.path.join(mm.OUT, m["slug"] + ".json")
        if os.path.exists(path) and json.load(open(path, encoding="utf8"))["source"] != "faerun":
            raise SystemExit(f"{m['slug']} already exists from another book")
        m["source"] = "faerun"
        with open(path, "w", encoding="utf8", newline="\n") as fh:
            fh.write(json.dumps(m, ensure_ascii=False, indent=2) + "\n")
        n += 1
print(n, "monsters")
