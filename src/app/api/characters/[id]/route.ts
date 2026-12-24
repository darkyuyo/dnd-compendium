import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { BUCKETS, isSupabaseConfigured, removeFolder } from "@/lib/supabase";
import { deleteCharacter, getCharacter, updateCharacter } from "@/lib/db";
import { mergeSheetHp } from "@/lib/tableHp";
import type { CharacterSheet } from "@/lib/characterTypes";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const character = await getCharacter(user.id, id);
  if (!character) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  return NextResponse.json({ character });
}

export async function PUT(request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  // `_base`: the hit points the editor last loaded or saved.
  const { _base, ...body } = (await request.json()) as CharacterSheet & {
    _base?: Partial<CharacterSheet>;
  };
  const saved = await updateCharacter(user.id, id, (existing) => ({
    ...mergeSheetHp(body, _base ?? {}, existing),
    id: existing.id,
    userId: user.id,
    createdAt: existing.createdAt,
    // Images are set only by the upload route; never trust the client copy.
    photoUrl: existing.photoUrl,
  }));
  if (!saved) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  return NextResponse.json({ character: saved });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const existing = await getCharacter(user.id, id);
  if (!existing) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  await deleteCharacter(user.id, id);
  if (isSupabaseConfigured()) {
    await removeFolder(BUCKETS.characters, `${user.id}/${id}`).catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
