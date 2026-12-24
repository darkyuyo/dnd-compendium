import { NextResponse } from "next/server";
import { BUCKETS, createDownloadUrl } from "@/lib/supabase";
import { handleTable } from "@/lib/tableApi";
import { TableError, getScene } from "@/lib/tableDb";

type Ctx = { params: Promise<{ id: string }> };

const LINK_SECONDS = 60 * 60;

/**
 * Image of the active scene: the full map for the DM, the one with hidden
 * zones blacked out for players. `?v=` only makes the browser reload it.
 */
export function GET(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, isDm }) => {
    const scene = table.active_scene_id
      ? await getScene(table.id, table.active_scene_id)
      : null;
    if (!scene) throw new TableError(404, "No hay mapa.");
    const url = await createDownloadUrl(
      BUCKETS.tables,
      isDm ? scene.imagePath : scene.playerImagePath,
      LINK_SECONDS,
    );
    return NextResponse.redirect(url, {
      status: 307,
      headers: { "Cache-Control": "no-store" },
    });
  });
}
