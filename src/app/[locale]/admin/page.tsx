import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { AdminClient } from "@/components/admin/AdminClient";
import { getPermissions, listAccounts } from "@/lib/permissions";
import { getSessionUser } from "@/lib/session";

type Props = { params: Promise<{ locale: string }> };

export default async function AdminPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?from=/${locale}/admin`);
  if (!(await getPermissions(user.id)).admin) notFound();
  return <AdminClient accounts={await listAccounts()} />;
}
