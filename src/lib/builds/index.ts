import type { Build } from "./common";
import { lightClericBuild } from "./light-cleric";
import { undeadWarlockBuild } from "./undead-warlock";
import { zealotBarbarianBuild } from "./zealot-barbarian";
import { fiendWarlockBuild } from "./fiend-warlock";
import { shadowSorcererBuild } from "./shadow-sorcerer";
import { hunterRangerBuild } from "./hunter-ranger";
import { spiritsBardBuild } from "./spirits-bard";
import { abjurerWizardBuild } from "./abjurer-wizard";
import { championFighterBuild } from "./champion-fighter";

export const BUILDS: Record<string, Build> = {
  [undeadWarlockBuild.id]: undeadWarlockBuild,
  [lightClericBuild.id]: lightClericBuild,
  [zealotBarbarianBuild.id]: zealotBarbarianBuild,
  [fiendWarlockBuild.id]: fiendWarlockBuild,
  [shadowSorcererBuild.id]: shadowSorcererBuild,
  [hunterRangerBuild.id]: hunterRangerBuild,
  [spiritsBardBuild.id]: spiritsBardBuild,
  [abjurerWizardBuild.id]: abjurerWizardBuild,
  [championFighterBuild.id]: championFighterBuild,
};

export type BuildId = keyof typeof BUILDS;

export function getBuild(id: string): Build {
  const build = BUILDS[id];
  if (!build) throw new Error(`Unknown build: ${id}`);
  return build;
}
