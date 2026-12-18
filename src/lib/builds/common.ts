// Shared types and helpers for the interactive level-by-level character sheets
// shown in the guides. Each build (one file per character) describes its
// levels with these types and the CharacterBuildSheet component draws them.

export type Loc = { es: string; en: string };
export const L = (es: string, en: string): Loc => ({ es, en });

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

export const SKILLS: { key: string; name: Loc; ability: Ability }[] = [
  { key: "acrobatics", name: L("Acrobacias", "Acrobatics"), ability: "dex" },
  { key: "arcana", name: L("Conocimiento arcano", "Arcana"), ability: "int" },
  { key: "athletics", name: L("Atletismo", "Athletics"), ability: "str" },
  { key: "deception", name: L("Engaño", "Deception"), ability: "cha" },
  { key: "history", name: L("Historia", "History"), ability: "int" },
  { key: "insight", name: L("Perspicacia", "Insight"), ability: "wis" },
  { key: "intimidation", name: L("Intimidación", "Intimidation"), ability: "cha" },
  { key: "investigation", name: L("Investigación", "Investigation"), ability: "int" },
  { key: "medicine", name: L("Medicina", "Medicine"), ability: "wis" },
  { key: "nature", name: L("Naturaleza", "Nature"), ability: "int" },
  { key: "perception", name: L("Percepción", "Perception"), ability: "wis" },
  { key: "performance", name: L("Interpretación", "Performance"), ability: "cha" },
  { key: "persuasion", name: L("Persuasión", "Persuasion"), ability: "cha" },
  { key: "religion", name: L("Religión", "Religion"), ability: "int" },
  { key: "sleight", name: L("Juego de manos", "Sleight of Hand"), ability: "dex" },
  { key: "stealth", name: L("Sigilo", "Stealth"), ability: "dex" },
  { key: "survival", name: L("Supervivencia", "Survival"), ability: "wis" },
  { key: "animal", name: L("Trato con animales", "Animal Handling"), ability: "wis" },
];

export const modOf = (score: number) => Math.floor((score - 10) / 2);
export const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
export const pbFor = (level: number) => 2 + Math.floor((level - 1) / 4);
export const modsOf = (scores: Record<Ability, number>) =>
  Object.fromEntries(ABILITIES.map((a) => [a, modOf(scores[a])])) as Record<Ability, number>;

/** Something gained at level `from` and dropped (replaced) at level `to`. */
export type Timed = { id: string; from: number; to?: number };
export const isActive = (item: Timed, level: number) =>
  item.from <= level && (item.to === undefined || level < item.to);

export type BaseStats = {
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
  /** Spell slots by slot level, only levels with at least one slot. */
  slots: { level: number; count: number }[];
};

export type StatTile = { label: Loc; value: string; sub?: Loc };

export type Feature<S extends BaseStats> = Timed & {
  source: string;
  name: Loc;
  desc: (s: S) => Loc;
};

export type Option<S extends BaseStats> = Timed & { name: Loc; desc: (s: S) => Loc };

export type SpellPick = Timed & {
  group: string;
  why: Loc;
  /** Name to show if the spell isn't in the compendium. */
  name?: Loc;
};

export type Gear = Timed & { name: Loc };

export type Attack = { name: Loc; hit: Loc; damage: Loc; notes: Loc };

export type DamageSummary = {
  items: { label: Loc; value: number | null }[];
  note: Loc;
};

export type Build<S extends BaseStats = BaseStats> = {
  id: string;
  guideHref: string;
  title: Loc;
  subtitle: Loc;
  hitDie: number;
  saveProficiencies: Ability[];
  /** Level from which the character is proficient in every saving throw (monk's Disciplined Survivor). */
  allSavesFrom?: number;
  skillProficiencies: string[];
  /** Skills with Expertise (double proficiency) and the level they gain it. */
  skillExpertise?: { key: string; from: number }[];
  /** Level from which non-proficient skills add half the proficiency bonus (Jack of All Trades). */
  halfProficiencyFrom?: number;
  getStats: (level: number) => S;
  /** Extra tiles for the combat block (class resources, etc.). */
  resources: (s: S) => StatTile[];
  features: Feature<S>[];
  featureSources: { key: string; label: Loc }[];
  /** Class-specific picks such as warlock invocations. */
  options?: { title: Loc; items: Option<S>[] };
  spellGroups: { key: string; label: Loc }[];
  spellPicks: SpellPick[];
  gear: Gear[];
  getAttacks: (s: S) => Attack[];
  damage: (s: S) => DamageSummary;
  tips: Loc[];
};

/** Erases the stats type so builds can share one registry. */
export const asBuild = <S extends BaseStats>(b: Build<S>) => b as unknown as Build;
