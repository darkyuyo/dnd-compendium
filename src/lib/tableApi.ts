import { NextResponse } from "next/server";
import type { z } from "zod";
import { canUseAdventures } from "@/lib/adventures";
import type { UserRecord } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase";
import { TableError, getMember, getTable } from "@/lib/tableDb";
import type { TableRow } from "@/lib/tableTypes";

/** Shared entry checks and error answers for /api/tables routes. */

export async function handle(fn: (user: UserRecord) => Promise<Response>): Promise<Response> {
  try {
    const user = await getSessionUser();
    if (!user) throw new TableError(401, "No autorizado");
    if (!isSupabaseConfigured()) {
      throw new TableError(503, "Las mesas online necesitan Supabase.");
    }
    return await fn(user);
  } catch (err) {
    if (err instanceof TableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[tables]", err);
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}

export type TableAccess = {
  user: UserRecord;
  table: TableRow;
  isDm: boolean;
  memberId: string | null;
};

/** Run only if the user belongs to the table (or directs it, with `dm`). */
export function handleTable(
  params: Promise<{ id: string }>,
  who: "dm" | "member",
  fn: (access: TableAccess) => Promise<Response>,
): Promise<Response> {
  return handle(async (user) => {
    const { id } = await params;
    const table = await getTable(id);
    const isDm = table?.dm_id === user.id;
    const member = table && !isDm ? await getMember(id, user.id) : null;
    // Same answer for "missing" and "not yours", so ids can't be probed.
    if (!table || (!isDm && !member)) throw new TableError(404, "No encontrado");
    if (who === "dm" && !isDm) throw new TableError(403, "Solo el DM puede hacer esto.");
    return fn({ user, table, isDm, memberId: member?.id ?? null });
  });
}

/** The table's adventure book, if this DM may use it. */
export async function requireAdventure(
  table: TableRow,
  user: Pick<UserRecord, "id">,
): Promise<string> {
  if (!(await canUseAdventures(user))) {
    throw new TableError(403, "Tu cuenta no puede usar libros de aventuras.");
  }
  if (!table.adventure_slug) throw new TableError(404, "Esta mesa no tiene libro de aventuras.");
  return table.adventure_slug;
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw new TableError(400, "Datos no válidos");
  return parsed.data;
}

export const ok = () => NextResponse.json({ ok: true });
