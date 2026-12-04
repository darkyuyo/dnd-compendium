import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getFeatBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { DetailPage, SourceBadge, SourceNotice, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function FeatDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const feat = await getFeatBySlug(slug);
  if (!feat) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/feats"
      backLabel={messages("nav.feats")}
      eyebrow={messages("nav.feats")}
      title={t(feat.name, locale)}
      badge={<SourceBadge source={feat.source} label={messages("sources.ravenloftShort")} />}
      subtitle={t(feat.category, locale)}
    >
      <SourceNotice source={feat.source} text={messages("sources.ravenloftNotice")} />
      {feat.prerequisite ? (
        <StatGrid
          items={[
            {
              label: messages("feats.prerequisite"),
              value: t(feat.prerequisite, locale),
              wide: true,
            },
          ]}
        />
      ) : null}
      <RichText text={t(feat.description, locale)} />
    </DetailPage>
  );
}
