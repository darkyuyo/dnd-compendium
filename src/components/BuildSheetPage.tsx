import { CharacterBuildSheet } from "@/components/CharacterBuildSheet";
import { getBuild } from "@/lib/builds";
import { loadBuildSpells } from "@/lib/builds/spells";
import type { Locale } from "@/i18n/routing";

type Props = { buildId: string; locale: Locale; level?: string };

/** Server wrapper: loads the build's spells from the compendium and renders the sheet. */
export async function BuildSheetPage({ buildId, locale, level }: Props) {
  const spells = await loadBuildSpells(getBuild(buildId), locale);
  return (
    <div className="mx-auto max-w-5xl">
      <CharacterBuildSheet buildId={buildId} locale={locale} spells={spells} initialLevel={Number(level) || 1} />
    </div>
  );
}
