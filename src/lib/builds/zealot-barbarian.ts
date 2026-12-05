// Level-by-level data for Dave: Goliath (Stone Giant ancestry) barbarian of the
// Path of the Zealot, Farmer background. Levels 1–5 follow the character the
// player already built; 6–20 are the guide's recommendations.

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
} from "./common";

export type Stats = BaseStats & {
  rages: number;
  rageDamage: number;
  masteries: number;
  attacksPerAction: number;
  divineFuryBonus: number;
  warriorDice: number;
  stoneUses: number;
  gwm: boolean;
  brutalDice: number;
};

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: level >= 20 ? 25 : level >= 19 ? 21 : level >= 12 ? 20 : level >= 8 ? 19 : level >= 4 ? 18 : 16,
    dex: 13,
    con: level >= 20 ? 24 : level >= 16 ? 20 : level >= 12 ? 18 : 17,
    int: 8,
    wis: 11,
    cha: 11,
  };
  const mods = modsOf(scores);
  // d12 hit die: 12 at level 1, then the average (7) per level; Tough adds 2 per level.
  const hp = 12 + (level - 1) * 7 + level * mods.con + 2 * level;
  const ac = 10 + mods.dex + mods.con;

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote: L(
      `Defensa sin armadura: 10 + DES (${signed(mods.dex)}) + CON (${signed(mods.con)}). Sin escudo, porque el hacha es a dos manos`,
      `Unarmored Defense: 10 + DEX (${signed(mods.dex)}) + CON (${signed(mods.con)}). No shield, since the greataxe is two-handed`,
    ),
    initiative: mods.dex,
    speed: level >= 5 ? L("13,5 m", "45 ft.") : L("10,5 m", "35 ft."),
    passivePerception: 10 + mods.wis + pb,
    spellDc: 0,
    spellAttack: 0,
    slots: [],
    rages: level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2,
    rageDamage: level >= 16 ? 4 : level >= 9 ? 3 : 2,
    masteries: level >= 10 ? 4 : level >= 4 ? 3 : 2,
    attacksPerAction: level >= 5 ? 2 : 1,
    divineFuryBonus: level >= 3 ? Math.floor(level / 2) : 0,
    warriorDice: level >= 17 ? 7 : level >= 12 ? 6 : level >= 6 ? 5 : level >= 3 ? 4 : 0,
    stoneUses: pb,
    gwm: level >= 8,
    brutalDice: level >= 17 ? 2 : level >= 9 ? 1 : 0,
  };
}

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "rage",
    from: 1,
    source: "class",
    name: L("Furia", "Rage"),
    desc: (s) =>
      L(
        `Acción adicional, sin armadura pesada. ${s.rages} usos; recuperas 1 con descanso corto y todos con largo. Mientras dura: resistencia al daño contundente, cortante y perforante; +${s.rageDamage} al daño de ataques con Fuerza; ventaja en pruebas y salvaciones de Fuerza; no puedes lanzar conjuros ni concentrarte. Dura hasta el final de tu siguiente turno y se prolonga si atacas, obligas a una salvación o gastas una acción adicional en mantenerla (máximo 10 minutos).`,
        `Bonus action, no heavy armor. ${s.rages} uses; regain 1 on a short rest and all on a long rest. While it lasts: resistance to bludgeoning, piercing and slashing damage; +${s.rageDamage} damage on Strength attacks; advantage on Strength checks and saves; no spellcasting or concentration. Lasts until the end of your next turn and is extended if you attack, force a save or spend a bonus action to keep it (10 minutes max).`,
      ),
  },
  {
    id: "unarmored",
    from: 1,
    source: "class",
    name: L("Defensa sin armadura", "Unarmored Defense"),
    desc: (s) => L(`CA = 10 + DES + CON = ${s.ac}. Funciona aunque lleves escudo.`, `AC = 10 + DEX + CON = ${s.ac}. Works even with a shield.`),
  },
  {
    id: "weapon-mastery",
    from: 1,
    source: "class",
    name: L("Maestría con armas", "Weapon Mastery"),
    desc: (s) =>
      L(
        `Usas la propiedad de maestría de ${s.masteries} tipos de arma (ver la sección de maestrías). Puedes cambiar una tras cada descanso largo.`,
        `You use the mastery property of ${s.masteries} weapon types (see the masteries section). You can swap one after each long rest.`,
      ),
  },
  {
    id: "reckless",
    from: 2,
    source: "class",
    name: L("Ataque temerario", "Reckless Attack"),
    desc: () =>
      L(
        "Al hacer tu primer ataque del turno, decides atacar temerariamente: ventaja en tus ataques con Fuerza hasta tu siguiente turno, pero los ataques contra ti también tienen ventaja.",
        "When you make your first attack of the turn, you can attack recklessly: advantage on your Strength attacks until your next turn, but attacks against you also have advantage.",
      ),
  },
  {
    id: "danger-sense",
    from: 2,
    source: "class",
    name: L("Sentir el peligro", "Danger Sense"),
    desc: () =>
      L(
        "Ventaja en las tiradas de salvación de Destreza (no en las pruebas de Destreza), salvo que estés incapacitado.",
        "Advantage on Dexterity saving throws (not Dexterity checks), unless you are Incapacitated.",
      ),
  },
  {
    id: "primal-knowledge",
    from: 3,
    source: "class",
    name: L("Conocimiento primigenio", "Primal Knowledge"),
    desc: (s) =>
      L(
        `Una habilidad más de la lista de bárbaro (Percepción). Enfurecido, puedes hacer pruebas de Acrobacias, Intimidación, Percepción, Sigilo o Supervivencia con Fuerza (${signed(s.mods.str)}) y con la ventaja de la furia.`,
        `One more skill from the barbarian list (Perception). While raging, you can make Acrobatics, Intimidation, Perception, Stealth or Survival checks with Strength (${signed(s.mods.str)}), with rage's advantage.`,
      ),
  },
  {
    id: "extra-attack",
    from: 5,
    source: "class",
    name: L("Ataque adicional", "Extra Attack"),
    desc: () => L("Atacas dos veces con la acción de atacar.", "You attack twice when you take the Attack action."),
  },
  {
    id: "fast-movement",
    from: 5,
    source: "class",
    name: L("Movimiento rápido", "Fast Movement"),
    desc: () => L("+3 m de velocidad sin armadura pesada: 10,5 → 13,5 m.", "+10 ft. speed without heavy armor: 35 → 45 ft."),
  },
  {
    id: "feral-instinct",
    from: 7,
    source: "class",
    name: L("Instinto salvaje", "Feral Instinct"),
    desc: () => L("Ventaja en las tiradas de iniciativa.", "Advantage on initiative rolls."),
  },
  {
    id: "instinctive-pounce",
    from: 7,
    source: "class",
    name: L("Salto instintivo", "Instinctive Pounce"),
    desc: () =>
      L(
        "Al enfurecerte con tu acción adicional, también te mueves hasta la mitad de tu velocidad.",
        "When you enter a rage with your bonus action, you also move up to half your speed.",
      ),
  },
  {
    id: "brutal-strike",
    from: 9,
    source: "class",
    name: L("Golpe brutal", "Brutal Strike"),
    desc: (s) =>
      L(
        `Con Ataque temerario, renuncia a la ventaja en un ataque: si acierta, +${s.brutalDice}d10 de daño y un efecto: Golpe enérgico (empujas 4,5 m y te acercas sin ataques de oportunidad) o Golpe ralentizador (−4,5 m de velocidad).${s.level >= 13 ? " Nivel 13: también Golpe abrumador (desventaja en su siguiente salvación y sin ataques de oportunidad) o Golpe desgarrador (+5 al siguiente ataque de un aliado)." : ""}${s.level >= 17 ? " Nivel 17: dos efectos a la vez." : ""}`,
        `With Reckless Attack, give up advantage on one attack: on a hit, +${s.brutalDice}d10 damage and an effect: Forceful Blow (push 15 ft. and follow without opportunity attacks) or Hamstring Blow (−15 ft. speed).${s.level >= 13 ? " Level 13: also Staggering Blow (disadvantage on its next save, no opportunity attacks) or Sundering Blow (+5 to an ally's next attack)." : ""}${s.level >= 17 ? " Level 17: two effects at once." : ""}`,
      ),
  },
  {
    id: "relentless",
    from: 11,
    source: "class",
    name: L("Furia implacable", "Relentless Rage"),
    desc: (s) =>
      L(
        `Si caes a 0 PG enfurecido, salvación de Constitución CD 10 (+5 cada vez): si la superas, te quedas con ${2 * s.level} PG.`,
        `If you drop to 0 HP while raging, make a DC 10 Constitution save (+5 each time): on a success you stay at ${2 * s.level} HP.`,
      ),
  },
  {
    id: "persistent",
    from: 15,
    source: "class",
    name: L("Furia persistente", "Persistent Rage"),
    desc: () =>
      L(
        "Al tirar iniciativa puedes recuperar todas las furias (1 vez por descanso largo), y la furia dura 10 minutos sin tener que mantenerla.",
        "When you roll initiative you can regain all rages (once per long rest), and rage lasts 10 minutes without upkeep.",
      ),
  },
  {
    id: "indomitable",
    from: 18,
    source: "class",
    name: L("Poderío indómito", "Indomitable Might"),
    desc: (s) =>
      L(
        `Si sacas menos que tu Fuerza (${s.scores.str}) en una prueba o salvación de Fuerza, usas tu puntuación.`,
        `If you roll less than your Strength (${s.scores.str}) on a Strength check or save, use the score instead.`,
      ),
  },
  {
    id: "primal-champion",
    from: 20,
    source: "class",
    name: L("Campeón primordial", "Primal Champion"),
    desc: () => L("+4 Fuerza y +4 Constitución (máximo 25).", "+4 Strength and +4 Constitution (max 25)."),
  },
  // Subclass
  {
    id: "divine-fury",
    from: 3,
    source: "subclass",
    name: L("Furia divina", "Divine Fury"),
    desc: (s) =>
      L(
        `Enfurecido, la primera criatura que golpeas en cada turno sufre 1d6 + ${s.divineFuryBonus} de daño radiante o necrótico (eliges cada vez).`,
        `While raging, the first creature you hit each turn takes 1d6 + ${s.divineFuryBonus} radiant or necrotic damage (your choice each time).`,
      ),
  },
  {
    id: "warrior-gods",
    from: 3,
    source: "subclass",
    name: L("Guerrero de los dioses", "Warrior of the Gods"),
    desc: (s) =>
      L(
        `Reserva de ${s.warriorDice}d12. Acción adicional: gasta los dados que quieras y te curas el total. Se recupera con descanso largo.`,
        `A pool of ${s.warriorDice}d12. Bonus action: spend any number of them and heal the total. Recharges on a long rest.`,
      ),
  },
  {
    id: "fanatical-focus",
    from: 6,
    source: "subclass",
    name: L("Foco fanático", "Fanatical Focus"),
    desc: (s) =>
      L(
        `Una vez por furia, si fallas una salvación, la repites con +${s.rageDamage}.`,
        `Once per rage, if you fail a saving throw, reroll it with a +${s.rageDamage} bonus.`,
      ),
  },
  {
    id: "zealous-presence",
    from: 10,
    source: "subclass",
    name: L("Presencia ferviente", "Zealous Presence"),
    desc: () =>
      L(
        "Acción adicional: hasta 10 aliados a 18 m tienen ventaja en ataques y salvaciones hasta tu siguiente turno. 1 vez por descanso largo, o gastando una furia.",
        "Bonus action: up to 10 allies within 60 ft. have advantage on attacks and saves until your next turn. Once per long rest, or by spending a rage.",
      ),
  },
  {
    id: "rage-of-gods",
    from: 14,
    source: "subclass",
    name: L("Furia de los dioses", "Rage of the Gods"),
    desc: (s) =>
      L(
        `Al enfurecerte, 1 minuto como guerrero divino: vuelas a tu velocidad, resistencia a necrótico, psíquico y radiante, y como reacción gastas una furia para que un aliado a 9 m que cae a 0 PG se quede con ${s.level} PG. 1 vez por descanso largo.`,
        `When you rage, become a divine warrior for 1 minute: fly at your speed, resistance to necrotic, psychic and radiant, and as a reaction spend a rage so an ally within 30 ft. who drops to 0 HP stays at ${s.level} HP. Once per long rest.`,
      ),
  },
  // Species
  {
    id: "stone-endurance",
    from: 1,
    source: "species",
    name: L("Linaje gigante: Resistencia de la piedra", "Giant Ancestry: Stone's Endurance"),
    desc: (s) =>
      L(
        `Reacción al recibir daño: lo reduces en 1d12 + ${s.mods.con}. ${s.stoneUses} usos por descanso largo.`,
        `Reaction when you take damage: reduce it by 1d12 + ${s.mods.con}. ${s.stoneUses} uses per long rest.`,
      ),
  },
  {
    id: "large-form",
    from: 5,
    source: "species",
    name: L("Forma grande", "Large Form"),
    desc: () =>
      L(
        "Acción adicional, 10 minutos, 1 vez por descanso largo: te vuelves Grande, tienes ventaja en las pruebas de Fuerza y +3 m de velocidad.",
        "Bonus action, 10 minutes, once per long rest: you become Large, have advantage on Strength checks and +10 ft. speed.",
      ),
  },
  {
    id: "powerful-build",
    from: 1,
    source: "species",
    name: L("Constitución poderosa", "Powerful Build"),
    desc: () =>
      L(
        "Ventaja para librarte de un agarre, y cargas como si fueras una categoría de tamaño mayor.",
        "Advantage to escape a grapple, and you carry as if one size larger.",
      ),
  },
  // Background
  {
    id: "farmer",
    from: 1,
    source: "background",
    name: L("Trasfondo: Campesino", "Background: Farmer"),
    desc: () =>
      L(
        "Competencia en Naturaleza y Trato con animales, y con herramientas de carpintero. Dote de origen: Duro.",
        "Proficiency in Nature and Animal Handling, and with carpenter's tools. Origin feat: Tough.",
      ),
  },
  // Feats
  {
    id: "tough",
    from: 1,
    source: "feat",
    name: L("Duro", "Tough"),
    desc: (s) =>
      L(
        `+2 PG máximos por nivel de personaje (+${2 * s.level} ahora), ya incluidos en tus PG.`,
        `+2 max HP per character level (+${2 * s.level} now), already included in your HP.`,
      ),
  },
  {
    id: "asi-4",
    from: 4,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Fuerza (16 → 18), ya la tienes.", "+2 Strength (16 → 18), you already have it."),
  },
  {
    id: "gwm",
    from: 8,
    source: "feat",
    name: L("Maestro en armas pesadas", "Great Weapon Master"),
    desc: (s) =>
      L(
        `+1 Fuerza (18 → 19). Con un arma pesada en la acción de atacar, +${s.pb} al daño. Tras un crítico o al dejar a alguien a 0 PG, ataque extra como acción adicional.`,
        `+1 Strength (18 → 19). With a heavy weapon on the Attack action, +${s.pb} damage. After a crit or dropping a creature to 0 HP, an extra attack as a bonus action.`,
      ),
  },
  {
    id: "asi-12",
    from: 12,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+1 Fuerza (19 → 20) y +1 Constitución (17 → 18).", "+1 Strength (19 → 20) and +1 Constitution (17 → 18)."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Constitución (18 → 20): más CA y más PG.", "+2 Constitution (18 → 20): more AC and HP."),
  },
  {
    id: "boon-offense",
    from: 19,
    source: "feat",
    name: L("Don del ataque imparable", "Boon of Irresistible Offense"),
    desc: () =>
      L(
        "+1 Fuerza (20 → 21). Tu daño contundente, cortante y perforante ignora la resistencia, y con un 20 natural haces daño extra igual a tu Fuerza.",
        "+1 Strength (20 → 21). Your bludgeoning, piercing and slashing damage ignores resistance, and a natural 20 deals extra damage equal to your Strength.",
      ),
  },
];

