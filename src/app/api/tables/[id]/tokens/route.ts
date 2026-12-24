import { handleTable, ok, readBody } from "@/lib/tableApi";
import { TableError, createToken, getScene, notifyChange } from "@/lib/tableDb";
import { NewTokenSchema } from "@/lib/tableTypes";

type Ctx = { params: Promise<{ id: string }> };

/** Add an ally or enemy to the active scene. */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    const input = await readBody(request, NewTokenSchema);
    const scene = table.active_scene_id
      ? await getScene(table.id, table.active_scene_id)
      : null;
    if (!scene) throw new TableError(409, "Primero elige un mapa.");
    await createToken(table.id, scene, input);
    await notifyChange(table);
    return ok();
  });
}
