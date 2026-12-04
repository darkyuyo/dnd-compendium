import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSubclassBySlug } from "@/lib/content";
import { t } from "@/lib/localized";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function SubclassDetailPage({ params }: Props) {
  const { locale: localeParam, slug } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const subclass = await getSubclassBySlug(slug);
  if (!subclass) notFound();
  const messages = await getTranslations();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/subclasses"
        className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
      >
        ← {messages("common.back")}
      </Link>
      <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h1 className="font-display text-3xl font-bold text-[var(--accent)]">
          {t(subclass.name, locale)}
        </h1>
        <p className="mt-1 text-[var(--muted)]">
          {messages("subclasses.class")}:{" "}
          <Link
            href={`/classes/${subclass.classSlug}`}
            className="text-[var(--accent)] hover:underline"
          >
            {t(subclass.className, locale)}
          </Link>
        </p>
        <p className="mt-4 leading-relaxed whitespace-pre-line">{t(subclass.description, locale)}</p>

        <h2 className="mt-8 font-display text-xl font-bold text-[var(--accent)]">
          {messages("subclasses.features")}
        </h2>
        <ul className="mt-3 space-y-4">
          {subclass.features.map((feature, i) => (
            <li key={i} className="border-t border-[var(--border)] pt-3">
              <p className="font-semibold">
                {messages("common.level")} {feature.level}: {t(feature.name, locale)}
              </p>
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-line">
                {t(feature.description, locale)}
              </p>
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}
