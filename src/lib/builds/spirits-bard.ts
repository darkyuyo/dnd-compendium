// Level-by-level data for Rolo Malahierba: Halfling bard of the College of
// Spirits, Merchant background. Levels 1–5 follow the character the player
// built, with the background bonus moved to Charisma (+2 CHA +1 INT, so CHA 18
// at level 4) and the sheet's spells; 6–20 are the guide's recommendations.

import {
  L,
  asBuild,
  modsOf,
  pbFor,
  signed,
  type Ability,
  type Attack,
  type BaseStats,
  type Feature,
  type Gear,
  type Loc,
  type Option,
  type SpellPick,
} from "./common";

export type Stats = BaseStats & {
  preparedCount: number;
  cantripsKnown: number;
  cantripDice: number;
  bardDie: number;
  inspirationUses: number;
  luckPoints: number;
  maxSlot: number;
  avgMockery: number;
  bestSpell: Loc;
  avgSpell: number;
};

const PREPARED = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];

// Full-caster slot table, index = character level - 1, values = slots per level 1..9.
const SLOTS: number[][] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

const fmtMod = (n: number) => (n >= 0 ? `+ ${n}` : `− ${-n}`);

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: 8,
    dex: level >= 16 ? 16 : 14,
    con: 12,
    int: level >= 12 ? 15 : 14,
    wis: 10,
    cha: level >= 19 ? 21 : level >= 8 ? 20 : level >= 4 ? 18 : 17,
  };
  const mods = modsOf(scores);
  const hp = 8 + mods.con + (level - 1) * (5 + mods.con);

  const studded = level >= 6;
  const ac = (studded ? 12 : 11) + mods.dex;
  const acNote = studded
    ? L("Cuero tachonado (12 + DES), sin objetos mágicos", "Studded leather (12 + DEX), no magic items")
    : L(
        "Armadura de cuero (11 + DES). Con cuero tachonado (45 po) sería 1 más",
        "Leather armor (11 + DEX). Studded leather (45 GP) would give 1 more",
      );

  const slots = SLOTS[level - 1].map((count, i) => ({ level: i + 1, count }));
  const maxSlot = slots.length;
  const cantripDice = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;

  // Best damage per enemy and turn, cast with the highest slot.
  let bestSpell: Loc;
  let avgSpell: number;
  if (level < 6) {
    bestSpell = L("Susurros discordantes", "Dissonant Whispers");
    avgSpell = (3 + maxSlot - 1) * 3.5;
  } else {
    // Spirit Guardians, plus Empowered Channeling's 1d6 once a turn.
    bestSpell = L("Espíritus guardianes", "Spirit Guardians");
    avgSpell = (3 + maxSlot - 3) * 4.5 + 3.5;
  }

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote,
    initiative: mods.dex,
    speed: L("9 m", "30 ft."),
    passivePerception: 10 + mods.wis + (level >= 2 ? Math.floor(pb / 2) : 0),
    spellDc: 8 + pb + mods.cha,
    spellAttack: pb + mods.cha,
    slots,
    preparedCount: PREPARED[level - 1],
    cantripsKnown: level >= 10 ? 4 : level >= 4 ? 3 : 2,
    cantripDice,
    bardDie: level >= 15 ? 12 : level >= 10 ? 10 : level >= 5 ? 8 : 6,
    inspirationUses: Math.max(1, mods.cha),
    luckPoints: pb,
    maxSlot,
    avgMockery: Math.round(cantripDice * 3.5),
    bestSpell,
    avgSpell: Math.round(avgSpell),
  };
}

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "bardic-inspiration",
    from: 1,
    source: "class",
    name: L("Inspiración bárdica", "Bardic Inspiration"),
    desc: (s) =>
      L(
        `Acción adicional: un aliado a 18 m gana un d${s.bardDie} que suma a una prueba con d20 que falle. ${s.inspirationUses} usos (tu Carisma), que vuelven con ${s.level >= 5 ? "un descanso corto o largo" : "un descanso largo"}.`,
        `Bonus action: an ally within 60 ft. gains a d${s.bardDie} to add to a failed d20 test. ${s.inspirationUses} uses (your Charisma), regained on a ${s.level >= 5 ? "short or long rest" : "long rest"}.`,
      ),
  },
  {
    id: "spellcasting",
    from: 1,
    source: "class",
    name: L("Lanzamiento de conjuros", "Spellcasting"),
    desc: (s) =>
      L(
        `Conoces ${s.cantripsKnown} trucos de bardo y preparas ${s.preparedCount} conjuros (Guía y los de la subclase no cuentan). Carisma: CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}. Tu instrumento o tus naipes son tu canalizador.`,
        `You know ${s.cantripsKnown} bard cantrips and prepare ${s.preparedCount} spells (Guidance and subclass spells don't count). Charisma: DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}. Your instrument or your cards are your focus.`,
      ),
  },
  {
    id: "jack-of-all-trades",
    from: 2,
    source: "class",
    name: L("Aprendiz de mucho", "Jack of All Trades"),
    desc: (s) =>
      L(
        `+${Math.floor(s.pb / 2)} (media competencia) a las pruebas de habilidades en las que no eres competente. Ya está sumado en la lista de habilidades. No se aplica a la iniciativa.`,
        `+${Math.floor(s.pb / 2)} (half proficiency) to checks with skills you aren't proficient in. Already added in the skill list. It doesn't apply to initiative.`,
      ),
  },
  {
    id: "expertise-2",
    from: 2,
    source: "class",
    name: L("Pericia", "Expertise"),
    desc: () =>
      L("Pericia (doble competencia) en Persuasión e Investigación.", "Expertise (double proficiency) in Persuasion and Investigation."),
  },
  {
    id: "font-of-inspiration",
    from: 5,
    source: "class",
    name: L("Fuente de inspiración", "Font of Inspiration"),
    desc: () =>
      L(
        "Recuperas la Inspiración bárdica con un descanso corto. Además, puedes gastar un espacio de conjuro (sin acción) para recuperar un uso.",
        "You regain Bardic Inspiration on a short rest. You can also spend a spell slot (no action) to regain one use.",
      ),
  },
  {
    id: "countercharm",
    from: 7,
    source: "class",
    name: L("Contraencantamiento", "Countercharm"),
    desc: () =>
      L(
        "Reacción: si tú o alguien a 9 m falla una salvación contra asustado o hechizado, la repite con ventaja.",
        "Reaction: when you or someone within 30 ft. fails a save against Frightened or Charmed, they reroll it with advantage.",
      ),
  },
  {
    id: "expertise-9",
    from: 9,
    source: "class",
    name: L("Pericia", "Expertise"),
    desc: () => L("Pericia en dos habilidades más: Interpretación e Historia.", "Expertise in two more skills: Performance and History."),
  },
  {
    id: "magical-secrets",
    from: 10,
    source: "class",
    name: L("Secretos mágicos", "Magical Secrets"),
    desc: () =>
      L(
        "Tus nuevos conjuros preparados pueden salir de las listas de bardo, clérigo, druida y mago.",
        "Your new prepared spells can come from the bard, cleric, druid and wizard lists.",
      ),
  },
  {
    id: "superior-inspiration",
    from: 18,
    source: "class",
    name: L("Inspiración superior", "Superior Inspiration"),
    desc: () =>
      L("Al tirar iniciativa, recuperas usos de Inspiración bárdica hasta tener 2.", "When you roll initiative, you regain Bardic Inspiration uses up to 2."),
  },
  {
    id: "words-of-creation",
    from: 20,
    source: "class",
    name: L("Palabras de creación", "Words of Creation"),
    desc: () =>
      L(
        "Palabra de poder: sanar y Palabra de poder: matar siempre preparados, y pueden afectar a una segunda criatura a 3 m del primer objetivo.",
        "Power Word Heal and Power Word Kill always prepared, and they can affect a second creature within 10 ft. of the first target.",
      ),
  },
  // Subclass
  {
    id: "channeler",
    from: 3,
    source: "subclass",
    name: L("Canalizador", "Channeler"),
    desc: () =>
      L(
        "Conoces Guía (alcance 18 m) y eres competente con los naipes, que te sirven de canalizador (también una bola de cristal, una vela o una pluma).",
        "You know Guidance (60-ft. range) and are proficient with playing cards, which work as your focus (so do a crystal ball, a candle or a quill).",
      ),
  },
  {
    id: "spirits-from-beyond",
    from: 3,
    source: "subclass",
    name: L("Espíritus del más allá", "Spirits from Beyond"),
    desc: (s) =>
      L(
        `Al dar Inspiración bárdica, puedes canalizar un espíritu al azar (tira el d${s.bardDie}). O gasta un uso para elegirlo (hasta el ${s.bardDie}). Acción de magia: lo liberas sobre una criatura a 9 m (CD ${s.spellDc}). Ver la tabla de espíritus.`,
        `When you give Bardic Inspiration, you can channel a random spirit (roll the d${s.bardDie}). Or spend a use to pick it (up to ${s.bardDie}). Magic action: release it on a creature within 30 ft. (DC ${s.spellDc}). See the spirits table.`,
      ),
  },
  {
    id: "empowered-channeling",
    from: 6,
    source: "subclass",
    name: L("Canalización potenciada", "Empowered Channeling"),
    desc: () =>
      L(
        "+1d6 una vez por turno al daño o la curación de un conjuro de bardo lanzado con espacio. Espíritus guardianes siempre preparado y gratis 1 vez por descanso largo; 1 vez por descanso corto, da cobertura media a tus aliados dentro.",
        "+1d6 once a turn to the damage or healing of a bard spell cast with a slot. Spirit Guardians always prepared and free once per long rest; once per short rest, it gives your allies inside half cover.",
      ),
  },
  {
    id: "mystical-connection",
    from: 14,
    source: "subclass",
    name: L("Conexión mística", "Mystical Connection"),
    desc: () =>
      L(
        "Tiras dos veces en la tabla de espíritus y eliges. Si sacas dobles, eliges cualquier espíritu.",
        "Roll twice on the spirits table and pick. On doubles, pick any spirit.",
      ),
  },
  // Species
  {
    id: "brave",
    from: 1,
    source: "species",
    name: L("Valiente", "Brave"),
    desc: () => L("Ventaja en las salvaciones contra asustado.", "Advantage on saves against Frightened."),
  },
  {
    id: "halfling-nimbleness",
    from: 1,
    source: "species",
    name: L("Agilidad de mediano", "Halfling Nimbleness"),
    desc: () =>
      L("Atraviesas el espacio de criaturas más grandes que tú.", "You move through the space of creatures larger than you."),
  },
  {
    id: "luck",
    from: 1,
    source: "species",
    name: L("Fortuna", "Luck"),
    desc: () => L("Si sacas un 1 en un d20, lo repites.", "When you roll a 1 on a d20, reroll it."),
  },
  {
    id: "naturally-stealthy",
    from: 1,
    source: "species",
    name: L("Sigiloso por naturaleza", "Naturally Stealthy"),
    desc: () =>
      L("Puedes esconderte detrás de una criatura más grande que tú.", "You can hide behind a creature larger than you."),
  },
  // Background
  {
    id: "merchant",
    from: 1,
    source: "background",
    name: L("Trasfondo: Comerciante", "Background: Merchant"),
    desc: () =>
      L(
        "+2 Carisma, +1 Inteligencia (solo puede subir CON, INT o CAR). Competencia en Persuasión, Trato con animales y herramientas de navegante. Dote: Afortunado.",
        "+2 Charisma, +1 Intelligence (it can only raise CON, INT or CHA). Proficiency in Persuasion, Animal Handling and navigator's tools. Feat: Lucky.",
      ),
  },
  // Feats
  {
    id: "lucky",
    from: 1,
    source: "feat",
    name: L("Afortunado", "Lucky"),
    desc: (s) =>
      L(
        `${s.luckPoints} puntos de suerte por descanso largo: gasta 1 para tener ventaja en una prueba con d20 o para dar desventaja a un ataque contra ti.`,
        `${s.luckPoints} luck points per long rest: spend 1 for advantage on a d20 test or to give disadvantage to an attack against you.`,
      ),
  },
  {
    id: "actor",
    from: 4,
    source: "feat",
    name: L("Actor", "Actor"),
    desc: (s) =>
      L(
        `+1 Carisma (17 → 18). Disfrazado, ventaja en Engaño e Interpretación para hacerte pasar por otro. Imitas voces y sonidos (Perspicacia CD ${8 + s.pb + s.mods.cha} para notarlo).`,
        `+1 Charisma (17 → 18). While disguised, advantage on Deception and Performance to pass as someone else. You mimic voices and sounds (Insight DC ${8 + s.pb + s.mods.cha} to notice).`,
      ),
  },
  {
    id: "asi-8",
    from: 8,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Carisma (18 → 20).", "+2 Charisma (18 → 20)."),
  },
  {
    id: "war-caster",
    from: 12,
    source: "feat",
    name: L("Lanzador en combate", "War Caster"),
    desc: () =>
      L(
        "+1 Inteligencia (14 → 15). Ventaja para mantener la concentración (Patrón hipnótico, Espíritus guardianes) y puedes lanzar un conjuro en lugar de un ataque de oportunidad.",
        "+1 Intelligence (14 → 15). Advantage to keep concentration (Hypnotic Pattern, Spirit Guardians) and you can cast a spell instead of an opportunity attack.",
      ),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Destreza (14 → 16): CA, iniciativa y salvaciones de Destreza.", "+2 Dexterity (14 → 16): AC, initiative and Dexterity saves."),
  },
  {
    id: "boon-19",
    from: 19,
    source: "feat",
    name: L("Don del recuerdo de conjuros", "Boon of Spell Recall"),
    desc: () =>
      L(
        "+1 Carisma (20 → 21). Al lanzar con un espacio de nivel 1 a 4, tira 1d4: si sale el nivel del espacio, no lo gastas.",
        "+1 Charisma (20 → 21). When you cast with a level 1–4 slot, roll 1d4: if it matches the slot's level, the slot isn't spent.",
      ),
  },
];

