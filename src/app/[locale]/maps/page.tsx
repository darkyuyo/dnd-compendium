import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/lib/session";
import { listMaps } from "@/lib/db";
import { MapsClient } from "@/components/MapsClient";

type Props = { params: Promise<{ locale: string }> };

export default async function MapsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) {
    redirect(`/${locale}/login`);
  }
  const maps = await listMaps(user.id);
  return (
    <MapsClient
      userName={user.name}
      initial={maps.map((m) => ({
        id: m.id,
        name: m.name || "Sin nombre",
        imageUrl: m.imageUrl,
        updatedAt: m.updatedAt,
      }))}
    />
  );
}
