// Level-by-level data for Nim Sanizh: Forest Gnome sorcerer of Shadow Sorcery,
// Hermit background. Levels 1–5 follow the character the player already built;
// 6–20 are the guide's recommendations.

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
  strikeDice: number;
  sorceryPoints: number;
  restorePoints: number;
  metamagicCount: number;
  graveHp: number;
  maxSlot: number;
  avgCantrip: number;
  bestSpell: Loc;
  avgSpell: number;
};

const PREPARED = [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];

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
    dex: level >= 12 ? 14 : 12,
    con: level >= 16 ? 16 : 14,
    int: 10,
    wis: 14,
    cha: level >= 19 ? 21 : level >= 8 ? 20 : level >= 4 ? 18 : 17,
  };
  const mods = modsOf(scores);
  const hp = 6 + mods.con + (level - 1) * (4 + mods.con);

  const ac = 13 + mods.dex;
  const acNote = L(
    `Armadura de mago (13 + DES), 8 horas. Sin ella: ${10 + mods.dex}. Escudo (reacción): +5`,
    `Mage Armor (13 + DEX), 8 hours. Without it: ${10 + mods.dex}. Shield (reaction): +5`,
  );

  const slots = SLOTS[level - 1].map((count, i) => ({ level: i + 1, count }));
  const maxSlot = slots.length;
  const cantripDice = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;

  // Best single-target damage spell, cast with the highest slot.
  let bestSpell: Loc;
  let avgSpell: number;
  if (level < 5) {
    bestSpell = L("Orbe cromático", "Chromatic Orb");
    avgSpell = (3 + maxSlot - 1) * 4.5;
  } else if (level < 11) {
    bestSpell = L("Relámpago", "Lightning Bolt");
    avgSpell = (8 + maxSlot - 3) * 3.5;
  } else {
    bestSpell = L("Desintegrar", "Disintegrate");
    avgSpell = (10 + 3 * (maxSlot - 6)) * 3.5 + 40;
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
    passivePerception: 10 + mods.wis,
    spellDc: 8 + pb + mods.cha,
    spellAttack: pb + mods.cha,
    slots,
    preparedCount: PREPARED[level - 1],
    cantripsKnown: level >= 10 ? 6 : level >= 4 ? 5 : 4,
    cantripDice,
    strikeDice: cantripDice - 1,
    sorceryPoints: level >= 2 ? level : 0,
    restorePoints: level >= 5 ? Math.floor(level / 2) : 0,
    metamagicCount: level >= 17 ? 6 : level >= 10 ? 4 : level >= 2 ? 2 : 0,
    graveHp: mods.cha + level,
    maxSlot,
    avgCantrip: Math.round(cantripDice * 4.5),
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
        `Conoces ${s.cantripsKnown} trucos de hechicero y preparas ${s.preparedCount} conjuros (los de la subclase y la especie no cuentan). Carisma: CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}. Tu canalizador arcano sustituye los componentes materiales sin coste.`,
        `You know ${s.cantripsKnown} sorcerer cantrips and prepare ${s.preparedCount} spells (subclass and species spells don't count). Charisma: DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}. Your arcane focus replaces material components that have no cost.`,
      ),
  },
  {
    id: "innate-sorcery",
    from: 1,
    source: "class",
    name: L("Hechicería innata", "Innate Sorcery"),
    desc: (s) =>
      L(
        `Acción adicional, 1 minuto: tu CD sube a ${s.spellDc + 1} y tienes ventaja en las tiradas de ataque de conjuro. 2 usos por descanso largo.${s.level >= 7 ? " Sin usos, puedes activarla gastando 2 puntos de hechicería." : ""}`,
        `Bonus action, 1 minute: your DC rises to ${s.spellDc + 1} and you have advantage on spell attack rolls. 2 uses per long rest.${s.level >= 7 ? " With no uses left, you can activate it for 2 sorcery points." : ""}`,
      ),
  },
  {
    id: "font-of-magic",
    from: 2,
    source: "class",
    name: L("Fuente de magia", "Font of Magic"),
    desc: (s) =>
      L(
        `${s.sorceryPoints} puntos de hechicería. Gastar un espacio te da tantos puntos como su nivel (sin acción). Con una acción adicional creas espacios: nivel 1 = 2 puntos, 2 = 3, 3 = 5, 4 = 6, 5 = 7.`,
        `${s.sorceryPoints} sorcery points. Expending a slot gives points equal to its level (no action). As a bonus action you create slots: level 1 = 2 points, 2 = 3, 3 = 5, 4 = 6, 5 = 7.`,
      ),
  },
  {
    id: "metamagic",
    from: 2,
    source: "class",
    name: L("Metamagia", "Metamagic"),
    desc: (s) =>
      L(
        `Conoces ${s.metamagicCount} opciones (ver la sección de metamagia). Normalmente solo una por conjuro.`,
        `You know ${s.metamagicCount} options (see the Metamagic section). Normally only one per spell.`,
      ),
  },
  {
    id: "sorcerous-restoration",
    from: 5,
    source: "class",
    name: L("Recuperación mágica", "Sorcerous Restoration"),
    desc: (s) =>
      L(
        `Al terminar un descanso corto recuperas hasta ${s.restorePoints} puntos de hechicería. 1 vez por descanso largo.`,
        `When you finish a short rest you regain up to ${s.restorePoints} sorcery points. Once per long rest.`,
      ),
  },
  {
    id: "sorcery-incarnate",
    from: 7,
    source: "class",
    name: L("Encarnación mágica", "Sorcery Incarnate"),
    desc: () =>
      L(
        "Con la Hechicería innata activa puedes usar dos opciones de metamagia en el mismo conjuro. Si no te quedan usos, la activas con 2 puntos.",
        "While Innate Sorcery is active you can use two Metamagic options on the same spell. With no uses left, you activate it for 2 points.",
      ),
  },
  {
    id: "arcane-apotheosis",
    from: 20,
    source: "class",
    name: L("Apoteosis arcana", "Arcane Apotheosis"),
    desc: () =>
      L(
        "Con la Hechicería innata activa, una opción de metamagia por turno no te cuesta puntos.",
        "While Innate Sorcery is active, one Metamagic option per turn costs no sorcery points.",
      ),
  },
  // Subclass
  {
    id: "shadow-spells",
    from: 3,
    source: "subclass",
    name: L("Conjuros sombríos", "Shadow Spells"),
    desc: () => L("Siempre preparados y no cuentan para tu límite.", "Always prepared, not counting against your limit."),
  },
  {
    id: "eyes-of-the-dark",
    from: 3,
    source: "subclass",
    name: L("Poder de las sombras: ojos de la oscuridad", "Power of Shadow: Eyes of the Dark"),
    desc: () =>
      L(
        "Visión en la oscuridad 36 m y visión ciega 3 m. Ves con normalidad dentro de la oscuridad de tus propios conjuros (Oscuridad, Hambre de Hadar): tú atacas con ventaja y ellos te atacan con desventaja.",
        "120-ft. darkvision and 10-ft. blindsight. You see normally through the darkness of your own spells (Darkness, Hunger of Hadar): you attack with advantage and they attack you with disadvantage.",
      ),
  },
  {
    id: "strength-of-the-grave",
    from: 3,
    source: "subclass",
    name: L("Poder de las sombras: fortaleza de la tumba", "Power of Shadow: Strength of the Grave"),
    desc: (s) =>
      L(
        `Si vas a caer a 0 PG sin morir en el acto, haz una salvación de Carisma (CD 5 + el daño sufrido). Si la superas te quedas con ${s.graveHp} PG (CAR + nivel). 1 vez por descanso largo.`,
        `If you would drop to 0 HP without dying outright, make a Charisma save (DC 5 + the damage taken). On a success you're left with ${s.graveHp} HP (CHA + level). Once per long rest.`,
      ),
  },
  {
    id: "beasts-of-ill-omen",
    from: 6,
    source: "subclass",
    name: L("Bestias de mal agüero", "Beasts of Ill Omen"),
    desc: () =>
      L(
        "3 puntos de hechicería: lanzas Invocar bestia como acción adicional, sin espacio ni componentes. Es una bestia de sombra; los enemigos a 1,5 m de ella tienen desventaja en las salvaciones contra tus conjuros. Puedes hacer que no requiera concentración (dura 1 minuto).",
        "3 sorcery points: cast Summon Beast as a bonus action, with no slot or components. It's a shadow beast; enemies within 5 ft. of it have disadvantage on saves against your spells. You can make it not require concentration (lasts 1 minute).",
      ),
  },
  {
    id: "shadow-walk",
    from: 14,
    source: "subclass",
    name: L("Paso sombrío", "Shadow Walk"),
    desc: () =>
      L(
        "Acción adicional, en luz tenue u oscuridad: te teletransportas hasta 36 m a otro punto en luz tenue u oscuridad que puedas ver.",
        "Bonus action, in dim light or darkness: teleport up to 120 ft. to another spot in dim light or darkness you can see.",
      ),
  },
  {
    id: "umbral-form",
    from: 18,
    source: "subclass",
    name: L("Forma umbría", "Umbral Form"),
    desc: () =>
      L(
        "Al activar la Hechicería innata: atraviesas criaturas y objetos (terreno difícil) y resistes todo el daño salvo fuerza y radiante. 1 vez por descanso largo, o gastando 6 puntos.",
        "When you activate Innate Sorcery: move through creatures and objects (difficult terrain) and resist all damage except force and radiant. Once per long rest, or for 6 sorcery points.",
      ),
  },
  // Species
  {
    id: "gnomish-cunning",
    from: 1,
    source: "species",
    name: L("Astucia gnoma", "Gnomish Cunning"),
    desc: () =>
      L(
        "Ventaja en las salvaciones de Inteligencia, Sabiduría y Carisma (también la de Fortaleza de la tumba y la mayoría de los ataques mentales).",
        "Advantage on Intelligence, Wisdom and Charisma saves (Strength of the Grave and most mental attacks included).",
      ),
  },
  {
    id: "forest-gnome",
    from: 1,
    source: "species",
    name: L("Linaje: gnomo de los bosques", "Lineage: Forest Gnome"),
    desc: (s) =>
      L(
        `Truco Ilusión menor. Hablar con los animales siempre preparado; lo lanzas gratis ${s.pb} veces por descanso largo. Usa Carisma.`,
        `Minor Illusion cantrip. Speak with Animals always prepared; you cast it free ${s.pb} times per long rest. Uses Charisma.`,
      ),
  },
  {
    id: "gnome-body",
    from: 1,
    source: "species",
    name: L("Tamaño pequeño y visión en la oscuridad", "Small size and darkvision"),
    desc: (s) =>
      L(
        `Pequeño, velocidad 9 m. Visión en la oscuridad 18 m${s.level >= 3 ? " (la de Ojos de la oscuridad, 36 m, la sustituye)" : ""}. Pequeño no impide nada a un lanzador: no usas armas pesadas.`,
        `Small, speed 30 ft. 60-ft. darkvision${s.level >= 3 ? " (replaced by Eyes of the Dark, 120 ft.)" : ""}. Being Small costs a caster nothing: you don't use heavy weapons.`,
      ),
  },
  // Background
  {
    id: "hermit",
    from: 1,
    source: "background",
    name: L("Trasfondo: Ermitaño", "Background: Hermit"),
    desc: () =>
      L(
        "+2 Carisma, +1 Constitución. Competencia en Medicina y Religión, y con útiles de herborista. Dote de origen: Sanador.",
        "+2 Charisma, +1 Constitution. Proficiency in Medicine and Religion, and with the herbalism kit. Origin feat: Healer.",
      ),
  },
  // Feats
  {
    id: "healer",
    from: 1,
    source: "feat",
    name: L("Sanador", "Healer"),
    desc: (s) =>
      L(
        `Médico de batalla: con útiles de sanador (gasta 1 uso), acción de utilizar sobre una criatura a 1,5 m: gasta uno de sus dados de golpe y recupera el resultado + ${s.pb}. Además repites los 1 en los dados de curación.`,
        `Battle Medic: with a healer's kit (spend 1 use), Utilize action on a creature within 5 ft.: it spends one of its Hit Dice and regains the roll + ${s.pb}. You also reroll 1s on healing dice.`,
      ),
  },
  {
    id: "war-caster",
    from: 4,
    source: "feat",
    name: L("Lanzador en combate", "War Caster"),
    desc: () =>
      L(
        "+1 Carisma (17 → 18). Ventaja para mantener la concentración, lanzas un conjuro en lugar de un ataque de oportunidad y haces los gestos con las manos ocupadas.",
        "+1 Charisma (17 → 18). Advantage to keep concentration, cast a spell instead of an opportunity attack and perform somatic components with full hands.",
      ),
  },
  {
    id: "asi-8",
    from: 8,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Carisma (18 → 20): +1 a la CD y al ataque.", "+2 Charisma (18 → 20): +1 to DC and spell attack."),
  },
  {
    id: "asi-12",
    from: 12,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Destreza (12 → 14): CA 15 con Armadura de mago e iniciativa +2.", "+2 Dexterity (12 → 14): AC 15 with Mage Armor and +2 initiative."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Constitución (14 → 16): más PG y mejor concentración.", "+2 Constitution (14 → 16): more HP and better concentration."),
  },
  {
    id: "boon-night",
    from: 19,
    source: "feat",
    name: L("Don del espíritu de la noche", "Boon of the Night Spirit"),
    desc: () =>
      L(
        "+1 Carisma (20 → 21). En luz tenue u oscuridad te vuelves invisible con una acción adicional (termina al actuar). Con Oscuridad y Paso sombrío, nadie te encuentra.",
        "+1 Charisma (20 → 21). In dim light or darkness you turn invisible as a bonus action (it ends when you act). With Darkness and Shadow Walk, nobody finds you.",
      ),
  },
];

