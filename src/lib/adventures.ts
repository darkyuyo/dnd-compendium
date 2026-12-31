import {
  ADVENTURES,
  AdventureSchema,
  ChapterSchema,
  type Adventure,
  type AdventureChapter,
  type AdventureOption,
} from "@/lib/adventureTypes";
import { BUCKETS, downloadObject } from "@/lib/supabase";
import { TableError } from "@/lib/tableError";

/**
 * Server only. Adventure books are full of secrets, so they are kept in a
 * private bucket and given only to the DMs listed in ADVENTURE_DM_EMAILS.
 */
export function canUseAdventures(user: { email: string }): boolean {
  const allowed = (process.env.ADVENTURE_DM_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(user.email.trim().toLowerCase());
}

export function adventuresFor(user: { email: string }): AdventureOption[] {
  return canUseAdventures(user) ? ADVENTURES.map(({ slug, name }) => ({ slug, name })) : [];
}

export const mapPath = (slug: string, mapId: string) => `${slug}/maps/${mapId}.webp`;
export const portraitPath = (slug: string, npcId: string) => `${slug}/npcs/${npcId}.webp`;

const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; value: Promise<unknown> }>();

/** Read a JSON file of the bucket, at most once every few minutes. */
function readJson<T>(path: string, parse: (data: unknown) => T): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as Promise<T>;
  const value = downloadObject(BUCKETS.adventures, path)
    .then((file) => parse(JSON.parse(file.toString("utf8"))))
    .catch((err) => {
      cache.delete(path);
      console.error("[adventures]", path, err);
      throw new TableError(503, "El libro de aventuras no está publicado en Supabase.");
    });
  cache.set(path, { at: Date.now(), value });
  return value;
}

export function getAdventure(slug: string): Promise<Adventure> {
  return readJson(`${slug}/adventure.json`, (d) => AdventureSchema.parse(d));
}

export async function getChapter(slug: string, chapterId: string): Promise<AdventureChapter> {
  const { chapters } = await getAdventure(slug);
  // Also keeps anything typed by the browser out of the file path.
  if (!chapters.some((c) => c.id === chapterId)) {
    throw new TableError(404, "Capítulo no encontrado.");
  }
  return readJson(`${slug}/chapters/${chapterId}.json`, (d) => ChapterSchema.parse(d));
}
