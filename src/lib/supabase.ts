import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client. Uses the service role key, so it must never
 * be imported from a client component.
 */

export const BUCKETS = {
  maps: "map-images",
  characters: "character-photos",
  /** Private: reach it only through createDownloadUrl. */
  tables: "table-images",
  /** Private: adventure books, full of secrets. Only the server reads it. */
  adventures: "adventures",
} as const;
export type Bucket = (typeof BUCKETS)[keyof typeof BUCKETS];

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function supabase(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set");
    }
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function extFor(contentType: string): string {
  return EXT[contentType] ?? "jpg";
}

/** New object path for an owner's item: `<userId>/<itemId>/<time>.<ext>`. */
export function objectPath(userId: string, itemId: string, contentType: string) {
  return `${userId}/${itemId}/${Date.now()}.${extFor(contentType)}`;
}

export function publicUrl(bucket: Bucket, path: string): string {
  return supabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function uploadObject(
  bucket: Bucket,
  path: string,
  body: ArrayBuffer | Buffer,
  contentType: string,
): Promise<string> {
  const { error } = await supabase()
    .storage.from(bucket)
    .upload(path, body, { contentType, upsert: true, cacheControl: "31536000" });
  if (error) throw error;
  return publicUrl(bucket, path);
}

/** Signed URL the browser can PUT a file to directly (skips Vercel's body limit). */
export async function createUploadUrl(bucket: Bucket, path: string) {
  const { data, error } = await supabase()
    .storage.from(bucket)
    .createSignedUploadUrl(path);
  if (error) throw error;
  return data.signedUrl;
}

export async function downloadObject(bucket: Bucket, path: string): Promise<Buffer> {
  const { data, error } = await supabase().storage.from(bucket).download(path);
  if (error) throw error;
  return Buffer.from(await data.arrayBuffer());
}

/** Temporary link to a file in a private bucket. */
export async function createDownloadUrl(bucket: Bucket, path: string, seconds: number) {
  const { data, error } = await supabase().storage.from(bucket).createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

/** Settings a browser needs to listen to Realtime; null when not configured. */
export function realtimeConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export async function objectExists(bucket: Bucket, path: string): Promise<boolean> {
  const slash = path.lastIndexOf("/");
  const { data, error } = await supabase()
    .storage.from(bucket)
    .list(path.slice(0, slash), { search: path.slice(slash + 1) });
  if (error) throw error;
  return (data ?? []).some((f) => f.name === path.slice(slash + 1));
}

/** Object path inside our bucket for a public URL we issued, else null. */
export function pathFromPublicUrl(bucket: Bucket, url: string | undefined): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = url.indexOf(marker);
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length).split("?")[0]) : null;
}

export async function removeObjects(bucket: Bucket, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await supabase().storage.from(bucket).remove(paths);
  if (error) throw error;
}

/** Delete every file under `<userId>/<itemId>/`. */
export async function removeFolder(bucket: Bucket, prefix: string) {
  const { data, error } = await supabase().storage.from(bucket).list(prefix, { limit: 1000 });
  if (error) throw error;
  await removeObjects(
    bucket,
    (data ?? []).map((f) => `${prefix}/${f.name}`),
  );
}
