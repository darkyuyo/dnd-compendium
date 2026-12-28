"""Write the Eberron: Forge of the Artificer content (class, subclasses, species, backgrounds, feats, spell).

usage: python -X utf8 scripts/eberron/build.py

The .txt files beside this script are our own Spanish wording of the rules. "*Spell Name*" becomes the Spanish
name in content/spells.json. Safe to run again: it replaces its own entries. It also adds the SRD spell Shield
and marks the artificer spells.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../../content")
sys.path.insert(0, os.path.join(HERE, "../mm"))
from build_srd import slugify

ARTIFICER = """Acid Splash, Dancing Lights, Elementalism, Fire Bolt, Guidance, Light, Mage Hand, Message, Poison Spray, Prestidigitation,
Ray of Frost, Resistance, Shocking Grasp, Spare the Dying, Thorn Whip, Thunderclap, True Strike, Alarm, Cure Wounds, Detect Magic,
Disguise Self, Expeditious Retreat, Faerie Fire, False Life, Feather Fall, Grease, Identify, Jump, Longstrider, Purify Food and Drink,
Sanctuary, Aid, Alter Self, Arcane Lock, Arcane Vigor, Blur, Continual Flame, Darkvision, Dragon's Breath, Enhance Ability,
Enlarge/Reduce, Heat Metal, Homunculus Servant, Invisibility, Lesser Restoration, Levitate, Magic Mouth, Magic Weapon, Protection from Poison,
Rope Trick, See Invisibility, Spider Climb, Web, Blink, Create Food and Water, Dispel Magic, Elemental Weapon, Fly, Glyph of Warding,
Haste, Protection from Energy, Revivify, Water Breathing, Water Walk, Arcane Eye, Fabricate, Freedom of Movement, Leomund's Secret Chest,
Mordenkainen's Faithful Hound, Mordenkainen's Private Sanctum, Otiluke's Resilient Sphere, Stone Shape, Stoneskin, Summon Construct,
Animate Objects, Bigby's Hand, Circle of Power, Creation, Greater Restoration, Wall of Stone"""
ABIL = {"Fue": ("Fuerza", "Strength"), "Des": ("Destreza", "Dexterity"), "Con": ("Constitución", "Constitution"),
        "Int": ("Inteligencia", "Intelligence"), "Sab": ("Sabiduría", "Wisdom"), "Car": ("Carisma", "Charisma")}
SKILL = {"Historia": "History", "Intimidación": "Intimidation", "Supervivencia": "Survival", "Investigación": "Investigation", "Persuasión": "Persuasion",
         "Juego de manos": "Sleight of Hand", "Percepción": "Perception", "Perspicacia": "Insight", "Medicina": "Medicine", "Sigilo": "Stealth",
         "Conocimiento arcano": "Arcana", "Acrobacias": "Acrobatics", "Naturaleza": "Nature", "Atletismo": "Athletics", "Engaño": "Deception",
         "Interpretación": "Performance", "Trato con animales": "Animal Handling", "Religión": "Religion"}
TOOL = {"dis": ("Útiles para disfrazarse", "Disguise Kit"), "car": ("Herramientas de cartógrafo", "Cartographer's Tools"),
        "art": ("Elige un tipo de herramientas de artesano", "Choose one kind of Artisan's Tools"), "jue": ("Elige un tipo de juego", "Choose one kind of Gaming Set"),
        "coc": ("Útiles de cocinero", "Cook's Utensils"), "her": ("Útiles de herborista", "Herbalism Kit"), "lad": ("Herramientas de ladrón", "Thieves' Tools"),
        "nav": ("Herramientas de navegante", "Navigator's Tools"), "cal": ("Suministros de calígrafo", "Calligrapher's Supplies"),
        "mus": ("Elige un tipo de instrumento musical", "Choose one kind of Musical Instrument")}
SRC = {"source": "eberron"}


def load(name):
    return json.load(open(os.path.join(ROOT, name), encoding="utf8"))


