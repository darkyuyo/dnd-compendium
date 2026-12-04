import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSubclassBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { DetailPage, FeatureList, SectionTitle } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function SubclassDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const subclass = await getSubclassBySlug(slug);
  if (!subclass) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/subclasses"
      backLabel={messages("nav.subclasses")}
      eyebrow={messages("nav.subclasses")}
      title={t(subclass.name, locale)}
      subtitle={
        <>
          {messages("subclasses.class")}:{" "}
          <Link
            href={`/classes/${subclass.classSlug}`}
            className="not-italic font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
          >
            {t(subclass.className, locale)}
          </Link>
        </>
      }
    >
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
