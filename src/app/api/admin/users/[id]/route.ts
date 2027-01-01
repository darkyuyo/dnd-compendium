import { z } from "zod";
import { getPermissions, setAdventureAccess } from "@/lib/permissions";
import { handle, ok, readBody } from "@/lib/tableApi";
import { TableError } from "@/lib/tableError";

const Body = z.object({ adventures: z.boolean() });

/** Let an account use the adventure books, or stop it. Only the admin. */
export function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async (user) => {
    if (!(await getPermissions(user.id)).admin) throw new TableError(404, "No encontrado");
    const { adventures } = await readBody(request, Body);
    await setAdventureAccess((await params).id, adventures);
    return ok();
  });
}
