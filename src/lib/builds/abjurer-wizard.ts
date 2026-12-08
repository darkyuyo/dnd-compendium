// Level-by-level data for Nano: Halfling wizard of the Abjurer subclass, Scribe
// background. Levels 1–5 follow the character the player built, with one
// recommended change (CON and WIS swapped in the standard array: CON 14, WIS 13
// + 1 = 14, so the same Wisdom modifier and 5 more HP at level 5), the sheet's
// feats (Skilled, Spell Sniper) and spells; 6–20 are the guide's recommendations.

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
  type SpellPick,
} from "./common";

export type Stats = BaseStats & {
  preparedCount: number;
  cantripsKnown: number;
  cantripDice: number;
  bookSize: number;
  wardHp: number;
  recoveryLevels: number;
  maxSlot: number;
  avgCantrip: number;
  bestSpell: Loc;
  avgSpell: number;
};

const PREPARED = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25];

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

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: 8,
    dex: 12,
    con: level >= 16 ? 16 : 14,
    int: level >= 19 ? 21 : level >= 8 ? 20 : level >= 4 ? 18 : 17,
    wis: level >= 12 ? 15 : 14,
    cha: 10,
  };
  const mods = modsOf(scores);
  const hp = 6 + mods.con + (level - 1) * (4 + mods.con);

  const ac = 13 + mods.dex;
  const acNote = L(
    `Armadura de mago (13 + DES), 8 horas. Sin ella: ${10 + mods.dex}. Escudo (reacción): ${ac + 5}`,
    `Mage Armor (13 + DEX), 8 hours. Without it: ${10 + mods.dex}. Shield (reaction): ${ac + 5}`,
  );

  const slots = SLOTS[level - 1].map((count, i) => ({ level: i + 1, count }));
  const maxSlot = slots.length;
  const cantripDice = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;

  // Best damage spell, cast with the highest slot.
  let bestSpell: Loc;
  let avgSpell: number;
  if (level < 5) {
    bestSpell = L("Orbe cromático", "Chromatic Orb");
    avgSpell = (3 + maxSlot - 1) * 4.5;
  } else if (level < 11) {
    bestSpell = L("Bola de fuego", "Fireball");
    avgSpell = (8 + maxSlot - 3) * 3.5;
  } else {
    bestSpell = L("Desintegrar", "Disintegrate");
    avgSpell = (10 + 3 * (maxSlot - 6)) * 3.5 + 40;
  }

  // 6 spells at level 1, 2 per level after that, and Abjuration Savant's free
  // spells: 2 at level 3 and 1 each time a new spell level arrives (5, 7, ... 17).
  const bookSize = 6 + 2 * (level - 1) + (level >= 3 ? 2 + Math.max(0, maxSlot - 2) : 0);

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
    passivePerception: 10 + mods.wis + pb,
    spellDc: 8 + pb + mods.int,
    spellAttack: pb + mods.int,
    slots,
    preparedCount: PREPARED[level - 1],
    cantripsKnown: level >= 10 ? 5 : level >= 4 ? 4 : 3,
    cantripDice,
    bookSize,
    wardHp: 2 * level + mods.int,
    recoveryLevels: Math.ceil(level / 2),
    maxSlot,
    avgCantrip: Math.round(cantripDice * 6.5),
    bestSpell,
    avgSpell: Math.round(avgSpell),
  };
}

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "spellcasting",
    from: 1,
    source: "class",
    name: L("Lanzamiento de conjuros", "Spellcasting"),
    desc: (s) =>
      L(
        `Conoces ${s.cantripsKnown} trucos y tu libro tiene ${s.bookSize} conjuros; preparas ${s.preparedCount} de ellos tras cada descanso largo. Inteligencia: CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}. Tu bastón (canalizador arcano) sustituye los componentes materiales sin coste.`,
        `You know ${s.cantripsKnown} cantrips and your book holds ${s.bookSize} spells; you prepare ${s.preparedCount} of them after each long rest. Intelligence: DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}. Your quarterstaff (arcane focus) replaces material components that have no cost.`,
      ),
  },
  {
    id: "ritual-adept",
    from: 1,
    source: "class",
    name: L("Adepto en rituales", "Ritual Adept"),
    desc: () =>
      L(
        "Lanzas como ritual (10 minutos más, sin gastar espacio) cualquier conjuro ritual de tu libro, aunque no lo tengas preparado: Detectar magia y Encontrar familiar.",
        "You cast any ritual spell in your book as a ritual (10 extra minutes, no slot), even if it isn't prepared: Detect Magic and Find Familiar.",
      ),
  },
  {
    id: "arcane-recovery",
    from: 1,
    source: "class",
    name: L("Recuperación arcana", "Arcane Recovery"),
    desc: (s) =>
      L(
        `Al terminar un descanso corto recuperas espacios gastados que sumen hasta ${s.recoveryLevels} niveles (ninguno de nivel 6 o más). 1 vez por descanso largo.`,
        `When you finish a short rest you regain expended slots totaling up to ${s.recoveryLevels} levels (none of level 6+). Once per long rest.`,
      ),
  },
  {
    id: "scholar",
    from: 2,
    source: "class",
    name: L("Académico", "Scholar"),
    desc: () => L("Pericia (doble competencia) en Conocimiento arcano.", "Expertise (double proficiency) in Arcana."),
  },
  {
    id: "memorize-spell",
    from: 5,
    source: "class",
    name: L("Memorizar conjuro", "Memorize Spell"),
    desc: () =>
      L(
        "Tras un descanso corto puedes cambiar un conjuro preparado por otro de tu libro.",
        "After a short rest you can swap one prepared spell for another from your book.",
      ),
  },
  {
    id: "spell-mastery",
    from: 18,
    source: "class",
    name: L("Maestría sobre conjuros", "Spell Mastery"),
    desc: () =>
      L(
        "Proyectil mágico (nivel 1) e Imagen múltiple (nivel 2) a voluntad, sin gastar espacio. Escudo y Paso brumoso no valen: deben lanzarse con una acción.",
        "Magic Missile (level 1) and Mirror Image (level 2) at will, with no slot. Shield and Misty Step don't qualify: they must take an action to cast.",
      ),
  },
  {
    id: "signature-spells",
    from: 20,
    source: "class",
    name: L("Conjuros característicos", "Signature Spells"),
    desc: () =>
      L(
        "Bola de fuego y Círculo mágico siempre preparados; cada uno una vez gratis a nivel 3 por descanso corto. Círculo mágico es de abjuración: recarga la salvaguarda.",
        "Fireball and Magic Circle always prepared; each once free at level 3 per short rest. Magic Circle is an abjuration: it recharges your ward.",
      ),
  },
  // Subclass
  {
    id: "abjuration-savant",
    from: 3,
    source: "subclass",
    name: L("Experto en abjuración", "Abjuration Savant"),
    desc: () =>
      L(
        "Dos conjuros de abjuración de nivel 1–2 gratis en tu libro, y otro cada vez que consigues un nivel de espacios nuevo (niveles 5, 7, 9...).",
        "Two level 1–2 abjuration spells free in your book, and another each time you gain a new spell slot level (levels 5, 7, 9...).",
      ),
  },
  {
    id: "arcane-ward",
    from: 3,
    source: "subclass",
    name: L("Salvaguarda arcana", "Arcane Ward"),
    desc: (s) =>
      L(
        `Al lanzar un conjuro de abjuración con espacio (Armadura de mago cada mañana) creas una salvaguarda de ${s.wardHp} PG (2 × nivel + INT) que recibe el daño antes que tú hasta el descanso largo. Cada abjuración con espacio le devuelve 2 PG por nivel del espacio (Escudo: 2). O gasta un espacio como acción adicional para lo mismo.`,
        `When you cast an abjuration spell with a slot (Mage Armor every morning) you create a ${s.wardHp}-HP ward (2 × level + INT) that takes damage before you until your long rest. Each abjuration cast with a slot restores 2 HP per slot level (Shield: 2). Or spend a slot as a bonus action for the same.`,
      ),
  },
  {
    id: "projected-ward",
    from: 6,
    source: "subclass",
    name: L("Salvaguarda proyectada", "Projected Ward"),
    desc: () =>
      L(
        "Reacción: cuando una criatura que veas a 9 m recibe daño, tu salvaguarda lo absorbe por ella. Protege al guerrero.",
        "Reaction: when a creature you can see within 30 ft. takes damage, your ward absorbs it instead. Protect the fighter.",
      ),
  },
  {
    id: "spell-breaker",
    from: 10,
    source: "subclass",
    name: L("Rompeconjuros", "Spell Breaker"),
    desc: (s) =>
      L(
        `Contrahechizo y Disipar magia siempre preparados (no cuentan). Disipar magia como acción adicional y sumas tu competencia (+${s.pb}) a la prueba. Si el conjuro no consigue neutralizar nada, no gastas el espacio.`,
        `Counterspell and Dispel Magic always prepared (they don't count). Dispel Magic as a bonus action, adding your proficiency (+${s.pb}) to the check. If the spell fails to stop anything, the slot isn't spent.`,
      ),
  },
  {
    id: "spell-resistance",
    from: 14,
    source: "subclass",
    name: L("Resistencia a conjuros", "Spell Resistance"),
    desc: () =>
      L("Ventaja en las salvaciones contra conjuros y resistencia al daño de conjuros.", "Advantage on saves against spells and resistance to spell damage."),
  },
  // Species
  {
    id: "luck",
    from: 1,
    source: "species",
    name: L("Fortuna", "Luck"),
    desc: () =>
      L(
        "Si sacas un 1 en una prueba con d20 (ataque, salvación o prueba), repites la tirada.",
        "When you roll a 1 on a d20 test (attack, save or check), you reroll it.",
      ),
  },
  {
    id: "brave",
    from: 1,
    source: "species",
    name: L("Valiente", "Brave"),
    desc: () => L("Ventaja en las salvaciones contra el estado de asustado.", "Advantage on saves against the Frightened condition."),
  },
  {
    id: "nimbleness",
    from: 1,
    source: "species",
    name: L("Agilidad de mediano", "Halfling Nimbleness"),
    desc: () =>
      L(
        "Atraviesas el espacio de criaturas más grandes que tú (sin detenerte en él): escapa entre las piernas del ogro.",
        "You move through the space of creatures larger than you (without stopping there): escape between the ogre's legs.",
      ),
  },
  {
    id: "naturally-stealthy",
    from: 1,
    source: "species",
    name: L("Sigiloso por naturaleza", "Naturally Stealthy"),
    desc: () =>
      L(
        "Puedes esconderte detrás de una criatura al menos un tamaño mayor que tú: el guerrero es tu muro.",
        "You can hide behind a creature at least one size larger than you: the fighter is your wall.",
      ),
  },
  // Background
  {
    id: "scribe",
    from: 1,
    source: "background",
    name: L("Trasfondo: Escriba", "Background: Scribe"),
    desc: () =>
      L(
        "+2 Inteligencia, +1 Sabiduría. Competencia en Investigación y Percepción, y con suministros de calígrafo. Dote de origen: Habilidoso.",
        "+2 Intelligence, +1 Wisdom. Proficiency in Investigation and Perception, and with calligrapher's supplies. Origin feat: Skilled.",
      ),
  },
  // Feats
  {
    id: "skilled",
    from: 1,
    source: "feat",
    name: L("Habilidoso", "Skilled"),
    desc: () => L("Competencia en Perspicacia, Sigilo y Persuasión.", "Proficiency in Insight, Stealth and Persuasion."),
  },
  {
    id: "spell-sniper",
    from: 4,
    source: "feat",
    name: L("Lanzador preciso", "Spell Sniper"),
    desc: () =>
      L(
        "+1 Inteligencia (17 → 18). Tus ataques de conjuro ignoran la cobertura media y tres cuartos, no tienen desventaja si un enemigo está a tu lado y ganan 18 m de alcance: Rayo de escarcha a 36 m.",
        "+1 Intelligence (17 → 18). Your spell attacks ignore half and three-quarters cover, have no disadvantage with an enemy next to you and gain 60 ft. of range: Ray of Frost at 120 ft.",
      ),
  },
  {
    id: "asi-8",
    from: 8,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Inteligencia (18 → 20): +1 a la CD y al ataque.", "+2 Intelligence (18 → 20): +1 to DC and spell attack."),
  },
  {
    id: "war-caster",
    from: 12,
    source: "feat",
    name: L("Lanzador en combate", "War Caster"),
    desc: () =>
      L(
        "+1 Sabiduría (14 → 15). Ventaja para mantener la concentración (Volar, Inmovilizar monstruo, Muro de fuerza).",
        "+1 Wisdom (14 → 15). Advantage to keep concentration (Fly, Hold Monster, Wall of Force).",
      ),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Constitución (14 → 16): más PG y mejor concentración.", "+2 Constitution (14 → 16): more HP and better concentration."),
  },
  {
    id: "boon-recall",
    from: 19,
    source: "feat",
    name: L("Don del recuerdo de conjuros", "Boon of Spell Recall"),
    desc: () =>
      L(
        "+1 Inteligencia (20 → 21). Al lanzar con un espacio de nivel 1–4, tira 1d4: si sale el nivel del espacio, no lo gastas.",
        "+1 Intelligence (20 → 21). When you cast with a level 1–4 slot, roll 1d4: if it matches the slot level, the slot isn't spent.",
      ),
  },
];

