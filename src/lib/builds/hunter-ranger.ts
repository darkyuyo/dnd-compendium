// Level-by-level data for Thoñoron: Human ranger of the Hunter subclass, Haunted
// One background, archer. Levels 1–5 follow the character the player built, with
// the creation fixed (standard array with DEX 15, Haunted One +2 WIS +1 CON) and
// his real spells; 6–20 are the guide's recommendations.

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
  markUses: number;
  markDie: string;
  attacks: number;
  bowHit: number;
  meleeHit: number;
  veilUses: number;
  avgBow: number;
};

const PREPARED = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];

// Half-caster slot table, index = character level - 1, values = slots per level 1..5.
const SLOTS: number[][] = [
  [2],
  [2],
  [3],
  [3],
  [4, 2],
  [4, 2],
  [4, 3],
  [4, 3],
  [4, 3, 2],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2],
];

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: 12,
    dex: level >= 19 ? 21 : level >= 12 ? 20 : level >= 8 ? 18 : level >= 4 ? 16 : 15,
    con: 14,
    int: 8,
    wis: level >= 16 ? 18 : 16,
    cha: 10,
  };
  const mods = modsOf(scores);
  const hp = 10 + mods.con + (level - 1) * (6 + mods.con);

  let ac = 14 + Math.min(2, mods.dex);
  let acNote = L(
    "Coraza o cota de escamas (14 + DES, máx. 2). Escudo +2 solo cuerpo a cuerpo: con el arco no puedes llevarlo",
    "Breastplate or scale mail (14 + DEX, max 2). Shield +2 only in melee: you can't hold it while using the bow",
  );
  if (level >= 8) {
    ac = 15 + Math.min(2, mods.dex);
    acNote = L(
      "Media armadura (15 + DES, máx. 2), sin objetos mágicos. Escudo +2 solo cuerpo a cuerpo",
      "Half plate (15 + DEX, max 2), no magic items. Shield +2 only in melee",
    );
  }

  const attacks = level >= 5 ? 2 : 1;
  const markAvg = level >= 20 ? 5.5 : 3.5;
  // Every arrow carries Hunter's Mark; Colossus Slayer once a turn from level 3;
  // Superior Hunter's Prey copies the mark's die to a second creature from 11.
  const avgBow =
    attacks * (4.5 + mods.dex + markAvg) + (level >= 3 ? 4.5 : 0) + (level >= 11 ? markAvg : 0);

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote,
    initiative: mods.dex + pb,
    speed: level >= 6 ? L("12 m (trepar y nadar 12 m)", "40 ft. (climb and swim 40 ft.)") : L("9 m", "30 ft."),
    passivePerception: 10 + mods.wis + 2 * pb,
    spellDc: 8 + pb + mods.wis,
    spellAttack: pb + mods.wis,
    slots: SLOTS[level - 1].map((count, i) => ({ level: i + 1, count })),
    preparedCount: PREPARED[level - 1],
    markUses: level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2,
    markDie: level >= 20 ? "1d10" : "1d6",
    attacks,
    bowHit: pb + mods.dex + 2,
    meleeHit: pb + mods.dex,
    veilUses: level >= 14 ? Math.max(1, mods.wis) : 0,
    avgBow: Math.round(avgBow),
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
        `Preparas ${s.preparedCount} conjuros de explorador (Marca del cazador no cuenta). Sabiduría: CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}.`,
        `You prepare ${s.preparedCount} ranger spells (Hunter's Mark doesn't count). Wisdom: DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}.`,
      ),
  },
  {
    id: "favored-enemy",
    from: 1,
    source: "class",
    name: L("Enemigo predilecto", "Favored Enemy"),
    desc: (s) =>
      L(
        `Marca del cazador siempre preparada; la lanzas ${s.markUses} veces gratis por descanso largo (sin gastar espacio).`,
        `Hunter's Mark always prepared; you cast it ${s.markUses} times free per long rest (no slot).`,
      ),
  },
  {
    id: "weapon-mastery",
    from: 1,
    source: "class",
    name: L("Maestría con armas", "Weapon Mastery"),
    desc: () =>
      L(
        "Usas la maestría de 2 tipos de arma (ver la sección de maestrías). Puedes cambiarlos tras un descanso largo.",
        "You use the mastery property of 2 weapon types (see the Masteries section). You can swap them after a long rest.",
      ),
  },
  {
    id: "deft-explorer",
    from: 2,
    source: "class",
    name: L("Explorador hábil", "Deft Explorer"),
    desc: () =>
      L(
        "Pericia en Percepción (doble competencia) y dos idiomas más.",
        "Expertise in Perception (double proficiency) and two more languages.",
      ),
  },
  {
    id: "fighting-style",
    from: 2,
    source: "class",
    name: L("Estilo de combate: Tiro con arco", "Fighting Style: Archery"),
    desc: () => L("+2 a las tiradas de ataque con armas a distancia.", "+2 to attack rolls with ranged weapons."),
  },
  {
    id: "extra-attack",
    from: 5,
    source: "class",
    name: L("Ataque adicional", "Extra Attack"),
    desc: () => L("Dos ataques cuando usas la acción de atacar.", "Two attacks when you take the Attack action."),
  },
  {
    id: "roving",
    from: 6,
    source: "class",
    name: L("Errante", "Roving"),
    desc: () => L("+3 m de velocidad, y velocidad trepando y nadando igual a la tuya.", "+10 ft. speed, and climb and swim speeds equal to your speed."),
  },
  {
    id: "expertise-9",
    from: 9,
    source: "class",
    name: L("Pericia", "Expertise"),
    desc: () => L("Pericia en dos habilidades más: Supervivencia y Acrobacias (solo puedes elegir habilidades en las que ya eres competente).", "Expertise in two more skills: Survival and Acrobatics (you can only pick skills you're already proficient in)."),
  },
  {
    id: "tireless",
    from: 10,
    source: "class",
    name: L("Infatigable", "Tireless"),
    desc: (s) =>
      L(
        `Acción de magia: 1d8 + ${s.mods.wis} PG temporales, ${s.mods.wis} veces por descanso largo. Un descanso corto te quita 1 nivel de cansancio.`,
        `Magic action: 1d8 + ${s.mods.wis} temporary HP, ${s.mods.wis} times per long rest. A short rest removes 1 Exhaustion level.`,
      ),
  },
  {
    id: "relentless-hunter",
    from: 13,
    source: "class",
    name: L("Cazador persistente", "Relentless Hunter"),
    desc: () => L("El daño no rompe tu concentración en Marca del cazador.", "Taking damage can't break your concentration on Hunter's Mark."),
  },
  {
    id: "natures-veil",
    from: 14,
    source: "class",
    name: L("Velo de la naturaleza", "Nature's Veil"),
    desc: (s) =>
      L(
        `Acción adicional: invisible hasta el final de tu siguiente turno. ${s.veilUses} usos por descanso largo.`,
        `Bonus action: invisible until the end of your next turn. ${s.veilUses} uses per long rest.`,
      ),
  },
  {
    id: "precise-hunter",
    from: 17,
    source: "class",
    name: L("Cazador preciso", "Precise Hunter"),
    desc: () => L("Ventaja en los ataques contra la criatura marcada.", "Advantage on attacks against your marked creature."),
  },
  {
    id: "feral-senses",
    from: 18,
    source: "class",
    name: L("Sentidos salvajes", "Feral Senses"),
    desc: () => L("Visión ciega 9 m: nada invisible se te esconde de cerca.", "30-ft. blindsight: nothing invisible hides from you up close."),
  },
  {
    id: "foe-slayer",
    from: 20,
    source: "class",
    name: L("Azote de enemigos", "Foe Slayer"),
    desc: () => L("Marca del cazador hace 1d10 en lugar de 1d6.", "Hunter's Mark deals 1d10 instead of 1d6."),
  },
  // Subclass
  {
    id: "hunters-lore",
    from: 3,
    source: "subclass",
    name: L("Sabiduría del cazador", "Hunter's Lore"),
    desc: () =>
      L(
        "Sabes las inmunidades, resistencias y vulnerabilidades de la criatura que tiene tu Marca del cazador.",
        "You know the immunities, resistances and vulnerabilities of the creature marked by your Hunter's Mark.",
      ),
  },
  {
    id: "hunters-prey",
    from: 3,
    source: "subclass",
    name: L("El cazador y la presa: Azote de colosos", "Hunter's Prey: Colossus Slayer"),
    desc: () =>
      L(
        "+1d8 una vez por turno al acertar a una criatura que ya está herida. Puedes cambiar a Destructor de hordas tras un descanso.",
        "+1d8 once per turn when you hit a creature that's already hurt. You can swap to Horde Breaker after a rest.",
      ),
  },
  {
    id: "defensive-tactics",
    from: 7,
    source: "subclass",
    name: L("Tácticas defensivas: Defensa contra ataques múltiples", "Defensive Tactics: Multiattack Defense"),
    desc: () =>
      L(
        "Si una criatura te acierta, tiene desventaja en el resto de sus ataques contra ti ese turno. Alternativa: Escapar de la horda.",
        "When a creature hits you, it has disadvantage on its other attacks against you that turn. Alternative: Escape the Horde.",
      ),
  },
  {
    id: "superior-prey",
    from: 11,
    source: "subclass",
    name: L("El cazador experto y la presa", "Superior Hunter's Prey"),
    desc: (s) =>
      L(
        `Una vez por turno, el ${s.markDie} de Marca del cazador también daña a otra criatura a 9 m de la marcada.`,
        `Once per turn, Hunter's Mark's ${s.markDie} also damages another creature within 30 ft. of the marked one.`,
      ),
  },
  {
    id: "superior-defense",
    from: 15,
    source: "subclass",
    name: L("Defensa de cazador experto", "Superior Hunter's Defense"),
    desc: () =>
      L("Reacción al recibir daño: resistencia a ese tipo de daño hasta el final del turno.", "Reaction when you take damage: resistance to that damage type until the end of the turn."),
  },
  // Species
  {
    id: "resourceful",
    from: 1,
    source: "species",
    name: L("Ingenioso", "Resourceful"),
    desc: () =>
      L(
        "Inspiración heroica tras cada descanso largo: repite cualquier d20 que acabes de tirar.",
        "Heroic Inspiration after every long rest: reroll any d20 you just rolled.",
      ),
  },
  {
    id: "skillful",
    from: 1,
    source: "species",
    name: L("Diestro", "Skillful"),
    desc: () => L("Competencia en una habilidad (Acrobacias).", "Proficiency in one skill (Acrobatics)."),
  },
  {
    id: "versatile",
    from: 1,
    source: "species",
    name: L("Versátil", "Versatile"),
    desc: () => L("Una dote de origen: Alerta.", "An origin feat: Alert."),
  },
  // Background
  {
    id: "haunted-one",
    from: 1,
    source: "background",
    name: L("Trasfondo: Atormentado", "Background: Haunted One"),
    desc: () =>
      L(
        "+2 Sabiduría, +1 Constitución (solo puede subir CON, SAB o CAR). Competencia en Conocimiento arcano y Supervivencia, y con un tipo de juego. Dote: Superviviente o un don oscuro.",
        "+2 Wisdom, +1 Constitution (it can only raise CON, WIS or CHA). Proficiency in Arcana and Survival, and with one gaming set. Feat: Survivor or a Dark Gift.",
      ),
  },
  // Feats
  {
    id: "alert",
    from: 1,
    source: "feat",
    name: L("Alerta", "Alert"),
    desc: (s) =>
      L(
        `Sumas tu competencia (+${s.pb}) a la iniciativa y puedes intercambiar tu iniciativa con un aliado dispuesto.`,
        `You add your proficiency (+${s.pb}) to initiative and can swap initiative with a willing ally.`,
      ),
  },
  {
    id: "survivor",
    from: 1,
    source: "feat",
    name: L("Superviviente", "Survivor"),
    desc: (s) =>
      L(
        `Repites la iniciativa si sacas 9 o menos en el d20. Una vez por descanso largo, si fallas una salvación contra hechizado o asustado, sumas +${s.pb} como reacción.`,
        `Reroll initiative on a d20 of 9 or lower. Once per long rest, when you fail a save against Charmed or Frightened, add +${s.pb} as a reaction.`,
      ),
  },
  {
    id: "crossbow-expert",
    from: 4,
    source: "feat",
    name: L("Experto en ballestas", "Crossbow Expert"),
    desc: () =>
      L(
        "+1 Destreza (15 → 16). Ignoras la recarga de las ballestas y disparas con ellas sin desventaja con un enemigo al lado. Con el arco largo no hace nada: compra una ballesta de mano para cuando te rodeen.",
        "+1 Dexterity (15 → 16). Ignore the Loading property of crossbows and shoot them without disadvantage with an enemy next to you. It does nothing with a longbow: buy a hand crossbow for when you're surrounded.",
      ),
  },
  {
    id: "asi-8",
    from: 8,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Destreza (16 → 18).", "+2 Dexterity (16 → 18)."),
  },
  {
    id: "asi-12",
    from: 12,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Destreza (18 → 20).", "+2 Dexterity (18 → 20)."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Sabiduría (16 → 18): mejor CD de conjuros y Percepción.", "+2 Wisdom (16 → 18): better spell DC and Perception."),
  },
  {
    id: "boon-19",
    from: 19,
    source: "feat",
    name: L("Don de la pericia en combate", "Boon of Combat Prowess"),
    desc: () =>
      L(
        "+1 Destreza (20 → 21). Una vez por turno, si fallas un ataque, lo conviertes en un acierto.",
        "+1 Dexterity (20 → 21). Once per turn, when you miss an attack, you can hit instead.",
      ),
  },
];

