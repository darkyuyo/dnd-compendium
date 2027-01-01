import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { adventuresFor } from "@/lib/adventures";
import { getSessionUser } from "@/lib/session";
import { listCharacters, listMaps } from "@/lib/db";
import { isSupabaseConfigured, realtimeConfig } from "@/lib/supabase";
import { getMember, getTable, loadState } from "@/lib/tableDb";
import { sizeToCells } from "@/lib/tableGrid";
import { viewFor } from "@/lib/tableView";
import { TableClient } from "@/components/table/TableClient";

type Props = { params: Promise<{ locale: string; id: string }> };

export default async function TablePage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?from=/${locale}/tables/${id}`);
  if (!isSupabaseConfigured()) redirect(`/${locale}/tables`);

  const table = await getTable(id);
  if (!table) notFound();
  const isDm = table.dm_id === user.id;
  if (!isDm && !(await getMember(id, user.id))) notFound();

  const [state, maps, characters] = await Promise.all([
    loadState(table),
    isDm ? listMaps(user.id) : [],
    listCharacters(user.id),
  ]);
  return (
    <TableClient
      initial={viewFor(state, user.id, realtimeConfig())}
      adventures={isDm ? await adventuresFor(user) : []}
      maps={maps.filter((m) => m.imageUrl).map((m) => ({ id: m.id, name: m.name }))}
      characters={characters.map((c) => ({
        id: c.id,
        name: c.name,
        photoUrl: c.photoUrl,
        size: sizeToCells(c.size ?? ""),
        hpCurrent: c.hpCurrent ?? 0,
        hpMax: c.hpMax ?? 0,
      }))}
    />
  );
}
