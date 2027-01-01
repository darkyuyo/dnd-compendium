import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { adventuresFor } from "@/lib/adventures";
import { getSessionUser } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase";
import { listTables } from "@/lib/tableDb";
import { TablesClient } from "@/components/table/TablesClient";

type Props = { params: Promise<{ locale: string }> };

export default async function TablesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?from=/${locale}/tables`);
  if (!isSupabaseConfigured()) {
    const t = await getTranslations("tables");
    return <p className="card p-8 text-center text-[var(--muted)]">{t("needsSupabase")}</p>;
  }
  return <TablesClient tables={await listTables(user.id)} adventures={await adventuresFor(user)} />;
}
