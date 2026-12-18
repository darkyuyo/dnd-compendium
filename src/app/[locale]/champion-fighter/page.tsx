import { getTranslations, setRequestLocale } from "next-intl/server";
import { getGuideMarkdown } from "@/lib/content";
import { GuideContent } from "@/components/GuideContent";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

export default async function ChampionFighterPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations("guides");
  const markdown = await getGuideMarkdown("champion-fighter", locale);

  return (
    <div className="mx-auto max-w-3xl space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
      <p className="sr-only">{messages("championFighterTitle")}</p>
      <Link
        href="/champion-fighter/sheet?level=5"
        className="flex items-center justify-between gap-3 rounded-lg border-2 border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 font-semibold text-[var(--accent-strong)] hover:border-[var(--accent)]"
      >
        <span>{messages("championFighterSheetCta")}</span>
        <span aria-hidden>→</span>
      </Link>
      <GuideContent markdown={markdown} />
    </div>
  );
}
