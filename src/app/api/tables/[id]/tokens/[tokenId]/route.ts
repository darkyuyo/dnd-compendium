import type { z } from "zod";
import { handleTable, ok, readBody } from "@/lib/tableApi";
import {
  TableError,
  deleteToken,
  getScene,
  getToken,
  notifyChange,
  updateToken,
} from "@/lib/tableDb";
import { clampCell } from "@/lib/tableGrid";
import { MoveTokenSchema, TokenPatchSchema } from "@/lib/tableTypes";

type Ctx = { params: Promise<{ id: string; tokenId: string }> };

/** Move or edit a token. Players may only move their own. */
export function PATCH(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, isDm, memberId }) => {
    const token = await getToken(table.id, (await ctx.params).tokenId);
    if (!isDm && (!token || token.memberId !== memberId)) {
      throw new TableError(403, "Solo puedes mover tu ficha.");
    }
    if (!token || token.sceneId !== table.active_scene_id) {
      throw new TableError(404, "Ficha no encontrada.");
    }
    const patch: z.infer<typeof TokenPatchSchema> = isDm
      ? await readBody(request, TokenPatchSchema)
      : await readBody(request, MoveTokenSchema);
    const { x, y, ...changes } = patch;

    const move: { x?: number; y?: number } = {};
    if (x !== undefined && y !== undefined) {
      const scene = await getScene(table.id, token.sceneId);
      if (!scene) throw new TableError(404, "Mapa no encontrado.");
      Object.assign(move, clampCell(scene.grid, scene, { x, y }, token.data.size));
    }
    // Player tokens take their name and size from the character.
    const editsData = Object.keys(changes).length > 0 && token.memberId === null;
    await updateToken(table.id, token.id, {
      ...move,
      ...(editsData ? { data: { ...token.data, ...changes } } : {}),
    });
    await notifyChange(table);
    return ok();
  });
}

export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    await deleteToken(table.id, (await ctx.params).tokenId);
    await notifyChange(table);
    return ok();
  });
}