const SPELL_PICKS: SpellPick[] = [
  // Cantrips
  { id: "tanido-por-los-muertos", from: 1, group: "cantrip", why: L("Tu mejor daño a voluntad: salvación de Sabiduría, d12 si el objetivo ya está herido.", "Your best at-will damage: Wisdom save, d12 if the target is already hurt.") },
  { id: "rayo-de-escarcha", from: 1, group: "cantrip", why: L("Ataque a 36 m (Lanzador preciso) que quita 3 m de velocidad: el ogro no te alcanza.", "120-ft. attack (Spell Sniper) that cuts 10 ft. of speed: the ogre can't reach you.") },
  { id: "mano-de-mago", from: 1, group: "cantrip", why: L("Abre puertas, activa palancas y recoge objetos a 9 m: tu forma segura de tocar trampas.", "Opens doors, pulls levers and picks things up 30 ft. away: your safe way to touch traps.") },
  { id: "ilusion-menor", from: 4, group: "cantrip", why: L("Una caja o un muro ilusorio para esconderte (eres Pequeño) o un ruido para distraer.", "An illusory crate or wall to hide behind (you're Small) or a noise to distract.") },
  { id: "prestidigitacion", from: 10, group: "cantrip", why: L("Utilidad e interpretación.", "Utility and roleplay.") },
  // Prepared
  { id: "armadura-de-mago", from: 1, group: "prepared", why: L("CA 14 durante 8 horas. Lánzala cada mañana con espacio: es abjuración y crea tu Salvaguarda arcana.", "AC 14 for 8 hours. Cast it every morning with a slot: it's an abjuration and creates your Arcane Ward.") },
  { id: "escudo", from: 1, group: "prepared", name: L("Escudo", "Shield"), why: L("Reacción: +5 a la CA hasta tu turno (CA 19) y, como abjuración, +2 PG a la salvaguarda.", "Reaction: +5 AC until your turn (AC 19) and, as an abjuration, +2 HP to the ward.") },
  { id: "orbe-cromatico", from: 1, to: 11, group: "prepared", why: L("3d8 del tipo que elijas. Necesita un diamante de 50 po: el canalizador no lo sustituye.", "3d8 of the type you pick. Needs a 50 GP diamond: your focus doesn't replace it.") },
  { id: "dormir", from: 1, to: 5, group: "prepared", why: L("Control de grupos a nivel bajo. A nivel 5 lo cambias por Bola de fuego.", "Crowd control at low level. At level 5 you swap it for Fireball.") },
  { id: "ola-atronadora", from: 2, to: 3, group: "prepared", why: L("Para cuando te rodean: empuja 3 m.", "For when you're surrounded: pushes 10 ft.") },
  { id: "paso-brumoso", from: 3, group: "prepared", why: L("Teletransporte de 9 m con acción adicional para salir de un apuro.", "Bonus-action 30-ft. teleport to get out of trouble.") },
  { id: "imagen-multiple", from: 3, group: "prepared", why: L("Tres duplicados que desvían ataques, sin concentración: tu segunda capa tras la salvaguarda.", "Three duplicates that draw attacks, no concentration: your second layer after the ward.") },
  { id: "hacer-anicos", from: 4, to: 11, group: "prepared", why: L("3d8 de trueno en una esfera de 3 m. Útil contra constructos y objetos.", "3d8 thunder in a 10-ft. sphere. Good against constructs and objects.") },
  { id: "vigor-arcano", from: 5, group: "prepared", why: L("Acción adicional: te curas con 2 dados de golpe + INT y, como abjuración, +4 PG a la salvaguarda.", "Bonus action: heal with 2 Hit Dice + INT and, as an abjuration, +4 HP to the ward.") },
  { id: "contrahechizo", from: 5, to: 10, group: "prepared", why: L("Reacción: el lanzador enemigo hace una salvación de Constitución o pierde el conjuro. Abjuración: +6 PG a la salvaguarda.", "Reaction: the enemy caster makes a Constitution save or loses the spell. Abjuration: +6 HP to the ward.") },
  { id: "bola-de-fuego", from: 5, group: "prepared", why: L("8d6 en una esfera de 6 m a 45 m. Tu daño en área.", "8d6 in a 20-ft. sphere 150 ft. away. Your area damage.") },
  { id: "volar", from: 6, group: "prepared", why: L("Vuelo 18 m para ti o un aliado. Arriba, el ogro no te toca.", "60-ft. flight for you or an ally. Up there, the ogre can't touch you.") },
  { id: "destierro", from: 7, group: "prepared", why: L("Abjuración (gratis con Experto en abjuración): saca de la pelea al enemigo más peligroso.", "Abjuration (free with Abjuration Savant): removes the most dangerous enemy from the fight.") },
  { id: "puerta-dimensional", from: 8, group: "prepared", why: L("Teletransporte largo para ti y un aliado.", "Long teleport for you and an ally.") },
  { id: "muro-de-fuerza", from: 9, group: "prepared", why: L("Un muro invisible e indestructible: divide la pelea o encierra a un enemigo.", "An invisible, indestructible wall: split the fight or trap an enemy.") },
  { id: "cono-de-frio", from: 9, group: "prepared", why: L("8d8 de frío en un cono.", "8d8 cold in a cone.") },
  { id: "inmovilizar-monstruo", from: 10, group: "prepared", why: L("Paralizado: los golpes de tus aliados a 1,5 m son críticos.", "Paralyzed: your allies' hits within 5 ft. are crits.") },
  { id: "invisibilidad-mejorada", from: 10, group: "prepared", why: L("Sobre el pícaro o sobre ti: ventaja y nadie te apunta.", "On the rogue or on you: advantage and nobody can target you.") },
  { id: "globo-de-invulnerabilidad", from: 11, group: "prepared", why: L("Abjuración: los conjuros de nivel 5 o menos no entran.", "Abjuration: spells of level 5 or lower can't get in.") },
  { id: "desintegrar", from: 11, group: "prepared", why: L("10d6 + 40 de fuerza a un objetivo. Si llega a 0 PG, polvo.", "10d6 + 40 force to one target. At 0 HP, it's dust.") },
  { id: "telequinesis", from: 11, group: "prepared", why: L("Mueve criaturas y objetos pesados a voluntad.", "Move creatures and heavy objects at will.") },
  { id: "teletransporte", from: 13, group: "prepared", why: L("Viajes del grupo a cualquier lugar del plano.", "Party travel anywhere on the plane.") },
  { id: "desplazamiento-entre-planos", from: 14, group: "prepared", why: L("Viajes a otros planos, o enviar allí a un enemigo.", "Travel to other planes, or send an enemy there.") },
  { id: "mente-en-blanco", from: 15, group: "prepared", why: L("Abjuración: inmunidad psíquica y al hechizado durante 24 horas.", "Abjuration: immunity to psychic damage and charm for 24 hours.") },
  { id: "palabra-de-poder-aturdir", from: 16, group: "prepared", why: L("Aturde sin tirada a quien tenga 150 PG o menos.", "Stuns anything at 150 HP or fewer, no roll.") },
  { id: "laberinto", from: 16, group: "prepared", why: L("Encierra al jefe en un laberinto de otro plano.", "Traps the boss in a maze on another plane.") },
  { id: "deseo", from: 17, group: "prepared", why: L("El conjuro más poderoso que existe.", "The most powerful spell there is.") },
  { id: "palabra-de-poder-matar", from: 18, group: "prepared", why: L("Mata a quien tenga 100 PG o menos.", "Kills anything at 100 HP or fewer.") },
  { id: "dedo-de-la-muerte", from: 19, group: "prepared", why: L("7d8 + 30 necrótico a un objetivo.", "7d8 + 30 necrotic to one target.") },
  { id: "campo-antimagia", from: 20, group: "prepared", why: L("Abjuración definitiva: no funciona ninguna magia a tu alrededor.", "The ultimate abjuration: no magic works around you.") },
  // In the book, not prepared
  { id: "detectar-magia", from: 1, group: "book", why: L("Ritual: lánzalo desde el libro sin prepararlo y sin gastar espacio.", "Ritual: cast it from your book without preparing it or spending a slot.") },
  { id: "encontrar-familiar", from: 1, group: "book", why: L("Ritual (incienso de 10 po). El familiar explora y entrega tus conjuros de toque.", "Ritual (10 GP incense). Your familiar scouts and delivers your touch spells.") },
  { id: "proyectil-magico", from: 2, group: "book", why: L("Daño que nunca falla. Prepáralo si un enemigo tiene CA muy alta.", "Damage that never misses. Prepare it against a very high AC.") },
  { id: "manos-ardientes", from: 2, group: "book", why: L("Cono de fuego a quemarropa. Bola de fuego lo supera.", "Point-blank cone of fire. Fireball outclasses it.") },
  { id: "proteccion-contra-el-bien-y-el-mal", from: 3, group: "book", why: L("Abjuración contra no muertos, infernales, feéricos... Gasta agua bendita de 25 po.", "Abjuration against undead, fiends, fey... Consumes 25 GP of holy water.") },
  { id: "ola-atronadora", from: 3, group: "book", why: L("En el libro por si te vuelven a rodear.", "In the book in case you get surrounded again.") },
  { id: "dormir", from: 5, group: "book", why: L("Útil para capturar a alguien vivo.", "Useful to capture someone alive.") },
  { id: "disipar-magia", from: 5, to: 10, group: "book", why: L("Abjuración gratis de nivel 3. Prepáralo antes de entrar en la guarida de un lanzador.", "Free level 3 abjuration. Prepare it before entering a caster's lair.") },
  // Subclass
  { id: "contrahechizo", from: 10, group: "subclass", why: L("Rompeconjuros: si falla, no gastas el espacio.", "Spell Breaker: if it fails, the slot isn't spent.") },
  { id: "disipar-magia", from: 10, group: "subclass", why: L("Rompeconjuros: como acción adicional y sumando tu competencia.", "Spell Breaker: as a bonus action, adding your proficiency.") },
];