const MASTERIES: Option<Stats>[] = [
  {
    id: "cleave",
    from: 1,
    name: L("Hacha a dos manos: Hender", "Greataxe: Cleave"),
    desc: () =>
      L(
        "Si aciertas, haz otro ataque contra una criatura a 1,5 m de la primera y a tu alcance. Este segundo golpe no suma tu modificador de Fuerza al daño (sí la furia). 1 vez por turno.",
        "On a hit, make another attack against a creature within 5 ft. of the first and within your reach. That second hit doesn't add your Strength modifier to damage (rage still applies). Once per turn.",
      ),
  },
  {
    id: "vex",
    from: 1,
    name: L("Hacha de mano: Molestar", "Handaxe: Vex"),
    desc: () =>
      L(
        "Si aciertas, tienes ventaja en tu siguiente ataque contra esa criatura antes del final de tu siguiente turno. Útil al lanzarlas contra quien huye o vuela.",
        "On a hit, you have advantage on your next attack against that creature before the end of your next turn. Useful when throwing them at fliers or runners.",
      ),
  },
  {
    id: "sap",
    from: 4,
    to: 10,
    name: L("Maza: Debilitar", "Mace: Sap"),
    desc: () =>
      L(
        "Si aciertas, el objetivo tiene desventaja en su siguiente ataque. La tienes, pero casi nunca usarás la maza: puedes cambiarla por Derribar (maza a dos manos) tras un descanso largo.",
        "On a hit, the target has disadvantage on its next attack. You have it, but you'll rarely use the mace: swap it for Topple (maul) after a long rest.",
      ),
  },
  {
    id: "topple",
    from: 10,
    name: L("Maza a dos manos: Derribar", "Maul: Topple"),
    desc: (s) =>
      L(
        `Si aciertas, el objetivo hace una salvación de Constitución CD ${8 + s.pb + s.mods.str} o queda derribado: tus ataques y los de tus aliados cuerpo a cuerpo tendrán ventaja.`,
        `On a hit, the target makes a DC ${8 + s.pb + s.mods.str} Constitution save or is knocked Prone: you and your melee allies get advantage.`,
      ),
  },
  {
    id: "slow",
    from: 10,
    name: L("Jabalina: Ralentizar", "Javelin: Slow"),
    desc: () =>
      L(
        "Si aciertas y haces daño, la velocidad del objetivo baja 3 m. Alternativa a distancia de las hachas de mano.",
        "On a damaging hit, the target's speed drops by 10 ft. A ranged alternative to the handaxes.",
      ),
  },
];

