import { sourceBadge } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSpecies } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { FilteredList } from "@/components/FilteredList";
import { PageHeader } from "@/components/ui";

type Props = { params: Promise<{ locale: string }> };

export default async function SpeciesPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const species = await getSpecies();

  const items = species.map((s) => ({
    slug: s.slug,
    title: t(s.name, locale),
    subtitle: `${t(s.size, locale)} · ${t(s.speed, locale)}`,
    href: `/species/${s.slug}`,
    image: contentImage("species", s.slug)?.src,
    filterValues: { source: messages(`sources.${s.source}`) },
    ...sourceBadge(messages, s.source),
  }));

  const sourceOptions = [...new Set(species.map((x) => x.source))].map((src) => ({
    value: messages(`sources.${src}`),
    label: messages(`sources.${src}`),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={messages("nav.compendium")}
        title={messages("species.title")}
        subtitle={messages("species.subtitle")}
      />
      <FilteredList
        items={items}
        searchPlaceholder={messages("common.search")}
        allLabel={messages("common.all")}
        noResults={messages("common.noResults")}
        filters={sourceOptions.length > 1 ? [
          {
            key: "source",
            label: messages("sources.label"),
            options: sourceOptions,
          },
        ] : []}
      />
    </div>
  );
}
