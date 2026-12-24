import { z } from "zod";
import { handleTable, ok, readBody } from "@/lib/tableApi";
import { TableError, clearDrawings, createDrawing, notifyChange } from "@/lib/tableDb";
import { DrawingSchema } from "@/lib/tableDrawing";

type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({
  /** The map it was drawn on: the DM may have changed it meanwhile. */
  sceneId: z.string().max(64),
  drawing: DrawingSchema,
  /** Stay until someone erases it, instead of fading away. */
  fixed: z.boolean(),
});

/** Draw on the board. Everyone at the table can, and everyone sees it. */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, memberId }) => {
    const { sceneId, drawing, fixed } = await readBody(request, Body);
    if (sceneId !== table.active_scene_id) throw new TableError(409, "El mapa ha cambiado.");
    await createDrawing(table.id, sceneId, memberId, drawing, fixed);
    await notifyChange(table);
    return ok();
  });
}

/** Erase everything I drew; for the DM, everything anyone drew. */
export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, isDm, memberId }) => {
    await clearDrawings(table.id, isDm ? null : { memberId: memberId! });
    await notifyChange(table);
    return ok();
  });
}