const GEAR: Gear[] = [
  { id: "greataxe", from: 1, name: L("Hacha a dos manos", "Greataxe") },
  { id: "handaxes", from: 1, name: L("4 hachas de mano (para lanzar)", "4 handaxes (for throwing)") },
  { id: "mace", from: 4, to: 10, name: L("Maza", "Mace") },
  { id: "maul", from: 10, name: L("Maza a dos manos (10 po)", "Maul (10 GP)") },
  { id: "javelins", from: 10, name: L("Jabalinas (5 sp cada una)", "Javelins (5 SP each)") },
  {
    id: "farmer",
    from: 1,
    name: L(
      "Herramientas de carpintero, útiles de sanador, olla de hierro, pala, ropas de viaje",
      "Carpenter's tools, healer's kit, iron pot, shovel, traveler's clothes",
    ),
  },
  { id: "pack", from: 1, name: L("Paquete de explorador, raciones y cantimplora", "Explorer's pack, rations and waterskin") },
  { id: "potions", from: 5, name: L("Pociones de curación (50 po cada una)", "Potions of healing (50 GP each)") },
];

function getAttacks(s: Stats): Attack[] {
  const hit = signed(s.pb + s.mods.str);
  const str = s.mods.str;
  const gwm = s.gwm ? ` + ${s.pb}` : "";
  const rage = `+${s.rageDamage}`;
  const list: Attack[] = [
    {
      name: L("Hacha a dos manos", "Greataxe"),
      hit: L(hit, hit),
      damage: L(`1d12 + ${str}${gwm} cortante (${rage} enfurecido)`, `1d12 + ${str}${gwm} slashing (${rage} raging)`),
      notes: L(
        `Pesada, a dos manos. Hender. ${s.attacksPerAction} ataque${s.attacksPerAction > 1 ? "s" : ""} por acción`,
        `Heavy, two-handed. Cleave. ${s.attacksPerAction} attack${s.attacksPerAction > 1 ? "s" : ""} per action`,
      ),
    },
    {
      name: L("Hacha de mano", "Handaxe"),
      hit: L(hit, hit),
      damage: L(`1d6 + ${str} cortante (${rage} enfurecido)`, `1d6 + ${str} slashing (${rage} raging)`),
      notes: L("Arrojadiza 6/18 m, ligera. Molestar", "Thrown 20/60 ft., light. Vex"),
    },
  ];
  if (s.level >= 4 && s.level < 10) {
    list.push({
      name: L("Maza", "Mace"),
      hit: L(hit, hit),
      damage: L(`1d6 + ${str} contundente (${rage} enfurecido)`, `1d6 + ${str} bludgeoning (${rage} raging)`),
      notes: L("Debilitar", "Sap"),
    });
  }
  if (s.level >= 10) {
    list.push({
      name: L("Maza a dos manos", "Maul"),
      hit: L(hit, hit),
      damage: L(`2d6 + ${str}${gwm} contundente (${rage} enfurecido)`, `2d6 + ${str}${gwm} bludgeoning (${rage} raging)`),
      notes: L("Pesada, a dos manos. Derribar", "Heavy, two-handed. Topple"),
    });
  }
  if (s.level >= 3) {
    list.push({
      name: L("Furia divina", "Divine Fury"),
      hit: L("—", "—"),
      damage: L(`1d6 + ${s.divineFuryBonus} radiante o necrótico`, `1d6 + ${s.divineFuryBonus} radiant or necrotic`),
      notes: L("Primer golpe de cada turno, solo enfurecido", "First hit each turn, only while raging"),
    });
  }
  if (s.brutalDice) {
    list.push({
      name: L("Golpe brutal", "Brutal Strike"),
      hit: L("Sin ventaja", "No advantage"),
      damage: L(`+${s.brutalDice}d10 y un efecto`, `+${s.brutalDice}d10 and an effect`),
      notes: L("Requiere Ataque temerario", "Requires Reckless Attack"),
    });
  }
  return list;
}

