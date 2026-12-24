import { z } from "zod";
import { handleTable, ok, readBody } from "@/lib/tableApi";
import {
  TableError,
  deleteScene,
  getScene,
  notifyChange,
  updateScene,
  updateTable,
} from "@/lib/tableDb";
import { FogZonesSchema, GridSchema } from "@/lib/tableTypes";

export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string; sceneId: string }> };

const Patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  grid: GridSchema.optional(),
  fogZones: FogZonesSchema.optional(),
});

export function PATCH(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    const patch = await readBody(request, Patch);
    const scene = await getScene(table.id, (await ctx.params).sceneId);
    if (!scene) throw new TableError(404, "Mapa no encontrado.");
    await updateScene(table.id, scene, patch);
    await notifyChange(table);
    return ok();
  });
}

export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    const { sceneId } = await ctx.params;
    if (table.active_scene_id === sceneId) {
      await updateTable(table.id, { active_scene_id: null });
    }
    await deleteScene(table.id, sceneId);
    await notifyChange(table);
    return ok();
  });
}
