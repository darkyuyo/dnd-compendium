import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { listMaps, saveMap } from "@/lib/db";
import { createEmptyMap } from "@/lib/mapTypes";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const maps = await listMaps(user.id);
  return NextResponse.json({
    maps: maps.map((m) => ({
      id: m.id,
      name: m.name || "Sin nombre",
      imageUrl: m.imageUrl,
      updatedAt: m.updatedAt,
    })),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const map = createEmptyMap(user.id);
  if (typeof body?.name === "string" && body.name.trim()) {
    map.name = body.name.trim();
  }
  const saved = await saveMap(map);
  return NextResponse.json({ map: saved }, { status: 201 });
}