const LEVEL_TIPS: Loc[] = [
  L("Enfurécete (acción adicional) antes de entrar en contacto y ataca con el hacha a dos manos. Hender te deja golpear a un segundo enemigo.", "Rage (bonus action) before closing in and attack with the greataxe. Cleave lets you hit a second enemy."),
  L("Ataque temerario: ventaja en tus ataques. Úsalo casi siempre enfurecido: la resistencia compensa los golpes que recibes.", "Reckless Attack: advantage on your attacks. Use it almost always while raging: resistance offsets the hits you take."),
  L("Furia divina añade daño radiante al primer golpe de cada turno. Guerrero de los dioses te cura con acción adicional cuando bajes de la mitad.", "Divine Fury adds radiant damage to your first hit each turn. Warrior of the Gods heals you with a bonus action when you drop below half."),
  L("Fuerza 18: +7 para golpear.", "Strength 18: +7 to hit."),
  L("Dos ataques por acción y 13,5 m de velocidad. Forma grande para las peleas importantes.", "Two attacks per action and 45 ft. speed. Large Form for the big fights."),
  L("Cuarta furia y Foco fanático: repite una salvación fallada una vez por furia.", "Fourth rage and Fanatical Focus: reroll a failed save once per rage."),
  L("Ventaja en iniciativa, y al enfurecerte te mueves media velocidad gratis.", "Advantage on initiative, and raging moves you half your speed for free."),
  L(`Maestro en armas pesadas: +PB al daño en cada golpe con el hacha.`, `Great Weapon Master: +PB damage on every greataxe hit.`),
  L("Golpe brutal: renuncia a la ventaja en un ataque para +1d10 y empujar o frenar.", "Brutal Strike: give up advantage on one attack for +1d10 and a push or slow."),
  L("Presencia ferviente: ventaja para todo el grupo durante un asalto. Úsala en el primer turno contra el jefe.", "Zealous Presence: advantage for the whole party for a round. Use it on the first turn against the boss."),
  L("Furia implacable: es muy difícil tumbarte mientras estás enfurecido.", "Relentless Rage: you are very hard to drop while raging."),
  L("Fuerza 20 y quinta furia.", "Strength 20 and a fifth rage."),
  L("Nuevos golpes brutales: Golpe desgarrador da +5 al siguiente ataque de un aliado.", "New Brutal Strikes: Sundering Blow gives +5 to an ally's next attack."),
  L("Furia de los dioses: vuelas y salvas a un aliado de caer.", "Rage of the Gods: you fly and save an ally from dropping."),
  L("Furia persistente: recupera todas las furias al tirar iniciativa.", "Persistent Rage: regain all rages when you roll initiative."),
  L("Constitución 20: CA 16 y +4 de daño por furia.", "Constitution 20: AC 16 and +4 rage damage."),
  L("Golpe brutal 2d10 con dos efectos a la vez.", "Brutal Strike 2d10 with two effects at once."),
  L("Poderío indómito: tus pruebas de Fuerza casi nunca fallan.", "Indomitable Might: your Strength checks almost never fail."),
  L("Don del ataque imparable: ignoras la resistencia a tus golpes.", "Boon of Irresistible Offense: you ignore resistance to your hits."),
  L("Campeón primordial: Fuerza 25 y Constitución 24.", "Primal Champion: Strength 25 and Constitution 24."),
];