const GEAR: Gear[] = [
  { id: "weapons", from: 1, name: L("2 dagas y bastón (tu canalizador arcano)", "2 daggers and quarterstaff (your arcane focus)") },
  { id: "book", from: 1, name: L("Libro de conjuros", "Spellbook") },
  { id: "diamond", from: 1, name: L("Diamante de 50 po para Orbe cromático (no se gasta)", "50 GP diamond for Chromatic Orb (not consumed)") },
  { id: "scribe", from: 1, name: L("Suministros de calígrafo, 3 frascos de aceite, lámpara, pergamino (12 hojas) y ropas de calidad", "Calligrapher's supplies, 3 flasks of oil, lamp, parchment (12 sheets) and fine clothes") },
  { id: "pack", from: 1, name: L("Paquete de erudito y túnica", "Scholar's pack and robe") },
  { id: "consumables", from: 3, name: L("Agua bendita (25 po) para Protección contra el bien y el mal; incienso (10 po) para Encontrar familiar", "Holy water (25 GP) for Protection from Evil and Good; incense (10 GP) for Find Familiar") },
];

function getAttacks(s: Stats): Attack[] {
  const hit = signed(s.spellAttack);
  const d = s.cantripDice;
  const attacks: Attack[] = [
    {
      name: L("Tañido por los muertos", "Toll the Dead"),
      hit: L(`CD ${s.spellDc} (SAB)`, `DC ${s.spellDc} (WIS)`),
      damage: L(`${d}d8 necrótico (${d}d12 si está herido)`, `${d}d8 necrotic (${d}d12 if wounded)`),
      notes: L("Alcance 18 m. Sin efecto si supera la salvación", "Range 60 ft. No effect on a successful save"),
    },
    {
      name: L("Rayo de escarcha", "Ray of Frost"),
      hit: L(hit, hit),
      damage: L(`${d}d8 de frío`, `${d}d8 cold`),
      notes: L(
        s.level >= 4 ? "Alcance 36 m (Lanzador preciso). −3 m de velocidad hasta tu turno" : "Alcance 18 m. −3 m de velocidad hasta tu turno",
        s.level >= 4 ? "Range 120 ft. (Spell Sniper). −10 ft. speed until your turn" : "Range 60 ft. −10 ft. speed until your turn",
      ),
    },
    {
      name: L("Daga", "Dagger"),
      hit: L(signed(s.pb + s.mods.dex), signed(s.pb + s.mods.dex)),
      damage: L(`1d4 + ${s.mods.dex} perforante`, `1d4 + ${s.mods.dex} piercing`),
      notes: L("Sutil, arrojadiza 6/18 m. Solo si no puedes lanzar", "Finesse, thrown 20/60 ft. Only if you can't cast"),
    },
    {
      name: L("Bastón", "Quarterstaff"),
      hit: L(signed(s.pb + s.mods.str), signed(s.pb + s.mods.str)),
      damage: L(`1d6 − 1 contundente (1d8 − 1 a dos manos)`, `1d6 − 1 bludgeoning (1d8 − 1 two-handed)`),
      notes: L("No es sutil: usa Fuerza. Mejor la daga", "Not finesse: uses Strength. The dagger is better"),
    },
  ];
  return attacks;
}

