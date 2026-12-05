import { setRequestLocale } from "next-intl/server";
import { BuildSheetPage } from "@/components/BuildSheetPage";
import type { Locale } from "@/i18n/routing";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ level?: string }>;
};

export default async function ZealotBarbarianSheetPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { level } = await searchParams;
  setRequestLocale(locale);
  return <BuildSheetPage buildId="zealot-barbarian" locale={locale as Locale} level={level} />;
}
