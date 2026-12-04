// Level-by-level data for the "Undead melee warlock" guide (Reborn, Haunted One,
// Pact of the Blade, Undead Patron). Everything the interactive sheet shows is
// derived from these tables, so the guide and the sheet stay in step.

export type Loc = { es: string; en: string };
const L = (es: string, en: string): Loc => ({ es, en });

export const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"] as const;
export type Ability = (typeof ABILITIES)[number];

export const ABILITY_NAMES: Record<Ability, Loc> = {
  str: L("Fuerza", "Strength"),
  dex: L("Destreza", "Dexterity"),
  con: L("Constitución", "Constitution"),
  int: L("Inteligencia", "Intelligence"),
  wis: L("Sabiduría", "Wisdom"),
  cha: L("Carisma", "Charisma"),
};

export const ABILITY_ABBR: Record<Ability, Loc> = {
  str: L("FUE", "STR"),
  dex: L("DES", "DEX"),
  con: L("CON", "CON"),
  int: L("INT", "INT"),
  wis: L("SAB", "WIS"),
  cha: L("CAR", "CHA"),
};

export const SAVE_PROFICIENCIES: Ability[] = ["wis", "cha"];

export const SKILLS: { key: string; name: Loc; ability: Ability; proficient: boolean }[] = [
  { key: "acrobatics", name: L("Acrobacias", "Acrobatics"), ability: "dex", proficient: false },
  { key: "arcana", name: L("Conocimiento arcano", "Arcana"), ability: "int", proficient: true },
  { key: "athletics", name: L("Atletismo", "Athletics"), ability: "str", proficient: false },
  { key: "deception", name: L("Engaño", "Deception"), ability: "cha", proficient: true },
  { key: "history", name: L("Historia", "History"), ability: "int", proficient: false },
  { key: "insight", name: L("Perspicacia", "Insight"), ability: "wis", proficient: false },
  { key: "intimidation", name: L("Intimidación", "Intimidation"), ability: "cha", proficient: true },
  { key: "investigation", name: L("Investigación", "Investigation"), ability: "int", proficient: false },
  { key: "medicine", name: L("Medicina", "Medicine"), ability: "wis", proficient: false },
  { key: "nature", name: L("Naturaleza", "Nature"), ability: "int", proficient: false },
  { key: "perception", name: L("Percepción", "Perception"), ability: "wis", proficient: true },
  { key: "performance", name: L("Interpretación", "Performance"), ability: "cha", proficient: false },
  { key: "persuasion", name: L("Persuasión", "Persuasion"), ability: "cha", proficient: false },
  { key: "religion", name: L("Religión", "Religion"), ability: "int", proficient: false },
  { key: "sleight", name: L("Juego de manos", "Sleight of Hand"), ability: "dex", proficient: false },
  { key: "stealth", name: L("Sigilo", "Stealth"), ability: "dex", proficient: false },
  { key: "survival", name: L("Supervivencia", "Survival"), ability: "wis", proficient: true },
  { key: "animal", name: L("Trato con animales", "Animal Handling"), ability: "wis", proficient: false },
];

export const modOf = (score: number) => Math.floor((score - 10) / 2);
export const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export type Stats = {
  level: number;
  pb: number;
  scores: Record<Ability, number>;
  mods: Record<Ability, number>;
  hp: number;
  ac: number;
  acNote: Loc;
  initiative: number;
  speed: Loc;
  passivePerception: number;
  spellDc: number;
  spellAttack: number;
  slotCount: number;
  slotLevel: number;
  preparedCount: number;
  invocationCount: number;
  attacks: number;
  weaponDie: string;
  formUses: number;
  smiteDice: number;
  blastBeams: number;
  tollDice: number;
  pastLifeUses: number;
  avgTurn: number;
  avgNova: number;
};

const INVOCATIONS_KNOWN = [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10];
const PREPARED = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];

