import { handleTable, ok } from "@/lib/tableApi";
import { clearDrawings, notifyChange } from "@/lib/tableDb";

type Ctx = { params: Promise<{ id: string; drawingId: string }> };

/** Erase one drawing. Players only erase their own; others are left as they are. */
export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, isDm, memberId }) => {
    const { drawingId } = await ctx.params;
    await clearDrawings(table.id, isDm ? null : { memberId: memberId! }, drawingId);
    await notifyChange(table);
    return ok();
  });
}
