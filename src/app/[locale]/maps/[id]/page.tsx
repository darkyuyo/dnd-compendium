import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/lib/session";
import { getMap } from "@/lib/db";
import { MapEditor } from "@/components/MapEditor";

type Props = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ view?: string }>;
};

export default async function MapDetailPage({ params, searchParams }: Props) {
  const { locale, id } = await params;
  const { view } = await searchParams;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login`);
  const map = await getMap(user.id, id);
  if (!map) notFound();
  return (
    <MapEditor initial={map} standalonePlayer={view === "player"} />
  );
}
