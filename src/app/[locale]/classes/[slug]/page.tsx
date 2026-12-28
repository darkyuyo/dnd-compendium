import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getClassBySlug, getSubclassesByClassSlug } from "@/lib/content";
import { t } from "@/lib/localized";
import { sourceNotice, sourceShort } from "@/lib/sources";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { ContentFigure, DetailPage, FeatureList, SectionTitle, SourceBadge, SourceNotice, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function ClassDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const charClass = await getClassBySlug(slug);
  if (!charClass) notFound();
  const subclasses = await getSubclassesByClassSlug(slug);
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/classes"
      backLabel={messages("nav.classes")}
      eyebrow={messages("nav.classes")}
      title={t(charClass.name, locale)}
      subtitle={`${messages("classes.hitDie")} ${charClass.hitDie} · ${t(charClass.primaryAbility, locale)}`}
      badge={<SourceBadge source={charClass.source} label={sourceShort(messages, charClass.source)} />}
    >
      <ContentFigure image={contentImage("classes", charClass.slug)} alt={t(charClass.name, locale)} />
      <SourceNotice source={charClass.source} text={sourceNotice(messages, charClass.source)} />
      <RichText text={t(charClass.description, locale)} />

      <section className="space-y-3">
        <SectionTitle>{messages("classes.coreTraits")}</SectionTitle>
        <StatGrid
          items={[
            { label: messages("classes.hitDie"), value: charClass.hitDie },
            {
              label: messages("classes.primaryAbility"),
              value: t(charClass.primaryAbility, locale),
            },
            {
              label: messages("classes.savingThrows"),
              value: t(charClass.savingThrows, locale),
            },
            { label: messages("classes.armor"), value: t(charClass.armor, locale) },
            {
              label: messages("classes.weapons"),
              value: t(charClass.weapons, locale),
              wide: true,
            },
            {
              label: messages("classes.skills"),
              value: t(charClass.skills, locale),
              wide: true,
            },
            {
              label: messages("classes.tools"),
              value: charClass.tools ? t(charClass.tools, locale) : "",
              wide: true,
            },
            {
              label: messages("classes.startingEquipment"),
              value: charClass.startingEquipment
                ? t(charClass.startingEquipment, locale)
                : "",
              wide: true,
            },
          ]}
        />
      </section>

      {subclasses.length > 0 ? (
        <section className="space-y-3">
          <SectionTitle>{messages("subclasses.title")}</SectionTitle>
          <ul className="grid gap-2 sm:grid-cols-2">
            {subclasses.map((sc) => (
              <li key={sc.slug}>
                <Link
                  href={`/subclasses/${sc.slug}`}
                  className="group flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/40 px-4 py-2.5 font-semibold transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                >
                  {t(sc.name, locale)}
                  <span aria-hidden className="text-[var(--muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-4">
        <SectionTitle>{messages("classes.features")}</SectionTitle>
        <FeatureList
          levelLabel={messages("common.level")}
          features={charClass.features.map((f) => ({
            level: f.level,
            name: t(f.name, locale),
            description: t(f.description, locale),
          }))}
        />
      </section>
    </DetailPage>
  );
}
