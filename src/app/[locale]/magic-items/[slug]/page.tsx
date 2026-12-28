import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RichText } from "@/components/RichText";
import { ContentFigure, DetailPage, SourceBadge, SourceNotice, StatGrid } from "@/components/ui";
import type { Locale } from "@/i18n/routing";
import { getMagicItemBySlug } from "@/lib/content";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import { sourceNotice, sourceShort } from "@/lib/sources";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function MagicItemDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const item = await getMagicItemBySlug(slug);
  if (!item) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/magic-items"
      backLabel={messages("nav.magicItems")}
      eyebrow={messages("nav.magicItems")}
      title={t(item.name, locale)}
      subtitle={t(item.type, locale)}
      badge={<SourceBadge source={item.source} label={sourceShort(messages, item.source)} />}
    >
      <SourceNotice source={item.source} text={sourceNotice(messages, item.source)} />
      <ContentFigure image={contentImage("magic-items", item.slug)} alt={t(item.name, locale)} />
      <StatGrid
        items={[
          {
            label: messages("magicItems.rarity"),
            value: item.rarity.map((r) => messages(`magicItems.rarities.${r}`)).join(", "),
          },
          {
            label: messages("magicItems.attunement"),
            value: messages(item.attunement ? "magicItems.yes" : "magicItems.no"),
          },
        ]}
      />
      <RichText text={t(item.description, locale)} />
    </DetailPage>
  );
}
