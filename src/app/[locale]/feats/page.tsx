import { getTranslations, setRequestLocale } from "next-intl/server";
import { getFeats } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { FilteredList } from "@/components/FilteredList";
import { PageHeader } from "@/components/ui";

type Props = { params: Promise<{ locale: string }> };

export default async function FeatsPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const feats = await getFeats();

  const categories = [
    ...new Map(
      feats.map((f) => [t(f.category, locale), t(f.category, locale)]),
    ).entries(),
  ].map(([value, label]) => ({ value, label }));

  const items = feats.map((feat) => ({
    slug: feat.slug,
    title: t(feat.name, locale),
    subtitle: t(feat.category, locale),
    href: `/feats/${feat.slug}`,
    badge: feat.source === "ravenloft" ? messages("sources.ravenloftShort") : undefined,
    filterValues: {
      category: t(feat.category, locale),
      source: messages(`sources.${feat.source}`),
    },
  }));

  const sourceOptions = [...new Set(feats.map((x) => x.source))].map((src) => ({
    value: messages(`sources.${src}`),
    label: messages(`sources.${src}`),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={messages("nav.compendium")}
        title={messages("feats.title")}
        subtitle={messages("feats.subtitle")}
      />
      <FilteredList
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
            key: "category",
            label: messages("common.category"),
            options: categories,
          },
        ]}
      />
    </div>
  );
}
