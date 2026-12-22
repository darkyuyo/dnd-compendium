import { notFound } from "next/navigation";
import { sourceShort, sourceNotice } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getBackgroundBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { ContentFigure, DetailPage, SourceBadge, SourceNotice, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function BackgroundDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const background = await getBackgroundBySlug(slug);
  if (!background) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/backgrounds"
      backLabel={messages("nav.backgrounds")}
      eyebrow={messages("nav.backgrounds")}
      title={t(background.name, locale)}
      badge={<SourceBadge source={background.source} label={sourceShort(messages, background.source)} />}
    >
      <ContentFigure image={contentImage("backgrounds", background.slug)} alt={t(background.name, locale)} />
      <SourceNotice source={background.source} text={sourceNotice(messages, background.source)} />
      <RichText text={t(background.description, locale)} />
      <StatGrid
        items={[
          {
            label: messages("backgrounds.abilityScores"),
            value: t(background.abilityScores, locale),
          },
          { label: messages("backgrounds.feat"), value: t(background.feat, locale) },
          {
            label: messages("backgrounds.skills"),
            value: t(background.skillProficiencies, locale),
          },
          {
            label: messages("backgrounds.tools"),
            value: background.toolProficiencies
              ? t(background.toolProficiencies, locale)
              : "",
          },
          {
            label: messages("backgrounds.equipment"),
            value: t(background.equipment, locale),
            wide: true,
          },
        ]}
      />
    </DetailPage>
  );
}
