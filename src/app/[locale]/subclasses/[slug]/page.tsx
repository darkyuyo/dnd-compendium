import { notFound } from "next/navigation";
import { sourceShort, sourceNotice } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getClassBySlug, getSubclassBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { ContentFigure, DetailPage, FeatureList, SectionTitle, SourceBadge, SourceNotice } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function SubclassDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const subclass = await getSubclassBySlug(slug);
  if (!subclass) notFound();
  const messages = await getTranslations();
  const parentClass = await getClassBySlug(subclass.classSlug);

  return (
    <DetailPage
      backHref="/subclasses"
      backLabel={messages("nav.subclasses")}
      eyebrow={messages("nav.subclasses")}
      title={t(subclass.name, locale)}
      badge={<SourceBadge source={subclass.source} label={sourceShort(messages, subclass.source)} />}
      subtitle={
        <>
          {messages("subclasses.class")}:{" "}
          {parentClass ? (
            <Link
              href={`/classes/${subclass.classSlug}`}
              className="not-italic font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
            >
              {t(subclass.className, locale)}
            </Link>
          ) : (
            <span className="not-italic font-semibold">{t(subclass.className, locale)}</span>
          )}
        </>
      }
    >
      <ContentFigure image={contentImage("subclasses", subclass.slug)} alt={t(subclass.name, locale)} />
      <SourceNotice source={subclass.source} text={sourceNotice(messages, subclass.source)} />
      <RichText text={t(subclass.description, locale)} />

      <section className="space-y-4">
        <SectionTitle>{messages("subclasses.features")}</SectionTitle>
        <FeatureList
          levelLabel={messages("common.level")}
          features={subclass.features.map((f) => ({
            level: f.level,
            name: t(f.name, locale),
            description: t(f.description, locale),
          }))}
        />
      </section>
    </DetailPage>
  );
}
