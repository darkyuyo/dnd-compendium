"""Write the Monster Manual monsters that are NOT in the SRD to content/monsters.

usage: python -X utf8 build_extra.py [--check]

Source: scripts/mm/extra/*.txt, transcribed and translated by hand from the English book.
Format of one monster:

    # Nombre | English Name
    Tipo | size code(s) T S M L H G | alignment code
    CA INI HD | velocidad
    six scores | saving throws that differ from the modifier
    hab/vul/res/inm/eq/sen/id: ...      (optional lines; sen without "Percepción pasiva" adds it)
    vd: 4
    $ el aarakocra                      ("$" / "$$" in the text become this noun / capitalised)
    [T] [A] [B] [R] [L3] [L3/4]         section: traits, actions, bonus, reactions, legendary uses
    Nombre | English: texto             ("!RM" style lines are common traits, see COMMON)

Text shorthand: {2d8+4 cortante} average + dice + type; @c +5 1,5: melee; @d +5 24/96: ranged;
@x +5 1,5 6/18: both; @s Des 15, saving throw; ½ "Éxito: la mitad del daño."; // new line;
*Fireball* Spanish spell name from content/spells.json; %resp / %1x / %D Grande / %G Grande 14: see text().
"!CONJ Sab 13 [+5] [nomat|nocomp]: lista" is the Spellcasting action.
"""
import glob, json, os, re, sys
from build_srd import OUT, slugify, up

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE = {"T": ("Diminuto", "Tiny"), "S": ("Pequeño", "Small"), "M": ("Mediano", "Medium"), "L": ("Grande", "Large"),
        "H": ("Enorme", "Huge"), "G": ("Gargantuesco", "Gargantuan"), "MS": ("Mediano o Pequeño", "Medium or Small")}
ALIGN = {"U": ("Sin alineamiento", "Unaligned"), "N": ("Neutral", "Neutral"), "LG": ("Legal bueno", "Lawful Good"),
         "NG": ("Neutral bueno", "Neutral Good"), "CG": ("Caótico bueno", "Chaotic Good"), "LN": ("Legal neutral", "Lawful Neutral"),
         "CN": ("Caótico neutral", "Chaotic Neutral"), "LE": ("Legal malvado", "Lawful Evil"),
         "NE": ("Neutral malvado", "Neutral Evil"), "CE": ("Caótico malvado", "Chaotic Evil")}
TYPES = {"Aberración": "Aberration", "Bestia": "Beast", "Celestial": "Celestial", "Autómata": "Construct", "Dragón": "Dragon",
         "Elemental": "Elemental", "Feérico": "Fey", "Infernal": "Fiend", "Gigante": "Giant", "Humanoide": "Humanoid",
         "Monstruosidad": "Monstrosity", "Cieno": "Ooze", "Planta": "Plant", "Muerto viviente": "Undead"}
TAGS = {"demonio": "Demon", "diablo": "Devil", "genio": "Genie", "titán": "Titan", "trasgo": "Goblinoid", "mago": "Wizard",
        "clérigo": "Cleric", "bardo": "Bard", "cromático": "Chromatic", "psiónico": "Psion", "yugoloth": "Yugoloth",
        "brujo": "Warlock", "contemplador": "Beholder", "gith": "Gith", "ángel": "Angel"}
