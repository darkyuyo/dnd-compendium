// Level-by-level data for Kwalu: Tortle monk, Warrior of the Open Hand, Sailor
// background. Made for a new level 5 character; 1–4 show how he got there and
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
} from "./common";

export type Stats = BaseStats & {
  martialDie: number;
  focus: number;
  focusDc: number;
  attacksPerAction: number;
  flurryHits: number;
  wholenessUses: number;
  unarmoredAc: number;
  shellAc: number;
};

/** Tortle Natural Armor: a flat AC 17 that ignores Dexterity. */
const NATURAL_AC = 17;

/** Average of a die when 1s are rerolled once (Tavern Brawler). */
const rerollAvg = (sides: number) => (sides + 1) / 2 / sides + (((sides * (sides + 1)) / 2 - 1) / sides);

const SPEEDS: { from: number; es: string; en: string }[] = [
  { from: 18, es: "18 m", en: "60 ft." },
  { from: 14, es: "16,5 m", en: "55 ft." },
  { from: 10, es: "15 m", en: "50 ft." },
  { from: 6, es: "13,5 m", en: "45 ft." },
  { from: 2, es: "12 m", en: "40 ft." },
  { from: 1, es: "9 m", en: "30 ft." },
];

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: 12,
    dex: level >= 20 ? 25 : level >= 19 ? 21 : level >= 8 ? 20 : level >= 4 ? 18 : 17,
    con: 13,
    int: 10,
    wis: level >= 20 ? 24 : level >= 16 ? 20 : level >= 12 ? 18 : level >= 4 ? 16 : 15,
    cha: 8,
  };
  const mods = modsOf(scores);
  // d8 hit die: 8 at level 1, then the average (5) per level.
  const hp = 8 + (level - 1) * 5 + level * mods.con;
  const unarmoredAc = 10 + mods.dex + mods.wis;
  const ac = Math.max(NATURAL_AC, unarmoredAc);
  const speed = SPEEDS.find((sp) => level >= sp.from)!;

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote:
      unarmoredAc > NATURAL_AC
        ? L(
            `Defensa sin armadura: 10 + DES (${signed(mods.dex)}) + SAB (${signed(mods.wis)}) = ${unarmoredAc}, ya supera tu caparazón (17). Defensa con caparazón: ${ac + 4}`,
            `Unarmored Defense: 10 + DEX (${signed(mods.dex)}) + WIS (${signed(mods.wis)}) = ${unarmoredAc}, now better than your shell (17). Shell Defense: ${ac + 4}`,
          )
        : L(
            `Armadura natural de tortoga: 17 fija (Defensa sin armadura daría ${unarmoredAc}). Defensa con caparazón: 21`,
            `Tortle Natural Armor: a flat 17 (Unarmored Defense would give ${unarmoredAc}). Shell Defense: 21`,
          ),
    initiative: mods.dex,
    speed: L(speed.es, speed.en),
    passivePerception: 10 + mods.wis + pb,
    spellDc: 0,
    spellAttack: 0,
    slots: [],
    martialDie: level >= 17 ? 12 : level >= 11 ? 10 : level >= 5 ? 8 : 6,
    focus: level >= 2 ? level : 0,
    focusDc: 8 + mods.wis + pb,
    attacksPerAction: level >= 5 ? 2 : 1,
    flurryHits: level >= 10 ? 3 : 2,
    wholenessUses: level >= 6 ? Math.max(1, mods.wis) : 0,
    unarmoredAc,
    shellAc: ac + 4,
  };
}

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "martial-arts",
    from: 1,
    source: "class",
    name: L("Artes marciales", "Martial Arts"),
    desc: (s) =>
      L(
        `Sin armadura ni escudo, desarmado o con armas de monje: usas Destreza (${signed(s.mods.dex)}) para atacar y dañar, tiras 1d${s.martialDie} de daño en lugar del normal y puedes hacer un ataque sin armas como acción adicional. También usas Destreza para la CD de agarrar o empujar (CD ${8 + s.pb + s.mods.dex}).`,
        `With no armor or shield, unarmed or with monk weapons: you use Dexterity (${signed(s.mods.dex)}) to attack and for damage, roll 1d${s.martialDie} instead of the normal damage, and can make an unarmed strike as a bonus action. You also use Dexterity for the grapple or shove DC (DC ${8 + s.pb + s.mods.dex}).`,
      ),
  },
  {
    id: "unarmored",
    from: 1,
    source: "class",
    name: L("Defensa sin armadura", "Unarmored Defense"),
    desc: (s) =>
      L(
        `CA = 10 + DES + SAB = ${s.unarmoredAc}. No se suma a tu caparazón: usas la mejor de las dos (${s.ac}).`,
        `AC = 10 + DEX + WIS = ${s.unarmoredAc}. It doesn't stack with your shell: you use the better one (${s.ac}).`,
      ),
  },
  {
    id: "focus",
    from: 2,
    source: "class",
    name: L("Concentración de monje", "Monk's Focus"),
    desc: (s) =>
      L(
        `${s.focus} puntos de concentración; los recuperas todos con un descanso corto o largo. CD ${s.focusDc}. Ráfaga de golpes (1 punto): ${s.flurryHits} ataques sin armas como acción adicional. Defensa paciente: destrabarte como acción adicional gratis, o con 1 punto destrabarte y esquivar${s.level >= 10 ? ` y ganar 2d${s.martialDie} PG temporales` : ""}. Paso del viento: correr como acción adicional gratis, o con 1 punto destrabarte y correr y duplicar tu salto${s.level >= 10 ? ", llevándote a un aliado a 1,5 m" : ""}.`,
        `${s.focus} Focus Points; regain them all on a short or long rest. DC ${s.focusDc}. Flurry of Blows (1 point): ${s.flurryHits} unarmed strikes as a bonus action. Patient Defense: Disengage as a free bonus action, or for 1 point Disengage and Dodge${s.level >= 10 ? ` and gain 2d${s.martialDie} temporary HP` : ""}. Step of the Wind: Dash as a free bonus action, or for 1 point Disengage and Dash and double your jump${s.level >= 10 ? ", carrying an ally within 5 ft." : ""}.`,
      ),
  },
  {
    id: "unarmored-movement",
    from: 2,
    source: "class",
    name: L("Movimiento sin armadura", "Unarmored Movement"),
    desc: (s) => L(`Velocidad ${s.speed.es} sin armadura ni escudo.`, `Speed ${s.speed.en} with no armor or shield.`),
  },
  {
    id: "uncanny-metabolism",
    from: 2,
    source: "class",
    name: L("Metabolismo asombroso", "Uncanny Metabolism"),
    desc: (s) =>
      L(
        `Al tirar iniciativa, recuperas todos los puntos de concentración y te curas 1d${s.martialDie} + ${s.level}. 1 vez por descanso largo.`,
        `When you roll initiative, regain all Focus Points and heal 1d${s.martialDie} + ${s.level}. Once per long rest.`,
      ),
  },
  {
    id: "deflect",
    from: 3,
    source: "class",
    name: L("Desviar ataques", "Deflect Attacks"),
    desc: (s) =>
      L(
        `Reacción cuando te acierta un ataque${s.level >= 13 ? " (de cualquier tipo de daño)" : " contundente, cortante o perforante"}: reduces el daño en 1d10 + ${s.mods.dex + s.level}. Si lo dejas en 0, gasta 1 punto para devolverlo: salvación de Destreza CD ${s.focusDc} o 2d${s.martialDie} + ${s.mods.dex}.`,
        `Reaction when an attack hits you${s.level >= 13 ? " (any damage type)" : " with bludgeoning, piercing or slashing damage"}: reduce the damage by 1d10 + ${s.mods.dex + s.level}. If you reduce it to 0, spend 1 point to redirect it: DC ${s.focusDc} Dexterity save or 2d${s.martialDie} + ${s.mods.dex}.`,
      ),
  },
  {
    id: "slow-fall",
    from: 4,
    source: "class",
    name: L("Caída lenta", "Slow Fall"),
    desc: (s) =>
      L(`Reacción al caer: reduces el daño en ${5 * s.level}.`, `Reaction when you fall: reduce the damage by ${5 * s.level}.`),
  },
  {
    id: "extra-attack",
    from: 5,
    source: "class",
    name: L("Ataque adicional", "Extra Attack"),
    desc: () => L("Atacas dos veces con la acción de atacar.", "You attack twice when you take the Attack action."),
  },
  {
    id: "stunning-strike",
    from: 5,
    source: "class",
    name: L("Golpe aturdidor", "Stunning Strike"),
    desc: (s) =>
      L(
        `1 vez por turno, al acertar: gasta 1 punto. Salvación de Constitución CD ${s.focusDc}: si falla, aturdido hasta el principio de tu siguiente turno; si la supera, mitad de velocidad y el siguiente ataque contra él tiene ventaja.`,
        `Once per turn, on a hit: spend 1 point. DC ${s.focusDc} Constitution save: on a failure, Stunned until the start of your next turn; on a success, half speed and the next attack against it has advantage.`,
      ),
  },
  {
    id: "empowered",
    from: 6,
    source: "class",
    name: L("Golpes potenciados", "Empowered Strikes"),
    desc: () =>
      L(
        "Tus ataques sin armas pueden hacer daño de fuerza en lugar del normal: casi nadie lo resiste.",
        "Your unarmed strikes can deal force damage instead of their normal type: almost nothing resists it.",
      ),
  },
  {
    id: "evasion",
    from: 7,
    source: "class",
    name: L("Evasión", "Evasion"),
    desc: () =>
      L(
        "Si una salvación de Destreza te deja recibir la mitad, no recibes nada al superarla y la mitad al fallarla. Ojo: dentro del caparazón tienes desventaja en esas salvaciones.",
        "If a Dexterity save lets you take half damage, you take none on a success and half on a failure. Careful: inside your shell you have disadvantage on those saves.",
      ),
  },
  {
    id: "acrobatic",
    from: 9,
    source: "class",
    name: L("Movimiento acrobático", "Acrobatic Movement"),
    desc: () =>
      L("Corres por paredes y sobre líquidos sin caerte.", "You move along vertical surfaces and across liquids without falling."),
  },
  {
    id: "heightened",
    from: 10,
    source: "class",
    name: L("Concentración agudizada", "Heightened Focus"),
    desc: (s) =>
      L(
        `Ráfaga de golpes hace 3 ataques; Defensa paciente da 2d${s.martialDie} PG temporales; Paso del viento te lleva a un aliado.`,
        `Flurry of Blows makes 3 attacks; Patient Defense gives 2d${s.martialDie} temporary HP; Step of the Wind carries an ally.`,
      ),
  },
  {
    id: "self-restoration",
    from: 10,
    source: "class",
    name: L("Autorrestablecimiento", "Self-Restoration"),
    desc: () =>
      L(
        "Al final de cada turno te quitas asustado, envenenado o hechizado. No sufres cansancio por hambre o sed.",
        "At the end of each turn you end Frightened, Poisoned or Charmed on yourself. Going without food or water doesn't exhaust you.",
      ),
  },
  {
    id: "disciplined",
    from: 14,
    source: "class",
    name: L("Superviviente disciplinado", "Disciplined Survivor"),
    desc: () =>
      L(
        "Competencia en todas las salvaciones, y gastando 1 punto repites una salvación fallada.",
        "Proficiency in all saving throws, and you can spend 1 point to reroll a failed save.",
      ),
  },
  {
    id: "perfect-focus",
    from: 15,
    source: "class",
    name: L("Concentración perfecta", "Perfect Focus"),
    desc: () =>
      L(
        "Al tirar iniciativa sin usar Metabolismo asombroso, si te quedan 3 puntos o menos, subes a 4.",
        "When you roll initiative without using Uncanny Metabolism, if you have 3 points or fewer, you go up to 4.",
      ),
  },
  {
    id: "superior-defense",
    from: 18,
    source: "class",
    name: L("Defensa superior", "Superior Defense"),
    desc: () =>
      L(
        "Al principio de tu turno, 3 puntos: resistencia a todo el daño salvo el de fuerza durante 1 minuto.",
        "At the start of your turn, 3 points: resistance to all damage except force for 1 minute.",
      ),
  },
  {
    id: "body-mind",
    from: 20,
    source: "class",
    name: L("Cuerpo y mente", "Body and Mind"),
    desc: () => L("+4 Destreza y +4 Sabiduría (máximo 25).", "+4 Dexterity and +4 Wisdom (max 25)."),
  },
  // Subclass
  {
    id: "open-hand",
    from: 3,
    source: "subclass",
    name: L("Técnica de la mano abierta", "Open Hand Technique"),
    desc: (s) =>
      L(
        `Cada golpe de Ráfaga de golpes que acierte añade un efecto (CD ${s.focusDc}): Derribar (salvación de Destreza o derribado), Empujar (salvación de Fuerza o 4,5 m) o Desconcertar (sin salvación: no puede hacer ataques de oportunidad hasta su siguiente turno).`,
        `Each Flurry of Blows hit adds an effect (DC ${s.focusDc}): Topple (Dexterity save or Prone), Push (Strength save or 15 ft.) or Addle (no save: it can't make opportunity attacks until its next turn).`,
      ),
  },
  {
    id: "wholeness",
    from: 6,
    source: "subclass",
    name: L("Plenitud de cuerpo", "Wholeness of Body"),
    desc: (s) =>
      L(
        `Acción adicional: te curas 1d${s.martialDie} + ${s.mods.wis}. ${s.wholenessUses} usos por descanso largo.`,
        `Bonus action: heal 1d${s.martialDie} + ${s.mods.wis}. ${s.wholenessUses} uses per long rest.`,
      ),
  },
  {
    id: "fleet-step",
    from: 11,
    source: "subclass",
    name: L("Paso veloz", "Fleet Step"),
    desc: () =>
      L(
        "Cuando usas otra acción adicional (Ráfaga, Plenitud…), puedes usar también Paso del viento justo después.",
        "When you take another bonus action (Flurry, Wholeness…), you can also use Step of the Wind right after.",
      ),
  },
  {
    id: "quivering-palm",
    from: 17,
    source: "subclass",
    name: L("Palma estremecedora", "Quivering Palm"),
    desc: (s) =>
      L(
        `Al acertar un ataque sin armas, 4 puntos: vibraciones durante ${s.level} días. Cuando quieras (renunciando a un ataque de tu acción de atacar), salvación de Constitución CD ${s.focusDc}: 10d12 de fuerza, la mitad si la supera.`,
        `On an unarmed hit, 4 points: vibrations for ${s.level} days. Whenever you like (giving up one attack of your Attack action), DC ${s.focusDc} Constitution save: 10d12 force, half on a success.`,
      ),
  },
  // Species
  {
    id: "natural-armor",
    from: 1,
    source: "species",
    name: L("Armadura natural", "Natural Armor"),
    desc: () =>
      L(
        "Tu caparazón te da CA 17 fija (sin Destreza). No puedes llevar armaduras. Podrías usar escudo, pero un monje con escudo pierde Artes marciales.",
        "Your shell gives you a flat AC 17 (no Dexterity). You can't wear armor. You could use a shield, but a monk with a shield loses Martial Arts.",
      ),
  },
  {
    id: "shell-defense",
    from: 1,
    source: "species",
    name: L("Defensa con caparazón", "Shell Defense"),
    desc: (s) =>
      L(
        `Acción: te metes en el caparazón. CA ${s.shellAc}, ventaja en salvaciones de Fuerza y Constitución, pero derribado, velocidad 0, desventaja en salvaciones de Destreza y sin reacciones (ni Desviar ataques). Sales con una acción adicional.`,
        `Action: withdraw into your shell. AC ${s.shellAc}, advantage on Strength and Constitution saves, but Prone, speed 0, disadvantage on Dexterity saves and no reactions (no Deflect Attacks). Come out with a bonus action.`,
      ),
  },
  {
    id: "claws",
    from: 1,
    source: "species",
    name: L("Garras", "Claws"),
    desc: () =>
      L(
        "Tus ataques sin armas pueden hacer daño cortante. Con Artes marciales usas tu dado y tu Destreza.",
        "Your unarmed strikes can deal slashing damage. With Martial Arts you use your die and your Dexterity.",
      ),
  },
  {
    id: "hold-breath",
    from: 1,
    source: "species",
    name: L("Aguantar la respiración", "Hold Breath"),
    desc: () => L("Aguantas la respiración hasta 1 hora.", "You can hold your breath for up to 1 hour."),
  },
  {
    id: "nature-intuition",
    from: 1,
    source: "species",
    name: L("Intuición de la naturaleza", "Nature's Intuition"),
    desc: () => L("Competencia en Sigilo.", "Proficiency in Stealth."),
  },
  // Background
  {
    id: "sailor",
    from: 1,
    source: "background",
    name: L("Trasfondo: Marinero", "Background: Sailor"),
    desc: () =>
      L(
        "+2 Destreza y +1 Sabiduría. Competencia en Acrobacias y Percepción, y con herramientas de navegante. Dote de origen: Matón de taberna.",
        "+2 Dexterity and +1 Wisdom. Proficiency in Acrobatics and Perception, and with navigator's tools. Origin feat: Tavern Brawler.",
      ),
  },
  // Feats
  {
    id: "tavern-brawler",
    from: 1,
    source: "feat",
    name: L("Matón de taberna", "Tavern Brawler"),
    desc: () =>
      L(
        "Repites los 1 en los dados de daño de tus ataques sin armas. Una vez por turno, al acertar un ataque sin armas con la acción de atacar, empujas 1,5 m además del daño. Competencia con armas improvisadas.",
        "Reroll 1s on your unarmed strike damage dice. Once per turn, when you hit with an unarmed strike as part of the Attack action, push the target 5 ft. as well as dealing damage. Proficiency with improvised weapons.",
      ),
  },
  {
    id: "asi-4",
    from: 4,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () =>
      L("+1 Destreza (17 → 18) y +1 Sabiduría (15 → 16).", "+1 Dexterity (17 → 18) and +1 Wisdom (15 → 16)."),
  },
  {
    id: "asi-8",
    from: 8,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () =>
      L("+2 Destreza (18 → 20). Tu Defensa sin armadura ya supera al caparazón.", "+2 Dexterity (18 → 20). Your Unarmored Defense now beats the shell."),
  },
  {
    id: "asi-12",
    from: 12,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Sabiduría (16 → 18): más CA y más CD.", "+2 Wisdom (16 → 18): more AC and a higher DC."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Sabiduría (18 → 20).", "+2 Wisdom (18 → 20)."),
  },
  {
    id: "boon-offense",
    from: 19,
    source: "feat",
    name: L("Don del ataque imparable", "Boon of Irresistible Offense"),
    desc: () =>
      L(
        "+1 Destreza (20 → 21). Tu daño contundente, cortante y perforante ignora la resistencia, y con un 20 natural haces daño extra igual a tu Destreza.",
        "+1 Dexterity (20 → 21). Your bludgeoning, piercing and slashing damage ignores resistance, and a natural 20 deals extra damage equal to your Dexterity.",
      ),
  },
];

