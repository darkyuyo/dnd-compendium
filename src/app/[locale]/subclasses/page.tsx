import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSubclasses } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { FilteredList } from "@/components/FilteredList";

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
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-[var(--accent)]">
          {messages("subclasses.title")}
        </h1>
        <p className="mt-2 text-[var(--muted)]">{messages("subclasses.subtitle")}</p>
      </header>
      <FilteredList
        items={items}
        searchPlaceholder={messages("common.search")}
        allLabel={messages("common.all")}
        noResults={messages("common.noResults")}
      />
    </div>
  );
}
