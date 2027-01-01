import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, readBody } from "@/lib/tableApi";
import { AdventureSlugSchema } from "@/lib/adventureTypes";
import { canUseAdventures } from "@/lib/adventures";
import { TableError, createTable } from "@/lib/tableDb";

const Body = z.object({
  name: z.string().trim().min(1).max(80),
  adventure: AdventureSlugSchema.nullable().optional(),
});

export function POST(request: Request) {
  return handle(async (user) => {
    const { name, adventure = null } = await readBody(request, Body);
    if (adventure && !(await canUseAdventures(user))) {
      throw new TableError(403, "Tu cuenta no puede usar libros de aventuras.");
    }
    return NextResponse.json({ id: await createTable(user.id, name, adventure) }, { status: 201 });
  });
}
