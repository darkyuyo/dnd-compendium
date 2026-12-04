import { setRequestLocale } from "next-intl/server";
import { getSpells } from "@/lib/content";
import { SPELL_SLUGS } from "@/lib/undead-warlock-build";
import { UndeadWarlockSheet, type SheetSpell } from "@/components/UndeadWarlockSheet";
import type { Locale } from "@/i18n/routing";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ level?: string }>;
};

export default async function UndeadWarlockSheetPage({ params, searchParams }: Props) {
  const { locale: localeParam } = await params;
  const { level } = await searchParams;
  const locale = localeParam as Locale;
  setRequestLocale(locale);

  const wanted = new Set(SPELL_SLUGS);
  const spells: Record<string, SheetSpell> = {};
  for (const sp of await getSpells()) {
    if (!wanted.has(sp.slug)) continue;
    spells[sp.slug] = {
      name: sp.name[locale] || sp.name.es,
      level: sp.level,
      school: sp.school[locale] || sp.school.es,
      castingTime: sp.castingTime[locale] || sp.castingTime.es,
      range: sp.range[locale] || sp.range.es,
      components: sp.components,
      duration: sp.duration[locale] || sp.duration.es,
      description: sp.description[locale] || sp.description.es,
    };
  }

  return (
    <div className="mx-auto max-w-5xl">
      <UndeadWarlockSheet locale={locale} spells={spells} initialLevel={Number(level) || 1} />
    </div>
  );
}