export function getStats(level: number): Stats {
  const pb = 2 + Math.floor((level - 1) / 4);
  const scores: Record<Ability, number> = {
    str: 8,
    dex: level >= 4 ? 14 : 13,
    con: level >= 19 ? 18 : level >= 16 ? 17 : 15,
    int: 10,
    wis: 12,
    cha: level >= 12 ? 20 : level >= 8 ? 18 : 17,
  };
  const mods = Object.fromEntries(ABILITIES.map((a) => [a, modOf(scores[a])])) as Record<Ability, number>;
  const hp =
    8 + 5 * (level - 1) + mods.con * level + (level >= 7 ? 2 * level : 0) + (level >= 19 ? 40 : 0);

  let ac = 13;
  let acNote = L("Armadura de cuero tachonado (12 + DES)", "Studded leather (12 + DEX)");
  if (level >= 2 && level <= 3) {
    ac = 14;
    acNote = L("Armadura de sombras: armadura de mago (13 + DES)", "Armor of Shadows: Mage Armor (13 + DEX)");
  } else if (level >= 4 && level <= 7) {
    ac = 16;
    acNote = L("Cota de escamas o coraza (14 + DES, máx. 2)", "Scale mail or breastplate (14 + DEX, max 2)");
  } else if (level === 8) {
    ac = 18;
    acNote = L("Coraza + escudo", "Breastplate + shield");
  } else if (level >= 9) {
    ac = 19;
    acNote = L("Media armadura + escudo (sin objetos mágicos)", "Half plate + shield (no magic items)");
  }

  const slotCount = level === 1 ? 1 : level <= 10 ? 2 : level <= 16 ? 3 : 4;
  const slotLevel = level <= 2 ? 1 : level <= 4 ? 2 : level <= 6 ? 3 : level <= 8 ? 4 : 5;
  const attacks = level >= 12 ? 3 : level >= 5 ? 2 : 1;
  const twoHanded = level < 8;
  const dieAvg = twoHanded ? 5.5 : 4.5;
  const perHit = dieAvg + mods.cha + 3.5; // weapon + Hex
  const avgTurn =
    attacks * perHit + (level >= 9 ? 3.5 : 0) + (level >= 6 ? dieAvg : 0);
  const smiteDice = level >= 5 ? slotLevel + 1 : 0;

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote,
    initiative: mods.dex + (level >= 18 ? pb : 0),
    speed: L("9 m", "30 ft."),
    passivePerception: 10 + mods.wis + pb,
    spellDc: 8 + pb + mods.cha,
    spellAttack: pb + mods.cha,
    slotCount,
    slotLevel,
    preparedCount: PREPARED[level - 1],
    invocationCount: INVOCATIONS_KNOWN[level - 1],
    attacks,
    weaponDie: twoHanded ? "1d10" : "1d8",
    formUses: level >= 3 ? mods.cha : 0,
    smiteDice,
    blastBeams: level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1,
    tollDice: level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1,
    pastLifeUses: pb,
    avgTurn: Math.round(avgTurn),
    avgNova: Math.round(avgTurn + smiteDice * 4.5),
  };
}

type Timed = { id: string; from: number; to?: number };
export const isActive = (item: Timed, level: number) =>
  item.from <= level && (item.to === undefined || level < item.to);

export type FeatureSource = "species" | "background" | "class" | "subclass" | "feat";

export type Feature = Timed & {
  source: FeatureSource;
  name: Loc;
  desc: (s: Stats) => Loc;
};

