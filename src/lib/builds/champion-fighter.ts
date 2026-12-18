// Level-by-level data for Toñooway: Tortle fighter, Champion, Sailor background.
// Uses the 2014 rules (Player's Handbook + The Tortle Package), matching the
// player's printed sheet. Made for a level 5 character; 1–4 show how he got
// there and 6–20 are the guide's recommendations.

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
  attacksPerAction: number;
  critMin: number;
  actionSurges: number;
  indomitable: number;
  shellAc: number;
};

/** Tortle Natural Armor (The Tortle Package): flat 17, no Dexterity, no armor. */
const NATURAL_AC = 17;
const SHIELD = 2;
/** Dueling fighting style. */
const DUELING = 2;

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  // 27-point buy 15/12/15/8/13/8, tortle +2 STR +1 WIS.
  const scores: Record<Ability, number> = {
    str: level >= 6 ? 20 : level >= 4 ? 18 : 17,
    dex: level >= 19 ? 14 : 12,
    con: level >= 14 ? 20 : level >= 12 ? 18 : level >= 4 ? 16 : 15,
    int: 8,
    wis: level >= 16 ? 16 : 14,
    cha: 8,
  };
  const mods = modsOf(scores);
  // d10 hit die: 10 at level 1, then the fixed 6 per level.
  const hp = 10 + (level - 1) * 6 + level * mods.con;
  const ac = NATURAL_AC + SHIELD;

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote: L(
      `Armadura natural de tortle 17 (sin Destreza) + escudo 2. Sin escudo: 17. Defensa de caparazón: ${ac + 4} (21 sin escudo)`,
      `Tortle Natural Armor 17 (no Dexterity) + shield 2. Without the shield: 17. Shell Defense: ${ac + 4} (21 without the shield)`,
    ),
    // Remarkable Athlete adds half proficiency (rounded up) to initiative from level 7.
    initiative: mods.dex + (level >= 7 ? Math.ceil(pb / 2) : 0),
    speed: L("9 m (30 pies)", "30 ft."),
    passivePerception: 10 + mods.wis + pb,
    spellDc: 0,
    spellAttack: 0,
    slots: [],
    attacksPerAction: level >= 20 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1,
    critMin: level >= 15 ? 18 : level >= 3 ? 19 : 20,
    actionSurges: level >= 17 ? 2 : level >= 2 ? 1 : 0,
    indomitable: level >= 17 ? 3 : level >= 13 ? 2 : level >= 9 ? 1 : 0,
    shellAc: ac + 4,
  };
}

