import { BUCKETS, downloadObject } from "@/lib/supabase";
import { handleTable } from "@/lib/tableApi";
import { TableError, getToken, loadState } from "@/lib/tableDb";
import { viewFor } from "@/lib/tableView";

type Ctx = { params: Promise<{ id: string; tokenId: string }> };

/**
 * Portrait of a token from the adventure book, only for those who can see the
 * token. The file is sent from here: a link to it would show who it is.
 */
export function GET(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, user, isDm }) => {
    const token = await getToken(table, (await ctx.params).tokenId);
    const path = token?.data.portrait;
    const visible =
      isDm ||
      (path && viewFor(await loadState(table), user.id, null).tokens.some((t) => t.id === token.id));
    if (!path || !visible) throw new TableError(404, "No encontrado");
    const file = await downloadObject(BUCKETS.adventures, path);
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400" },
    });
  });
}