const LEVEL_TIPS: Loc[] = [
  L("Armadura de mago cada mañana, Tañido por los muertos desde lejos y Escudo cuando te ataquen.", "Mage Armor every morning, Toll the Dead from range and Shield when attacked."),
  L("Académico: pericia en Conocimiento arcano.", "Scholar: Expertise in Arcana."),
  L("Abjurador: la Armadura de mago de la mañana crea tu Salvaguarda arcana.", "Abjurer: your morning Mage Armor creates your Arcane Ward."),
  L("Lanzador preciso: Inteligencia 18 y Rayo de escarcha a 36 m.", "Spell Sniper: Intelligence 18 and Ray of Frost at 120 ft."),
  L("Conjuros de nivel 3: Bola de fuego y Contrahechizo. Trucos a 2 dados.", "Level 3 spells: Fireball and Counterspell. Cantrips at 2 dice."),
  L("Salvaguarda proyectada: tu salvaguarda protege a los aliados a 9 m.", "Projected Ward: your ward protects allies within 30 ft."),
  L("Conjuros de nivel 4: Destierro gratis en el libro.", "Level 4 spells: Banishment free in your book."),
  L("Inteligencia 20: CD 16, ataque +8.", "Intelligence 20: DC 16, +8 to hit."),
  L("Conjuros de nivel 5: Muro de fuerza y Cono de frío.", "Level 5 spells: Wall of Force and Cone of Cold."),
  L("Rompeconjuros: Contrahechizo y Disipar magia gratis y sin gastar espacio si fallan. Quinto truco.", "Spell Breaker: Counterspell and Dispel Magic free, and no slot lost if they fail. Fifth cantrip."),
  L("Conjuros de nivel 6 y trucos a 3 dados: Globo de invulnerabilidad y Desintegrar.", "Level 6 spells and cantrips at 3 dice: Globe of Invulnerability and Disintegrate."),
  L("Lanzador en combate: ventaja para mantener la concentración.", "War Caster: advantage to keep concentration."),
  L("Conjuros de nivel 7: Teletransporte.", "Level 7 spells: Teleport."),
  L("Resistencia a conjuros: ventaja en salvaciones contra conjuros y mitad de su daño.", "Spell Resistance: advantage on saves against spells and half their damage."),
  L("Conjuros de nivel 8: Mente en blanco.", "Level 8 spells: Mind Blank."),
  L("Constitución 16: más PG.", "Constitution 16: more HP."),
  L("Conjuros de nivel 9 y trucos a 4 dados: Deseo.", "Level 9 spells and cantrips at 4 dice: Wish."),
  L("Maestría sobre conjuros: Proyectil mágico e Imagen múltiple a voluntad.", "Spell Mastery: Magic Missile and Mirror Image at will."),
  L("Don del recuerdo de conjuros: a veces no gastas el espacio.", "Boon of Spell Recall: sometimes the slot isn't spent."),
  L("Conjuros característicos: Bola de fuego y Círculo mágico gratis cada descanso corto.", "Signature Spells: Fireball and Magic Circle free every short rest."),
];