const critText = (s: Stats) => (s.critMin === 20 ? "20" : `${s.critMin}–20`);

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "dueling",
    from: 1,
    source: "class",
    name: L("Estilo de combate: Duelo", "Fighting Style: Dueling"),
    desc: () =>
      L(
        "+2 al daño con un arma cuerpo a cuerpo que empuñes a una mano si no empuñas otra arma. Puedes llevar escudo.",
        "+2 damage with a melee weapon you wield in one hand while wielding no other weapon. You can use a shield.",
      ),
  },
  {
    id: "second-wind",
    from: 1,
    source: "class",
    name: L("Segundo aliento", "Second Wind"),
    desc: (s) =>
      L(
        `Acción adicional en tu turno: recuperas 1d10 + ${s.level} PG. 1 vez por descanso corto o largo.`,
        `Bonus action on your turn: regain 1d10 + ${s.level} HP. Once per short or long rest.`,
      ),
  },
  {
    id: "action-surge",
    from: 2,
    source: "class",
    name: L("Oleada de acción", "Action Surge"),
    desc: (s) =>
      L(
        `Ganas otra acción en tu turno. Si vuelves a Atacar, haces ${s.attacksPerAction * 2} ataques ese turno. No ganas otra acción adicional. ${s.actionSurges === 2 ? "2 usos por descanso (solo 1 por turno)." : "1 uso por descanso corto o largo."}`,
        `You take one additional action on your turn. If you Attack again, that's ${s.attacksPerAction * 2} attacks that turn. You don't gain another bonus action. ${s.actionSurges === 2 ? "2 uses per rest (only 1 per turn)." : "Once per short or long rest."}`,
      ),
  },
  {
    id: "asi-4",
    from: 4,
    source: "class",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+1 Fuerza (17 → 18) y +1 Constitución (15 → 16).", "+1 Strength (17 → 18) and +1 Constitution (15 → 16)."),
  },
  {
    id: "extra-attack",
    from: 5,
    source: "class",
    name: L("Ataque adicional", "Extra Attack"),
    desc: (s) =>
      L(
        `Con la acción Atacar haces ${s.attacksPerAction} ataques. Puedes moverte o cambiar de objetivo entre ellos.`,
        `You make ${s.attacksPerAction} attacks with the Attack action. You can move or switch targets between them.`,
      ),
  },
  {
    id: "asi-6",
    from: 6,
    source: "class",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Fuerza (18 → 20): +8 para atacar y 1d6 + 7 con la lanza.", "+2 Strength (18 → 20): +8 to hit and 1d6 + 7 with the spear."),
  },
  {
    id: "sentinel",
    from: 8,
    source: "class",
    name: L("Dote: Centinela", "Feat: Sentinel"),
    desc: () =>
      L(
        "Si aciertas un ataque de oportunidad, la velocidad del objetivo baja a 0. Destrabarse no evita tus ataques de oportunidad. Si un enemigo a 1,5 m ataca a otro, puedes atacarlo con tu reacción.",
        "When you hit with an opportunity attack, the target's speed drops to 0. Disengage doesn't stop your opportunity attacks. When an enemy within 5 ft. attacks someone else, you can attack it with your reaction.",
      ),
  },
  {
    id: "indomitable",
    from: 9,
    source: "class",
    name: L("Indomable", "Indomitable"),
    desc: (s) =>
      L(
        `Repites una salvación fallada y usas la nueva tirada. ${s.indomitable} ${s.indomitable === 1 ? "uso" : "usos"} por descanso largo.`,
        `Reroll a failed saving throw and use the new roll. ${s.indomitable} ${s.indomitable === 1 ? "use" : "uses"} per long rest.`,
      ),
  },
  {
    id: "asi-12",
    from: 12,
    source: "class",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Constitución (16 → 18): más PG.", "+2 Constitution (16 → 18): more HP."),
  },
  {
    id: "asi-14",
    from: 14,
    source: "class",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Constitución (18 → 20).", "+2 Constitution (18 → 20)."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "class",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Sabiduría (14 → 16): Percepción y salvaciones de Sabiduría.", "+2 Wisdom (14 → 16): Perception and Wisdom saves."),
  },
  {
    id: "asi-19",
    from: 19,
    source: "class",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Destreza (12 → 14): iniciativa y salvaciones de Destreza.", "+2 Dexterity (12 → 14): initiative and Dexterity saves."),
  },
  // Subclass
  {
    id: "improved-critical",
    from: 3,
    source: "subclass",
    name: L("Crítico mejorado", "Improved Critical"),
    desc: (s) =>
      L(
        `Un ${critText(s)} natural con un arma es crítico. Duplicas los dados de daño y sumas los modificadores una vez: con la lanza y escudo, 2d6 + ${s.mods.str + DUELING}.`,
        `A natural ${critText(s)} with a weapon is a critical hit. Double the damage dice and add the modifiers once: with spear and shield, 2d6 + ${s.mods.str + DUELING}.`,
      ),
  },
  {
    id: "remarkable-athlete",
    from: 7,
    source: "subclass",
    name: L("Atleta excepcional", "Remarkable Athlete"),
    desc: (s) =>
      L(
        `+${Math.ceil(s.pb / 2)} a las pruebas de Fuerza, Destreza y Constitución sin competencia (también la iniciativa). Tu salto largo con carrera aumenta ${s.mods.str * 30} cm.`,
        `+${Math.ceil(s.pb / 2)} to Strength, Dexterity and Constitution checks you aren't proficient in (initiative included). Your running long jump grows by ${s.mods.str} ft.`,
      ),
  },
  {
    id: "protection",
    from: 10,
    source: "subclass",
    name: L("Estilo de combate adicional: Protección", "Additional Fighting Style: Protection"),
    desc: () =>
      L(
        "Con el escudo, usa tu reacción para dar desventaja a un ataque contra un aliado a 1,5 m de ti. Defensa no te sirve: pide llevar armadura.",
        "With your shield, use your reaction to impose disadvantage on an attack against an ally within 5 ft. of you. Defense is useless to you: it requires wearing armor.",
      ),
  },
  {
    id: "superior-critical",
    from: 15,
    source: "subclass",
    name: L("Crítico superior", "Superior Critical"),
    desc: () => L("Tus ataques con arma son críticos con 18, 19 o 20.", "Your weapon attacks score a critical hit on an 18–20."),
  },
  {
    id: "survivor",
    from: 18,
    source: "subclass",
    name: L("Superviviente", "Survivor"),
    desc: (s) =>
      L(
        `Al empezar tu turno, si tienes la mitad de tus PG o menos (y al menos 1), recuperas ${5 + s.mods.con} PG.`,
        `At the start of your turn, if you're at half your HP or less (and at least 1), you regain ${5 + s.mods.con} HP.`,
      ),
  },
  // Species
  {
    id: "natural-armor",
    from: 1,
    source: "species",
    name: L("Caparazón natural", "Natural Armor"),
    desc: () =>
      L(
        "CA 17 de base, sin sumar Destreza. La armadura no te aporta beneficios. El escudo suma 2 (CA 19).",
        "Base AC 17, without Dexterity. Armor gives you no benefit. A shield adds 2 (AC 19).",
      ),
  },
  {
    id: "shell-defense",
    from: 1,
    source: "species",
    name: L("Defensa de caparazón", "Shell Defense"),
    desc: (s) =>
      L(
        `Acción: te refugias. CA ${s.shellAc} (21 sin escudo), ventaja en salvaciones de Fuerza y Constitución, desventaja en las de Destreza. Quedas derribado, velocidad 0 y no puede aumentar, sin reacciones. Tu única opción es salir con una acción adicional. Al salir sigues derribado: levantarte cuesta 4,5 m. Sin límite de usos.`,
        `Action: withdraw into your shell. AC ${s.shellAc} (21 without the shield), advantage on Strength and Constitution saves, disadvantage on Dexterity saves. You're prone, speed 0 and it can't increase, no reactions. Your only option is to emerge as a bonus action. You're still prone when you come out: standing costs 15 ft. No limit on uses.`,
      ),
  },
  {
    id: "claws",
    from: 1,
    source: "species",
    name: L("Garras", "Claws"),
    desc: (s) =>
      L(
        `Golpes sin armas con las garras: ${signed(s.pb + s.mods.str)}, 1d4 + ${s.mods.str} cortante.`,
        `Unarmed strikes with your claws: ${signed(s.pb + s.mods.str)}, 1d4 + ${s.mods.str} slashing.`,
      ),
  },
  {
    id: "hold-breath",
    from: 1,
    source: "species",
    name: L("Respiración", "Hold Breath"),
    desc: () =>
      L(
        "Aguantas la respiración 1 hora. No tienes velocidad de nado: nadar te cuesta 2 m por cada metro.",
        "You can hold your breath for 1 hour. You have no swim speed: swimming costs 2 feet per foot.",
      ),
  },
  {
    id: "survival-instinct",
    from: 1,
    source: "species",
    name: L("Instinto de supervivencia", "Survival Instinct"),
    desc: () =>
      L("Competencia en Supervivencia. Hablas común y acuano.", "Proficiency in Survival. You speak Common and Aquan."),
  },
  // Background
  {
    id: "sailor",
    from: 1,
    source: "background",
    name: L("Pasaje en barco (Marinero)", "Ship's Passage (Sailor)"),
    desc: () =>
      L(
        "Atletismo y Percepción, herramientas de navegante y vehículos acuáticos. Con ayuda de antiguos compañeros consigues pasaje gratis para ti y tu grupo, a cambio de ayudar a bordo. La ruta y la fecha dependen de los barcos disponibles.",
        "Athletics and Perception, navigator's tools and water vehicles. With help from old shipmates you get free passage for you and your party, in exchange for helping the crew. Route and date depend on the ships available.",
      ),
  },
];

