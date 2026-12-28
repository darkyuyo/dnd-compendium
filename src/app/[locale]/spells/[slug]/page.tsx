import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getClasses, getSpellBySlug } from "@/lib/content";
import { t, isMissingTranslation } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { sourceNotice, sourceShort } from "@/lib/sources";
import { Badge, DetailPage, SourceBadge, SourceNotice, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

// Spell class lists use English ids; class pages use Spanish slugs.
const CLASS_SLUG: Record<string, string> = {
  bard: "bardo",
  sorcerer: "hechicero",
  wizard: "mago",
  cleric: "clerigo",
  druid: "druida",
  ranger: "explorador",
  paladin: "paladin",
  warlock: "brujo",
  artificer: "artificiero",
};

export default async function SpellDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const spell = await getSpellBySlug(slug);
  if (!spell) notFound();

  const messages = await getTranslations();
  const classes = await getClasses();
  const missing = isMissingTranslation(spell.description, locale);
  const concentration = /concentra/i.test(spell.duration.es);
  const ritual = /ritual/i.test(spell.castingTime.es);

  const levelText =
    spell.level === 0
      ? `${messages("common.cantrip")} · ${t(spell.school, locale)}`
      : `${messages("common.level")} ${spell.level} · ${t(spell.school, locale)}`;

  return (
    <DetailPage
      backHref="/spells"
      backLabel={messages("nav.spells")}
      eyebrow={messages("nav.spells")}
      title={t(spell.name, locale)}
      subtitle={levelText}
      badge={
        missing ? (
          <Badge tone="warning">{messages("common.missingTranslation")}</Badge>
        ) : (
          <SourceBadge source={spell.source} label={sourceShort(messages, spell.source)} />
        )
      }
    >
      <SourceNotice source={spell.source} text={sourceNotice(messages, spell.source)} />
      {concentration || ritual ? (
        <div className="flex flex-wrap gap-2">
          {concentration ? (
            <Badge tone="gold">{messages("spells.concentration")}</Badge>
          ) : null}
          {ritual ? <Badge tone="gold">{messages("spells.ritual")}</Badge> : null}
        </div>
      ) : null}

      <StatGrid
        items={[
          { label: messages("spells.castingTime"), value: t(spell.castingTime, locale) },
          { label: messages("spells.range"), value: t(spell.range, locale) },
          { label: messages("spells.components"), value: spell.components },
          { label: messages("spells.duration"), value: t(spell.duration, locale) },
        ]}
      />

      <RichText text={t(spell.description, locale)} />

      <footer className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4 text-sm text-[var(--muted)]">
        <span className="font-semibold">{messages("spells.classes")}:</span>
        {spell.classes.map((id) => {
          const cls = classes.find((c) => c.slug === CLASS_SLUG[id]);
          return cls ? (
            <Link
              key={id}
              href={`/classes/${cls.slug}`}
              className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-xs font-semibold text-[var(--foreground)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {t(cls.name, locale)}
            </Link>
          ) : (
            <Badge key={id}>{id}</Badge>
          );
        })}
      </footer>
    </DetailPage>
  );
}
