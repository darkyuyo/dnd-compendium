import { sourceBadge } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getMonsters } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { FilteredList } from "@/components/FilteredList";
import { PageHeader } from "@/components/ui";

type Props = { params: Promise<{ locale: string }> };

/** "Bestia (dinosaurio)" → "Bestia", "Muerto viviente" stays whole, "Enjambre de bestias…" → "Enjambre". */
function baseType(type: string): string {
  const base = type.replace(/\s*\(.*\)\s*$/, "").trim();
  return /^(enjambre|swarm)/i.test(base) ? base.split(" ")[0] : base || type;
}

export default async function MonstersPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const monsters = await getMonsters();

  const types = [
    ...new Map(
      monsters.map((m) => {
        const typeName = baseType(t(m.type, locale));
        return [typeName, typeName];
      }),
    ).entries(),
  ].map(([value, label]) => ({ value, label }));

  const items = monsters.map((monster) => ({
    slug: monster.slug,
    title: t(monster.name, locale),
    subtitle: t(monster.type, locale),
    tag: monster.challengeRating,
    href: `/monsters/${monster.slug}`,
    image: contentImage("monsters", monster.slug)?.src,
    ...sourceBadge(messages, monster.source),
    filterValues: {
      source: messages(`sources.${monster.source}`),
      type: baseType(t(monster.type, locale)),
    },
  }));

  const sourceOptions = [...new Set(monsters.map((x) => x.source))].map((src) => ({
    value: messages(`sources.${src}`),
    label: messages(`sources.${src}`),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={messages("nav.compendium")}
        title={messages("monsters.title")}
        subtitle={messages("monsters.subtitle")}
      />
      <FilteredList
        imageStyle="thumb"
        items={items}
        searchPlaceholder={messages("common.search")}
        allLabel={messages("common.all")}
        noResults={messages("common.noResults")}
        filters={[
          {
            key: "source",
            label: messages("sources.label"),
            options: sourceOptions,
          },
          {
            key: "type",
            label: messages("common.type"),
            options: types,
          },
        ]}
      />
    </div>
  );
}