const METAMAGIC: Option<Stats>[] = [
  {
    id: "quickened",
    from: 2,
    name: L("Conjuro acelerado (2 puntos)", "Quickened Spell (2 points)"),
    desc: () =>
      L(
        "Un conjuro de 1 acción se lanza como acción adicional. Ese turno no puedes lanzar otro de nivel 1 o más, pero sí un truco: Inmovilizar persona + Estallido mágico.",
        "A 1-action spell is cast as a bonus action. That turn you can't cast another level 1+ spell, but you can cast a cantrip: Hold Person + Sorcerous Burst.",
      ),
  },
  {
    id: "heightened",
    from: 2,
    name: L("Conjuro intensificado (2 puntos)", "Heightened Spell (2 points)"),
    desc: () =>
      L(
        "Un objetivo tiene desventaja en la salvación: Inmovilizar persona, Relámpago o Contrahechizo contra el jefe.",
        "One target has disadvantage on the save: Hold Person, Lightning Bolt or Counterspell against the boss.",
      ),
  },
  {
    id: "careful",
    from: 10,
    name: L("Conjuro cuidadoso (1 punto)", "Careful Spell (1 point)"),
    desc: (s) =>
      L(
        `Hasta ${Math.max(1, s.mods.cha)} criaturas superan la salvación de tu conjuro y no sufren daño: Relámpago y Cono de frío sin herir al grupo.`,
        `Up to ${Math.max(1, s.mods.cha)} creatures succeed on your spell's save and take no damage: Lightning Bolt and Cone of Cold without hurting the party.`,
      ),
  },
  {
    id: "twinned",
    from: 10,
    name: L("Conjuro gemelo (1 punto)", "Twinned Spell (1 point)"),
    desc: () =>
      L(
        "El conjuro cuenta como un nivel más alto para afectar a más objetivos: un humanoide más con Inmovilizar persona (no sirve con Invisibilidad mejorada).",
        "The spell counts as one level higher to affect more targets: one more humanoid with Hold Person (it doesn't work on Greater Invisibility).",
      ),
  },
  {
    id: "subtle",
    from: 17,
    name: L("Conjuro sutil (1 punto)", "Subtle Spell (1 point)"),
    desc: () =>
      L(
        "Sin componentes verbales ni somáticos: nadie ve que lanzas, y no pueden contrahechizarte.",
        "No verbal or somatic components: nobody sees you cast, and you can't be counterspelled.",
      ),
  },
  {
    id: "extended",
    from: 17,
    name: L("Conjuro extendido (1 punto)", "Extended Spell (1 point)"),
    desc: () =>
      L(
        "Duplica la duración y da ventaja para mantener la concentración de ese conjuro.",
        "Doubles the duration and gives advantage on concentration for that spell.",
      ),
  },
];