export const abjurerWizardBuild = asBuild<Stats>({
  id: "abjurer-wizard",
  guideHref: "/abjurer-wizard",
  title: L("Hoja interactiva: Nano", "Interactive sheet: Nano"),
  subtitle: L("Mediano · Mago abjurador · Escriba", "Halfling · Abjurer wizard · Scribe"),
  hitDie: 6,
  saveProficiencies: ["int", "wis"] as Ability[],
  skillProficiencies: ["arcana", "investigation", "nature", "perception", "insight", "stealth", "persuasion"],
  skillExpertise: [{ key: "arcana", from: 2 }],
  getStats,
  resources: (s) => [
    {
      label: L("Salvaguarda arcana", "Arcane Ward"),
      value: s.level >= 3 ? String(s.wardHp) : "—",
      sub: s.level >= 3 ? L("PG máximos", "max HP") : undefined,
    },
    {
      label: L("Recuperación arcana", "Arcane Recovery"),
      value: String(s.recoveryLevels),
      sub: L("niveles de espacio", "slot levels"),
    },
    { label: L("Libro de conjuros", "Spellbook"), value: String(s.bookSize), sub: L("conjuros", "spells") },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Mago", "Wizard") },
    { key: "subclass", label: L("Abjurador", "Abjurer") },
    { key: "species", label: L("Especie: Mediano", "Species: Halfling") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  spellGroups: [
    { key: "cantrip", label: L("Trucos de mago", "Wizard cantrips") },
    { key: "prepared", label: L("Conjuros preparados", "Prepared spells") },
    { key: "subclass", label: L("Rompeconjuros (siempre preparados)", "Spell Breaker (always prepared)") },
    { key: "book", label: L("En el libro, sin preparar", "In the book, not prepared") },
  ],
  spellPicks: SPELL_PICKS,
  gear: GEAR,
  getAttacks,
  damage: (s) => ({
    items: [
      { label: L("Tañido por los muertos", "Toll the Dead"), value: s.avgCantrip },
      { label: s.bestSpell, value: s.avgSpell },
    ],
    note: L(
      `Medias: ${s.cantripDice}d12 de Tañido por los muertos contra un objetivo herido (a voluntad), o ${s.bestSpell.es} con tu espacio más alto (nivel ${s.maxSlot}); mitad si superan la salvación`,
      `Averages: ${s.cantripDice}d12 Toll the Dead against a wounded target (at will), or ${s.bestSpell.en} with your highest slot (level ${s.maxSlot}); half on a successful save`,
    ),
  }),
  tips: LEVEL_TIPS,
});
