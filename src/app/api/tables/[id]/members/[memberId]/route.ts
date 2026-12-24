import { handleTable, ok } from "@/lib/tableApi";
import { notifyChange, removeMember, rotateSecrets } from "@/lib/tableDb";

type Ctx = { params: Promise<{ id: string; memberId: string }> };

/** Remove a player for good: the old code and channel stop working too. */
export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    const { memberId } = await ctx.params;
    await removeMember(table.id, memberId);
    await rotateSecrets(table.id);
    // Sent on the old channel, where everyone is still listening.
    await notifyChange(table);
    return ok();
  });
}
