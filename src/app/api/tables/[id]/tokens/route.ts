import { handleTable, ok, readBody, requireAdventure } from "@/lib/tableApi";
import { TableError, createToken, getScene, notifyChange } from "@/lib/tableDb";
import { NewTokenSchema } from "@/lib/tableTypes";

type Ctx = { params: Promise<{ id: string }> };

/** Add an ally or enemy to the active scene, or to the one in `?scene=`. */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table, user }) => {
    const input = await readBody(request, NewTokenSchema);
    if ("npcId" in input) await requireAdventure(table, user);
    const sceneId = new URL(request.url).searchParams.get("scene") ?? table.active_scene_id;
    const scene = sceneId ? await getScene(table.id, sceneId) : null;
    if (!scene) throw new TableError(409, "Primero elige un mapa.");
    await createToken(table, scene, input);
    await notifyChange(table);
    return ok();
  });
}
