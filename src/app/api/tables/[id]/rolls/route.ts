import { handleTable, ok, readBody } from "@/lib/tableApi";
import { createRolls, listMembers, notifyChange, rollDice } from "@/lib/tableDb";
import { RollRequestSchema } from "@/lib/tableDice";

type Ctx = { params: Promise<{ id: string }> };

/** Roll dice. The server picks the numbers; the table sees them in its view. */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, user, isDm, memberId }) => {
    const { count, secret, ...roll } = await readBody(request, RollRequestSchema);
    const me = isDm ? null : (await listMembers(table.id)).find((m) => m.id === memberId);
    await createRolls(table.id, [
      {
        ...roll,
        kind: "free",
        author: me?.character?.name || user.name,
        values: rollDice(roll.sides, count),
        bonus: 0,
        secret: isDm && secret,
      },
    ]);
    await notifyChange(table);
    return ok();
  });
}