const SPELL_PICKS: SpellPick[] = [
  // Sorcerer cantrips
  { id: "estallido-magico", from: 1, group: "cantrip", why: L("Tu ataque principal: 36 m y eliges el tipo de daño. Los 8 explotan (otro d8).", "Your main attack: 120 ft. and you pick the damage type. 8s explode (another d8).") },
  { id: "agarre-electrizante", from: 1, group: "cantrip", why: L("Cuando alguien llega cuerpo a cuerpo: le pegas y no puede hacerte ataques de oportunidad al irte.", "When someone gets into melee: hit them and they can't make opportunity attacks as you leave.") },
  { id: "impacto-certero", from: 1, group: "cantrip", why: L("Ataque con el bastón usando Carisma y daño radiante. Útil si un enemigo resiste tus energías.", "Quarterstaff attack using Charisma and radiant damage. Handy if an enemy resists your energies.") },
  { id: "luz", from: 1, group: "cantrip", why: L("Para tus compañeros: tú ya ves en la oscuridad.", "For your companions: you already see in the dark.") },
  { id: "fragmento-mental", from: 4, group: "cantrip", why: L("El quinto truco que te falta: daño psíquico y −1d4 en la siguiente salvación, justo antes de Inmovilizar persona o Relámpago.", "The fifth cantrip you're missing: psychic damage and −1d4 on the next save, right before Hold Person or Lightning Bolt.") },
  { id: "prestidigitacion", from: 10, group: "cantrip", why: L("Utilidad e interpretación.", "Utility and roleplay.") },
  // Species
  { id: "ilusion-menor", from: 1, group: "species", why: L("Gnomo de los bosques: un sonido o una imagen para distraer o esconderte.", "Forest gnome: a sound or an image to distract or hide.") },
  { id: "hablar-con-los-animales", from: 1, group: "species", why: L("Gnomo de los bosques: gratis tantas veces como tu competencia. Interroga a los animales del lugar.", "Forest gnome: free as many times as your proficiency bonus. Question the local wildlife.") },
  // Prepared
  { id: "orbe-cromatico", from: 1, group: "prepared", why: L("3d8 del tipo que elijas. Necesita un diamante de 50 po: el canalizador no lo sustituye.", "3d8 of the type you pick. Needs a 50 GP diamond: your focus doesn't replace it.") },
  { id: "armadura-de-mago", from: 1, group: "prepared", why: L("CA 14 durante 8 horas. Lánzala cada mañana.", "AC 14 for 8 hours. Cast it every morning.") },
  { id: "proyectil-magico", from: 2, group: "prepared", why: L("Daño que nunca falla: rematar o romper la concentración de un lanzador.", "Damage that never misses: finish someone off or break a caster's concentration.") },
  { id: "escudo", from: 2, group: "prepared", name: L("Escudo", "Shield"), why: L("Reacción: +5 a la CA hasta tu siguiente turno. Tu mejor defensa.", "Reaction: +5 AC until your next turn. Your best defense.") },
  { id: "paso-brumoso", from: 3, group: "prepared", why: L("Teletransporte de 9 m con acción adicional para salir de un apuro.", "Bonus-action 30-ft. teleport to get out of trouble.") },
  { id: "inmovilizar-persona", from: 3, group: "prepared", why: L("Te falta en la hoja. Paralizado: los ataques de tus aliados a 1,5 m son críticos. Con Conjuro intensificado, casi seguro.", "Missing from your sheet. Paralyzed: your allies' hits within 5 ft. are crits. With Heightened Spell, nearly certain.") },
  { id: "imagen-multiple", from: 4, group: "prepared", why: L("Te falta en la hoja. Tres duplicados que desvían ataques, sin concentración: ideal con 32 PG.", "Missing from your sheet. Three duplicates that draw attacks, no concentration: ideal with 32 HP.") },
  { id: "contrahechizo", from: 5, group: "prepared", why: L("Reacción: el lanzador enemigo hace una salvación de Constitución o pierde el conjuro.", "Reaction: the enemy caster makes a Constitution save or loses the spell.") },
  { id: "relampago", from: 5, group: "prepared", why: L("8d6 en una línea de 30 m. Tu daño en área.", "8d6 in a 100-ft. line. Your area damage.") },
  { id: "acelerar", from: 6, group: "prepared", why: L("Sobre el guerrero del grupo: +2 CA, doble velocidad y un ataque extra.", "On the party's fighter: +2 AC, double speed and an extra attack.") },
  { id: "puerta-dimensional", from: 7, group: "prepared", why: L("Teletransporte largo para ti y un aliado.", "Long teleport for you and an ally.") },
  { id: "destierro", from: 8, group: "prepared", why: L("Saca de la pelea al enemigo más peligroso.", "Remove the most dangerous enemy from the fight.") },
  { id: "inmovilizar-monstruo", from: 9, group: "prepared", why: L("Como Inmovilizar persona, pero contra cualquier criatura.", "Like Hold Person, but against any creature.") },
  { id: "cono-de-frio", from: 9, group: "prepared", why: L("8d8 de frío en un cono. Con Conjuro cuidadoso, sin herir al grupo.", "8d8 cold in a cone. With Careful Spell, without hurting the party.") },
  { id: "telequinesis", from: 10, group: "prepared", why: L("Mueve criaturas y objetos pesados a voluntad.", "Move creatures and heavy objects at will.") },
  { id: "desintegrar", from: 11, group: "prepared", why: L("10d6 + 40 de fuerza a un objetivo. Si llega a 0 PG, polvo.", "10d6 + 40 force to one target. At 0 HP, it's dust.") },
  { id: "dedo-de-la-muerte", from: 13, group: "prepared", why: L("7d8 + 30 necrótico; si muere, se levanta como zombi a tus órdenes. Muy de sombras.", "7d8 + 30 necrotic; if it dies, it rises as a zombie under your control. Very shadowy.") },
  { id: "palabra-de-poder-aturdir", from: 15, group: "prepared", why: L("Aturde sin tirada a quien tenga 150 PG o menos.", "Stuns anything at 150 HP or fewer, no roll.") },
  { id: "palabra-de-poder-matar", from: 17, group: "prepared", why: L("Mata a quien tenga 100 PG o menos.", "Kills anything at 100 HP or fewer.") },
  { id: "teletransporte", from: 18, group: "prepared", why: L("Viajes del grupo a cualquier lugar del plano.", "Party travel anywhere on the plane.") },
  { id: "globo-de-invulnerabilidad", from: 19, group: "prepared", why: L("Los conjuros de nivel 5 o menos no te afectan.", "Spells of level 5 or lower can't affect you.") },
  { id: "deseo", from: 20, group: "prepared", why: L("El conjuro más poderoso que existe.", "The most powerful spell there is.") },
  // Subclass
  { id: "perdicion", from: 3, group: "subclass", why: L("Hasta 3 enemigos restan 1d4 a ataques y salvaciones. Prepara el terreno para tus conjuros.", "Up to 3 enemies subtract 1d4 from attacks and saves. Sets up your spells.") },
  { id: "oscuridad", from: 3, group: "subclass", why: L("Tu jugada estrella: con Ojos de la oscuridad tú ves dentro y ellos no.", "Your signature move: with Eyes of the Dark you see inside and they don't.") },
  { id: "infligir-heridas", from: 3, group: "subclass", why: L("2d10 necrótico por toque (+1d10 por nivel de espacio). Salvación de Constitución, mitad si la supera.", "2d10 necrotic by touch (+1d10 per slot level). Constitution save, half on a success.") },
  { id: "pasar-sin-rastro", from: 3, group: "subclass", why: L("+10 a Sigilo para todo el grupo durante 1 hora.", "+10 Stealth for the whole party for 1 hour.") },
  { id: "hambre-de-hadar", from: 5, group: "subclass", why: L("Es de nivel 3, no 2. Esfera de oscuridad que hiela y quema con ácido; tú ves dentro.", "It's level 3, not 2. A sphere of darkness that freezes and burns with acid; you see inside.") },
  { id: "indetectable", from: 5, group: "subclass", why: L("Te falta en la hoja. Nadie puede localizarte con magia durante 8 horas.", "Missing from your sheet. No magic can locate you for 8 hours.") },
  { id: "invocar-bestia", from: 6, group: "subclass", why: L("Bestias de mal agüero: por 3 puntos, una bestia de sombra que da desventaja contra tus conjuros.", "Beasts of Ill Omen: for 3 points, a shadow beast that imposes disadvantage against your spells.") },
  { id: "invisibilidad-mejorada", from: 7, group: "subclass", why: L("Invisible aunque ataques: ventaja y nadie te apunta.", "Invisible even while attacking: advantage and nobody can target you.") },
  { id: "asesino-fantasmal", from: 7, group: "subclass", why: L("Pesadilla que daña cada turno a un enemigo.", "A nightmare that damages one enemy every turn.") },
  { id: "contagio", from: 9, group: "subclass", why: L("Enfermedad mágica que debilita a un enemigo duro.", "Magical disease that weakens a tough enemy.") },
  { id: "creacion", from: 9, group: "subclass", why: L("Creas objetos de sombra: herramientas, puentes, puertas.", "Create objects from shadow: tools, bridges, doors.") },
];

