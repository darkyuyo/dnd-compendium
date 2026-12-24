import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { CharacterSheet } from "@/lib/characterTypes";
import type { GameMap } from "@/lib/mapTypes";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
};

/** Supabase in production; JSON files under data/ for local development. */
function hasRemoteDb(): boolean {
  return isSupabaseConfigured();
}

type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
};

const USER_COLUMNS = "id, email, name, password_hash, created_at";

function toUser(row: UserRow | null): UserRecord | null {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

// ─── File fallback (local only) ───────────────────────────

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const CHARACTERS_DIR = path.join(DATA_DIR, "characters");
const MAPS_DIR = path.join(DATA_DIR, "maps");

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(CHARACTERS_DIR, { recursive: true });
  await fs.mkdir(MAPS_DIR, { recursive: true });
  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, "[]", "utf-8");
  }
}

async function readUsersFile(): Promise<UserRecord[]> {
  await ensureDirs();
  return JSON.parse(await fs.readFile(USERS_FILE, "utf-8")) as UserRecord[];
}

async function writeUsersFile(users: UserRecord[]) {
  await ensureDirs();
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function characterPath(userId: string, characterId: string) {
  return path.join(CHARACTERS_DIR, userId, `${characterId}.json`);
}

function mapPath(userId: string, mapId: string) {
  return path.join(MAPS_DIR, userId, `${mapId}.json`);
}

// ─── Users ────────────────────────────────────────────────

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  if (hasRemoteDb()) {
    const row = check(
      await supabase()
        .from("users")
        .select(USER_COLUMNS)
        .eq("email", email.trim().toLowerCase())
        .maybeSingle<UserRow>(),
    );
    return toUser(row);
  }

  const users = await readUsersFile();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  if (hasRemoteDb()) {
    const row = check(
      await supabase().from("users").select(USER_COLUMNS).eq("id", id).maybeSingle<UserRow>(),
    );
    return toUser(row);
  }

  const users = await readUsersFile();
  return users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  email: string;
  name: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const user: UserRecord = {
    id: randomUUID(),
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
  };

  if (hasRemoteDb()) {
    const { error } = await supabase().from("users").insert({
      id: user.id,
      email: user.email,
      name: user.name,
      password_hash: user.passwordHash,
      created_at: user.createdAt,
    });
    if (error) {
      if (error.code === "23505" || /unique|duplicate/i.test(error.message)) {
        throw new Error("EMAIL_TAKEN");
      }
      throw new Error(error.message);
    }
    return user;
  }

  const users = await readUsersFile();
  if (users.some((u) => u.email.toLowerCase() === user.email)) {
    throw new Error("EMAIL_TAKEN");
  }
  users.push(user);
  await writeUsersFile(users);
  return user;
}

// ─── Characters ───────────────────────────────────────────

