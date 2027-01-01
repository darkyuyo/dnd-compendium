import { NextResponse } from "next/server";
import { getAdventure, mapPath, portraitPath } from "@/lib/adventures";
import { BUCKETS, createDownloadUrl } from "@/lib/supabase";
import { handleTable, requireAdventure } from "@/lib/tableApi";
import { TableError } from "@/lib/tableDb";

type Ctx = { params: Promise<{ id: string }> };

const LINK_SECONDS = 60 * 60;

/** A map (`?map=`) or portrait (`?npc=`) of the book, without showing it to anyone. DM only. */
export function GET(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table, user }) => {
    const slug = await requireAdventure(table, user);
    const { searchParams } = new URL(request.url);
    const { maps, npcs } = await getAdventure(slug);
    const map = maps.find((m) => m.id === searchParams.get("map"));
    const npc = npcs.find((n) => n.portrait && n.id === searchParams.get("npc"));
    const path = map ? mapPath(slug, map.id) : npc ? portraitPath(slug, npc.id) : null;
    if (!path) throw new TableError(404, "Imagen no encontrada.");
    return NextResponse.redirect(await createDownloadUrl(BUCKETS.adventures, path, LINK_SECONDS), {
      status: 307,
      // Less than the link lasts, so a saved redirect never leads nowhere.
      headers: { "Cache-Control": "private, max-age=1800" },
    });
  });
}
