import { NextResponse } from "next/server";
import { z } from "zod";
import { getMap } from "@/lib/db";
import { handleTable, readBody } from "@/lib/tableApi";
import {
  TableError,
  createScene,
  notifyChange,
  placeMembers,
  updateTable,
} from "@/lib/tableDb";

// Decoding and re-encoding a 20 MB map takes a while.
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({ mapId: z.string().max(64) });

/** Add one of the DM's maps. The first one is shown right away. */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table, user }) => {
    const { mapId } = await readBody(request, Body);
    const map = await getMap(user.id, mapId);
    if (!map) throw new TableError(404, "Mapa no encontrado.");
    const sceneId = await createScene(table.id, map);
    if (!table.active_scene_id) {
      await placeMembers(table.id, sceneId);
      await updateTable(table.id, { active_scene_id: sceneId });
    }
    await notifyChange(table);
    return NextResponse.json({ id: sceneId }, { status: 201 });
  });
}