const GEAR: Gear[] = [
  { id: "weapons", from: 1, name: L("Lanza, 2 dagas y bastón", "Spear, 2 daggers and quarterstaff") },
  { id: "focus", from: 1, name: L("Canalizador arcano (cristal)", "Arcane focus (crystal)") },
  { id: "diamond", from: 1, name: L("Diamante de 50 po para Orbe cromático (¿es tu «gema que parece carbón»?)", "50 GP diamond for Chromatic Orb (is it your \"gem that looks like coal\"?)") },
  { id: "healer-kit", from: 1, name: L("Útiles de sanador (para la dote Sanador)", "Healer's kit (for the Healer feat)") },
  { id: "hermit", from: 1, name: L("Útiles de herborista, 3 frascos de aceite, lámpara, libro de filosofía, petate y ropas de viaje", "Herbalism kit, 3 flasks of oil, lamp, philosophy book, bedroll and traveler's clothes") },
  { id: "pack", from: 1, name: L("Paquete de explorador de mazmorras", "Dungeoneer's pack") },
];

function getAttacks(s: Stats): Attack[] {
  const hit = signed(s.spellAttack);
  const d = s.cantripDice;
  return [
    {
      name: L("Estallido mágico", "Sorcerous Burst"),
      hit: L(hit, hit),
      damage: L(
        `${d}d8 de ácido, frío, fuego, relámpago, trueno, necrótico, psíquico o veneno`,
        `${d}d8 acid, cold, fire, lightning, thunder, necrotic, psychic or poison`,
      ),
      notes: L(`Alcance 36 m. Cada 8 añade otro d8 (hasta ${s.mods.cha} extra)`, `Range 120 ft. Each 8 adds another d8 (up to ${s.mods.cha} extra)`),
    },
    {
      name: L("Agarre electrizante", "Shocking Grasp"),
      hit: L(hit, hit),
      damage: L(`${d}d8 de relámpago`, `${d}d8 lightning`),
      notes: L("Toque. El objetivo no puede hacer ataques de oportunidad hasta su turno", "Touch. The target can't make opportunity attacks until its turn"),
    },
    {
      name: L("Fragmento mental", "Mind Sliver"),
      hit: L(`CD ${s.spellDc} (INT)`, `DC ${s.spellDc} (INT)`),
      damage: L(`${d}d6 psíquico`, `${d}d6 psychic`),
      notes: L("Alcance 18 m. Resta 1d4 a su siguiente salvación", "Range 60 ft. Subtracts 1d4 from its next save"),
    },
    {
      name: L("Bastón con Impacto certero", "Quarterstaff with True Strike"),
      hit: L(hit, hit),
      damage: L(
        `1d6 + ${s.mods.cha} contundente o radiante${s.strikeDice ? ` + ${s.strikeDice}d6 radiante` : ""}`,
        `1d6 + ${s.mods.cha} bludgeoning or radiant${s.strikeDice ? ` + ${s.strikeDice}d6 radiant` : ""}`,
      ),
      notes: L("Usa Carisma para atacar con el arma", "Uses Charisma to attack with the weapon"),
    },
    {
      name: L("Daga", "Dagger"),
      hit: L(signed(s.pb + s.mods.dex), signed(s.pb + s.mods.dex)),
      damage: L(`1d4 + ${s.mods.dex} perforante`, `1d4 + ${s.mods.dex} piercing`),
      notes: L("Sutil, arrojadiza 6/18 m. Solo si no puedes lanzar", "Finesse, thrown 20/60 ft. Only if you can't cast"),
    },
  ];
}

