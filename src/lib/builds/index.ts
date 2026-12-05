import type { Build } from "./common";
import { lightClericBuild } from "./light-cleric";
import { undeadWarlockBuild } from "./undead-warlock";
import { zealotBarbarianBuild } from "./zealot-barbarian";

export const BUILDS: Record<string, Build> = {
  [undeadWarlockBuild.id]: undeadWarlockBuild,
  [lightClericBuild.id]: lightClericBuild,
  [zealotBarbarianBuild.id]: zealotBarbarianBuild,
};

export type BuildId = keyof typeof BUILDS;

export function getBuild(id: string): Build {
  const build = BUILDS[id];
  if (!build) throw new Error(`Unknown build: ${id}`);
  return build;
}