// Spirits from Beyond: a spirit is available once the bardic die can reach its number.
const SPIRITS: Option<Stats>[] = [
  {
    id: "beloved",
    from: 3,
    name: L("1 · Amado", "1 · Beloved"),
    desc: (s) => L(`Cura 1d${s.bardDie} + ${s.mods.cha} PG.`, `Heals 1d${s.bardDie} + ${s.mods.cha} HP.`),
  },
  {
    id: "sharpshooter",
    from: 3,
    name: L("2 · Tirador certero", "2 · Sharpshooter"),
    desc: (s) => L(`1d${s.bardDie} + ${s.mods.cha} de daño de fuerza, sin tirada.`, `1d${s.bardDie} + ${s.mods.cha} force damage, no roll.`),
  },
  {
    id: "avenger",
    from: 3,
    name: L("3 · Vengador", "3 · Avenger"),
    desc: (s) =>
      L(
        `Hasta tu siguiente turno, quien golpee al objetivo cuerpo a cuerpo recibe 1d${s.bardDie} de fuerza.`,
        `Until your next turn, anyone who hits the target in melee takes 1d${s.bardDie} force.`,
      ),
  },
  {
    id: "renegade",
    from: 3,
    name: L("4 · Renegado", "4 · Renegade"),
    desc: () =>
      L("El objetivo se teletransporta 9 m con su reacción. Saca a un aliado rodeado.", "The target teleports 30 ft. with its reaction. Gets a surrounded ally out."),
  },
  {
    id: "fortune-teller",
    from: 3,
    name: L("5 · Adivina", "5 · Fortune Teller"),
    desc: () => L("Ventaja en todas sus pruebas con d20 hasta tu siguiente turno.", "Advantage on all its d20 tests until your next turn."),
  },
  {
    id: "wanderer",
    from: 3,
    name: L("6 · Viajero", "6 · Wanderer"),
    desc: (s) =>
      L(
        `1d${s.bardDie} + ${s.level} PG temporales y +3 m de velocidad mientras los tenga.`,
        `1d${s.bardDie} + ${s.level} temporary HP and +10 ft. speed while it has them.`,
      ),
  },
  {
    id: "trickster",
    from: 5,
    name: L("7 · Embaucador", "7 · Trickster"),
    desc: (s) =>
      L(
        `Salvación de Sabiduría (CD ${s.spellDc}): 2d${s.bardDie} psíquico y hechizado hasta tu siguiente turno; mitad y sin hechizar si la supera.`,
        `Wisdom save (DC ${s.spellDc}): 2d${s.bardDie} psychic and Charmed until your next turn; half and no charm on a success.`,
      ),
  },
  {
    id: "shadow",
    from: 5,
    name: L("8 · Sombra", "8 · Shadow"),
    desc: (s) =>
      L(
        `Un aliado se vuelve invisible hasta el final de su siguiente turno (o hasta que ataque o lance un conjuro). Al acabar, 2d${s.bardDie} necrótico a su alrededor (1,5 m, salvación de Constitución). El mejor que puedes elegir a nivel 5.`,
        `An ally turns invisible until the end of its next turn (or until it attacks or casts a spell). When it ends, 2d${s.bardDie} necrotic around it (5 ft., Constitution save). The best one you can pick at level 5.`,
      ),
  },
  {
    id: "pyromancer",
    from: 10,
    name: L("9 · Pirómano", "9 · Pyromancer"),
    desc: (s) =>
      L(`Salvación de Destreza: 4d${s.bardDie} de fuego, mitad si la supera.`, `Dexterity save: 4d${s.bardDie} fire, half on a success.`),
  },
  {
    id: "coward",
    from: 10,
    name: L("10 · Cobarde", "10 · Coward"),
    desc: () =>
      L(
        "El objetivo y quien elijas a 9 m: salvación de Sabiduría o asustados, media velocidad y solo acción o acción adicional.",
        "The target and anyone you pick within 30 ft.: Wisdom save or Frightened, half speed and only an action or a bonus action.",
      ),
  },
  {
    id: "brute",
    from: 15,
    name: L("11 · Bruto", "11 · Brute"),
    desc: (s) =>
      L(
        `Quien elijas a 9 m del objetivo: salvación de Fuerza o 3d${s.bardDie} de trueno y derribado; mitad si la supera.`,
        `Anyone you pick within 30 ft. of the target: Strength save or 3d${s.bardDie} thunder and Prone; half on a success.`,
      ),
  },
  {
    id: "priest",
    from: 15,
    name: L("12 · Sacerdote", "12 · Priest"),
    desc: (s) =>
      L(
        `Cura 2d${s.bardDie} PG y le quita aturdido, cegado, ensordecido, envenenado, hechizado o paralizado.`,
        `Heals 2d${s.bardDie} HP and ends Stunned, Blinded, Deafened, Poisoned, Charmed or Paralyzed.`,
      ),
  },
];

