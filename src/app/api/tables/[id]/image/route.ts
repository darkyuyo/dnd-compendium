import { NextResponse } from "next/server";
import { BUCKETS, createDownloadUrl } from "@/lib/supabase";
import { handleTable } from "@/lib/tableApi";
import { TableError, getScene } from "@/lib/tableDb";

type Ctx = { params: Promise<{ id: string }> };

const LINK_SECONDS = 60 * 60;

/**
 * Image of the active scene: the full map for the DM, the one with hidden
 * zones blacked out for players. The DM may ask for another scene with
 * `?scene=`. `?v=` only makes the browser reload it.
 */
export function GET(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, isDm }) => {
    const wanted = isDm ? new URL(request.url).searchParams.get("scene") : null;
    const sceneId = wanted ?? table.active_scene_id;
    const scene = sceneId ? await getScene(table.id, sceneId) : null;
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
