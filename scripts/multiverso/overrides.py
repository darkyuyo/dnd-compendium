"""Hand fixes for the Monstruos del Multiverso extraction, checked against page renders.

MONSTER_FIXES maps slug → {field: value or function(old) → new}.
"""
import re


def scores(*v):
    return dict(zip(["str", "dex", "con", "int", "wis", "cha"], v))


def L(es):
    return {"es": es, "en": ""}


def E(name, text):
    return {"name": L(name), "description": L(text)}


def trim(entry_name, marker):
    """Cut an entry's text where a table that leaked into it starts."""

    def fn(entries):
        for e in entries:
            if e["name"]["es"] == entry_name:
                text = e["description"]["es"]
                at = text.find(marker)
                if at > 0:
                    e["description"]["es"] = text[:at].rstrip()
        return entries

    return fn


def drop_after(entry_name, marker):
    """Remove text from marker on (sidebar text appended to an entry)."""
    return trim(entry_name, marker)


def replace_in(entry_name, old, new):
    def fn(entries):
        for e in entries:
            if e["name"]["es"] == entry_name:
                e["description"]["es"] = e["description"]["es"].replace(old, new)
        return entries

    return fn


MONSTER_FIXES = {
    # ability score cells missing from the OCR layer
    "afligido-perdido": {"abilityScores": scores(17, 12, 15, 6, 7, 5)},
    "afligido-solitario": {"abilityScores": scores(16, 12, 17, 6, 11, 6)},
    "engendro-de-kyuss": {"abilityScores": scores(16, 11, 18, 5, 7, 3)},
    "gnoll-marchito": {"abilityScores": scores(14, 8, 12, 5, 5, 5)},
    "tanarukk": {"abilityScores": scores(18, 13, 20, 9, 9, 9)},
    "druida-tortoga": {"abilityScores": scores(14, 10, 12, 11, 15, 12)},
    # challenge lines missing from the OCR layer
    "balhannoth": {"challengeRating": "11", "proficiencyBonus": "+4"},
    "estatua-sagrada": {"challengeRating": "—", "proficiencyBonus": "+4"},
    "girallon": {
        "challengeRating": "4",
        "proficiencyBonus": "+2",
        "actions": [
            E("Ataque múltiple", "El girallon realiza un ataque de mordisco y cuatro con sus garras."),
            E("Garra", "Ataque con arma cuerpo a cuerpo: +6 a impactar, alcance 3 m, un objetivo. Impacto: 7 (1d6 + 4) de daño cortante."),
            E("Mordisco", "Ataque con arma cuerpo a cuerpo: +6 a impactar, alcance 1,5 m, una criatura. Impacto: 7 (1d6 + 4) de daño perforante."),
        ],
    },
    "vegepigmeo": {"armorClass": 13, "armorNote": L("armadura natural")},
    "enjambre-de-ratas-craneales": {
        "actions": lambda acts: [
            E(
                "Mordiscos",
                "Ataque con arma cuerpo a cuerpo: +5 a impactar, alcance 0 m, un objetivo en el espacio del enjambre. "
                "Impacto: 14 (4d6) de daño perforante o 7 (2d6) de daño perforante si el enjambre tiene la mitad o menos "
                "de sus puntos de golpe, más 22 (5d8) de daño psíquico.",
            )
        ]
        + [a for a in acts if a["name"]["es"]],
    },
    # the end of the "Sectarios de Bafomet" sidebar, continued on the next page
    "bafomet": {"legendaryActions": drop_after("Ataque con Hiendecorazones", " Incitar a los Cazadores")},
    "draegloth": {"actions": replace_in("Ataque múltiple", "garras<", "garras.")},
    "amnizu": {"reactions": trim("Encanto innato", " d8 Forma predilecta")},
    # the "mejoras de mecanismo" table of the next page leaked into the stat block
    "meazel": {
        "bonusActions": lambda b: trim("Esconderse en las sombras", " d10 Mejora")(
            [e for e in b if e["name"]["es"] == "Esconderse en las sombras"]
        )
    },
    "sacerdote-guerrero": {"bonusActions": trim("Luz sanadora (recarga 4-6)", " Empu")},
}


def apply_fixes(mon, fixes):
    if not fixes:
        return mon
    for key, value in fixes.items():
        mon[key] = value(mon.get(key)) if callable(value) else value
    return mon


def tidy_entry_names(mon):
    """OCR leftovers in entry names: "Lanzamiento de 'onjuros", "L6tigo"."""
    for sec in ("traits", "actions", "bonusActions", "reactions", "legendaryActions"):
        for e in mon.get(sec, []):
            n = e["name"]["es"]
            n = re.sub(r"'onjuros", "conjuros", n).replace("6", "ó") if re.search(r"[A-Za-z]6[a-z]|'onjuros", n) else n
            e["name"]["es"] = n
    return mon