const MASTERIES: Option<Stats>[] = [
  {
    id: "longbow",
    from: 1,
    name: L("Arco largo: Ralentizar", "Longbow: Slow"),
    desc: () =>
      L(
        "Al acertar (y hacer daño), la velocidad del objetivo baja 3 m hasta tu siguiente turno. Los enemigos tardan más en llegar a ti.",
        "On a hit that deals damage, the target's speed drops by 10 ft. until your next turn. Enemies take longer to reach you.",
      ),
  },
  {
    id: "shortsword",
    from: 1,
    name: L("Espada corta: Molestar", "Shortsword: Vex"),
    desc: () =>
      L(
        "Al acertar, tienes ventaja en tu siguiente ataque contra ese objetivo. Tu arma de reserva cuerpo a cuerpo.",
        "On a hit, you have advantage on your next attack against that target. Your melee backup weapon.",
      ),
  },
];

const SPELL_PICKS: SpellPick[] = [
  { id: "marca-del-cazador", from: 1, group: "favored", why: L("Tu conjuro base: +1d6 de fuerza en cada flecha. Gratis varias veces al día. Concentración, hasta 1 hora.", "Your staple spell: +1d6 force on every arrow. Free several times a day. Concentration, up to 1 hour.") },
  { id: "golpe-apresador", from: 1, group: "prepared", why: L("Lo tienes. Apresa al enemigo y le hace 1d6 cada turno, pero es concentración: no lo uses con la marca puesta.", "You have it. Restrains the enemy and deals 1d6 a turn, but it's concentration: don't use it while the mark is up.") },
  { id: "buenas-bayas", from: 1, group: "prepared", why: L("Lo tienes. Comida para el grupo y 10 PG repartidos; lánzalo antes de dormir.", "You have it. Food for the party and 10 HP spread out; cast it before sleeping.") },
  { id: "tormenta-de-espinas", from: 2, group: "prepared", why: L("Lo tienes. Tu mejor conjuro de combate después de la marca: acción adicional al acertar, sin concentración, 1d10 en área (2d10 con espacio de nivel 2).", "You have it. Your best combat spell after the mark: bonus action on a hit, no concentration, 1d10 area (2d10 with a level 2 slot).") },
  { id: "salto", from: 3, group: "prepared", why: L("Lo tienes. Utilidad para saltar abismos y muros; cámbialo más adelante si necesitas hueco.", "You have it. Utility for jumping chasms and walls; swap it later if you need room.") },
  { id: "detectar-venenos-y-enfermedades", from: 4, to: 7, group: "prepared", why: L("Lo tienes. Se puede lanzar como ritual sin gastar espacio. Poco uso en combate: es el primero que cambiaría.", "You have it. It can be cast as a ritual without a slot. Little combat use: it's the first one I'd swap.") },
  { id: "curar-heridas", from: 5, group: "prepared", why: L("Lo tienes. Tu única curación de verdad: 2d8 + 3, o 4d8 + 3 con espacio de nivel 2.", "You have it. Your only real healing: 2d8 + 3, or 4d8 + 3 with a level 2 slot.") },
  { id: "pasar-sin-rastro", from: 7, group: "prepared", why: L("Sustituye a Detectar venenos: +10 a Sigilo para todo el grupo. Tu primer conjuro de nivel 2.", "Replaces Detect Poison: +10 Stealth for the whole party. Your first level 2 spell.") },
  { id: "auxilio", from: 7, group: "prepared", why: L("+5 PG máximos a tres aliados durante 8 horas, sin concentración.", "+5 max HP to three allies for 8 hours, no concentration.") },
  { id: "conjurar-descarga-de-proyectiles", from: 9, group: "prepared", why: L("Cono de proyectiles contra grupos.", "A cone of missiles against groups.") },
  { id: "flecha-de-relampago", from: 9, group: "prepared", why: L("Una flecha que estalla en relámpagos.", "An arrow that bursts into lightning.") },
  { id: "proteccion-contra-energia", from: 11, group: "prepared", why: L("Resistencia a un tipo de energía para un aliado.", "Resistance to one energy type for an ally.") },
  { id: "libertad-de-movimiento", from: 13, group: "prepared", why: L("Nadie te inmoviliza ni te apresa.", "Nobody can restrain or grapple you.") },
  { id: "localizar-criatura", from: 15, group: "prepared", why: L("Encuentra a tu presa.", "Find your prey.") },
  { id: "carcaj-veloz", from: 17, group: "prepared", why: L("Dos disparos más con acción adicional cada turno.", "Two more shots as a bonus action every turn.") },
  { id: "conjurar-lluvia-de-flechas", from: 17, group: "prepared", why: L("Lluvia de flechas en área.", "Area rain of arrows.") },
  { id: "golpe-de-viento-acerado", from: 19, group: "prepared", why: L("Golpeas a cinco enemigos y te teletransportas.", "Strike five enemies and teleport.") },
];