const GEAR: Gear[] = [
  { id: "spear", from: 1, name: L("Lanza", "Spear") },
  { id: "daggers", from: 1, name: L("6 dagas (5 del monje y 1 del marinero), para lanzar", "6 daggers (5 from monk, 1 from sailor), for throwing") },
  { id: "flute", from: 1, name: L("Flauta (tu instrumento de monje)", "Flute (your monk instrument)") },
  {
    id: "sailor",
    from: 1,
    name: L("Herramientas de navegante, cuerda, ropas de viaje", "Navigator's tools, rope, traveler's clothes"),
  },
  { id: "pack", from: 1, name: L("Paquete de explorador", "Explorer's pack") },
  { id: "potions", from: 5, name: L("Pociones de curación (50 po cada una)", "Potions of healing (50 GP each)") },
];

function getAttacks(s: Stats): Attack[] {
  const dex = s.mods.dex;
  const hit = signed(s.pb + dex);
  const die = `1d${s.martialDie}`;
  const types = s.level >= 6 ? L("cortante, contundente o de fuerza", "slashing, bludgeoning or force") : L("cortante o contundente", "slashing or bludgeoning");
  const list: Attack[] = [
    {
      name: L("Ataque sin armas (garras)", "Unarmed strike (claws)"),
      hit: L(hit, hit),
      damage: L(`${die} + ${dex} ${types.es}`, `${die} + ${dex} ${types.en}`),
      notes: L(
        `${s.attacksPerAction} por acción de atacar. Repites los 1. Empujas 1,5 m una vez por turno`,
        `${s.attacksPerAction} per Attack action. Reroll 1s. Push 5 ft. once per turn`,
      ),
    },
    {
      name: L("Ataque sin armas adicional", "Bonus unarmed strike"),
      hit: L(hit, hit),
      damage: L(`${die} + ${dex}`, `${die} + ${dex}`),
      notes: L("Acción adicional, gratis (Artes marciales)", "Bonus action, free (Martial Arts)"),
    },
  ];
  if (s.level >= 2) {
    list.push({
      name: L("Ráfaga de golpes", "Flurry of Blows"),
      hit: L(hit, hit),
      damage: L(`${s.flurryHits} × (${die} + ${dex})`, `${s.flurryHits} × (${die} + ${dex})`),
      notes: L(
        `Acción adicional, 1 punto, en lugar del ataque gratis${s.level >= 3 ? ". Cada golpe: Derribar, Empujar o Desconcertar" : ""}`,
        `Bonus action, 1 point, instead of the free strike${s.level >= 3 ? ". Each hit: Topple, Push or Addle" : ""}`,
      ),
    });
  }
  list.push({
    name: L("Daga (lanzada)", "Dagger (thrown)"),
    hit: L(hit, hit),
    damage: L(`${die} + ${dex} perforante`, `${die} + ${dex} piercing`),
    notes: L("Arrojadiza 6/18 m. Arma de monje", "Thrown 20/60 ft. Monk weapon"),
  });
  if (s.level >= 5) {
    list.push({
      name: L("Golpe aturdidor", "Stunning Strike"),
      hit: L(`CD ${s.focusDc} CON`, `DC ${s.focusDc} CON`),
      damage: L("Aturdido", "Stunned"),
      notes: L("1 punto, 1 vez por turno, tras acertar", "1 point, once per turn, after a hit"),
    });
  }
  if (s.level >= 3) {
    list.push({
      name: L("Desviar ataques (devolver)", "Deflect Attacks (redirect)"),
      hit: L(`CD ${s.focusDc} DES`, `DC ${s.focusDc} DEX`),
      damage: L(`2d${s.martialDie} + ${dex}`, `2d${s.martialDie} + ${dex}`),
      notes: L(
        `Reacción: reduces 1d10 + ${dex + s.level}; si llega a 0, 1 punto para devolverlo`,
        `Reaction: reduce by 1d10 + ${dex + s.level}; if it hits 0, 1 point to redirect`,
      ),
    });
  }
  if (s.level >= 17) {
    list.push({
      name: L("Palma estremecedora", "Quivering Palm"),
      hit: L(`CD ${s.focusDc} CON`, `DC ${s.focusDc} CON`),
      damage: L("10d12 de fuerza", "10d12 force"),
      notes: L("4 puntos al acertar; la activas renunciando a un ataque", "4 points on a hit; trigger it by giving up one attack"),
    });
  }
  return list;
}

