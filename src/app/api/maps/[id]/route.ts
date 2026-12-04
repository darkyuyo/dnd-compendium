import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { BUCKETS, isSupabaseConfigured, removeFolder } from "@/lib/supabase";
import { deleteMap, getMap, saveMap } from "@/lib/db";
import type { GameMap } from "@/lib/mapTypes";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const map = await getMap(user.id, id);
  if (!map) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  return NextResponse.json({ map });
}

export async function PUT(request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const existing = await getMap(user.id, id);
  if (!existing) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  const body = (await request.json()) as GameMap;
  const next: GameMap = {
    ...body,
    id: existing.id,
    userId: user.id,
    createdAt: existing.createdAt,
    // Images are set only by the upload route; never trust the client copy.
    imageUrl: existing.imageUrl,
  };
  const saved = await saveMap(next);
  return NextResponse.json({ map: saved });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const existing = await getMap(user.id, id);
  if (!existing) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  await deleteMap(user.id, id);
  if (isSupabaseConfigured()) {
    await removeFolder(BUCKETS.maps, `${user.id}/${id}`).catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