const SPELL_PICKS: SpellPick[] = [
  // Cantrips
  { id: "burla-danina", from: 1, group: "cantrip", why: L("Tu ataque a distancia: daño psíquico y desventaja en su siguiente ataque. 2d6 desde nivel 5.", "Your ranged attack: psychic damage and disadvantage on its next attack. 2d6 from level 5.") },
  { id: "amistad", from: 1, group: "cantrip", why: L("Ventaja social, pero el objetivo se da cuenta y se enfada. Úsalo con cuidado.", "Social advantage, but the target notices and gets angry. Use it carefully.") },
  { id: "impacto-certero", from: 4, group: "cantrip", why: L("Ataque con la daga usando Carisma: +7 y 1d4 + 4 (+1d6 radiante desde nivel 5). Tu mejor ataque con arma.", "Dagger attack using Charisma: +7 and 1d4 + 4 (+1d6 radiant from level 5). Your best weapon attack.") },
  { id: "mano-de-mago", from: 10, group: "cantrip", why: L("Utilidad: abre puertas, coge llaves, activa trampas desde lejos.", "Utility: open doors, grab keys, trigger traps from afar.") },
  // Subclass
  { id: "guia", from: 3, group: "subclass", why: L("Canalizador: +1d4 a una prueba de habilidad, a 18 m. Lánzalo antes de cada prueba importante del grupo.", "Channeler: +1d4 to a skill check, at 60 ft. Cast it before every important party check.") },
  { id: "espiritus-guardianes", from: 6, group: "subclass", why: L("Siempre preparado y gratis 1 vez al día: daño radiante cada turno alrededor de ti y media velocidad a los enemigos. +1d6 de Poder del más allá.", "Always prepared and free once a day: radiant damage every turn around you and half speed for enemies. +1d6 from Power from Beyond.") },
  // Prepared
  { id: "fuego-feerico", from: 1, group: "prepared", why: L("Lo tienes. Ventaja para todo el grupo contra los iluminados y anula la invisibilidad. Concentración.", "You have it. Advantage for the whole party against those outlined, and it cancels invisibility. Concentration.") },
  { id: "susurros-discordantes", from: 1, group: "prepared", why: L("Lo tienes. 3d6 psíquico y el enemigo huye con su reacción: provoca ataques de oportunidad de tus aliados.", "You have it. 3d6 psychic and the enemy flees with its reaction: it provokes your allies' opportunity attacks.") },
  { id: "disfrazarse", from: 1, group: "prepared", why: L("Lo tienes. Con la dote Actor, ventaja para hacerte pasar por otro.", "You have it. With the Actor feat, advantage to pass as someone else.") },
  { id: "palabra-de-curacion", from: 1, group: "prepared", why: L("Te falta en la hoja. Acción adicional a 18 m: levanta a un aliado caído sin dejar de lanzar tu conjuro.", "Missing from your sheet. Bonus action at 60 ft.: gets a fallen ally up while you still cast your spell.") },
  { id: "entender-idiomas", from: 2, to: 11, group: "prepared", why: L("Lo tienes. Ritual: no gasta espacio. Lo cambias por Contrahechizo a nivel 11.", "You have it. Ritual: no slot spent. You swap it for Counterspell at level 11.") },
  { id: "auxilio", from: 3, group: "prepared", why: L("Lo tienes. +5 PG máximos a tres aliados durante 8 horas, sin concentración.", "You have it. +5 max HP to three allies for 8 hours, no concentration.") },
  { id: "detectar-pensamientos", from: 4, group: "prepared", why: L("Lo tienes. Lee la mente en interrogatorios. Concentración.", "You have it. Read minds in interrogations. Concentration.") },
  { id: "patron-hipnotico", from: 5, group: "prepared", why: L("Lo tienes. Tu mejor conjuro: hechiza e incapacita a todo un grupo. No dañes a los hechizados.", "You have it. Your best spell: charms and incapacitates a whole group. Don't damage the charmed ones.") },
  { id: "palabra-de-curacion-en-masa", from: 5, group: "prepared", why: L("Lo tienes. Acción adicional: cura a seis aliados a la vez.", "You have it. Bonus action: heals six allies at once.") },
  { id: "hablar-con-los-muertos", from: 6, group: "prepared", why: L("El conjuro del bardo de los espíritus: interroga un cadáver.", "The spirits bard's spell: question a corpse.") },
  { id: "puerta-dimensional", from: 7, group: "prepared", why: L("Teletransporte de 150 m para ti y un aliado: la salida de emergencia.", "500-ft. teleport for you and an ally: the emergency exit.") },
  { id: "polimorfar", from: 8, group: "prepared", why: L("Convierte a un enemigo en un sapo o a un aliado en un gigante.", "Turn an enemy into a toad or an ally into a giant.") },
  { id: "curar-heridas-en-masa", from: 9, group: "prepared", why: L("Curación grande para seis aliados.", "Big healing for six allies.") },
  { id: "inmovilizar-monstruo", from: 9, group: "prepared", why: L("Paraliza a cualquier criatura.", "Paralyzes any creature.") },
  { id: "revivir", from: 10, group: "prepared", why: L("Secretos mágicos (clérigo): devuelve la vida a un aliado muerto hace menos de un minuto.", "Magical Secrets (cleric): brings back an ally who died less than a minute ago.") },
  { id: "contrahechizo", from: 11, group: "prepared", why: L("Secretos mágicos (mago): anula el conjuro de un enemigo.", "Magical Secrets (wizard): cancels an enemy's spell.") },
  { id: "baile-irresistible-de-otto", from: 11, group: "prepared", why: L("El enemigo baila sin poder actuar bien. Sin salvación inicial.", "The enemy dances and can barely act. No initial save.") },
  { id: "teletransporte", from: 13, group: "prepared", why: L("Lleva al grupo a cualquier lugar.", "Take the party anywhere.") },
  { id: "palabra-de-poder-aturdir", from: 15, group: "prepared", why: L("Aturde sin tirada a quien tenga 150 PG o menos.", "Stuns anything at 150 HP or fewer, no roll.") },
  { id: "polimorfar-verdadero", from: 17, group: "prepared", why: L("Transformación permanente.", "Permanent transformation.") },
  { id: "mente-en-blanco", from: 18, group: "prepared", why: L("Inmunidad a lo psíquico y al hechizado durante 24 horas.", "Immunity to psychic damage and Charmed for 24 hours.") },
  { id: "resurreccion", from: 19, group: "prepared", why: L("Devuelve la vida a quien murió hace menos de un siglo.", "Brings back someone who died less than a century ago.") },
  { id: "regenerar", from: 20, group: "prepared", why: L("Curación continua y regenera miembros.", "Ongoing healing and regrows limbs.") },
  // Class (always prepared)
  { id: "palabra-de-poder-sanar", from: 20, group: "class", why: L("Palabras de creación: curación total, a dos aliados.", "Words of Creation: full healing, on two allies.") },
  { id: "palabra-de-poder-matar", from: 20, group: "class", why: L("Palabras de creación: mata sin tirada a dos enemigos de 100 PG o menos.", "Words of Creation: kills two enemies at 100 HP or fewer, no roll.") },
];