def save(name, data):
    with open(os.path.join(ROOT, name), "w", encoding="utf8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def src(name):
    return open(os.path.join(HERE, name), encoding="utf8").read().strip()


def loc(es, en=""):
    return {"es": es, "en": en}


spells = load("spells.json")
NAMES = {}


def names():
    NAMES.update({s["name"]["en"].replace("’", "'").lower(): s["name"]["es"] for s in spells})


def sp(n):
    return NAMES[n.strip().lower()]


def low(n):
    s = sp(n)
    return s[0].lower() + s[1:]


def text(t):
    return re.sub(r"\*([A-Z][^*\n]+)\*", lambda m: low(m[1]), t.strip()).replace("//", "\n\n")


def levels(t, lv=(3, 5, 9, 13, 17), label="Nivel"):
    return "\n".join(f"• {label} {n}: " + ", ".join(sp(x) for x in part.split(", ")) for n, part in zip(lv, t.split(" / "), strict=True))


# ---------------------------------------------------------------- spells
def add_spells():
    global spells
    spells = [s for s in spells if s["slug"] not in ("escudo", "sirviente-homunculo")]
    spells.append({"id": "spell-escudo", "slug": "escudo", "name": loc("Escudo", "Shield"), "level": 1, "school": loc("Abjuración", "Abjuration"),
                   "castingTime": loc("Reacción, que llevas a cabo cuando te acierta una tirada de ataque o eres el objetivo del conjuro proyectil mágico",
                                      "Reaction, which you take when you are hit by an attack roll or targeted by the Magic Missile spell"),
                   "range": loc("Lanzador", "Self"), "components": "V, S", "duration": loc("1 asalto", "1 round"),
                   "description": loc("Una barrera imperceptible de fuerza mágica te protege. Hasta el principio de tu siguiente turno, tienes un bonificador de +5 a la CA, incluido contra el ataque al que reacciona, y no recibes ningún daño del conjuro proyectil mágico.",
                                      "An imperceptible barrier of magical force protects you. Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from Magic Missile."),
                   "classes": ["sorcerer", "wizard"], "source": "phb2024"})
    spells.append({"id": "spell-sirviente-homunculo", "slug": "sirviente-homunculo", "name": loc("Sirviente homúnculo", "Homunculus Servant"), "level": 2,
                   "school": loc("Conjuración", "Conjuration"), "castingTime": loc("1 hora o ritual", "1 hour or Ritual"), "range": loc("3 m", "10 feet"),
                   "components": "V, S, M (una gema valorada en 100 po o más)", "duration": loc("Instantáneo", "Instantaneous"),
                   "description": loc("""Invocas un homúnculo en un espacio sin ocupar dentro del alcance. Usa el perfil de abajo y tú decides su aspecto: un pájaro mecánico, un vial con alas o un caldero animado, por ejemplo. Si ya tenías uno de este conjuro, el nuevo lo sustituye.

Combate. Es aliado tuyo y de tus aliados. Comparte tu iniciativa y actúa justo después de ti. Obedece tus órdenes sin que gastes ninguna acción; si no le das ninguna, esquiva y se mueve para evitar el peligro.

Usar un espacio de conjuro de nivel superior. Usa el nivel del espacio como nivel del conjuro en el perfil.

Perfil del homúnculo
• Autómata Diminuto, neutral. CA 13; puntos de golpe 5 + 5 por nivel del conjuro (tantos dados de golpe d4 como ese nivel); velocidad 6 m, volar 9 m.
• Características. Fue 4 (−3), Des 15 (+2), Con 12 (+1), Int 10 (+0), Sab 10 (+0), Car 7 (−2).
• Inmunidades. Veneno; cansancio, envenenado.
• Sentidos e idiomas. Visión en la oscuridad 18 m, Percepción pasiva 10; telepatía 1,5 km (solo contigo).
• Evasión. Si un efecto le permite una tirada de salvación de Destreza para recibir la mitad del daño, no recibe nada si la supera y solo la mitad si la falla. No funciona si está incapacitado.
• Vínculo mágico. Suma el nivel del conjuro a sus pruebas de característica y tiradas de salvación.
• Golpe de fuerza. Ataque cuerpo a cuerpo o a distancia con tu modificador de ataque de conjuro, alcance 1,5 m o 9 m. Acierto: 1d6 + el nivel del conjuro de daño de fuerza.
• Canalizar magia (reacción). Cuando lanzas un conjuro de alcance toque y el homúnculo está a 36 m o menos de ti, puede transmitirlo con su toque."""),
                   "classes": ["artificer"], **SRC})
    todo = {n.strip().lower() for n in re.split(r",\s+", ARTIFICER)}
    for s in spells:
        n = s["name"]["en"].replace("’", "'").lower()
        if s["source"] in ("arcana", "heroes", "warcraft"):  # those scripts set the classes of their own spells
            continue
        s["classes"] = [c for c in s["classes"] if c != "artificer"] + (["artificer"] if n in todo else [])
        todo.discard(n)
    assert not todo, todo
    spells.sort(key=lambda s: slugify(s["name"]["es"]))
    save("spells.json", spells)
    names()


# ---------------------------------------------------------------- class
def progression():
    slots = {1: "2", 2: "2", 3: "3", 4: "3", 5: "4/2", 6: "4/2", 7: "4/3", 8: "4/3", 9: "4/3/2", 10: "4/3/2", 11: "4/3/3", 12: "4/3/3", 13: "4/3/3/1",
             14: "4/3/3/1", 15: "4/3/3/2", 16: "4/3/3/2", 17: "4/3/3/3/1", 18: "4/3/3/3/1", 19: "4/3/3/3/2", 20: "4/3/3/3/2"}
    prep = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15]
    out = []
    for n in range(1, 21):
        plans = next((f"{p} planos, {o} objetos, " for lv, p, o in ((18, 8, 6), (14, 7, 5), (10, 6, 4), (6, 5, 3), (2, 4, 2)) if n >= lv), "")
        cant = 4 if n >= 14 else 3 if n >= 10 else 2
        out.append(f"• Nivel {n} — {plans}{cant} trucos, {prep[n - 1]} conjuros preparados; espacios de nivel 1 en adelante: {slots[n]}")
    return "\n".join(out)


