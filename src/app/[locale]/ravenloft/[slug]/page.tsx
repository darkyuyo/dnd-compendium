import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GuideContent } from "@/components/GuideContent";
import { DetailPage, SourceNotice } from "@/components/ui";
import type { Locale } from "@/i18n/routing";
import { getRavenloftPage } from "@/lib/content";
import { t } from "@/lib/localized";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function RavenloftDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const result = await getRavenloftPage(slug, locale);
  if (!result) notFound();

  const messages = await getTranslations();
  const { page, markdown } = result;

  return (
    <DetailPage
      backHref="/ravenloft"
      backLabel={messages("ravenloft.title")}
      eyebrow={messages(page.kind === "domain" ? "ravenloft.domains" : "ravenloft.guides")}
      title={t(page.title, locale)}
      subtitle={t(page.subtitle, locale)}
    >
      <SourceNotice
        source="ravenloft"
        text={`${messages("ravenloft.spoiler")} ${messages("ravenloft.notice")}`}
      />
      <GuideContent markdown={markdown} />
    </DetailPage>
  );
}