const GEAR: Gear[] = [
  { id: "armor", from: 1, to: 8, name: L("Coraza o cota de escamas, y escudo", "Breastplate or scale mail, and shield") },
  { id: "half-plate", from: 8, name: L("Media armadura (750 po) y escudo", "Half plate (750 GP) and shield") },
  { id: "bow", from: 1, name: L("Arco largo y 20 flechas", "Longbow and 20 arrows") },
  { id: "melee", from: 1, name: L("Espada corta, cimitarra, lanza y espada larga", "Shortsword, scimitar, spear and longsword") },
  { id: "haunted", from: 1, name: L("Juego, palanca, agua bendita, espejo, 2 frascos de aceite, silbato, yesquero, antorchas y cantimplora", "Gaming set, crowbar, holy water, mirror, 2 flasks of oil, whistle, tinderbox, torches and waterskin") },
];

function getAttacks(s: Stats): Attack[] {
  const bow = signed(s.bowHit);
  const finesse = signed(s.meleeHit);
  const str = signed(s.pb + s.mods.str);
  const mark = L(` +${s.markDie} con Marca del cazador`, ` +${s.markDie} with Hunter's Mark`);
  return [
    {
      name: L("Arco largo", "Longbow"),
      hit: L(bow, bow),
      damage: L(`1d8 + ${s.mods.dex} perforante`, `1d8 + ${s.mods.dex} piercing`),
      notes: L(
        `${s.attacks} ataque(s). Alcance 45/180 m. Ralentizar.${mark.es}${s.level >= 3 ? ", +1d8 Azote de colosos 1/turno" : ""}`,
        `${s.attacks} attack(s). Range 150/600 ft. Slow.${mark.en}${s.level >= 3 ? ", +1d8 Colossus Slayer 1/turn" : ""}`,
      ),
    },
    ...(s.level >= 4
      ? [
          {
            name: L("Ballesta de mano (Experto en ballestas)", "Hand crossbow (Crossbow Expert)"),
            hit: L(bow, bow),
            damage: L(`1d6 + ${s.mods.dex} perforante`, `1d6 + ${s.mods.dex} piercing`),
            notes: L(
              "Alcance 9/36 m. Sin recarga y sin desventaja con un enemigo al lado: úsala cuando te rodeen (75 po)",
              "Range 30/120 ft. No Loading and no disadvantage with an enemy next to you: use it when surrounded (75 GP)",
            ),
          },
        ]
      : []),
    {
      name: L("Espada corta", "Shortsword"),
      hit: L(finesse, finesse),
      damage: L(`1d6 + ${s.mods.dex} perforante`, `1d6 + ${s.mods.dex} piercing`),
      notes: L("Sutil, ligera. Molestar", "Finesse, light. Vex"),
    },
    {
      name: L("Cimitarra", "Scimitar"),
      hit: L(finesse, finesse),
      damage: L(`1d6 + ${s.mods.dex} cortante`, `1d6 + ${s.mods.dex} slashing`),
      notes: L("Sutil, ligera. Con la espada corta: ataque extra con acción adicional", "Finesse, light. With the shortsword: extra bonus-action attack"),
    },
    {
      name: L("Lanza", "Spear"),
      hit: L(str, str),
      damage: L(`1d6 + ${s.mods.str} perforante (1d8 a dos manos)`, `1d6 + ${s.mods.str} piercing (1d8 two-handed)`),
      notes: L("Usa Fuerza. Arrojadiza 6/18 m", "Uses Strength. Thrown 20/60 ft."),
    },
    {
      name: L("Espada larga", "Longsword"),
      hit: L(str, str),
      damage: L(`1d8 + ${s.mods.str} cortante (1d10 a dos manos)`, `1d8 + ${s.mods.str} slashing (1d10 two-handed)`),
      notes: L("Usa Fuerza: peor que la espada corta", "Uses Strength: worse than the shortsword"),
    },
  ];
}