const GEAR: Gear[] = [
  { id: "spears", from: 1, name: L("2 lanzas (una de repuesto) y escudo", "2 spears (one spare) and a shield") },
  { id: "handaxes", from: 1, name: L("2 hachas de mano", "2 handaxes") },
  { id: "bow", from: 1, name: L("Arco largo y 20 flechas", "Longbow and 20 arrows") },
  {
    id: "pack",
    from: 1,
    name: L(
      "Paquete de explorador: mochila, petate, yesquero, utensilios de cocina, 10 antorchas, odre, raciones para 10 días y cuerda de cáñamo (15 m)",
      "Explorer's pack: backpack, bedroll, mess kit, tinderbox, 10 torches, waterskin, 10 days of rations and 50 ft. of hempen rope",
    ),
  },
  {
    id: "sailor",
    from: 1,
    name: L(
      "Marinero: cabilla de amarre, cuerda de seda (15 m), amuleto de concha, ropa común y bolsa con 10 po",
      "Sailor: belaying pin, 50 ft. of silk rope, shell charm, common clothes and a pouch with 10 GP",
    ),
  },
  { id: "keepsakes", from: 1, name: L("Recuerdos: una concha de su playa y el mapa de Inés en una botella verde", "Keepsakes: a shell from his beach and Inés's map in a green bottle") },
  { id: "potions", from: 5, name: L("Pociones de curación (50 po cada una)", "Potions of healing (50 GP each)") },
];