const GEAR: Gear[] = [
  { id: "leather", from: 1, to: 6, name: L("Armadura de cuero", "Leather armor") },
  { id: "studded", from: 6, name: L("Cuero tachonado (45 po)", "Studded leather (45 GP)") },
  { id: "daggers", from: 1, name: L("2 dagas y bastón", "2 daggers and a quarterstaff") },
  { id: "instrument", from: 1, name: L("Instrumento musical y paquete de artista", "Musical instrument and entertainer's pack") },
  { id: "cards", from: 3, name: L("Juego de naipes (canalizador de espíritus)", "Playing cards (spirit focus)") },
  { id: "navigator", from: 1, name: L("Herramientas de navegante (Comerciante)", "Navigator's tools (Merchant)") },
];

function getAttacks(s: Stats): Attack[] {
  const radiant = s.cantripDice - 1;
  return [
    {
      name: L("Burla dañina", "Vicious Mockery"),
      hit: L(`CD ${s.spellDc} SAB`, `DC ${s.spellDc} WIS`),
      damage: L(`${s.cantripDice}d6 psíquico`, `${s.cantripDice}d6 psychic`),
      notes: L("Truco, 18 m. Desventaja en su siguiente ataque", "Cantrip, 60 ft. Disadvantage on its next attack"),
    },
    ...(s.level >= 4
      ? [
          {
            name: L("Impacto certero (daga)", "True Strike (dagger)"),
            hit: L(signed(s.spellAttack), signed(s.spellAttack)),
            damage: L(
              `1d4 ${fmtMod(s.mods.cha)} perforante o radiante${radiant ? ` + ${radiant}d6 radiante` : ""}`,
              `1d4 ${fmtMod(s.mods.cha)} piercing or radiant${radiant ? ` + ${radiant}d6 radiant` : ""}`,
            ),
            notes: L("Truco: usa Carisma en lugar de Destreza", "Cantrip: uses Charisma instead of Dexterity"),
          },
        ]
      : []),
    {
      name: L("Daga", "Dagger"),
      hit: L(signed(s.pb + s.mods.dex), signed(s.pb + s.mods.dex)),
      damage: L(`1d4 ${fmtMod(s.mods.dex)} perforante`, `1d4 ${fmtMod(s.mods.dex)} piercing`),
      notes: L("Sutil, ligera, arrojadiza 6/18 m", "Finesse, light, thrown 20/60 ft."),
    },
    {
      name: L("Bastón", "Quarterstaff"),
      hit: L(signed(s.pb + s.mods.str), signed(s.pb + s.mods.str)),
      damage: L(`1d6 ${fmtMod(s.mods.str)} contundente (1d8 a dos manos)`, `1d6 ${fmtMod(s.mods.str)} bludgeoning (1d8 two-handed)`),
      notes: L("Usa Fuerza: peor que la daga", "Uses Strength: worse than the dagger"),
    },
    {
      name: L("Espada corta (sin competencia)", "Shortsword (not proficient)"),
      hit: L(signed(s.mods.dex), signed(s.mods.dex)),
      damage: L(`1d6 ${fmtMod(s.mods.dex)} perforante`, `1d6 ${fmtMod(s.mods.dex)} piercing`),
      notes: L("Arma marcial: el bardo de 2024 no es competente. Mejor la daga", "Martial weapon: the 2024 bard isn't proficient. Use the dagger"),
    },
  ];
}