export async function listCharacters(userId: string): Promise<CharacterSheet[]> {
  if (hasRemoteDb()) {
    const rows = check(
      await supabase()
        .from("characters")
        .select("data")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
    );
    return (rows ?? []).map((r) => r.data as CharacterSheet);
  }

  const dir = path.join(CHARACTERS_DIR, userId);
  try {
    const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
    const items: CharacterSheet[] = [];
    for (const file of files) {
      const raw = await fs.readFile(path.join(dir, file), "utf-8");
      items.push(JSON.parse(raw) as CharacterSheet);
    }
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function getCharacter(
  userId: string,
  characterId: string,
): Promise<CharacterSheet | null> {
  if (hasRemoteDb()) {
    const row = check(
      await supabase()
        .from("characters")
        .select("data")
        .eq("id", characterId)
        .eq("user_id", userId)
        .maybeSingle(),
    );
    return (row?.data as CharacterSheet) ?? null;
  }

  try {
    const raw = await fs.readFile(characterPath(userId, characterId), "utf-8");
    return JSON.parse(raw) as CharacterSheet;
  } catch {
    return null;
  }
}

export async function saveCharacter(sheet: CharacterSheet): Promise<CharacterSheet> {
  const next = { ...sheet, updatedAt: new Date().toISOString() };

  if (hasRemoteDb()) {
    check(
      await supabase().from("characters").upsert({
        id: next.id,
        user_id: next.userId,
        data: next,
        updated_at: next.updatedAt,
      }),
    );
    return next;
  }

  const dir = path.join(CHARACTERS_DIR, sheet.userId);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    characterPath(sheet.userId, sheet.id),
    JSON.stringify(next, null, 2),
    "utf-8",
  );
  return next;
}

/**
 * Change a stored character without losing edits saved meanwhile: if the row
 * changed after we read it, read again and repeat. Null if it doesn't exist.
 */
export async function updateCharacter(
  userId: string,
  characterId: string,
  change: (current: CharacterSheet) => CharacterSheet,
): Promise<CharacterSheet | null> {
  if (!hasRemoteDb()) {
    const current = await getCharacter(userId, characterId);
    return current && saveCharacter(change(current));
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = check(
      await supabase()
        .from("characters")
        .select("data, updated_at")
        .eq("id", characterId)
        .eq("user_id", userId)
        .maybeSingle(),
    );
    if (!row) return null;
    const next = { ...change(row.data as CharacterSheet), updatedAt: new Date().toISOString() };
    const saved = check(
      await supabase()
        .from("characters")
        .update({ data: next, updated_at: next.updatedAt })
        .eq("id", characterId)
        .eq("user_id", userId)
        .eq("updated_at", row.updated_at)
        .select("id"),
    );
    if (saved && saved.length > 0) return next;
  }
  throw new Error("Character is being edited too often");
}

export async function deleteCharacter(userId: string, characterId: string) {
  if (hasRemoteDb()) {
    check(
      await supabase()
        .from("characters")
        .delete()
        .eq("id", characterId)
        .eq("user_id", userId),
    );
    return;
  }

  try {
    await fs.unlink(characterPath(userId, characterId));
  } catch {
    /* ignore */
  }
}

export function isProductionDbConfigured(): boolean {
  return hasRemoteDb();
}

// ─── Maps ─────────────────────────────────────────────────

export async function listMaps(userId: string): Promise<GameMap[]> {
  if (hasRemoteDb()) {
    const rows = check(
      await supabase()
        .from("maps")
        .select("data")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
    );
    return (rows ?? []).map((r) => r.data as GameMap);
  }

  const dir = path.join(MAPS_DIR, userId);
  try {
    const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
    const items: GameMap[] = [];
    for (const file of files) {
      const raw = await fs.readFile(path.join(dir, file), "utf-8");
      items.push(JSON.parse(raw) as GameMap);
    }
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function getMap(
  userId: string,
  mapId: string,
): Promise<GameMap | null> {
  if (hasRemoteDb()) {
    const row = check(
      await supabase()
        .from("maps")
        .select("data")
        .eq("id", mapId)
        .eq("user_id", userId)
        .maybeSingle(),
    );
    return (row?.data as GameMap) ?? null;
  }

  try {
    const raw = await fs.readFile(mapPath(userId, mapId), "utf-8");
    return JSON.parse(raw) as GameMap;
  } catch {
    return null;
  }
}

export async function saveMap(map: GameMap): Promise<GameMap> {
  const next = { ...map, updatedAt: new Date().toISOString() };

  if (hasRemoteDb()) {
    check(
      await supabase().from("maps").upsert({
        id: next.id,
        user_id: next.userId,
        data: next,
        updated_at: next.updatedAt,
      }),
    );
    return next;
  }

  const dir = path.join(MAPS_DIR, map.userId);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    mapPath(map.userId, map.id),
    JSON.stringify(next, null, 2),
    "utf-8",
  );
  return next;
}

export async function deleteMap(userId: string, mapId: string) {
  if (hasRemoteDb()) {
    check(await supabase().from("maps").delete().eq("id", mapId).eq("user_id", userId));
    return;
  }

  try {
    await fs.unlink(mapPath(userId, mapId));
  } catch {
    /* ignore */
  }
}