def features(block):
    out = []
    for b in re.split(r"^#(?=\d)", block, flags=re.M)[1:]:
        head, body = b.strip().split("\n", 1)
        lv, title = head.split(" ", 1)
        es, en = title.split(" | ")
        if body.startswith("@spells "):
            body = "Al alcanzar cada nivel de artificiero de la lista, tienes siempre preparados esos conjuros:\n\n" + levels(body[8:].strip())
        out.append({"level": int(lv), "name": loc(es, en), "description": loc(text(body.replace("@table", progression())))})
    return out


def add_class():
    save("classes/artificiero.json", {
        "id": "class-artificiero", "slug": "artificiero", "name": loc("Artificiero", "Artificer"), "hitDie": "d8",
        "primaryAbility": loc("Inteligencia", "Intelligence"), "savingThrows": loc("Constitución e Inteligencia", "Constitution and Intelligence"),
        "armor": loc("Armaduras ligeras y medias y escudos", "Light and Medium armor and Shields"), "weapons": loc("Armas sencillas", "Simple weapons"),
        "skills": loc("Elige dos: Conocimiento arcano, Historia, Investigación, Juego de manos, Medicina, Naturaleza o Percepción",
                      "Choose 2: Arcana, History, Investigation, Medicine, Nature, Perception, or Sleight of Hand"),
        "tools": loc("Herramientas de ladrón, herramientas de manitas y unas herramientas de artesano a tu elección", "Thieves' Tools, Tinker's Tools, and one type of Artisan's Tools of your choice"),
        "startingEquipment": loc("Elige A o B: (A) armadura de cuero tachonado, daga, herramientas de ladrón, herramientas de manitas, paquete de explorador de mazmorras y 16 po; o (B) 150 po",
                                 "Choose A or B: (A) Studded Leather Armor, Dagger, Thieves' Tools, Tinker's Tools, Dungeoneer's Pack, and 16 GP; or (B) 150 GP"),
        "description": loc("Los artificieros desbloquean con ingenio y magia capacidades extraordinarias en los objetos. Para ellos la magia es un sistema complejo que se puede descifrar y aprovechar en sus conjuros e inventos.\n\n"
                           "Como personaje multiclase obtienes su dado de golpe, competencia con herramientas de manitas y en una habilidad de su lista, y entrenamiento con armaduras ligeras y medias y con escudos. Para calcular tus espacios de conjuro, suma la mitad de tus niveles de artificiero, redondeando hacia arriba."),
        "features": features(src("class.txt")), **SRC})
    for b in re.split(r"^== ", src("subclasses.txt"), flags=re.M)[1:]:
        head, body = b.split("\n", 1)
        slug, es, en, tag = head.split(" | ")
        intro = body.split("\n#", 1)[0]
        save(f"subclasses/{slug}.json", {"id": f"subclass-{slug}", "slug": slug, "name": loc(es, en), "classSlug": "artificiero",
                                         "className": loc("Artificiero", "Artificer"), "description": loc(text(intro), tag), "features": features(body), **SRC})
    r = load("subclasses/reanimador.json")
    r["description"]["es"] = re.sub(r"\n\nLa clase Artificiero se detalla.*$", "\n\nEs una subclase de Artificiero, la clase de Eberron: Forge of the Artificer.", r["description"]["es"], flags=re.S)
    save("subclasses/reanimador.json", r)


