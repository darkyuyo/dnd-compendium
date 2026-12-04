import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getArmorBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { DetailPage, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function ArmorDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const item = await getArmorBySlug(slug);
  if (!item) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/armor"
      backLabel={messages("nav.armor")}
      eyebrow={messages("nav.armor")}
      title={t(item.name, locale)}
      subtitle={t(item.category, locale)}
    >
      <StatGrid
        items={[
          { label: messages("armor.armorClass"), value: item.armorClass },
          { label: messages("armor.strength"), value: item.strength },
          {
            label: messages("armor.stealth"),
            value: item.stealth ? t(item.stealth, locale) : "",
          },
          { label: messages("armor.cost"), value: item.cost },
          { label: messages("armor.weight"), value: item.weight },
        ]}
      />
      <RichText text={t(item.description, locale)} />
    </DetailPage>
  );
}
