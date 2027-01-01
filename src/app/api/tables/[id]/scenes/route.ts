import { NextResponse } from "next/server";
import { z } from "zod";
import { getMap } from "@/lib/db";
import { handleTable, readBody, requireAdventure } from "@/lib/tableApi";
import {
  TableError,
  createAdventureScene,
  createScene,
  notifyChange,
  placeMembers,
  updateTable,
} from "@/lib/tableDb";

// Decoding and re-encoding a 20 MB map takes a while.
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

const Body = z.union([
  z.strictObject({ mapId: z.string().max(64) }),
  z.strictObject({ adventureMapId: z.string().max(64) }),
]);

/**
 * Add one of the DM's maps, or one from the table's adventure book. The first
 * of the DM's is shown right away; those of the book wait until they are ready.
 */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table, user }) => {
    const body = await readBody(request, Body);
    if ("adventureMapId" in body) {
      const slug = await requireAdventure(table, user);
      const id = await createAdventureScene(table.id, slug, body.adventureMapId);
      await notifyChange(table);
      return NextResponse.json({ id }, { status: 201 });
    }
    const map = await getMap(user.id, body.mapId);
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