const LEVEL_TIPS: Loc[] = [
  L("Estallido mágico desde lejos y Armadura de mago cada mañana. Hechicería innata para los momentos clave.", "Sorcerous Burst from range and Mage Armor every morning. Innate Sorcery for the key moments."),
  L("Puntos de hechicería y metamagia: Conjuro acelerado e intensificado.", "Sorcery points and Metamagic: Quickened and Heightened Spell."),
  L("Hechicería sombría: Oscuridad + Ojos de la oscuridad. Fortaleza de la tumba te salva una vez al día.", "Shadow Sorcery: Darkness + Eyes of the Dark. Strength of the Grave saves you once a day."),
  L("Lanzador en combate: Carisma 18 y ventaja para mantener la concentración.", "War Caster: Charisma 18 and advantage to keep concentration."),
  L("Conjuros de nivel 3, trucos a 2 dados y Recuperación mágica. Hambre de Hadar y Contrahechizo.", "Level 3 spells, cantrips at 2 dice and Sorcerous Restoration. Hunger of Hadar and Counterspell."),
  L("Bestias de mal agüero: una bestia de sombra por 3 puntos, con acción adicional.", "Beasts of Ill Omen: a shadow beast for 3 points, as a bonus action."),
  L("Encarnación mágica: dos metamagias por conjuro. Invisibilidad mejorada.", "Sorcery Incarnate: two Metamagic options per spell. Greater Invisibility."),
  L("Carisma 20: CD 16, ataque +8.", "Charisma 20: DC 16, +8 to hit."),
  L("Conjuros de nivel 5: Inmovilizar monstruo y Cono de frío.", "Level 5 spells: Hold Monster and Cone of Cold."),
  L("Dos metamagias más (Cuidadoso y Gemelo) y sexto truco.", "Two more Metamagic options (Careful and Twinned) and a sixth cantrip."),
  L("Conjuros de nivel 6 y trucos a 3 dados: Desintegrar.", "Level 6 spells and cantrips at 3 dice: Disintegrate."),
  L("Destreza 14: CA 15 con Armadura de mago.", "Dexterity 14: AC 15 with Mage Armor."),
  L("Conjuros de nivel 7: Dedo de la muerte.", "Level 7 spells: Finger of Death."),
  L("Paso sombrío: 36 m de teletransporte gratis entre sombras cada turno.", "Shadow Walk: free 120-ft. teleport between shadows every turn."),
  L("Conjuros de nivel 8: Palabra de poder: aturdir.", "Level 8 spells: Power Word Stun."),
  L("Constitución 16: más PG.", "Constitution 16: more HP."),
  L("Conjuros de nivel 9 y trucos a 4 dados. Sutil y Extendido.", "Level 9 spells and cantrips at 4 dice. Subtle and Extended."),
  L("Forma umbría: resistencia a casi todo y atraviesas paredes.", "Umbral Form: resistance to nearly everything and you pass through walls."),
  L("Don del espíritu de la noche: invisible en la oscuridad con acción adicional.", "Boon of the Night Spirit: invisible in darkness as a bonus action."),
  L("Apoteosis arcana: una metamagia gratis por turno con la Hechicería innata.", "Arcane Apotheosis: one free Metamagic per turn with Innate Sorcery."),
];