const LEVEL_TIPS: Loc[] = [
  L(
    "Ataca y remata con el ataque sin armas adicional. Tu caparazón te da CA 17 sin armadura: aguantas en primera línea desde el principio.",
    "Attack, then follow up with the bonus unarmed strike. Your shell gives you AC 17 with no armor: you can hold the front line from day one.",
  ),
  L(
    "Ráfaga de golpes (1 punto) cambia el ataque adicional por dos. Metabolismo asombroso te devuelve los puntos al empezar el primer combate del día.",
    "Flurry of Blows (1 point) turns the bonus strike into two. Uncanny Metabolism refills your points at the start of the day's first fight.",
  ),
  L(
    "Mano abierta: cada golpe de Ráfaga derriba, empuja o impide ataques de oportunidad. Derribar da ventaja a todo tu grupo cuerpo a cuerpo.",
    "Open Hand: each Flurry hit knocks down, pushes or stops opportunity attacks. Topple gives your whole melee party advantage.",
  ),
  L("Destreza 18 y Sabiduría 16: +6 para golpear y CD 13.", "Dexterity 18 and Wisdom 16: +6 to hit and DC 13."),
  L(
    "Ataque adicional, 1d8 y Golpe aturdidor: aturde a los enemigos peligrosos que fallen una salvación de Constitución.",
    "Extra Attack, 1d8 and Stunning Strike: stun dangerous enemies who fail a Constitution save.",
  ),
  L(
    "Golpes potenciados (daño de fuerza) y Plenitud de cuerpo para curarte con acción adicional.",
    "Empowered Strikes (force damage) and Wholeness of Body to heal yourself with a bonus action.",
  ),
  L("Evasión: los conjuros de área de Destreza casi no te tocan.", "Evasion: Dexterity area spells barely touch you."),
  L(
    "Destreza 20: tu Defensa sin armadura (18) ya supera al caparazón.",
    "Dexterity 20: your Unarmored Defense (18) now beats the shell.",
  ),
  L("Corres por las paredes y sobre el agua.", "You run up walls and across water."),
  L(
    "Ráfaga de golpes hace 3 ataques: cinco golpes por turno.",
    "Flurry of Blows makes 3 attacks: five hits per turn.",
  ),
  L(
    "Dado 1d10 y Paso veloz: tras Ráfaga, también Paso del viento para golpear y alejarte.",
    "1d10 die and Fleet Step: after Flurry, also Step of the Wind to hit and get away.",
  ),
  L("Sabiduría 18: CD 17 y CA 19.", "Wisdom 18: DC 17 and AC 19."),
  L("Desviar ataques funciona contra cualquier tipo de daño.", "Deflect Attacks works against any damage type."),
  L(
    "Competencia en todas las salvaciones, y repites las falladas con 1 punto.",
    "Proficiency in every saving throw, and you reroll failed ones for 1 point.",
  ),
  L("Concentración perfecta: nunca empiezas un combate sin puntos.", "Perfect Focus: you never start a fight without points."),
  L("Sabiduría 20: CA 20 y CD 18.", "Wisdom 20: AC 20 and DC 18."),
  L(
    "Dado 1d12 y Palma estremecedora: 10d12 de fuerza a quien quieras, cuando quieras.",
    "1d12 die and Quivering Palm: 10d12 force to whoever you like, whenever you like.",
  ),
  L("Defensa superior: resistencia a casi todo durante un minuto.", "Superior Defense: resistance to almost everything for a minute."),
  L("Don del ataque imparable: ignoras la resistencia a tus golpes.", "Boon of Irresistible Offense: you ignore resistance to your hits."),
  L("Cuerpo y mente: Destreza 25, Sabiduría 24 y CA 24.", "Body and Mind: Dexterity 25, Wisdom 24 and AC 24."),
];

