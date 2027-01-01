import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { TableError } from "@/lib/tableError";

/**
 * Server only. What an account may do besides using the site. Kept by account
 * id, not by email: registering does not check who owns the address.
 */
export type Permissions = { admin: boolean; adventures: boolean };

type PermissionRow = { is_admin: boolean; can_use_adventures: boolean };

/** The admin may use everything. */
export function toPermissions(row: PermissionRow | null): Permissions {
  const admin = row?.is_admin === true;
  return { admin, adventures: admin || row?.can_use_adventures === true };
}

/** The columns are missing until supabase/schema.sql is run again. */
const isMissingColumn = (error: { code?: string } | null) =>
  error?.code === "42703" || error?.code === "PGRST204";

export async function getPermissions(userId: string): Promise<Permissions> {
  if (!isSupabaseConfigured()) return toPermissions(null);
  const { data, error } = await supabase()
    .from("users")
    .select("is_admin, can_use_adventures")
    .eq("id", userId)
    .maybeSingle<PermissionRow>();
  if (error && !isMissingColumn(error)) throw new Error(error.message);
  return toPermissions(data);
}

export type Account = Permissions & { id: string; name: string; email: string };

/** Every account, oldest first. Only for the admin. */
export async function listAccounts(): Promise<Account[]> {
  const { data, error } = await supabase()
    .from("users")
    .select("id, name, email, is_admin, can_use_adventures")
    .order("created_at")
    .returns<(PermissionRow & { id: string; name: string; email: string })[]>();
  if (error) throw new Error(error.message);
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    ...toPermissions(row),
  }));
}

export async function setAdventureAccess(userId: string, allowed: boolean): Promise<void> {
  const { data, error } = await supabase()
    .from("users")
    .update({ can_use_adventures: allowed })
    .eq("id", userId)
    .select("id");
  if (error) throw new Error(error.message);
  if (data.length === 0) throw new TableError(404, "Cuenta no encontrada.");
}