function getAttacks(s: Stats): Attack[] {
  const str = s.mods.str;
  const dex = s.mods.dex;
  const melee = signed(s.pb + str);
  const ranged = signed(s.pb + dex);
  const duel = str + DUELING;
  const crit = critText(s);
  const per = L(`${s.attacksPerAction} por acción Atacar`, `${s.attacksPerAction} per Attack action`);
  return [
    {
      name: L("Lanza y escudo", "Spear and shield"),
      hit: L(melee, melee),
      damage: L(`1d6 + ${duel} perforante`, `1d6 + ${duel} piercing`),
      notes: L(`Incluye Duelo. ${per.es}. Crítico (${crit}): 2d6 + ${duel}`, `Dueling included. ${per.en}. Critical (${crit}): 2d6 + ${duel}`),
    },
    {
      name: L("Lanza arrojada (con Duelo)", "Thrown spear (with Dueling)"),
      hit: L(melee, melee),
      damage: L(`1d6 + ${duel} perforante`, `1d6 + ${duel} piercing`),
      notes: L(
        `6/18 m. Si tu mesa no aplica Duelo al arrojar: 1d6 + ${str}. Crítico: 2d6 + ${duel}`,
        `20/60 ft. If your table doesn't apply Dueling to thrown weapons: 1d6 + ${str}. Critical: 2d6 + ${duel}`,
      ),
    },
    {
      name: L("Lanza a dos manos", "Two-handed spear"),
      hit: L(melee, melee),
      damage: L(`1d8 + ${str} perforante`, `1d8 + ${str} piercing`),
      notes: L(`Sin escudo (CA 17). Crítico: 2d8 + ${str}`, `No shield (AC 17). Critical: 2d8 + ${str}`),
    },
    {
      name: L("Garras", "Claws"),
      hit: L(melee, melee),
      damage: L(`1d4 + ${str} cortante`, `1d4 + ${str} slashing`),
      notes: L(`Golpe sin armas, sin Duelo. Crítico: 2d4 + ${str}`, `Unarmed strike, no Dueling. Critical: 2d4 + ${str}`),
    },
    {
      name: L("Hacha de mano (con Duelo)", "Handaxe (with Dueling)"),
      hit: L(melee, melee),
      damage: L(`1d6 + ${duel} cortante`, `1d6 + ${duel} slashing`),
      notes: L(
        `1,5 m o arrojada 6/18 m. Con un hacha en cada mano no hay Duelo: 1d6 + ${str} y la de la acción adicional 1d6`,
        `5 ft. or thrown 20/60 ft. With one in each hand there's no Dueling: 1d6 + ${str} and the bonus-action one 1d6`,
      ),
    },
    {
      name: L("Arco largo", "Longbow"),
      hit: L(ranged, ranged),
      damage: L(`1d8 + ${dex} perforante`, `1d8 + ${dex} piercing`),
      notes: L(
        `45/180 m. A dos manos: quitarte el escudo cuesta una acción (CA 17). Crítico: 2d8 + ${dex}`,
        `150/600 ft. Two hands: doffing the shield takes an action (AC 17). Critical: 2d8 + ${dex}`,
      ),
    },
  ];
}