export const FEATURES: Feature[] = [
  // Species: Reborn
  {
    id: "escaped-death",
    from: 1,
    source: "species",
    name: L("Escapado de la muerte", "Escaped Death"),
    desc: () => L("Tienes ventaja en las tiradas de salvación contra muerte.", "You have advantage on death saving throws."),
  },
  {
    id: "everlasting",
    from: 1,
    source: "species",
    name: L("Imperecedero", "Everlasting"),
    desc: () =>
      L(
        "No ganas cansancio por deshidratación, desnutrición ni asfixia. No necesitas dormir y la magia no puede dormirte. Terminas un descanso largo en 4 horas, inactivo pero consciente.",
        "You don't gain Exhaustion from dehydration, malnutrition or suffocation. You don't need sleep and magic can't put you to sleep. You finish a long rest in 4 hours, inactive but conscious.",
      ),
  },
  {
    id: "past-life",
    from: 1,
    source: "species",
    name: L("Conocimiento de una vida pasada", "Knowledge from a Past Life"),
    desc: (s) =>
      L(
        `Competencia en Percepción. Cuando falles una prueba de característica, puedes sumar 1d6 a la tirada. ${s.pastLifeUses} usos por descanso largo.`,
        `Proficiency in Perception. When you fail an ability check, you can add 1d6 to the roll. ${s.pastLifeUses} uses per long rest.`,
      ),
  },
  {
    id: "strange-endurance",
    from: 1,
    source: "species",
    name: L("Resistencia extraña", "Strange Endurance"),
    desc: () =>
      L(
        "Resistencia al daño de veneno (alternativa: necrótico si la campaña está llena de muertos vivientes).",
        "Resistance to poison damage (alternative: necrotic if the campaign is full of undead).",
      ),
  },
  // Background: Haunted One
  {
    id: "haunted-one",
    from: 1,
    source: "background",
    name: L("Trasfondo: Atormentado", "Background: Haunted One"),
    desc: () =>
      L(
        "+2 Carisma, +1 Constitución. Competencia en Conocimiento arcano y Supervivencia.",
        "+2 Charisma, +1 Constitution. Proficiency in Arcana and Survival.",
      ),
  },
  {
    id: "survivor",
    from: 1,
    source: "feat",
    name: L("Superviviente (dote de origen)", "Survivor (origin feat)"),
    desc: (s) =>
      L(
        `Repites la tirada de iniciativa si sacas 9 o menos en el d20. Una vez por descanso largo, como reacción, sumas +${s.pb} a una salvación fallida contra hechizado o asustado.`,
        `Reroll your Initiative d20 on a 9 or lower. Once per long rest, as a reaction, add +${s.pb} to a failed save against Charmed or Frightened.`,
      ),
  },
  // Class
  {
    id: "invocations",
    from: 1,
    source: "class",
    name: L("Invocaciones sobrenaturales", "Eldritch Invocations"),
    desc: (s) =>
      L(
        `Conoces ${s.invocationCount} invocaciones. Cada vez que subes de nivel puedes cambiar una.`,
        `You know ${s.invocationCount} invocations. Each time you level up you can swap one.`,
      ),
  },
  {
    id: "pact-magic",
    from: 1,
    source: "class",
    name: L("Magia del pacto", "Pact Magic"),
    desc: (s) =>
      L(
        `${s.slotCount} espacio(s) de nivel ${s.slotLevel}, que se recuperan con un descanso corto o largo. Preparas ${s.preparedCount} conjuros y puedes cambiar uno al subir de nivel. CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}.`,
        `${s.slotCount} level ${s.slotLevel} slot(s), regained on a short or long rest. You prepare ${s.preparedCount} spells and can swap one on level-up. DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}.`,
      ),
  },
  {
    id: "magical-cunning",
    from: 2,
    source: "class",
    name: L("Astucia mágica", "Magical Cunning"),
    desc: (s) =>
      s.level >= 20
        ? L(
            "Rito de 1 minuto: recuperas TODOS tus espacios de Magia del pacto (Maestro sobrenatural). Una vez por descanso largo.",
            "1-minute rite: regain ALL your Pact Magic slots (Eldritch Master). Once per long rest.",
          )
        : L(
            `Rito de 1 minuto: recuperas ${Math.ceil(s.slotCount / 2)} espacio(s) gastado(s). Una vez por descanso largo.`,
            `1-minute rite: regain ${Math.ceil(s.slotCount / 2)} expended slot(s). Once per long rest.`,
          ),
  },
  {
    id: "subclass",
    from: 3,
    source: "class",
    name: L("Subclase: Patrón no muerto", "Subclass: Undead Patron"),
    desc: () =>
      L(
        "Tu pacto es con un liche, un vampiro u otra entidad de la no muerte.",
        "Your pact is with a lich, vampire or other undying entity.",
      ),
  },
  {
    id: "asi-4",
    from: 4,
    source: "class",
    name: L("Mejora de característica (nivel 4)", "Ability Score Improvement (level 4)"),
    desc: () => L("Se usa para la dote Moderadamente acorazado.", "Used for the Moderately Armored feat."),
  },
  {
    id: "asi-8",
    from: 8,
    source: "class",
    name: L("Mejora de característica (nivel 8)", "Ability Score Improvement (level 8)"),
    desc: () => L("Se usa para la dote Lanzador en combate.", "Used for the War Caster feat."),
  },
  {
    id: "contact-patron",
    from: 9,
    source: "class",
    name: L("Contactar patrón", "Contact Patron"),
    desc: () =>
      L(
        "Siempre tienes preparado Contactar con otro plano. Una vez por descanso largo lo lanzas sin espacio para hablar con tu patrón y superas automáticamente la salvación.",
        "You always have Contact Other Plane prepared. Once per long rest you cast it without a slot to reach your patron and automatically succeed on the save.",
      ),
  },
  {
    id: "mystic-arcanum",
    from: 11,
    source: "class",
    name: L("Arcanum místico", "Mystic Arcanum"),
    desc: () =>
      L(
        "Un conjuro de nivel 6 (y de 7, 8 y 9 en los niveles 13, 15 y 17) que lanzas una vez por descanso largo sin gastar espacio.",
        "A level 6 spell (and level 7, 8 and 9 at levels 13, 15 and 17) you cast once per long rest without a slot.",
      ),
  },
  {
    id: "asi-12",
    from: 12,
    source: "class",
    name: L("Mejora de característica (nivel 12)", "Ability Score Improvement (level 12)"),
    desc: () => L("+2 Carisma (18 → 20).", "+2 Charisma (18 → 20)."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "class",
    name: L("Mejora de característica (nivel 16)", "Ability Score Improvement (level 16)"),
    desc: () => L("+2 Constitución (15 → 17).", "+2 Constitution (15 → 17)."),
  },
  {
    id: "epic-boon",
    from: 19,
    source: "class",
    name: L("Don épico", "Epic Boon"),
    desc: () => L("Se usa para Don de la fortaleza.", "Used for Boon of Fortitude."),
  },
  {
    id: "eldritch-master",
    from: 20,
    source: "class",
    name: L("Maestro sobrenatural", "Eldritch Master"),
    desc: () =>
      L(
        "Astucia mágica te devuelve todos los espacios de Magia del pacto.",
        "Magical Cunning restores all your Pact Magic slots.",
      ),
  },
  // Subclass
  {
    id: "form-of-dread",
    from: 3,
    source: "subclass",
    name: L("Forma del terror", "Form of Dread"),
    desc: (s) =>
      L(
        `Acción adicional, 1 minuto, ${s.formUses} usos por descanso largo. Ganas 1d10 + ${s.level} PG temporales e inmunidad a asustado. Una vez por turno, al acertar un ataque, el objetivo hace una salvación de Sabiduría CD ${s.spellDc} o queda asustado hasta el final de tu siguiente turno.`,
        `Bonus action, 1 minute, ${s.formUses} uses per long rest. Gain 1d10 + ${s.level} temporary HP and immunity to Frightened. Once per turn, when you hit with an attack, the target makes a DC ${s.spellDc} Wisdom save or is Frightened until the end of your next turn.`,
      ),
  },
  {
    id: "undead-spells",
    from: 3,
    source: "subclass",
    name: L("Conjuros de no muerto", "Undead Spells"),
    desc: () =>
      L(
        "Conjuros del patrón siempre preparados, que no cuentan para tu límite.",
        "Patron spells always prepared, not counting against your limit.",
      ),
  },
  {
    id: "grave-touched",
    from: 6,
    source: "subclass",
    name: L("Tocado por la tumba", "Grave Touched"),
    desc: () =>
      L(
        "Tu daño necrótico ignora la resistencia. Una vez por turno puedes cambiar el daño de un conjuro a necrótico. En Forma del terror, al hacer daño necrótico con un ataque, tiras un dado de daño extra (1/turno).",
        "Your necrotic damage ignores resistance. Once per turn you can change a spell's damage to necrotic. In Form of Dread, when you deal necrotic damage with an attack, roll one extra damage die (1/turn).",
      ),
  },
  {
    id: "necrotic-husk",
    from: 10,
    source: "subclass",
    name: L("Cáscara necrótica", "Necrotic Husk"),
    desc: (s) =>
      L(
        `Resistencia al necrótico (inmunidad en Forma del terror). Si caes a 0 PG sin morir, estallas: las criaturas que elijas a 9 m hacen una salvación de Constitución CD ${s.spellDc} o sufren 2d10 + ${s.mods.cha} necrótico (mitad si la superan) y vuelves con ${s.level * 2} PG y 1 nivel de cansancio. 1 vez por descanso corto o largo.`,
        `Necrotic resistance (immunity in Form of Dread). If you drop to 0 HP without dying, you burst: creatures you choose within 30 ft. make a DC ${s.spellDc} Constitution save or take 2d10 + ${s.mods.cha} necrotic (half on a success), and you return with ${s.level * 2} HP and 1 Exhaustion level. Once per short or long rest.`,
      ),
  },
  {
    id: "superior-dread",
    from: 14,
    source: "subclass",
    name: L("Terror superior", "Superior Dread"),
    desc: () =>
      L(
        "En Forma del terror: resistencia a contundente, cortante y perforante; velocidad volando igual a tu velocidad (levitas y atraviesas criaturas y objetos); lanzas conjuros de conjuración y nigromancia sin componentes.",
        "In Form of Dread: resistance to bludgeoning, piercing and slashing; a fly speed equal to your speed (hover, move through creatures and objects); cast Conjuration and Necromancy spells without components.",
      ),
  },
  // Feats
  {
    id: "moderately-armored",
    from: 4,
    source: "feat",
    name: L("Moderadamente acorazado", "Moderately Armored"),
    desc: () =>
      L("+1 Destreza (13 → 14). Entrenamiento con armaduras medias y escudos.", "+1 Dexterity (13 → 14). Training with medium armor and shields."),
  },
  {
    id: "tough",
    from: 7,
    source: "feat",
    name: L("Duro (por Lecciones de los primeros)", "Tough (via Lessons of the First Ones)"),
    desc: (s) =>
      L(
        `+2 PG por nivel: +${2 * s.level} PG en total ahora.`,
        `+2 HP per level: +${2 * s.level} HP in total now.`,
      ),
  },
  {
    id: "war-caster",
    from: 8,
    source: "feat",
    name: L("Lanzador en combate", "War Caster"),
    desc: () =>
      L(
        "+1 Carisma (17 → 18). Ventaja en salvaciones de concentración, componentes somáticos con arma y escudo en las manos, y puedes lanzar un conjuro en lugar de un ataque de oportunidad.",
        "+1 Charisma (17 → 18). Advantage on concentration saves, somatic components with weapon and shield in hand, and you can cast a spell instead of an opportunity attack.",
      ),
  },
  {
    id: "alert",
    from: 18,
    source: "feat",
    name: L("Alerta (por Lecciones de los primeros)", "Alert (via Lessons of the First Ones)"),
    desc: (s) =>
      L(
        `Sumas +${s.pb} a la iniciativa y puedes intercambiarla con un aliado voluntario.`,
        `Add +${s.pb} to Initiative and you can swap it with a willing ally.`,
      ),
  },
  {
    id: "boon-fortitude",
    from: 19,
    source: "feat",
    name: L("Don de la fortaleza", "Boon of Fortitude"),
    desc: (s) =>
      L(
        `+1 Constitución (17 → 18) y +40 PG máximos. Una vez por turno, al curarte, recuperas ${s.mods.con} PG extra.`,
        `+1 Constitution (17 → 18) and +40 max HP. Once per turn, when you regain HP, regain ${s.mods.con} extra.`,
      ),
  },
];

export type Invocation = Timed & { name: Loc; desc: (s: Stats) => Loc };

export const INVOCATIONS: Invocation[] = [
  {
    id: "pact-blade",
    from: 1,
    name: L("Pacto del filo", "Pact of the Blade"),
    desc: (s) =>
      L(
        `Acción adicional: conjuras tu espada larga de pacto. Atacas con Carisma (${signed(s.mods.cha + s.pb)}) y el daño puede ser necrótico, psíquico o radiante. Sirve de canalizador mágico.`,
        `Bonus action: conjure your pact longsword. Attack with Charisma (${signed(s.mods.cha + s.pb)}) and deal necrotic, psychic or radiant damage. It works as a spellcasting focus.`,
      ),
  },
  {
    id: "armor-shadows",
    from: 2,
    to: 5,
    name: L("Armadura de sombras", "Armor of Shadows"),
    desc: (s) =>
      L(
        `Armadura de mago sobre ti a voluntad: CA ${13 + s.mods.dex}.`,
        `Mage Armor on yourself at will: AC ${13 + s.mods.dex}.`,
      ),
  },
  {
    id: "eldritch-mind",
    from: 2,
    to: 8,
    name: L("Mente sobrenatural", "Eldritch Mind"),
    desc: () =>
      L(
        "Ventaja en las salvaciones de Constitución para mantener la concentración (protege tu Maleficio).",
        "Advantage on Constitution saves to maintain concentration (protects your Hex).",
      ),
  },
  {
    id: "thirsting-blade",
    from: 5,
    name: L("Filo sediento", "Thirsting Blade"),
    desc: () => L("Ataque adicional con tu arma de pacto: 2 ataques por acción de Atacar.", "Extra Attack with your pact weapon: 2 attacks per Attack action."),
  },
  {
    id: "eldritch-smite",
    from: 5,
    name: L("Castigo arcano", "Eldritch Smite"),
    desc: (s) =>
      L(
        `1/turno al acertar con el arma de pacto: gasta un espacio para hacer ${s.smiteDice}d8 de fuerza extra y derribar al objetivo (Enorme o menor).`,
        `1/turn when you hit with your pact weapon: spend a slot for ${s.smiteDice}d8 extra force damage and knock the target prone (Huge or smaller).`,
      ),
  },
  {
    id: "fiendish-vigor",
    from: 5,
    name: L("Vigor infernal", "Fiendish Vigor"),
    desc: () =>
      L("Lanzas Falsa vida sobre ti sin espacio y con el dado al máximo: 12 PG temporales.", "Cast False Life on yourself without a slot, die maximized: 12 temporary HP."),
  },
  {
    id: "lessons-tough",
    from: 7,
    name: L("Lecciones de los primeros (Duro)", "Lessons of the First Ones (Tough)"),
    desc: () => L("Obtienes la dote de origen Duro.", "You gain the Tough origin feat."),
  },
  {
    id: "agonizing-blast",
    from: 8,
    name: L("Descarga agónica", "Agonizing Blast"),
    desc: (s) =>
      L(
        `Sumas +${s.mods.cha} al daño de cada rayo de Descarga sobrenatural.`,
        `Add +${s.mods.cha} to the damage of each Eldritch Blast beam.`,
      ),
  },
  {
    id: "lifedrinker",
    from: 9,
    name: L("Devorador de vida", "Lifedrinker"),
    desc: (s) =>
      L(
        `1/turno al acertar con el arma de pacto: +1d6 necrótico y puedes gastar un dado de golpe para curarte 1d8 + ${s.mods.con}.`,
        `1/turn when you hit with your pact weapon: +1d6 necrotic and you can spend a Hit Die to heal 1d8 + ${s.mods.con}.`,
      ),
  },
  {
    id: "devouring-blade",
    from: 12,
    name: L("Hoja devoradora", "Devouring Blade"),
    desc: () => L("Filo sediento te da 3 ataques en lugar de 2.", "Thirsting Blade grants 3 attacks instead of 2."),
  },
  {
    id: "witch-sight",
    from: 15,
    name: L("Visión bruja", "Witch Sight"),
    desc: () => L("Visión verdadera a 9 m.", "Truesight out to 30 feet."),
  },
  {
    id: "lessons-alert",
    from: 18,
    name: L("Lecciones de los primeros (Alerta)", "Lessons of the First Ones (Alert)"),
    desc: () => L("Obtienes la dote de origen Alerta.", "You gain the Alert origin feat."),
  },
];

export type SpellGroup = "cantrip" | "prepared" | "patron" | "arcanum" | "feature";
export type SpellPick = Timed & { group: SpellGroup; why: Loc };

export const SPELL_PICKS: SpellPick[] = [
  // Cantrips
  { id: "descarga-sobrenatural", from: 1, group: "cantrip", why: L("Ataque a distancia para voladores o enemigos fuera de alcance.", "Ranged attack for flyers or enemies out of reach.") },
  { id: "tanido-por-los-muertos", from: 1, group: "cantrip", why: L("Salvación de Sabiduría contra enemigos con CA alta.", "Wisdom save against high-AC enemies.") },
  { id: "ilusion-menor", from: 4, group: "cantrip", why: L("Distracciones y cobertura falsa.", "Distractions and fake cover.") },
  { id: "mano-de-mago", from: 10, group: "cantrip", why: L("Abrir puertas y activar trampas a distancia.", "Open doors and trigger traps from afar.") },
  // Prepared
  { id: "maleficio", from: 1, group: "prepared", why: L("+1d6 necrótico en cada impacto. Tu conjuro base.", "+1d6 necrotic on every hit. Your staple spell.") },
  { id: "armadura-de-agathys", from: 1, group: "prepared", why: L("PG temporales y daño de frío a quien te golpee. Sin concentración.", "Temp HP and cold damage to whoever hits you. No concentration.") },
  { id: "reprension-infernal", from: 2, group: "prepared", why: L("Reacción: devuelves el golpe con fuego.", "Reaction: strike back with fire.") },
  { id: "paso-brumoso", from: 3, group: "prepared", why: L("Teletransporte de 9 m como acción adicional.", "30-foot bonus-action teleport.") },
  { id: "inmovilizar-persona", from: 4, to: 10, group: "prepared", why: L("Paralizado = críticos automáticos a 1,5 m.", "Paralyzed = automatic crits within 5 feet.") },
  { id: "contrahechizo", from: 5, group: "prepared", why: L("Corta el conjuro de un lanzador enemigo.", "Stop an enemy caster's spell.") },
  { id: "disipar-magia", from: 6, group: "prepared", why: L("Quita maldiciones y efectos mágicos.", "Remove curses and magical effects.") },
  { id: "puerta-dimensional", from: 7, group: "prepared", why: L("Teletransporte largo para ti y un aliado.", "Long teleport for you and an ally.") },
  { id: "destierro", from: 8, group: "prepared", why: L("Saca de la pelea a un enemigo peligroso.", "Remove a dangerous enemy from the fight.") },
  { id: "inmovilizar-monstruo", from: 9, group: "prepared", why: L("Paraliza a cualquier criatura: críticos automáticos.", "Paralyze any creature: automatic crits.") },
  { id: "volar", from: 10, group: "prepared", why: L("Movilidad aérea (sustituye a Inmovilizar persona).", "Aerial mobility (replaces Hold Person).") },
  { id: "estatica-sinaptica", from: 11, group: "prepared", why: L("Daño psíquico en área.", "Area psychic damage.") },
  { id: "imagen-multiple", from: 13, group: "prepared", why: L("Defensa sin concentración.", "Defense without concentration.") },
  { id: "enganar", from: 15, group: "prepared", why: L("Invisibilidad y un doble ilusorio.", "Invisibility and an illusory double.") },
  { id: "circulo-de-teletransportacion", from: 17, group: "prepared", why: L("Viajes rápidos del grupo.", "Fast party travel.") },
  { id: "levantar-maldicion", from: 19, group: "prepared", why: L("Utilidad en campañas de terror.", "Utility in horror campaigns.") },
  // Patron
  { id: "perdicion", from: 3, group: "patron", why: L("Resta 1d4 a ataques y salvaciones enemigas.", "Enemies subtract 1d4 from attacks and saves.") },
  { id: "sordera-ceguera", from: 3, group: "patron", why: L("Ciega a un enemigo sin concentración.", "Blind an enemy without concentration.") },
  { id: "fuerza-fantasmal", from: 3, group: "patron", why: L("Ilusión que daña la mente.", "An illusion that harms the mind.") },
  { id: "rayo-nauseabundo", from: 3, group: "patron", why: L("Daño de veneno a distancia y envenenado.", "Ranged poison damage and Poisoned.") },
  { id: "hablar-con-los-muertos", from: 5, group: "patron", why: L("Interroga cadáveres.", "Interrogate corpses.") },
  { id: "invocar-muerto-viviente", from: 5, group: "patron", why: L("Un espíritu no muerto lucha a tu lado.", "An undead spirit fights beside you.") },
  { id: "invisibilidad-mejorada", from: 7, group: "patron", why: L("Ventaja en todos tus ataques.", "Advantage on all your attacks.") },
  { id: "asesino-fantasmal", from: 7, group: "patron", why: L("Daño psíquico y miedo cada turno.", "Psychic damage and fear every turn.") },
  { id: "caparazon-antivida", from: 9, group: "patron", why: L("Mantiene alejadas a las criaturas vivas.", "Keeps living creatures away.") },
  { id: "nube-aniquiladora", from: 9, group: "patron", why: L("Nube de veneno móvil en área.", "Moving area poison cloud.") },
  // Contact Patron
  { id: "contactar-con-otro-plano", from: 9, group: "feature", why: L("Por Contactar patrón: gratis 1/descanso largo.", "From Contact Patron: free 1/long rest.") },
  // Mystic Arcanum
  { id: "circulo-de-muerte", from: 11, group: "arcanum", why: L("Nivel 6: daño necrótico masivo en área.", "Level 6: massive area necrotic damage.") },
  { id: "dedo-de-la-muerte", from: 13, group: "arcanum", why: L("Nivel 7: el humanoide que mate se alza como zombi.", "Level 7: a humanoid it kills rises as a zombie.") },
  { id: "palabra-de-poder-aturdir", from: 15, group: "arcanum", why: L("Nivel 8: aturde a un enemigo de 150 PG o menos.", "Level 8: stuns an enemy with 150 HP or fewer.") },
  { id: "presciencia", from: 17, group: "arcanum", why: L("Nivel 9: ventaja en todo durante 8 horas.", "Level 9: advantage on everything for 8 hours.") },
];

export const SPELL_SLUGS = SPELL_PICKS.map((p) => p.id);

export type Gear = Timed & { name: Loc };

export const GEAR: Gear[] = [
  { id: "studded", from: 1, to: 4, name: L("Armadura de cuero tachonado", "Studded leather armor") },
  { id: "scale", from: 4, to: 9, name: L("Cota de escamas o coraza", "Scale mail or breastplate") },
  { id: "half-plate", from: 9, name: L("Media armadura", "Half plate") },
  { id: "shield", from: 8, name: L("Escudo", "Shield") },
  { id: "pact-sword", from: 1, name: L("Espada larga de pacto (conjurada)", "Pact longsword (conjured)") },
  { id: "daggers", from: 1, name: L("2 dagas", "2 daggers") },
  { id: "pack", from: 1, name: L("Paquete de explorador, canalizador arcano, raciones, cuerda y antorchas", "Explorer's pack, arcane focus, rations, rope and torches") },
];

export type Attack = { name: Loc; hit: Loc; damage: Loc; notes: Loc };

export function getAttacks(s: Stats): Attack[] {
  const atk = L(signed(s.spellAttack), signed(s.spellAttack));
  const list: Attack[] = [
    {
      name: L(
        `Espada larga de pacto${s.level < 8 ? " (a dos manos)" : " (a una mano)"}${s.attacks > 1 ? ` ×${s.attacks}` : ""}`,
        `Pact longsword${s.level < 8 ? " (two-handed)" : " (one-handed)"}${s.attacks > 1 ? ` ×${s.attacks}` : ""}`,
      ),
      hit: atk,
      damage: L(`${s.weaponDie} + ${s.mods.cha} necrótico`, `${s.weaponDie} + ${s.mods.cha} necrotic`),
      notes: L(
        [
          "+1d6 con Maleficio",
          s.level >= 9 ? "+1d6 Devorador de vida (1/turno)" : "",
          s.smiteDice ? `+${s.smiteDice}d8 fuerza con Castigo arcano` : "",
          s.level >= 6 ? "+1 dado en Forma del terror" : "",
        ]
          .filter(Boolean)
          .join(" · "),
        [
          "+1d6 with Hex",
          s.level >= 9 ? "+1d6 Lifedrinker (1/turn)" : "",
          s.smiteDice ? `+${s.smiteDice}d8 force with Eldritch Smite` : "",
          s.level >= 6 ? "+1 die in Form of Dread" : "",
        ]
          .filter(Boolean)
          .join(" · "),
      ),
    },
    {
      name: L(
        `Descarga sobrenatural${s.blastBeams > 1 ? ` (${s.blastBeams} rayos)` : ""}`,
        `Eldritch Blast${s.blastBeams > 1 ? ` (${s.blastBeams} beams)` : ""}`,
      ),
      hit: atk,
      damage: L(
        `1d10${s.level >= 8 ? ` + ${s.mods.cha}` : ""} fuerza por rayo`,
        `1d10${s.level >= 8 ? ` + ${s.mods.cha}` : ""} force per beam`,
      ),
      notes: L("Alcance 36 m", "Range 120 ft."),
    },
    {
      name: L("Tañido por los muertos", "Toll the Dead"),
      hit: L(`CD ${s.spellDc} (SAB)`, `DC ${s.spellDc} (WIS)`),
      damage: L(
        `${s.tollDice}d8 necrótico (${s.tollDice}d12 si está herido)`,
        `${s.tollDice}d8 necrotic (${s.tollDice}d12 if hurt)`,
      ),
      notes: L("Salvación de Sabiduría, alcance 18 m", "Wisdom save, range 60 ft."),
    },
  ];
  return list;
}

export const LEVEL_TIPS: Loc[] = [
  L("Conjura la espada antes del combate. Maleficio sobre el enemigo más duro y deja que el guerrero reciba los primeros golpes.", "Conjure your sword before combat. Hex the toughest enemy and let the fighter take the first hits."),
  L("Armadura de sombras te da CA 14 gratis. Usa Astucia mágica tras un combate duro si no podéis descansar.", "Armor of Shadows gives you AC 14 for free. Use Magical Cunning after a hard fight if you can't rest."),
  L("Alterna Maleficio y Forma del terror como acción adicional. Un enemigo asustado tiene desventaja al atacarte.", "Alternate Hex and Form of Dread as your bonus action. A frightened enemy has disadvantage attacking you."),
  L("Compra cota de escamas o coraza (CA 16). Inmovilizar persona hace que los ataques a 1,5 m sean críticos.", "Buy scale mail or a breastplate (AC 16). Hold Person makes attacks within 5 feet critical hits."),
  L("Dos ataques y Castigo arcano: tu gran salto de daño. Maleficio con espacio de nivel 3 dura 8 horas.", "Two attacks and Eldritch Smite: your big damage jump. Hex with a level 3 slot lasts 8 hours."),
  L("Tu necrótico ignora la resistencia y en Forma del terror añade un dado extra una vez por turno.", "Your necrotic damage ignores resistance and adds an extra die once per turn in Form of Dread."),
  L("Duro te da +14 PG. Invisibilidad mejorada da ventaja en todos tus ataques, pero te quita la concentración de Maleficio.", "Tough gives you +14 HP. Greater Invisibility gives advantage on all your attacks, but costs Hex's concentration."),
  L("Pasa a espada y escudo (CA 18). Ya puedes lanzar Contrahechizo y Reprensión infernal con las manos ocupadas.", "Switch to sword and shield (AC 18). You can now cast Counterspell and Hellish Rebuke with full hands."),
  L("Espacios de nivel 5: Maleficio dura 24 horas y Castigo arcano hace 6d8. Compra una media armadura.", "Level 5 slots: Hex lasts 24 hours and Eldritch Smite deals 6d8. Buy half plate."),
  L("Si caes a 0 PG, Cáscara necrótica estalla y te levanta. Con ventaja en salvaciones contra muerte eres casi imposible de rematar.", "If you drop to 0 HP, Necrotic Husk bursts and you get back up. With advantage on death saves you're almost impossible to finish off."),
  L("Tercer espacio: puedes usar Castigo arcano dos veces por combate. Círculo de muerte contra grupos.", "Third slot: you can Eldritch Smite twice per fight. Circle of Death against groups."),
  L("Tres ataques por turno. Con Castigo arcano y Forma del terror superas los 70 de daño medio.", "Three attacks per turn. With Eldritch Smite and Form of Dread you exceed 70 average damage."),
  L("Dedo de la muerte convierte al humanoide que mates en un zombi a tus órdenes.", "Finger of Death turns a humanoid it kills into a zombie under your command."),
  L("En Forma del terror vuelas y resistes el daño físico: plántate en medio de los enemigos.", "In Form of Dread you fly and resist physical damage: plant yourself among the enemies."),
  L("Visión bruja revela invisibles e ilusiones. Palabra de poder: aturdir deja al jefe a merced del grupo.", "Witch Sight reveals the invisible and illusions. Power Word Stun leaves the boss at the party's mercy."),
  L("CON 17: +16 PG. Sigue pidiendo descansos cortos: es cuando recargas.", "CON 17: +16 HP. Keep asking for short rests: that's when you recharge."),
  L("Lanza Presciencia antes del combate final: ventaja en todo durante 8 horas, sin concentración.", "Cast Foresight before the final fight: advantage on everything for 8 hours, no concentration."),
  L("Con Alerta actúas casi siempre primero y puedes intercambiar la iniciativa con un aliado.", "With Alert you almost always go first and can swap Initiative with an ally."),
  L("Don de la fortaleza: +40 PG. Superas los 250 PG.", "Boon of Fortitude: +40 HP. You exceed 250 HP."),
  L("Astucia mágica recupera todos los espacios: hasta 8 espacios de nivel 5 entre descansos largos.", "Magical Cunning restores all slots: up to 8 level 5 slots between long rests."),
];
