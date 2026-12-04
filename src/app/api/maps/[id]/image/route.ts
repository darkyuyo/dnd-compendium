import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getMap, saveMap } from "@/lib/db";
import {
  BUCKETS,
  createUploadUrl,
  isSupabaseConfigured,
  objectExists,
  objectPath,
  pathFromPublicUrl,
  publicUrl,
  removeObjects,
} from "@/lib/supabase";
import { promises as fs } from "fs";
import path from "path";

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 20 * 1024 * 1024;

/**
 * Map image upload.
 *
 * With Supabase (production) it is two steps, so the file never passes
 * through the serverless function (Vercel caps request bodies at 4.5 MB):
 *   1. POST  JSON { contentType, size } → { mode: "direct", uploadUrl, path }
 *      The browser PUTs the file to uploadUrl.
 *   2. PATCH JSON { path } → stores the public URL on the map.
 *
 * Without Supabase (local dev) POST JSON answers { mode: "multipart" } and
 * the browser POSTs the file as multipart form data, saved under public/.
 */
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

  const isJson = request.headers.get("content-type")?.includes("application/json");

  if (isJson) {
    const body = await request.json().catch(() => null);
    const contentType = typeof body?.contentType === "string" ? body.contentType : "";
    const size = typeof body?.size === "number" ? body.size : 0;
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ error: "El archivo debe ser una imagen" }, { status: 400 });
    }
    if (size > MAX_BYTES) {
      return NextResponse.json({ error: "Máximo 20 MB" }, { status: 400 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ mode: "multipart" });
    }
    const objPath = objectPath(user.id, id, contentType);
    const uploadUrl = await createUploadUrl(BUCKETS.maps, objPath);
    return NextResponse.json({ mode: "direct", uploadUrl, path: objPath });
  }

  // Local multipart upload.
  if (isSupabaseConfigured()) {
    return NextResponse.json({ error: "Usa la subida directa" }, { status: 400 });
  }
  const form = await request.formData();
  const file = form.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta la imagen" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "El archivo debe ser una imagen" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Máximo 20 MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const uploadDir = path.join(process.cwd(), "public", "uploads", "maps");
  await fs.mkdir(uploadDir, { recursive: true });
  const filename = `${id}.${ext}`;
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  map.imageUrl = `/uploads/maps/${filename}?t=${Date.now()}`;
  const saved = await saveMap(map);
  return NextResponse.json({ map: saved, imageUrl: saved.imageUrl });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Storage no configurado" }, { status: 400 });
  }
  const { id } = await ctx.params;
  const map = await getMap(user.id, id);
  if (!map) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const objPath = typeof body?.path === "string" ? body.path : "";
  // Only accept files uploaded into this user's folder for this map.
  if (!objPath.startsWith(`${user.id}/${id}/`) || objPath.includes("..")) {
    return NextResponse.json({ error: "Ruta no válida" }, { status: 400 });
  }
  if (!(await objectExists(BUCKETS.maps, objPath))) {
    return NextResponse.json({ error: "La imagen no se ha subido" }, { status: 400 });
  }

  const previous = pathFromPublicUrl(BUCKETS.maps, map.imageUrl);
  map.imageUrl = publicUrl(BUCKETS.maps, objPath);
  const saved = await saveMap(map);
  if (previous && previous !== objPath) {
    await removeObjects(BUCKETS.maps, [previous]).catch(() => undefined);
  }
  return NextResponse.json({ map: saved, imageUrl: saved.imageUrl });
}
