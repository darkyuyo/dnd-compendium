import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/lib/session";
import { listCharacters } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase";
import { getMember, getTableByCode } from "@/lib/tableDb";
import { JoinTable } from "@/components/table/JoinTable";

type Props = { params: Promise<{ locale: string; code: string }> };

export default async function JoinTablePage({ params }: Props) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?from=/${locale}/tables/join/${code}`);
  if (!isSupabaseConfigured()) redirect(`/${locale}/tables`);

  const table = await getTableByCode(code);
  if (!table) {
    const t = await getTranslations("tables");
    return <p className="card p-8 text-center text-[var(--muted)]">{t("badCode")}</p>;
  }
  if (table.dm_id === user.id || (await getMember(table.id, user.id))) {
    redirect(`/${locale}/tables/${table.id}`);
  }
  const characters = await listCharacters(user.id);
  return (
    <JoinTable
      code={table.join_code}
      tableName={table.name}
      characters={characters.map((c) => ({ id: c.id, name: c.name, photoUrl: c.photoUrl }))}
    />
  );
}
