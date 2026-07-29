import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getMap, isProductionDbConfigured, saveMap } from "@/lib/db";
import { promises as fs } from "fs";
import path from "path";

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const map = await getMap(user.id, id);
  if (!map) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const form = await request.formData();
  const file = form.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta la imagen" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "El archivo debe ser una imagen" },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Máximo 10 MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (process.env.VERCEL || isProductionDbConfigured()) {
    const base64 = buffer.toString("base64");
    const imageUrl = `data:${file.type};base64,${base64}`;
    map.imageUrl = imageUrl;
    const saved = await saveMap(map);
    return NextResponse.json({ map: saved, imageUrl });
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const uploadDir = path.join(process.cwd(), "public", "uploads", "maps");
  await fs.mkdir(uploadDir, { recursive: true });
  const filename = `${id}.${ext}`;
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  const imageUrl = `/uploads/maps/${filename}?t=${Date.now()}`;
  map.imageUrl = imageUrl;
  const saved = await saveMap(map);
  return NextResponse.json({ map: saved, imageUrl });
}
