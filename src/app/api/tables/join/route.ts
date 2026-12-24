import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, readBody } from "@/lib/tableApi";
import { TableError, getTableByCode, joinTable, notifyChange } from "@/lib/tableDb";

const Body = z.object({
  code: z.string().max(20),
  characterId: z.string().max(64).nullable(),
});

export function POST(request: Request) {
  return handle(async (user) => {
    const { code, characterId } = await readBody(request, Body);
    const table = await getTableByCode(code);
    if (!table) throw new TableError(404, "Código no válido.");
    await joinTable(table, user.id, characterId);
    await notifyChange(table);
    return NextResponse.json({ id: table.id });
  });
}