const LEVEL_TIPS: Loc[] = [
  L("Marca del cazador (gratis) y flechas desde lejos. Alerta: casi siempre actúas primero.", "Hunter's Mark (free) and arrows from range. Alert: you almost always act first."),
  L("Tiro con arco (+2) y pericia en Percepción.", "Archery (+2) and Expertise in Perception."),
  L("Cazador: Azote de colosos, +1d8 a enemigos heridos.", "Hunter: Colossus Slayer, +1d8 against hurt enemies."),
  L("Experto en ballestas: Destreza 16 y, con una ballesta de mano, disparas aunque tengas un enemigo al lado.", "Crossbow Expert: Dexterity 16 and, with a hand crossbow, you shoot even with an enemy next to you."),
  L("Ataque adicional: dos flechas por turno. Espacios de nivel 2.", "Extra Attack: two arrows a turn. Level 2 slots."),
  L("Errante: 12 m de velocidad y trepas y nadas.", "Roving: 40 ft. speed and you climb and swim."),
  L("Defensa contra ataques múltiples.", "Multiattack Defense."),
  L("Destreza 18 y media armadura: CA 17.", "Dexterity 18 and half plate: AC 17."),
  L("Espacios de nivel 3 y pericia en Supervivencia y Acrobacias.", "Level 3 slots and Expertise in Survival and Acrobatics."),
  L("Infatigable: PG temporales y menos cansancio.", "Tireless: temporary HP and less exhaustion."),
  L("El cazador experto y la presa: la marca daña a dos enemigos.", "Superior Hunter's Prey: the mark damages two enemies."),
  L("Destreza 20: +1 al ataque y al daño.", "Dexterity 20: +1 to hit and damage."),
  L("Cazador persistente: el daño no rompe tu marca.", "Relentless Hunter: damage can't break your mark."),
  L("Velo de la naturaleza: invisible con acción adicional.", "Nature's Veil: invisible as a bonus action."),
  L("Defensa de cazador experto: resistencia como reacción.", "Superior Hunter's Defense: resistance as a reaction."),
  L("Sabiduría 18: CD de conjuros y Percepción +1.", "Wisdom 18: spell DC and Perception +1."),
  L("Cazador preciso: ventaja contra tu presa. Carcaj veloz.", "Precise Hunter: advantage against your prey. Swift Quiver."),
  L("Sentidos salvajes: visión ciega 9 m.", "Feral Senses: 30-ft. blindsight."),
  L("Don de la pericia en combate: un fallo por turno se vuelve acierto.", "Boon of Combat Prowess: one miss a turn becomes a hit."),
  L("Azote de enemigos: Marca del cazador a 1d10.", "Foe Slayer: Hunter's Mark at 1d10."),
];

