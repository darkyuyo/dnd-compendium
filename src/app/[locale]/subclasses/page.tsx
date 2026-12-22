import { sourceBadge } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSubclasses } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { FilteredList } from "@/components/FilteredList";
import { PageHeader } from "@/components/ui";

type Props = { params: Promise<{ locale: string }> };

export default async function SubclassesPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const subclasses = await getSubclasses();

  const items = subclasses.map((sc) => ({
    slug: sc.slug,
    title: t(sc.name, locale),
    subtitle: t(sc.className, locale),
    href: `/subclasses/${sc.slug}`,
    image: contentImage("subclasses", sc.slug)?.src,
    filterValues: { source: messages(`sources.${sc.source}`) },
    ...sourceBadge(messages, sc.source),
  }));

  const sourceOptions = [...new Set(subclasses.map((x) => x.source))].map((src) => ({
    value: messages(`sources.${src}`),
    label: messages(`sources.${src}`),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={messages("nav.compendium")}
        title={messages("subclasses.title")}
        subtitle={messages("subclasses.subtitle")}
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
