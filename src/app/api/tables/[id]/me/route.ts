import { z } from "zod";
import { handleTable, ok, readBody } from "@/lib/tableApi";
import { TableError, joinTable, notifyChange, removeMember } from "@/lib/tableDb";

type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({ characterId: z.string().max(64) });

/** Change which character I play. */
export function PUT(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, user }) => {
    const { characterId } = await readBody(request, Body);
    await joinTable(table, user.id, characterId);
    await notifyChange(table);
    return ok();
  });
}

/** Leave the table. */
export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, memberId }) => {
    if (!memberId) throw new TableError(409, "El DM no puede salir; cierra la mesa.");
    await removeMember(table.id, memberId);
    await notifyChange(table);
    return ok();
  });
}
