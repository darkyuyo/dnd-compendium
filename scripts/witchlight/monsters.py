"""Write the stat blocks of The Wild Beyond the Witchlight to content/monsters.

usage: python -X utf8 scripts/witchlight/monsters.py

Source: monsters/*.txt, same format as scripts/mm/extra (see scripts/mm/build_extra.py).
Creatures that other books already have (velocista, korred, boggle, tree-blight...) are not repeated here.
"""
import glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(HERE, "../mm"))
import build_extra as mm

mm.TAGS.update({"elfo": "Elf", "shadar-kai": "Shadar-kai", "brujo": "Warlock", "saga": "Hag", "liebrén": "Harengon", "kenku": "Kenku",
                "humano": "Human", "enano": "Dwarf", "orco": "Orc", "paladín": "Paladin", "hechicero": "Sorcerer"})
mm.ALIGN.update({"ANY": ("Cualquier alineamiento", "Any Alignment")})
mm.COMMON.update({
    "FEER": ("Linaje feérico", "Fey Ancestry", "$$ tiene ventaja en las tiradas de salvación que haga para evitar o poner fin al estado de hechizado, y la magia no puede dormir a $."),
    "EVA": ("Evasión", "Evasion", "Si un efecto permite a $ hacer una tirada de salvación de Destreza para sufrir solo la mitad del daño, no recibe daño si la supera y solo la mitad si la falla. No puede usar este atributo si tiene el estado de incapacitado."),
    "SALTO": ("Saltar sin carrera", "Standing Leap", "$$ puede saltar hasta 6 m de longitud o 3 m de altura, con o sin carrerilla."),
    "SAPOS": ("Hablar con sapos y ranas", "Speak with Frogs and Toads", "Cuando habla en bullywug, $ puede comunicar ideas sencillas a ranas y sapos."),
    "CUERVO": ("Bendición de la Reina Cuervo (1/día)", "Blessing of the Raven Queen (1/Day)", "$$ se teletransporta hasta 9 m, con el equipo que vista o lleve, a un espacio sin ocupar que pueda ver. Hasta el principio de su siguiente turno parece un espectro y tiene resistencia a todo el daño."),
    "ESQ": ("Esquiva asombrosa", "Uncanny Dodge", "Detonante: un atacante que $ puede ver le acierta con una tirada de ataque. Respuesta: $ reduce a la mitad el daño de ese ataque."),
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
        if os.path.exists(path) and json.load(open(path, encoding="utf8"))["source"] != "witchlight":
            raise SystemExit(f"{m['slug']} already exists from another book")
        m["source"] = "witchlight"
        with open(path, "w", encoding="utf8", newline="\n") as fh:
            fh.write(json.dumps(m, ensure_ascii=False, indent=2) + "\n")
        n += 1
print(n, "monsters")