# ---------------------------------------------------------------- species, backgrounds, feats
def replace(name, new):
    old = [x for x in load(name) if x["source"] != "eberron"]
    assert not {x["slug"] for x in old} & {x["slug"] for x in new}
    save(name, old + new)
    print(name, len(new))


def add_species():
    out = []
    for b in re.split(r"^== ", src("species.txt"), flags=re.M)[1:]:
        head, *rows = b.strip().split("\n")
        slug, es, en, tes, ten, size, desc = [x.strip() for x in head.split(" | ")]
        c, a, z, fa, fz, *small = size.split()
        a2, z2, fa2, fz2 = small or ("0,6", "1,2", "2", "4")
        s = loc(f"Mediano (entre {a} y {z} m de altura)", f"Medium (about {fa}–{fz} feet tall)")
        if c == "MS":
            s = loc(s["es"] + f" o Pequeño (entre {a2} y {z2} m de altura), a elegir al escoger esta especie", s["en"] + f" or Small (about {fa2}–{fz2} feet tall), chosen when you select this species")
        traits = []
        for r in rows:
            n, e, t = r.split(" | ", 2)
            traits.append({"name": loc(n, e), "description": loc(text(t).replace("\n\n•", "\n•").replace(":\n•", ":\n\n•"))})
        out.append({"id": f"species-{slug}", "slug": slug, "name": loc(es, en), "creatureType": loc(tes, ten), "size": s, "speed": loc("9 m", "30 feet"),
                    "description": loc(text(desc)), "traits": traits, **SRC})
    replace("species.json", out)


def join_es(a, b):
    return f"{a} {'e' if re.match('(I|Hi)', b) else 'y'} {b}"


def add_backgrounds():
    out = []
    for r in src("backgrounds.txt").split("\n")[1:]:
        slug, es, en, ab, feat, sk, tool, eq, gp, desc = [x.strip() for x in r.split(" | ")]
        items = [i.split("/") for i in eq.split(", ")]
        a, b = sk.split(", ")
        fe, fn = feat.split(" / ")
        out.append({"id": f"bg-{slug}", "slug": slug, "name": loc(es, en), "abilityScores": loc(*[", ".join(ABIL[x][k] for x in ab.split()) for k in (0, 1)]),
                    "feat": loc(fe, fn), "skillProficiencies": loc(join_es(a, b), " and ".join(sorted((SKILL[a], SKILL[b])))), "toolProficiencies": loc(*TOOL[tool]),
                    "equipment": loc(f"Elige A o B: (A) {', '.join(i[0] for i in items)} y {gp} po; o (B) 50 po", f"Choose A or B: (A) {', '.join(i[1] for i in items)}, and {gp} GP; or (B) 50 GP"),
                    "description": loc(desc), **SRC})
    replace("backgrounds.json", out)