const LEVEL_TIPS: Loc[] = [
  L(
    "Lanza, escudo y Duelo: CA 19 y 1d6 + 5 desde el nivel 1. Segundo aliento te cura con la acción adicional.",
    "Spear, shield and Dueling: AC 19 and 1d6 + 5 from level 1. Second Wind heals you with your bonus action.",
  ),
  L(
    "Oleada de acción: un segundo ataque en el turno, o atacar y luego refugiarte en el caparazón.",
    "Action Surge: a second attack that turn, or attack and then withdraw into your shell.",
  ),
  L("Campeón: críticos con 19 o 20.", "Champion: critical hits on a 19 or 20."),
  L("Fuerza 18 y Constitución 16: +6 para atacar y 40 PG.", "Strength 18 and Constitution 16: +6 to hit and 40 HP."),
  L(
    "Ataque adicional: dos ataques por acción, cuatro con Oleada de acción.",
    "Extra Attack: two attacks per action, four with Action Surge.",
  ),
  L("Fuerza 20: +8 para atacar y 1d6 + 7.", "Strength 20: +8 to hit and 1d6 + 7."),
  L("Atleta excepcional: mejor iniciativa y pruebas físicas.", "Remarkable Athlete: better initiative and physical checks."),
  L(
    "Centinela: nadie se escapa de tu lado ni ataca a tus amigos gratis.",
    "Sentinel: nobody gets away from you or hits your friends for free.",
  ),
  L("Indomable: repites una salvación fallada.", "Indomitable: reroll a failed saving throw."),
  L("Protección: tu escudo cubre también al aliado de al lado.", "Protection: your shield also covers the ally next to you."),
  L("Tres ataques por acción.", "Three attacks per action."),
  L("Constitución 18: más PG.", "Constitution 18: more HP."),
  L("Indomable: 2 usos.", "Indomitable: 2 uses."),
  L("Constitución 20.", "Constitution 20."),
  L("Crítico superior: críticos con 18, 19 o 20.", "Superior Critical: critical hits on an 18–20."),
  L("Sabiduría 16: mejores salvaciones de Sabiduría.", "Wisdom 16: better Wisdom saves."),
  L("Oleada de acción e Indomable mejoran: 2 y 3 usos.", "Action Surge and Indomitable improve: 2 and 3 uses."),
  L("Superviviente: te curas cada turno si estás malherido.", "Survivor: you heal every turn while badly hurt."),
  L("Destreza 14: iniciativa y salvaciones de Destreza.", "Dexterity 14: initiative and Dexterity saves."),
  L("Cuatro ataques por acción, ocho con Oleada de acción.", "Four attacks per action, eight with Action Surge."),
];

export const championFighterBuild = asBuild<Stats>({
  id: "champion-fighter",
  guideHref: "/champion-fighter",
  title: L("Hoja interactiva: Toñooway", "Interactive sheet: Toñooway"),
  subtitle: L("Tortle · Guerrero campeón · Marinero", "Tortle · Champion fighter · Sailor"),
  hitDie: 10,
  saveProficiencies: ["str", "con"] as Ability[],
  skillProficiencies: ["athletics", "perception", "intimidation", "insight", "survival"],
  getStats,
  resources: (s) => [
    { label: L("Segundo aliento", "Second Wind"), value: "1", sub: L(`1d10 + ${s.level}`, `1d10 + ${s.level}`) },
    { label: L("Oleada de acción", "Action Surge"), value: s.actionSurges ? String(s.actionSurges) : "—" },
    { label: L("Indomable", "Indomitable"), value: s.indomitable ? String(s.indomitable) : "—" },
    { label: L("Crítico", "Critical"), value: critText(s) },
    { label: L("Caparazón", "Shell"), value: String(s.shellAc), sub: L("CA dentro", "AC inside") },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Guerrero", "Fighter") },
    { key: "subclass", label: L("Campeón", "Champion") },
    { key: "species", label: L("Especie: Tortle", "Species: Tortle") },
    { key: "background", label: L("Trasfondo: Marinero", "Background: Sailor") },
  ],
  spellGroups: [],
  spellPicks: [],
  gear: GEAR,
  getAttacks,
  damage: (s) => {
    const hit = 3.5 + s.mods.str + DUELING;
    const turn = hit * s.attacksPerAction;
    return {
      items: [
        { label: L("Golpe", "Hit"), value: Math.round(hit) },
        { label: L("Turno", "Turn"), value: Math.round(turn) },
        { label: L("Turno con Oleada de acción", "Turn with Action Surge"), value: s.actionSurges ? Math.round(turn * 2) : null },
      ],
      note: L(
        `Medias con lanza y escudo (Duelo incluido) si aciertan todos los ataques: ${s.attacksPerAction} por acción Atacar. Sin contar críticos`,
        `Averages with spear and shield (Dueling included) if every attack hits: ${s.attacksPerAction} per Attack action. Critical hits not counted`,
      ),
    };
  },
  tips: LEVEL_TIPS,
});
