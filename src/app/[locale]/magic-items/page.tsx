import { getTranslations, setRequestLocale } from "next-intl/server";
import { FilteredList } from "@/components/FilteredList";
import { PageHeader } from "@/components/ui";
import type { Locale } from "@/i18n/routing";
import { getMagicItems } from "@/lib/content";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import { sourceBadge } from "@/lib/sources";
import { MAGIC_ITEM_CATEGORIES, MAGIC_ITEM_RARITIES } from "@/lib/types";

type Props = { params: Promise<{ locale: string }> };

export default async function MagicItemsPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const magicItems = await getMagicItems();

  const items = magicItems.map((item) => ({
    slug: item.slug,
    title: t(item.name, locale),
    subtitle: [
      messages(`magicItems.categories.${item.category}`),
      item.rarity.map((r) => messages(`magicItems.rarities.${r}`)).join(", "),
      item.aka,
    ]
      .filter(Boolean)
      .join(" · "),
    href: `/magic-items/${item.slug}`,
    image: contentImage("magic-items", item.slug)?.src,
    ...sourceBadge(messages, item.source),
    filterValues: {
      rarity: item.rarity,
      category: item.category,
      attunement: item.attunement ? "yes" : "no",
      source: item.source,
    },
  }));

  const sources = [...new Set(magicItems.map((i) => i.source))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={messages("nav.gear")}
        title={messages("magicItems.title")}
        subtitle={messages("magicItems.subtitle")}
      />
      <FilteredList
        items={items}
        imageStyle="thumb"
        searchPlaceholder={messages("common.search")}
        allLabel={messages("common.all")}
        noResults={messages("common.noResults")}
        filters={[
          {
            key: "rarity",
            label: messages("magicItems.rarity"),
            options: MAGIC_ITEM_RARITIES.map((value) => ({
              value,
              label: messages(`magicItems.rarities.${value}`),
            })),
          },
          {
            key: "category",
            label: messages("magicItems.type"),
            options: MAGIC_ITEM_CATEGORIES.map((value) => ({
              value,
              label: messages(`magicItems.categories.${value}`),
            })),
          },
          {
            key: "attunement",
            label: messages("magicItems.attunement"),
            options: (["yes", "no"] as const).map((value) => ({
              value,
              label: messages(`magicItems.${value}`),
            })),
          },
          {
            key: "source",
            label: messages("sources.label"),
            options: sources.map((value) => ({
              value,
              label: messages(`sources.${value}`),
            })),
          },
        ]}
      />
    </div>
  );
}
