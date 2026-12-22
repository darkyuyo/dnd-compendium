import { notFound } from "next/navigation";
import { sourceNotice } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getMonsterBySlug } from "@/lib/content";
import { StatBlock } from "@/components/StatBlock";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import { BackLink, ContentFigure, SourceNotice } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function MonsterDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const monster = await getMonsterBySlug(slug);
  if (!monster) notFound();

  const messages = await getTranslations();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackLink href="/monsters" label={messages("nav.monsters")} />
      <SourceNotice source={monster.source} text={sourceNotice(messages, monster.source)} />
      <ContentFigure image={contentImage("monsters", monster.slug)} alt={t(monster.name, locale)} />
      <StatBlock monster={monster} locale={locale} />
      {monster.description ? (
        <div className="card px-6 py-5">
          <RichText text={t(monster.description, locale)} />
        </div>
      ) : null}
    </div>
  );
}
