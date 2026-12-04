import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getCharacter, saveCharacter } from "@/lib/db";
import {
  BUCKETS,
  isSupabaseConfigured,
  objectPath,
  pathFromPublicUrl,
  removeObjects,
  uploadObject,
} from "@/lib/supabase";
import { promises as fs } from "fs";
import path from "path";

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request, ctx: Ctx) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const character = await getCharacter(user.id, id);
  if (!character) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta la foto" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "El archivo debe ser una imagen" },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Máximo 2 MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Production: Supabase Storage; the sheet keeps only the public URL.
  if (isSupabaseConfigured()) {
    const previous = pathFromPublicUrl(BUCKETS.characters, character.photoUrl);
    const objPath = objectPath(user.id, id, file.type);
    character.photoUrl = await uploadObject(BUCKETS.characters, objPath, buffer, file.type);
    const saved = await saveCharacter(character);
    if (previous && previous !== objPath) {
      await removeObjects(BUCKETS.characters, [previous]).catch(() => undefined);
    }
    return NextResponse.json({ character: saved, photoUrl: saved.photoUrl });
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const uploadDir = path.join(process.cwd(), "public", "uploads", "characters");
  await fs.mkdir(uploadDir, { recursive: true });
  const filename = `${id}.${ext}`;
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  const photoUrl = `/uploads/characters/${filename}?t=${Date.now()}`;
  character.photoUrl = photoUrl;
  const saved = await saveCharacter(character);
  return NextResponse.json({ character: saved, photoUrl });
}