ABILITY = "Inteligencia, Sabiduría o Carisma (a elegir al obtener esta dote) es tu aptitud mágica para los conjuros de esta marca."
LONG = "sin gastar un espacio de conjuro, y recuperas esa posibilidad tras finalizar un descanso largo. También puedes lanzarlo{} con tus espacios de conjuro. " + ABILITY


def prep(m):
    kind, arg = m[1], [low(x) for x in m[2].split("|")]
    if kind == "late":
        return f"A partir del nivel 3 de personaje, siempre tienes preparado {arg[0]}. Puedes lanzarlo una vez " + LONG.format("")
    n = int(kind[-1])
    main, late = arg[:n], arg[n:]
    t = f"Siempre tienes preparado {main[0]}. Puedes lanzarlo una vez " + LONG.format("") if n == 1 else \
        f"Siempre tienes preparados {main[0]} y {main[1]}. Puedes lanzar cada uno una vez " + LONG.format("s")
    return t + (f" A partir del nivel 3 de personaje, también tienes siempre preparado {late[0]}, que puedes lanzar de la misma forma." if late else "")


def feat(slug, es, en, cat, req, desc):
    return {"id": f"feat-{slug}", "slug": slug, "name": loc(es, en), "category": loc(*cat), "prerequisite": loc(*req), "description": loc(text(desc)), **SRC}


