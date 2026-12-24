import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, readBody } from "@/lib/tableApi";
import { createTable } from "@/lib/tableDb";

const Body = z.object({ name: z.string().trim().min(1).max(80) });

export function POST(request: Request) {
  return handle(async (user) => {
    const { name } = await readBody(request, Body);
    return NextResponse.json({ id: await createTable(user.id, name) }, { status: 201 });
  });
}
