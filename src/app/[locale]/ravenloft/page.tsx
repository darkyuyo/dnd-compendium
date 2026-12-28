import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader, SectionTitle } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getRavenloftPages } from "@/lib/content";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import type { RavenloftPage } from "@/lib/types";

type Props = { params: Promise<{ locale: string }> };

export default async function RavenloftIndexPage({ params }: Props) {
  const { locale: localeParam } = await params;
  const locale = localeParam as Locale;
  setRequestLocale(locale);
  const messages = await getTranslations();
  const pages = await getRavenloftPages();

  const section = (title: string, items: RavenloftPage[]) => (
    <section className="space-y-4">
      <SectionTitle>{title}</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((page) => {
          const image = page.darklords
            .map((slug) => contentImage("monsters", slug))
            .find(Boolean);
          return (
            <li key={page.slug}>
              <Link
                href={`/ravenloft/${page.slug}`}
                className="card flex h-full items-center gap-4 px-5 py-4 transition hover:border-[var(--accent)]"
              >
                {image ? (
                  <Image
                    src={image.src}
                    alt=""
                    width={56}
                    height={56}
                    className="h-14 w-14 shrink-0 rounded-md object-cover object-top"
                  />
                ) : null}
                <span>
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
    </section>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Ravenloft"
        title={messages("ravenloft.title")}
        subtitle={messages("ravenloft.subtitle")}
      />
      <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
        {messages("ravenloft.spoiler")}
      </p>
      {section(messages("ravenloft.domains"), pages.filter((p) => p.kind === "domain"))}
      {section(messages("ravenloft.guides"), pages.filter((p) => p.kind === "guide"))}
    </div>
  );
}