export const openHandMonkBuild = asBuild<Stats>({
  id: "open-hand-monk",
  guideHref: "/open-hand-monk",
  title: L("Hoja interactiva: Kwalu", "Interactive sheet: Kwalu"),
  subtitle: L("Tortoga · Monje guerrero de la mano abierta · Marinero", "Tortle · Warrior of the Open Hand monk · Sailor"),
  hitDie: 8,
  saveProficiencies: ["str", "dex"] as Ability[],
  allSavesFrom: 14,
  skillProficiencies: ["acrobatics", "perception", "athletics", "insight", "stealth"],
  getStats,
  resources: (s) => [
    {
      label: L("Puntos de concentración", "Focus Points"),
      value: s.focus ? String(s.focus) : "—",
      sub: s.focus ? L(`CD ${s.focusDc}`, `DC ${s.focusDc}`) : undefined,
    },
    { label: L("Artes marciales", "Martial Arts"), value: `1d${s.martialDie}` },
    {
      label: L("Plenitud de cuerpo", "Wholeness of Body"),
      value: s.wholenessUses ? String(s.wholenessUses) : "—",
      sub: s.wholenessUses ? L(`1d${s.martialDie} + ${s.mods.wis}`, `1d${s.martialDie} + ${s.mods.wis}`) : undefined,
    },
    { label: L("Caparazón", "Shell"), value: String(s.shellAc), sub: L("CA dentro", "AC inside") },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Monje", "Monk") },
    { key: "subclass", label: L("Guerrero de la mano abierta", "Warrior of the Open Hand") },
    { key: "species", label: L("Especie: Tortoga", "Species: Tortle") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  spellGroups: [],
  spellPicks: [],
  gear: GEAR,
  getAttacks,
  damage: (s) => {
    const hit = rerollAvg(s.martialDie) + s.mods.dex;
    const base = hit * (s.attacksPerAction + 1);
    const flurry = s.level >= 2 ? hit * (s.attacksPerAction + s.flurryHits) : null;
    return {
      items: [
        { label: L("Golpe", "Hit"), value: Math.round(hit) },
        { label: L("Turno sin gastar puntos", "Turn without points"), value: Math.round(base) },
        { label: L("Turno con Ráfaga", "Turn with Flurry"), value: flurry === null ? null : Math.round(flurry) },
      ],
      note: L(
        `Medias si todos los golpes aciertan, repitiendo los 1 (Matón de taberna): ${s.attacksPerAction} de la acción de atacar + ${s.level >= 2 ? `1 gratis o ${s.flurryHits} con Ráfaga` : "1 adicional"}. Sin Palma estremecedora ni Desviar ataques`,
        `Averages if every hit lands, rerolling 1s (Tavern Brawler): ${s.attacksPerAction} from the Attack action + ${s.level >= 2 ? `1 free or ${s.flurryHits} with Flurry` : "1 bonus"}. Quivering Palm and Deflect Attacks not counted`,
      ),
    };
  },
  tips: LEVEL_TIPS,
});
