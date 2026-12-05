import type { Build } from "./common";
import { lightClericBuild } from "./light-cleric";
import { undeadWarlockBuild } from "./undead-warlock";

export const BUILDS: Record<string, Build> = {
  [undeadWarlockBuild.id]: undeadWarlockBuild,
  [lightClericBuild.id]: lightClericBuild,
};

export type BuildId = keyof typeof BUILDS;

export function getBuild(id: string): Build {
  const build = BUILDS[id];
  if (!build) throw new Error(`Unknown build: ${id}`);
  return build;
}
