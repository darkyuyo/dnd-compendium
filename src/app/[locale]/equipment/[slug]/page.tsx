import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getEquipmentBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import { sourceNotice } from "@/lib/sources";
import type { Locale } from "@/i18n/routing";
import { DetailPage, SourceNotice, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function EquipmentDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const item = await getEquipmentBySlug(slug);
  if (!item) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/equipment"
      backLabel={messages("nav.equipment")}
      eyebrow={messages("nav.equipment")}
      title={t(item.name, locale)}
      subtitle={t(item.category, locale)}
    >
      <SourceNotice source={item.source} text={sourceNotice(messages, item.source)} />
      <StatGrid
        items={[
          { label: messages("equipment.cost"), value: item.cost },
          { label: messages("equipment.weight"), value: item.weight },
        ]}
      />
      <RichText text={t(item.description, locale)} />
    </DetailPage>
  );
}