export const zealotBarbarianBuild = asBuild<Stats>({
  id: "zealot-barbarian",
  guideHref: "/zealot-barbarian",
  title: L("Hoja interactiva: Dave", "Interactive sheet: Dave"),
  subtitle: L(
    "Goliat (gigante de piedra) · Bárbaro de la senda del fanático · Campesino",
    "Goliath (Stone Giant) · Path of the Zealot barbarian · Farmer",
  ),
  hitDie: 12,
  saveProficiencies: ["str", "con"] as Ability[],
  skillProficiencies: ["athletics", "intimidation", "perception", "animal", "nature"],
  getStats,
  resources: (s) => [
    { label: L("Furias", "Rages"), value: String(s.rages), sub: L(`+${s.rageDamage} daño`, `+${s.rageDamage} damage`) },
    {
      label: L("Guerrero de los dioses", "Warrior of the Gods"),
      value: s.warriorDice ? `${s.warriorDice}d12` : "—",
      sub: s.warriorDice ? L("curación", "healing") : undefined,
    },
    { label: L("Resistencia de la piedra", "Stone's Endurance"), value: String(s.stoneUses), sub: L(`1d12 + ${s.mods.con}`, `1d12 + ${s.mods.con}`) },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Bárbaro", "Barbarian") },
    { key: "subclass", label: L("Senda del fanático", "Path of the Zealot") },
    { key: "species", label: L("Especie: Goliat", "Species: Goliath") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  options: { title: L("Maestrías con armas", "Weapon masteries"), items: MASTERIES },
  spellGroups: [],
  spellPicks: [],
  gear: GEAR,
  getAttacks,
  damage: (s) => {
    const hit = 6.5 + s.mods.str + s.rageDamage + (s.gwm ? s.pb : 0);
    const fury = s.level >= 3 ? 3.5 + s.divineFuryBonus : 0;
    const brutal = s.brutalDice * 5.5;
    return {
      items: [
        { label: L("Golpe con furia", "Raging hit"), value: Math.round(hit) },
        { label: L("Furia divina", "Divine Fury"), value: fury ? Math.round(fury) : null },
        { label: L("Turno completo", "Full turn"), value: Math.round(hit * s.attacksPerAction + fury + brutal) },
      ],
      note: L(
        `Medias con el hacha a dos manos, enfurecido y si todos los ataques aciertan: ${s.attacksPerAction} golpe${s.attacksPerAction > 1 ? "s" : ""}${fury ? " + Furia divina" : ""}${brutal ? ` + Golpe brutal (${s.brutalDice}d10)` : ""}. Sin contar Hender`,
        `Averages with the greataxe, raging, if every attack hits: ${s.attacksPerAction} hit${s.attacksPerAction > 1 ? "s" : ""}${fury ? " + Divine Fury" : ""}${brutal ? ` + Brutal Strike (${s.brutalDice}d10)` : ""}. Cleave not counted`,
      ),
    };
  },
  tips: LEVEL_TIPS,
});
