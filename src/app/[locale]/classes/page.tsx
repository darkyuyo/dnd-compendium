import { getTranslations, setRequestLocale } from "next-intl/server";
import { getClasses } from "@/lib/content";
import { t } from "@/lib/localized";
import { sourceBadge } from "@/lib/sources";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { FilteredList } from "@/components/FilteredList";
import { PageHeader } from "@/components/ui";

type Props = { params: Promise<{ locale: string }> };

export default async function ClassesPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const classes = await getClasses();

  const items = classes.map((c) => ({
    slug: c.slug,
    title: t(c.name, locale),
    subtitle: `${messages("classes.hitDie")} ${c.hitDie} · ${t(c.primaryAbility, locale)}`,
    tag: c.hitDie.replace(/^1/, ""),
    href: `/classes/${c.slug}`,
    ...sourceBadge(messages, c.source),
    image: contentImage("classes", c.slug)?.src,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={messages("nav.compendium")}
        title={messages("classes.title")}
        subtitle={messages("classes.subtitle")}
      />
      <FilteredList
        items={items}
        searchPlaceholder={messages("common.search")}
        allLabel={messages("common.all")}
        noResults={messages("common.noResults")}
      />
    </div>
  );
}
