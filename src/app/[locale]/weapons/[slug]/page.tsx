import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getWeaponBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { Badge, DetailPage, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function WeaponDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const weapon = await getWeaponBySlug(slug);
  if (!weapon) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/weapons"
      backLabel={messages("nav.weapons")}
      eyebrow={messages("nav.weapons")}
      title={t(weapon.name, locale)}
      subtitle={t(weapon.category, locale)}
    >
      <StatGrid
        items={[
          {
            label: messages("weapons.damage"),
            value: `${weapon.damage} ${t(weapon.damageType, locale)}`,
          },
          {
            label: messages("weapons.mastery"),
            value: weapon.mastery ? t(weapon.mastery, locale) : "",
          },
          { label: messages("weapons.cost"), value: weapon.cost },
          { label: messages("weapons.weight"), value: weapon.weight },
        ]}
      />

      {weapon.properties.length > 0 ? (
        <div className="space-y-2">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
            {messages("weapons.properties")}
          </p>
          <div className="flex flex-wrap gap-2">
            {weapon.properties.map((p, i) => (
              <Badge key={i} tone="accent">
                {t(p, locale)}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      {weapon.description ? (
        <RichText text={t(weapon.description, locale)} />
      ) : null}
    </DetailPage>
  );
}
