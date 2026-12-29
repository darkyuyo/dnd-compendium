import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GuideContent } from "@/components/GuideContent";
import { ContentFigure, DetailPage, PageHeader } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getBookPage, getBookPages } from "@/lib/content";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import type { Book } from "@/lib/types";

const MESSAGES = {
  "dm-guide": "dmGuide",
  eberron: "eberron",
  faerun: "faerun",
  arcana: "arcana",
  heroes: "heroes",
  warcraft: "warcraft",
  astarion: "astarion",
  lorwyn: "lorwyn",
} as const;

function Notice({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
      {text}
    </p>
  );
}

/** Index of the summary pages of a book. */
export async function BookIndex({
  book,
  locale,
}: {
  book: Book;
  locale: Locale;
}) {
  const messages = await getTranslations();
  const key = MESSAGES[book];
  const pages = await getBookPages(book);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={messages("nav.compendium")}
        title={messages(`${key}.title`)}
        subtitle={messages(`${key}.subtitle`)}
      />
      <Notice text={messages(`${key}.notice`)} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pages.map((page) => {
          const image = contentImage("books", `${book}-${page.slug}`);
          return (
            <li key={page.slug}>
              <Link
                href={`/${book}/${page.slug}`}
                className="card block h-full overflow-hidden transition hover:border-[var(--accent)]"
              >
                {image ? (
                  <span className="relative block aspect-[16/9] bg-white">
                    <Image
                      src={image.src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </span>
                ) : null}
                <span className="block px-5 py-4">
                  <span className="block font-display text-lg font-bold text-[var(--accent)]">
                    {t(page.title, locale)}
                  </span>
                  <span className="block text-sm text-[var(--muted)]">
                    {t(page.subtitle, locale)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One summary page of a book. */
export async function BookDetail({
  book,
  slug,
  locale,
}: {
  book: Book;
  slug: string;
  locale: Locale;
}) {
  const result = await getBookPage(book, slug, locale);
  if (!result) notFound();
  const messages = await getTranslations();
  const key = MESSAGES[book];

  return (
    <DetailPage
      backHref={`/${book}`}
      backLabel={messages(`${key}.title`)}
      eyebrow={messages(`${key}.title`)}
      title={t(result.page.title, locale)}
      subtitle={t(result.page.subtitle, locale)}
    >
      <Notice text={messages(`${key}.notice`)} />
      <ContentFigure
        image={contentImage("books", `${book}-${slug}`)}
        alt={t(result.page.title, locale)}
      />
      <GuideContent markdown={result.markdown} />
    </DetailPage>
  );
}
