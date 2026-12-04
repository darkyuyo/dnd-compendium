import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getEquipmentBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function EquipmentDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const item = await getEquipmentBySlug(slug);
  if (!item) notFound();
  const common = await getTranslations("common");
  const equipment = await getTranslations("equipment");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/equipment" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
        ← {common("back")}
      </Link>
      <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h1 className="font-display text-3xl font-bold text-[var(--accent)]">
          {t(item.name, locale)}
        </h1>
        <p className="mt-1 text-[var(--muted)]">{t(item.category, locale)}</p>
        {(item.cost || item.weight) && (
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {item.cost ? (
              <div>
                <dt className="font-semibold">{equipment("cost")}</dt>
                <dd>{item.cost}</dd>
              </div>
            ) : null}
            {item.weight ? (
              <div>
                <dt className="font-semibold">{equipment("weight")}</dt>
                <dd>{item.weight}</dd>
              </div>
            ) : null}
          </dl>
        )}
        <p className="mt-4 leading-relaxed whitespace-pre-line">{t(item.description, locale)}</p>
      </article>
    </div>
  );
}