const LEVEL_TIPS: Loc[] = [
  L("Inspiración bárdica (d6), Burla dañina y Palabra de curación. Afortunado: puntos de suerte.", "Bardic Inspiration (d6), Vicious Mockery and Healing Word. Lucky: luck points."),
  L("Aprendiz de mucho y pericia en Persuasión e Investigación.", "Jack of All Trades and Expertise in Persuasion and Investigation."),
  L("Colegio de los Espíritus: Guía a 18 m y los espíritus del más allá. Espacios de nivel 2.", "College of Spirits: Guidance at 60 ft. and Spirits from Beyond. Level 2 slots."),
  L("Actor: Carisma 18. Impacto certero, tu tercer truco.", "Actor: Charisma 18. True Strike, your third cantrip."),
  L("Inspiración d8 y Fuente de inspiración. Espacios de nivel 3: Patrón hipnótico.", "d8 Inspiration and Font of Inspiration. Level 3 slots: Hypnotic Pattern."),
  L("Canalización potenciada: Espíritus guardianes gratis y +1d6 a tus conjuros. Compra cuero tachonado.", "Empowered Channeling: free Spirit Guardians and +1d6 to your spells. Buy studded leather."),
  L("Contraencantamiento. Espacios de nivel 4.", "Countercharm. Level 4 slots."),
  L("Carisma 20: CD y ataque de conjuro +1.", "Charisma 20: spell DC and attack +1."),
  L("Espacios de nivel 5 y pericia en Interpretación e Historia.", "Level 5 slots and Expertise in Performance and History."),
  L("Inspiración d10, cuarto truco y Secretos mágicos: Revivir.", "d10 Inspiration, fourth cantrip and Magical Secrets: Revivify."),
  L("Espacios de nivel 6. Contrahechizo y Baile irresistible de Otto.", "Level 6 slots. Counterspell and Otto's Irresistible Dance."),
  L("Lanzador en combate: ventaja para mantener la concentración.", "War Caster: advantage to keep concentration."),
  L("Espacios de nivel 7: Teletransporte.", "Level 7 slots: Teleport."),
  L("Conexión mística: eliges entre dos espíritus.", "Mystical Connection: choose between two spirits."),
  L("Inspiración d12 y espacios de nivel 8.", "d12 Inspiration and level 8 slots."),
  L("Destreza 16: CA 15.", "Dexterity 16: AC 15."),
  L("Espacios de nivel 9.", "Level 9 slots."),
  L("Inspiración superior: empiezas cada combate con al menos 2.", "Superior Inspiration: you start every fight with at least 2."),
  L("Don del recuerdo de conjuros: Carisma 21.", "Boon of Spell Recall: Charisma 21."),
  L("Palabras de creación.", "Words of Creation."),
];

