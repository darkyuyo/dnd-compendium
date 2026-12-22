import { notFound } from "next/navigation";
import { sourceShort, sourceNotice } from "@/lib/sources";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSpeciesBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";
import { contentImage } from "@/lib/contentImages";
import { ContentFigure, DetailPage, FeatureList, SectionTitle, SourceBadge, SourceNotice, StatGrid } from "@/components/ui";
import { RichText } from "@/components/RichText";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function SpeciesDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const species = await getSpeciesBySlug(slug);
  if (!species) notFound();
  const messages = await getTranslations();

  return (
    <DetailPage
      backHref="/species"
      backLabel={messages("nav.species")}
      eyebrow={messages("nav.species")}
      title={t(species.name, locale)}
      badge={<SourceBadge source={species.source} label={sourceShort(messages, species.source)} />}
    >
      <ContentFigure image={contentImage("species", species.slug)} alt={t(species.name, locale)} />
      <SourceNotice source={species.source} text={sourceNotice(messages, species.source)} />
      <StatGrid
        items={[
          { label: messages("species.creatureType"), value: t(species.creatureType, locale) },
          { label: messages("species.size"), value: t(species.size, locale) },
          { label: messages("species.speed"), value: t(species.speed, locale), wide: true },
        ]}
      />

      <RichText text={t(species.description, locale)} />

      {species.traits.length > 0 ? (
        <section className="space-y-4">
          <SectionTitle>{messages("species.traits")}</SectionTitle>
          <FeatureList
            features={species.traits.map((trait) => ({
              name: t(trait.name, locale),
              description: t(trait.description, locale),
            }))}
          />
        </section>
      ) : null}
    </DetailPage>
  );
}
