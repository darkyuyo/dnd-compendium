import { NextResponse } from "next/server";
import { z } from "zod";
import { AdventureSlugSchema } from "@/lib/adventureTypes";
import { canUseAdventures } from "@/lib/adventures";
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

/** The table as this user may see it. `?scene=`: a map the DM is preparing. */
export function GET(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, user, isDm }) => {
    const wanted = isDm ? new URL(request.url).searchParams.get("scene") : null;
    // It may have been removed meanwhile: then show the active one.
    const scene = wanted && (await getScene(table.id, wanted));
    const state = await loadState(table, scene ? scene.id : undefined);
    const view = viewFor(state, user.id, realtimeConfig());
    return NextResponse.json({ view }, { headers: { "Cache-Control": "no-store" } });
  });
}

const Patch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  activeSceneId: z.string().max(64).optional(),
  adventure: AdventureSlugSchema.nullable().optional(),
});

export function PATCH(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table, user }) => {
    const { name, activeSceneId, adventure } = await readBody(request, Patch);
    if (adventure && !(await canUseAdventures(user))) {
      throw new TableError(403, "Tu cuenta no puede usar libros de aventuras.");
    }
    if (activeSceneId) {
      if (!(await getScene(table.id, activeSceneId))) {
        throw new TableError(404, "Mapa no encontrado.");
      }
      await placeMembers(table.id, activeSceneId);
    }
    await updateTable(table.id, {
      ...(name ? { name } : {}),
      ...(activeSceneId ? { active_scene_id: activeSceneId } : {}),
      ...(adventure !== undefined ? { adventure_slug: adventure } : {}),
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