export const spiritsBardBuild = asBuild<Stats>({
  id: "spirits-bard",
  guideHref: "/spirits-bard",
  title: L("Hoja interactiva: Rolo Malahierba", "Interactive sheet: Rolo Malahierba"),
  subtitle: L("Mediano · Bardo del Colegio de los Espíritus · Comerciante", "Halfling · College of Spirits bard · Merchant"),
  hitDie: 8,
  saveProficiencies: ["dex", "cha"] as Ability[],
  skillProficiencies: ["history", "investigation", "performance", "persuasion", "animal"],
  skillExpertise: [
    { key: "persuasion", from: 2 },
    { key: "investigation", from: 2 },
    { key: "performance", from: 9 },
    { key: "history", from: 9 },
  ],
  halfProficiencyFrom: 2,
  getStats,
  resources: (s) => [
    {
      label: L("Inspiración bárdica", "Bardic Inspiration"),
      value: `${s.inspirationUses} × d${s.bardDie}`,
      sub: s.level >= 5 ? L("por descanso corto", "per short rest") : L("por descanso largo", "per long rest"),
    },
    { label: L("Puntos de suerte", "Luck points"), value: String(s.luckPoints), sub: L("por descanso largo", "per long rest") },
    {
      label: L("Espíritus guardianes", "Spirit Guardians"),
      value: s.level >= 6 ? "1" : "—",
      sub: s.level >= 6 ? L("gratis/día", "free/day") : undefined,
    },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Bardo", "Bard") },
    { key: "subclass", label: L("Colegio de los Espíritus", "College of Spirits") },
    { key: "species", label: L("Especie: Mediano", "Species: Halfling") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  options: { title: L("Espíritus del más allá", "Spirits from Beyond"), items: SPIRITS },
  spellGroups: [
    { key: "cantrip", label: L("Trucos de bardo", "Bard cantrips") },
    { key: "prepared", label: L("Conjuros preparados", "Prepared spells") },
    { key: "subclass", label: L("Colegio de los Espíritus (siempre preparados)", "College of Spirits (always prepared)") },
    { key: "class", label: L("Palabras de creación (siempre preparados)", "Words of Creation (always prepared)") },
  ],
  spellPicks: SPELL_PICKS,
  gear: GEAR,
  getAttacks,
  damage: (s) => ({
    items: [
      { label: L("Burla dañina", "Vicious Mockery"), value: s.avgMockery },
      { label: s.bestSpell, value: s.avgSpell },
    ],
    note: L(
      s.level >= 6
        ? `Medias: ${s.cantripDice}d6 de Burla dañina (a voluntad), o Espíritus guardianes con tu espacio más alto (nivel ${s.maxSlot}) más 1d6 de Poder del más allá, por enemigo y turno; mitad si superan la salvación`
        : `Medias: ${s.cantripDice}d6 de Burla dañina (a voluntad), o Susurros discordantes con tu espacio más alto (nivel ${s.maxSlot}); mitad si superan la salvación`,
      s.level >= 6
        ? `Averages: ${s.cantripDice}d6 Vicious Mockery (at will), or Spirit Guardians with your highest slot (level ${s.maxSlot}) plus Power from Beyond's 1d6, per enemy per turn; half on a successful save`
        : `Averages: ${s.cantripDice}d6 Vicious Mockery (at will), or Dissonant Whispers with your highest slot (level ${s.maxSlot}); half on a successful save`,
    ),
  }),
  tips: LEVEL_TIPS,
});
