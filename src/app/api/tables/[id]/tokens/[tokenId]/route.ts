import type { z } from "zod";
import { handleTable, ok, readBody } from "@/lib/tableApi";
import {
  TableError,
  deleteToken,
  getScene,
  getToken,
  notifyChange,
  updateSheetHp,
  updateToken,
} from "@/lib/tableDb";
import { clampCell, isTokenFogged } from "@/lib/tableGrid";
import { PlayerTokenPatchSchema, TokenPatchSchema } from "@/lib/tableTypes";

type Ctx = { params: Promise<{ id: string; tokenId: string }> };

/**
 * Move or edit a token. The DM may do anything; players may move their own
 * character and any ally they can see, and edit only their own hit points.
 */
export function PATCH(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, isDm, memberId }) => {
    const token = await getToken(table, (await ctx.params).tokenId);
    const mine = token !== null && token.memberId !== null && token.memberId === memberId;
    if (!isDm && !mine && (token?.data.kind !== "ally" || token.data.hidden)) {
      throw new TableError(403, "No puedes mover esa ficha.");
    }
    // The DM may also move tokens on a map that is being prepared.
    if (!token || (!isDm && token.sceneId !== table.active_scene_id)) {
      throw new TableError(404, "Ficha no encontrada.");
    }
    const patch: z.infer<typeof TokenPatchSchema> = isDm
      ? await readBody(request, TokenPatchSchema)
      : await readBody(request, PlayerTokenPatchSchema);
    const { x, y, hp, ...changes } = patch;
    if (hp && !isDm && !mine) {
      throw new TableError(403, "Solo puedes cambiar tus puntos de golpe.");
    }

    const move: { x?: number; y?: number } = {};
    if (x !== undefined && y !== undefined) {
      const scene = await getScene(table.id, token.sceneId);
      if (!scene) throw new TableError(404, "Mapa no encontrado.");
      const size = changes.size ?? token.data.size;
      if (!isDm && !mine) {
        const at = { x: token.x, y: token.y, size };
        if (isTokenFogged(scene.grid, scene, scene.fogZones, at)) {
          throw new TableError(403, "No puedes mover esa ficha.");
        }
      }
      Object.assign(move, clampCell(scene.grid, scene, { x, y }, size));
    }

    let data = token.data;
    // Player tokens take everything else from the character.
    if (token.memberId === null) data = { ...data, ...changes };
    if (hp && token.sheet) {
      if (!(await updateSheetHp(token.sheet, hp))) {
        throw new TableError(404, "Personaje no encontrado.");
      }
    } else if (hp) {
      if (token.memberId !== null) throw new TableError(409, "Esa ficha no tiene personaje.");
      data = { ...data, hp: { ...(data.hp ?? { max: 0, current: 0, temp: 0 }), ...hp } };
    }
    await updateToken(table.id, token.id, {
      ...move,
      ...(data !== token.data ? { data } : {}),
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