DMG = {"contundente", "cortante", "perforante", "necrótico", "psíquico", "radiante"}
DMG_DE = {"ácido", "frío", "fuego", "fuerza", "relámpago", "veneno", "trueno"}
ABIL = {"Fue": "Fuerza", "Des": "Destreza", "Con": "Constitución", "Int": "Inteligencia", "Sab": "Sabiduría", "Car": "Carisma"}
FIELD = {"hab": "skills", "vul": "vulnerabilities", "res": "resistances", "inm": "immunities", "eq": "gear", "id": "languages"}
SEC = {"T": "traits", "A": "actions", "B": "bonusActions", "R": "reactions", "L": "legendaryActions"}
XP_PB = lambda cr: 2 if "/" in cr else max(2, 2 + (int(cr) - 1) // 4)
PLURAL = {}

COMMON = {
    "RM": ("Resistencia mágica", "Magic Resistance", "$$ tiene ventaja en las tiradas de salvación contra conjuros y otros efectos mágicos."),
    "RL": ("Resistencia legendaria (#)", "Legendary Resistance (#)", "$$ puede elegir tener éxito en una tirada de salvación que haya fallado."),
    "ANF": ("Anfibio", "Amphibious", "$$ puede respirar tanto dentro como fuera del agua."),
    "TREPAR": ("Trepar cual arácnido", "Spider Climb", "$$ puede trepar por superficies difíciles e incluso recorrer techos sin tener que realizar pruebas de característica."),
    "INC": ("Movimiento incorpóreo", "Incorporeal Movement", "$$ puede moverse a través de otras criaturas y objetos como si fueran terreno difícil. Recibe {1d10 fuerza} si acaba su turno dentro de un objeto."),
    "INMUT": ("Forma inmutable", "Immutable Form", "$$ no puede cambiar de forma."),
    "VOLAR": ("Pasar volando", "Flyby", "$$ no provoca ataques de oportunidad cuando vuela para ponerse fuera del alcance de un enemigo."),
    "MANADA": ("Atacar en manada", "Pack Tactics", "$$ tiene ventaja en una tirada de ataque contra una criatura si al menos uno de sus aliados se encuentra a 1,5 m o menos de la criatura y no tiene el estado de incapacitado."),
    "SOL": ("Sensibilidad a la luz solar", "Sunlight Sensitivity", "Bajo la luz del sol, $ tiene desventaja en las pruebas de característica y las tiradas de ataque."),
    "ABISMO": ("Recuperación demoníaca", "Demonic Restoration", "Si $ muere fuera del Abismo, su cuerpo se disuelve en icor, obtiene un cuerpo nuevo al instante y revive con todos sus puntos de golpe en algún lugar del Abismo."),
    "INFIERNO": ("Recuperación diabólica", "Diabolical Restoration", "Si $ muere fuera de los Nueve Infiernos, su cuerpo se desvanece en un humo sulfuroso, obtiene un cuerpo nuevo al instante y revive con todos sus puntos de golpe en algún lugar de los Nueve Infiernos."),
    "AMORFO": ("Amorfo", "Amorphous", "$$ puede moverse a través de un espacio de solo 2,5 cm de ancho sin gastar movimiento adicional para hacerlo."),
    "ASEDIO": ("Monstruo de asedio", "Siege Monster", "$$ inflige el doble de daño a objetos y estructuras."),
    "FORT": ("Fortaleza de muerto viviente", "Undead Fortitude", "Si el daño reduce a 0 los puntos de golpe de $, hará una tirada de salvación de Constitución (CD 5 más el daño sufrido), siempre que el daño no sea radiante o proceda de un crítico. Si la supera, se queda con 1 punto de golpe."),
    "ENJ": ("Enjambre", "Swarm", "El enjambre puede ocupar el espacio de otra criatura y viceversa, y es capaz de atravesar cualquier abertura por la que quepa una criatura Diminuta. El enjambre no puede recuperar puntos de golpe ni obtener puntos de golpe temporales."),
    "PARADA": ("Parada", "Parry", "Detonante: una tirada de ataque cuerpo a cuerpo acierta a $ mientras sostiene un arma. Respuesta: $ suma # a su CA contra ese ataque, lo que puede hacer que falle."),
    "HUIDA": ("Huida veloz", "Nimble Escape", "$$ realiza las acciones de destrabarse o esconderse."),
    "ASTUTA": ("Acción astuta", "Cunning Action", "$$ realiza las acciones de correr, destrabarse o esconderse."),
    "TELA": ("Caminar por telarañas", "Web Walker", "$$ ignora todas las restricciones de movimiento causadas por las telarañas y conoce la ubicación de cualquier otra criatura que esté en contacto con la misma telaraña."),
    "AGUA": ("Respirar en el agua", "Water Breathing", "$$ solo puede respirar bajo el agua."),
    "TIERRA": ("Deslizarse por la tierra", "Earth Glide", "$$ puede excavar a través de la tierra y la piedra que no sean mágicas ni estén trabajadas. Al hacer esto, no desplaza ni perturba la materia a través de la que se mueve."),
    "MISTY": ("Paso brumoso (#)", "Misty Step (#)", "$$ lanza paso brumoso usando la misma aptitud mágica que para su lanzamiento de conjuros."),
}


def avg(d):
    m = re.fullmatch(r"(\d+)d(\d+)(?:([+-])(\d+))?", d)
    n, s = int(m[1]), int(m[2])
    b = int(m[4] or 0) * (-1 if m[3] == "-" else 1)
    pretty = f"{n}d{s}" + (f" {'−' if b < 0 else '+'} {abs(b)}" if b else "")
    return max(1, n * (s + 1) // 2 + b), pretty


def dmg(m):
    d, _, kind = m[1].partition(" ")
    a, pretty = avg(d)
    if not kind:
        return f"{a} ({pretty})"
    if kind in DMG:
        return f"{a} ({pretty}) de daño {kind}"
    assert kind in DMG_DE, m[0]
    return f"{a} ({pretty}) de daño de {kind}"


SPELLS = {re.sub(r"[’']", "'", x["name"]["en"]).lower(): x["name"]["es"] for x in
          json.load(open(os.path.join(OUT, "../spells.json"), encoding="utf8"))}
SPELLS.setdefault("shield", "Escudo")  # missing from content/spells.json
ART = {"Int": "la Inteligencia", "Sab": "la Sabiduría", "Car": "el Carisma", "Con": "la Constitución"}


def spell(m):
    es = SPELLS[m[1].lower()]
    return es if re.match(r"[A-Z]\w+ de [A-Z]", es) else es[:1].lower() + es[1:]


def text(t, noun):
    t = re.sub(r"\*([^*]+)\*", spell, t)
    t = t.replace("%resp", "en respuesta al desencadenante de ese conjuro, usando la misma aptitud mágica que para su lanzamiento de conjuros.")
    t = t.replace("%1x", "$$ no puede volver a realizar esta acción hasta el principio de su siguiente turno.")
    adj = lambda z: {"Mediano": "Mediana"}.get(z, z)
    t = re.sub(r"%D (\w+)", lambda m: f"Si el objetivo es una criatura {adj(m[1])} o más pequeña, tendrá el estado de derribada.", t)
    t = re.sub(r"%G (\w+) (\d+)", lambda m: f"Si el objetivo es una criatura {adj(m[1])} o más pequeña, tendrá el estado de agarrada (CD {m[2]} para escapar)", t)
    t = re.sub(r"(?<!\d)\$\$", lambda _: up(noun), t)
    t = re.sub(r"\bde \$", "del" + noun[2:] if noun.startswith("el ") else "de " + noun, t)
    t = re.sub(r"\ba \$", "al" + noun[2:] if noun.startswith("el ") else "a " + noun, t)
    t = t.replace("$", noun)
    t = re.sub(r"@c (\+\d+) ([\d,]+):", r"Tirada de ataque cuerpo a cuerpo: \1, alcance \2 m. Acierto:", t)
    t = re.sub(r"@d (\+\d+) ([\d,/]+):", r"Tirada de ataque a distancia: \1, alcance \2 m. Acierto:", t)
    t = re.sub(r"@x (\+\d+) ([\d,]+) ([\d,/]+):", r"Tirada de ataque cuerpo a cuerpo o a distancia: \1, alcance \2 m o \3 m a distancia. Acierto:", t)
    t = re.sub(r"@s (Fue|Des|Con|Int|Sab|Car) (\d+)", lambda m: f"Tirada de salvación de {ABIL[m[1]]}: CD {m[2]}", t)
    t = re.sub(r"\{([^}]+)\}", dmg, t)
    t = t.replace("½", "Éxito: la mitad del daño.").replace(" // ", "\n").replace("//", "\n")
    assert "@" not in t and "{" not in t, t
    return t


def parse_block(block):
    ls = [l.strip() for l in block.strip().split("\n") if l.strip()]
    es, en = [x.strip() for x in ls[0].split("|")]
    typ, size, al = [x.strip() for x in ls[1].split("|")]
    head, speed = [x.strip() for x in ls[2].split("|")]
    ac, ini, hd = head.split()
    ab, _, sv = ls[3].partition("|")
    sc = [int(x) for x in ab.split()]
    assert len(sc) == 6, es
    slug = slugify(en)
    mt = re.fullmatch(r"(.+?)(?: \((.+)\))?", typ)
    if typ.startswith("Enjambre"):
        ten = {"bestias": "Beasts", "muertos vivientes": "Undead", "infernales": "Fiends", "monstruosidades": "Monstrosities", "plantas": "Plants"}
        k = next(k for k in ten if k in typ)
        unit = next(e for w, e in (("Diminut", "Tiny"), ("Pequeñ", "Small"), ("Median", "Medium")) if w in typ.split(" de ", 1)[1])
        ten = f"Swarm of {unit} {ten[k]}"
        if mt[2]:
            ten += f" ({TAGS[mt[2]]})"
    else:
        ten = " or ".join(TYPES[x.capitalize()] for x in mt[1].split(" o ")) + (f" ({', '.join(TAGS[x] for x in mt[2].split(', '))})" if mt[2] else "")
    a, pretty = avg(hd)
    inim = int(ini)
    m = {"id": f"monster-{slug}", "slug": slug, "name": {"es": es, "en": en},
         "size": dict(zip(("es", "en"), SIZE[size])), "type": {"es": typ, "en": ten},
         "alignment": dict(zip(("es", "en"), ALIGN[al])), "armorClass": int(ac), "hitPoints": f"{a} ({pretty})",
         "initiative": f"{'+' if inim >= 0 else '−'}{abs(inim)} ({10 + inim})", "speed": {"es": speed, "en": ""},
         "abilityScores": dict(zip(["str", "dex", "con", "int", "wis", "cha"], sc))}
    if sv.strip():
        m["savingThrows"] = {"es": sv.strip(), "en": ""}
    noun, sec, cr, senses = "la criatura", None, None, ""
    fields, secs = {}, {v: [] for v in SEC.values()}
    for l in ls[4:]:
        k = re.match(r"(hab|vul|res|inm|eq|sen|id|vd): (.*)", l)
        if sec is None and k:
            if k[1] == "vd": cr = k[2]
            elif k[1] == "sen": senses = k[2]
            else: fields[FIELD[k[1]]] = {"es": up(k[2]), "en": ""}
        elif l.startswith("$ "): noun = l[2:]
        elif re.fullmatch(r"\[[TABR]\]", l): sec = SEC[l[1]]
        elif re.fullmatch(r"\[L\d(/\d)?\]", l):
            sec = SEC["L"]; n, _, lair = l[2:-1].partition("/")
            extra = f" ({lair} en la guarida)" if lair else ""
            secs[sec].append({"name": {"es": f"Usos de acciones legendarias: {n}{extra}", "en": f"Legendary Action Uses: {n}" + (f" ({lair} in Lair)" if lair else "")},
                "description": {"es": text("Justo después del turno de otra criatura, $ puede emplear un uso para llevar a cabo una de las siguientes acciones. $$ recupera todos los usos al principio de cada uno de sus turnos.", noun), "en": ""}})
        elif l.startswith("!CONJ "):
            hd_, _, body = l[6:].partition(": ")
            p = hd_.split()
            comp = "no requiere componentes materiales y " if "nomat" in p else "no requiere componentes y " if "nocomp" in p else ""
            att = next((f", {x} a acertar con ataques de conjuro" for x in p if x[0] == "+"), "")
            secs[sec].append({"name": {"es": "Lanzamiento de conjuros", "en": "Spellcasting"}, "description": {"es": text(
                f"$$ lanza uno de los siguientes conjuros, que {comp}utiliza {ART[p[0]]} como aptitud mágica (CD de salvación de conjuros {p[1]}{att}): // " + body, noun), "en": ""}})
        elif l.startswith("!"):
            code, _, arg = l[1:].partition(" ")
            n_es, n_en, body = COMMON[code]
            en_arg = arg.replace("día", "Day").replace(" o ", ", or ").replace("en la guarida", "in Lair")
            secs[sec].append({"name": {"es": n_es.replace("#", arg), "en": n_en.replace("#", en_arg)},
                              "description": {"es": text(body.replace("#", arg), noun), "en": ""}})
        else:
            nm, _, body = l.partition(": ")
            assert sec and body and "|" in nm, (es, l[:80])
            ne, nn = [x.strip() for x in nm.split("|")]
            secs[sec].append({"name": {"es": ne, "en": nn}, "description": {"es": text(body.strip(), noun), "en": ""}})
    assert cr, es
    pb = XP_PB(cr)
    if "Percepción pasiva" not in senses:
        mper = re.search(r"Percepción \+(\d+)", fields.get("skills", {}).get("es", ""))
        pp = 10 + (int(mper[1]) if mper else (sc[4] - 10) // 2)
        senses = (up(senses) + "; " if senses else "") + f"Percepción pasiva {pp}"
    m.update(fields)
    m["languages"] = fields.get("languages", {"es": "Ninguno", "en": "None"})
    m["senses"] = {"es": senses, "en": ""}
    m["challengeRating"] = cr; m["proficiencyBonus"] = f"+{pb}"
    m.update(secs); m["source"] = "mm"
    # checks: hit dice bonus and size die, saves reachable from score + PB
    die = {"T": 4, "S": 6, "M": 8, "L": 10, "H": 12, "G": 20}
    warn = []
    c = re.fullmatch(r"(\d+)d(\d+)([+-]\d+)?", hd); con = (sc[2] - 10) // 2
    if int(c[1]) * con != int(c[3] or 0): warn.append(f"HD {hd} CON {sc[2]}")
    if size in die and int(c[2]) != die[size]: warn.append(f"die {hd} size {size}")
    for ab_, v in re.findall(r"(Fue|Des|Con|Int|Sab|Car) \+?(-?\d+)", sv):
        i = list(ABIL).index(ab_)
        if int(v) - (sc[i] - 10) // 2 not in (pb, 2 * pb): warn.append(f"save {ab_} {v} score {sc[i]} pb {pb}")
    if inim - (sc[1] - 10) // 2 not in (0, pb, 2 * pb): warn.append(f"init {ini} dex {sc[1]}")
    mods = {(x - 10) // 2 + pb for x in sc} | {(x - 10) // 2 + pb + b for x in sc for b in (1, 2, 3)}
    body = json.dumps(secs, ensure_ascii=False)
    for v in set(re.findall(r"(?:distancia|cuerpo): \+(\d+)", body)):
        if int(v) not in mods: warn.append(f"attack +{v} mods {sorted(mods)}")
    for v in set(re.findall(r"CD (\d+)", body)):
        if int(v) - 8 not in mods and int(v) != 10: warn.append(f"DC {v} mods {sorted(mods)}")
    for l in sum(secs.values(), []):
        for d in re.findall(r"cuerpo: .*?\d+d\d+ \+ (\d+)", l["description"]["es"]):
            if int(d) not in {(x - 10) // 2 for x in sc} | {(x - 10) // 2 + b for x in sc for b in (1, 2, 3)}: warn.append(f"dmg +{d}")
    return m, warn


def load():
    out = []
    for f in sorted(glob.glob(os.path.join(HERE, "extra/*.txt"))):
        for b in re.split(r"(?m)^# ", open(f, encoding="utf8").read())[1:]:
            try:
                m, w = parse_block(b)
            except Exception as e:
                raise SystemExit(f"{os.path.basename(f)}: {b.splitlines()[0]}: {e!r}")
            if w: print("WARN", m["name"]["en"], w)
            out.append(m)
    return out


if __name__ == "__main__":
    ms = load()
    assert len({m["slug"] for m in ms}) == len(ms)
    print(len(ms), "monsters")
    if "--check" not in sys.argv:
        for m in ms:
            with open(os.path.join(OUT, m["slug"] + ".json"), "w", encoding="utf8", newline="\n") as fh:
                fh.write(json.dumps(m, ensure_ascii=False, indent=2).replace("\u00ad", "") + "\n")