export const shadowSorcererBuild = asBuild<Stats>({
  id: "shadow-sorcerer",
  guideHref: "/shadow-sorcerer",
  title: L("Hoja interactiva: Nim Sanizh", "Interactive sheet: Nim Sanizh"),
  subtitle: L(
    "Gnomo de los bosques · Hechicero de la hechicería sombría · Ermitaño",
    "Forest gnome · Shadow Sorcery sorcerer · Hermit",
  ),
  hitDie: 6,
  saveProficiencies: ["con", "cha"] as Ability[],
  skillProficiencies: ["arcana", "insight", "medicine", "religion"],
  getStats,
  resources: (s) => [
    {
      label: L("Puntos de hechicería", "Sorcery points"),
      value: s.sorceryPoints ? String(s.sorceryPoints) : "—",
    },
    { label: L("Hechicería innata", "Innate Sorcery"), value: "2", sub: L("usos", "uses") },
    {
      label: L("Fortaleza de la tumba", "Strength of the Grave"),
      value: s.level >= 3 ? String(s.graveHp) : "—",
      sub: s.level >= 3 ? L("PG, 1/día", "HP, 1/day") : undefined,
    },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Hechicero", "Sorcerer") },
    { key: "subclass", label: L("Hechicería sombría", "Shadow Sorcery") },
    { key: "species", label: L("Especie: Gnomo de los bosques", "Species: Forest gnome") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  options: { title: L("Metamagia", "Metamagic"), items: METAMAGIC },
  spellGroups: [
    { key: "cantrip", label: L("Trucos de hechicero", "Sorcerer cantrips") },
    { key: "prepared", label: L("Conjuros preparados", "Prepared spells") },
    { key: "subclass", label: L("Conjuros sombríos (siempre preparados)", "Shadow spells (always prepared)") },
    { key: "species", label: L("Gnomo de los bosques", "Forest gnome") },
  ],
  spellPicks: SPELL_PICKS,
  gear: GEAR,
  getAttacks,
  damage: (s) => ({
    items: [
      { label: L("Estallido mágico", "Sorcerous Burst"), value: s.avgCantrip },
      { label: s.bestSpell, value: s.avgSpell },
    ],
    note: L(
      `Medias sin contar los dados que explotan: ${s.cantripDice}d8 de Estallido mágico (a voluntad), o ${s.bestSpell.es} con tu espacio más alto (nivel ${s.maxSlot}); mitad si superan la salvación`,
      `Averages without exploding dice: ${s.cantripDice}d8 Sorcerous Burst (at will), or ${s.bestSpell.en} with your highest slot (level ${s.maxSlot}); half on a successful save`,
    ),
  }),
  tips: LEVEL_TIPS,
});