export const hunterRangerBuild = asBuild<Stats>({
  id: "hunter-ranger",
  guideHref: "/hunter-ranger",
  title: L("Hoja interactiva: Thoñoron", "Interactive sheet: Thoñoron"),
  subtitle: L("Humano · Explorador cazador · Arquero · Atormentado", "Human · Hunter ranger · Archer · Haunted One"),
  hitDie: 10,
  saveProficiencies: ["str", "dex"] as Ability[],
  skillProficiencies: ["arcana", "survival", "perception", "athletics", "animal", "acrobatics"],
  skillExpertise: [
    { key: "perception", from: 2 },
    { key: "survival", from: 9 },
    { key: "acrobatics", from: 9 },
  ],
  getStats,
  resources: (s) => [
    { label: L("Marca del cazador", "Hunter's Mark"), value: String(s.markUses), sub: L("gratis/día", "free/day") },
    { label: L("Inspiración heroica", "Heroic Inspiration"), value: "1", sub: L("por descanso largo", "per long rest") },
    {
      label: L("Velo de la naturaleza", "Nature's Veil"),
      value: s.veilUses ? String(s.veilUses) : "—",
      sub: s.veilUses ? L("usos", "uses") : undefined,
    },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Explorador", "Ranger") },
    { key: "subclass", label: L("Cazador", "Hunter") },
    { key: "species", label: L("Especie: Humano", "Species: Human") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  options: { title: L("Maestría con armas", "Weapon Mastery"), items: MASTERIES },
  spellGroups: [
    { key: "favored", label: L("Enemigo predilecto (siempre preparado)", "Favored Enemy (always prepared)") },
    { key: "prepared", label: L("Conjuros preparados", "Prepared spells") },
  ],
  spellPicks: SPELL_PICKS,
  gear: GEAR,
  getAttacks,
  damage: (s) => ({
    items: [{ label: L("Arco largo + Marca del cazador", "Longbow + Hunter's Mark"), value: s.avgBow }],
    note: L(
      `Media por turno si aciertan todas: ${s.attacks} flecha(s) de 1d8 + ${s.mods.dex} con ${s.markDie} de Marca del cazador${s.level >= 3 ? ", más 1d8 de Azote de colosos una vez" : ""}${s.level >= 11 ? " y la marca contra un segundo enemigo" : ""}`,
      `Per-turn average if every arrow hits: ${s.attacks} arrow(s) of 1d8 + ${s.mods.dex} with Hunter's Mark's ${s.markDie}${s.level >= 3 ? ", plus Colossus Slayer's 1d8 once" : ""}${s.level >= 11 ? " and the mark against a second enemy" : ""}`,
    ),
  }),
  tips: LEVEL_TIPS,
});