def add_feats():
    MARK, GEN, EPIC = ("Marca de dragón", "Dragonmark"), ("General", "General"), ("Don épico", "Epic Boon")
    one = ("campaña de Eberron, no tener otra dote de marca de dragón", "Eberron Campaign, Can't Have Another Dragonmark Feat")
    asi = "Mejora de característica. Aumenta en 1 una puntuación de característica a tu elección, hasta un máximo de 20."
    marks, greater = [feat("marca-de-dragon-aberrante", "Marca de dragón aberrante", "Aberrant Dragonmark", MARK, one,
        "Obtienes los siguientes beneficios.//Fortaleza aberrante. Cuando falles una tirada de salvación de Constitución, puedes usar una reacción para sumarle 1d4, lo que podría convertirla en un éxito. No puedes repetirlo hasta que finalices un descanso largo.//"
        "Magia aberrante. Conoces un truco de la lista de hechicero y siempre tienes preparado un conjuro de nivel 1 de esa lista, ambos a tu elección. Puedes lanzar el conjuro una vez sin espacio de conjuro, y recuperas esa posibilidad tras finalizar un descanso corto o largo. También puedes lanzarlo con tus espacios. Constitución es tu aptitud mágica para él.//"
        "Oleada aberrante. Cuando lances ese conjuro de nivel 1, puedes gastar uno de tus dados de golpe y tirarlo. Si sale par, obtienes esa cantidad de puntos de golpe temporales. Si sale impar, otra criatura a 9 m o menos de ti recibe esa cantidad de daño de fuerza; si no hay ninguna, la recibes tú.")], [
        feat("marca-aberrante-mayor", "Marca aberrante mayor", "Greater Aberrant Mark", GEN, ("nivel 4 o más, dote Marca de dragón aberrante", "Level 4+, Aberrant Dragonmark Feat"),
        "Obtienes los siguientes beneficios.//Mejora de característica. Aumenta tu Constitución en 1, hasta un máximo de 20.//Fortaleza mejorada. Con Fortaleza aberrante tiras 1d6 en lugar de 1d4, y la recuperas tras finalizar un descanso corto o largo.//"
        "Marca de inspiración. Cuando lances un truco, puedes gastar y tirar uno o dos de tus dados de golpe. Obtienes tantos puntos de golpe temporales como el resultado más tu modificador por Constitución, y otra criatura que elijas a 9 m o menos de ti recibe el resultado como daño de fuerza. Puedes hacerlo tantas veces como tu bonificador por competencia y recuperas los usos tras finalizar un descanso largo.")]
    lines = src("marks.txt").split("\n")[1:]
    for k in range(0, len(lines), 4):
        slug, es, en, ies, ien, test = [x.strip() for x in lines[k].split(" | ")]
        body = re.sub(r"@(prep1|prep2|late) (.+?)(?=//|$)", prep, lines[k + 1])
        table = levels(lines[k + 2], (1, 2, 3, 4, 5), "Nivel de conjuro")
        marks.append(feat("marca-de-" + slug, es, en, MARK, one, f"Obtienes los siguientes beneficios.//{ies}. Cuando hagas {test}, puedes tirar 1d4 y sumarlo.//{body}//"
                          f"Conjuros de la marca. Si tienes el rasgo Lanzamiento de conjuros o Magia de pacto, estos conjuros se añaden a la lista de ese rasgo:\n\n{table}"))
        greater.append(feat("marca-mayor-de-" + slug, es.replace("Marca ", "Marca mayor "), "Greater " + en, GEN, (f"nivel 4 o más, dote {es}", f"Level 4+, {en} Feat"),
                            f"Obtienes los siguientes beneficios.//{asi}//Intuición mejorada. Con {ies} tiras 1d6 en lugar de 1d4.//{lines[k + 3]}"))
    greater.append(feat("marca-de-dragon-potente", "Marca de dragón potente", "Potent Dragonmark", GEN, ("nivel 4 o más, cualquier dote de marca de dragón", "Level 4+, Any Dragonmark Feat"),
        "Obtienes los siguientes beneficios.//Mejora de característica. Aumenta en 1 la característica de tu aptitud mágica para tu dote de marca de dragón, hasta un máximo de 20.//Preparación de la marca. Siempre tienes preparados los conjuros de tu lista de conjuros de la marca, si la hay.//"
        "Lanzamiento de la marca. Tienes un espacio de conjuro adicional, de un nivel igual a la mitad del tuyo (redondeando hacia arriba, máximo 5). Solo sirve para los conjuros que tienes preparados por tu dote de marca de dragón o por esta. Lo recuperas tras finalizar un descanso corto o largo."))
    sib = [("Animal Shapes", "adiestramiento"), ("Control Weather", "tormenta"), ("Demiplane", "creación"), ("Heroes' Feast", "hospitalidad"), ("Maze", "custodia"), ("Mind Blank", "centinela"),
           ("Plane Shift", "tránsito"), ("Project Image", "sombra"), ("Regenerate", "curación"), ("Symbol", "escritura"), ("Teleport", "búsqueda"), ("True Seeing", "detección")]
    epic = feat("don-de-siberys", "Don de Siberys", "Boon of Siberys", EPIC, ("nivel 19 o más, campaña de Eberron", "Level 19+, Eberron Campaign"),
        "Obtienes los siguientes beneficios.//Mejora de característica. Aumenta en 1 una puntuación de característica a tu elección, hasta un máximo de 30.//"
        "Magia aberrante. Elige un conjuro de nivel 8 o inferior de la lista de hechicero, o uno de la lista de abajo. Siempre lo tienes preparado. Puedes lanzarlo una vez sin espacio de conjuro ni componentes, y recuperas esa posibilidad tras finalizar un descanso corto o largo. También puedes lanzarlo con tus espacios. Inteligencia, Sabiduría o Carisma (a elegir al obtener esta dote) es tu aptitud mágica para él.//"
        "Conjuros de marca de Siberys\n\n" + "\n".join(f"• {sp(a)} — marca sugerida: {b}" for a, b in sib))
    replace("feats.json", marks + greater + [epic])


if __name__ == "__main__":
    add_spells(); add_class(); add_species(); add_backgrounds(); add_feats()
