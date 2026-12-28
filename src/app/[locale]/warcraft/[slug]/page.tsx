import { setRequestLocale } from "next-intl/server";
import { BookDetail } from "@/components/BookPages";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string; slug: string }> };

export default async function WarcraftDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <BookDetail book="warcraft" slug={slug} locale={locale as Locale} />;
}
