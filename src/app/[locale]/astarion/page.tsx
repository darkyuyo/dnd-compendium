import { setRequestLocale } from "next-intl/server";
import { BookIndex } from "@/components/BookPages";
import type { Locale } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

export default async function AstarionIndexPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BookIndex book="astarion" locale={locale as Locale} />;
}
