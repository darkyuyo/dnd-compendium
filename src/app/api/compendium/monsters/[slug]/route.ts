import { NextResponse } from "next/server";
import { cachedMonsters } from "@/lib/monsterOptions";

type Ctx = { params: Promise<{ slug: string }> };

/** One stat block, to read it without leaving the online table. */
export async function GET(_request: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const monster = (await cachedMonsters()).find((m) => m.slug === slug);
  if (!monster) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json({ monster });
}
