import { NextResponse } from "next/server";
import { z } from "zod";
import { realtimeConfig } from "@/lib/supabase";
import { handleTable, ok, readBody } from "@/lib/tableApi";
import {
  TableError,
  deleteTable,
  getScene,
  loadState,
  notifyChange,
  placeMembers,
  updateTable,
} from "@/lib/tableDb";
import { viewFor } from "@/lib/tableView";

type Ctx = { params: Promise<{ id: string }> };

/** The table as this user may see it. */
export function GET(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, user }) => {
    const view = viewFor(await loadState(table), user.id, realtimeConfig());
    return NextResponse.json({ view }, { headers: { "Cache-Control": "no-store" } });
  });
}

const Patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  activeSceneId: z.string().max(64).optional(),
});

export function PATCH(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    const { name, activeSceneId } = await readBody(request, Patch);
    if (activeSceneId) {
      if (!(await getScene(table.id, activeSceneId))) {
        throw new TableError(404, "Mapa no encontrado.");
      }
      await placeMembers(table.id, activeSceneId);
    }
    await updateTable(table.id, {
      ...(name ? { name } : {}),
      ...(activeSceneId ? { active_scene_id: activeSceneId } : {}),
    });
    await notifyChange(table);
    return ok();
  });
}

export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    await deleteTable(table.id);
    await notifyChange(table);
    return ok();
  });
}
