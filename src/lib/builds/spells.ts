import { getSpells } from "@/lib/content";
import type { Locale } from "@/i18n/routing";
import type { Build } from "./common";

export type SheetSpell = {
  name: string;
  level: number;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  description: string;
};

/** Compendium data for the spells a build uses, in one language. */
export async function loadBuildSpells(build: Build, locale: Locale): Promise<Record<string, SheetSpell>> {
  const wanted = new Set(build.spellPicks.map((p) => p.id));
  const out: Record<string, SheetSpell> = {};
  for (const sp of await getSpells()) {
    if (!wanted.has(sp.slug)) continue;
    out[sp.slug] = {
      name: sp.name[locale] || sp.name.es,
      level: sp.level,
      castingTime: sp.castingTime[locale] || sp.castingTime.es,
      range: sp.range[locale] || sp.range.es,
      components: sp.components,
      duration: sp.duration[locale] || sp.duration.es,
      description: sp.description[locale] || sp.description.es,
    };
  }
  return out;
}
