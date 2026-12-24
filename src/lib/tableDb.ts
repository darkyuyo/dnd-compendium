import { randomInt, randomUUID } from "crypto";
import type { FogZone, GameMap } from "@/lib/mapTypes";
import {
  BUCKETS,
  downloadObject,
  pathFromPublicUrl,
  removeFolder,
  removeObjects,
  supabase,
} from "@/lib/supabase";
import { clampCell, freeCellNear, isTokenFogged, pxToCell, sizeToCells } from "@/lib/tableGrid";
import { maskMapImage, normalizeMapImage } from "@/lib/tableImage";
import type {
  MemberState,
  SceneGrid,
  SceneState,
  TableRow,
  TableState,
  TokenData,
  TokenState,
} from "@/lib/tableTypes";

/** Online tables. Supabase only: there is no local file version. */

export class TableError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type DbError = { message: string; code?: string } | null;

function check<T>(result: { data: T; error: DbError }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

const UNIQUE_VIOLATION = "23505";

const TABLE_COLUMNS = "id, dm_id, name, join_code, channel, version, active_scene_id";
const SCENE_COLUMNS =
  "id, name, width, height, grid, fog_zones, image_path, player_image_path";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newJoinCode = () =>
  Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
const newChannel = () => `table-${randomUUID()}`;

// ─── Change notices ───────────────────────────────────────

/**
 * Raise the version and tell every open browser to reload its view. The
 * message carries no game data. A lost notice is harmless: clients also
 * check on their own from time to time.
 */
export async function notifyChange(table: Pick<TableRow, "id" | "channel">) {
  const version = check(await supabase().rpc("bump_game_table", { p_id: table.id }));
  const client = supabase();
  const channel = client.channel(table.channel);
  try {
    await channel.httpSend("changed", { version }, { timeout: 2000 });
  } catch (err) {
    console.error("[tables] broadcast failed", err);
  } finally {
    await client.removeChannel(channel);
  }
}

// ─── Tables and members ───────────────────────────────────

export async function getTable(id: string): Promise<TableRow | null> {
  return check(
    await supabase().from("game_tables").select(TABLE_COLUMNS).eq("id", id).maybeSingle<TableRow>(),
  );
}

export async function getTableByCode(code: string): Promise<TableRow | null> {
  return check(
    await supabase()
      .from("game_tables")
      .select(TABLE_COLUMNS)
      .eq("join_code", code.trim().toUpperCase())
      .maybeSingle<TableRow>(),
  );
}

export type TableSummary = { id: string; name: string; isDm: boolean };

export async function listTables(userId: string): Promise<TableSummary[]> {
  const [own, joined] = await Promise.all([
    supabase()
      .from("game_tables")
      .select("id, name")
      .eq("dm_id", userId)
      .order("created_at", { ascending: false }),
    supabase()
      .from("game_members")
      .select("game_tables(id, name)")
      .eq("user_id", userId)
      .order("joined_at", { ascending: false })
      .overrideTypes<{ game_tables: { id: string; name: string } }[], { merge: false }>(),
  ]);
  return [
    ...(check(own) ?? []).map((r) => ({ id: r.id as string, name: r.name as string, isDm: true })),
    ...(check(joined) ?? []).map((r) => ({ ...r.game_tables, isDm: false })),
  ];
}

export async function createTable(dmId: string, name: string): Promise<string> {
  const id = randomUUID();
  check(
    await supabase()
      .from("game_tables")
      .insert({ id, dm_id: dmId, name, join_code: newJoinCode(), channel: newChannel() }),
  );
  return id;
}

export async function updateTable(
  id: string,
  patch: { name?: string; active_scene_id?: string | null },
) {
  check(await supabase().from("game_tables").update(patch).eq("id", id));
}

export async function deleteTable(id: string) {
  const scenes = check(await supabase().from("game_scenes").select("id").eq("table_id", id)) ?? [];
  check(await supabase().from("game_tables").delete().eq("id", id));
  await Promise.all(
    scenes.map((s) => removeFolder(BUCKETS.tables, `${id}/${s.id}`).catch(() => undefined)),
  );
}

export async function getMember(
  tableId: string,
  userId: string,
): Promise<{ id: string } | null> {
  return check(
    await supabase()
      .from("game_members")
      .select("id")
      .eq("table_id", tableId)
      .eq("user_id", userId)
      .maybeSingle<{ id: string }>(),
  );
}

/** Join a table, or change character if already in it. */
export async function joinTable(table: TableRow, userId: string, characterId: string | null) {
  if (table.dm_id === userId) throw new TableError(409, "Ya diriges esta mesa.");
  if (characterId) {
    const own = check(
      await supabase()
        .from("characters")
        .select("id")
        .eq("id", characterId)
        .eq("user_id", userId)
        .maybeSingle(),
    );
    if (!own) throw new TableError(404, "Personaje no encontrado.");
  }
  const existing = await getMember(table.id, userId);
  if (existing) {
    check(
      await supabase()
        .from("game_members")
        .update({ character_id: characterId })
        .eq("id", existing.id),
    );
  } else {
    const { error } = await supabase()
      .from("game_members")
      .insert({ id: randomUUID(), table_id: table.id, user_id: userId, character_id: characterId });
    // A double click can send this twice; the first one already did the job.
    if (error && error.code !== UNIQUE_VIOLATION) throw new Error(error.message);
  }
  if (table.active_scene_id) await placeMembers(table.id, table.active_scene_id);
}

/** Remove a player; their tokens go with them. */
export async function removeMember(tableId: string, memberId: string) {
  check(
    await supabase().from("game_members").delete().eq("id", memberId).eq("table_id", tableId),
  );
}

/** New join code and channel, so a removed player can neither return nor listen. */
export async function rotateSecrets(tableId: string) {
  check(
    await supabase()
      .from("game_tables")
      .update({ join_code: newJoinCode(), channel: newChannel() })
      .eq("id", tableId),
  );
}

// ─── Full state ───────────────────────────────────────────

type MemberRow = {
  id: string;
  user_id: string;
  users: { name: string };
  characters: MemberState["character"];
};

async function listMembers(tableId: string): Promise<MemberState[]> {
  const rows = check(
    await supabase()
      .from("game_members")
      .select(
        "id, user_id, users(name), characters(id, name:data->>name, photoUrl:data->>photoUrl, size:data->>size)",
      )
      .eq("table_id", tableId)
      .order("joined_at")
      .overrideTypes<MemberRow[], { merge: false }>(),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: r.users.name,
    character: r.characters,
  }));
}

type SceneRow = {
  id: string;
  name: string;
  width: number;
  height: number;
  grid: SceneGrid;
  fog_zones: FogZone[];
  image_path: string;
  player_image_path: string;
};

const toScene = (r: SceneRow): SceneState => ({
  id: r.id,
  name: r.name,
  width: r.width,
  height: r.height,
  grid: r.grid,
  fogZones: r.fog_zones,
  imagePath: r.image_path,
  playerImagePath: r.player_image_path,
});

type TokenRow = { id: string; member_id: string | null; x: number; y: number; data: TokenData };

const toToken = (r: TokenRow): TokenState => ({
  id: r.id,
  memberId: r.member_id,
  x: r.x,
  y: r.y,
  data: r.data,
});

async function listTokens(tableId: string, sceneId: string): Promise<TokenState[]> {
  const rows = check(
    await supabase()
      .from("game_tokens")
      .select("id, member_id, x, y, data")
      .eq("table_id", tableId)
      .eq("scene_id", sceneId)
      .order("created_at")
      .overrideTypes<TokenRow[], { merge: false }>(),
  );
  return (rows ?? []).map(toToken);
}

export async function getScene(tableId: string, sceneId: string): Promise<SceneState | null> {
  const row = check(
    await supabase()
      .from("game_scenes")
      .select(SCENE_COLUMNS)
      .eq("table_id", tableId)
      .eq("id", sceneId)
      .maybeSingle<SceneRow>(),
  );
  return row && toScene(row);
}

/** `table` must be read before calling, so its version is never too new. */
export async function loadState(table: TableRow): Promise<TableState> {
  const [members, scenes, tokens, dm] = await Promise.all([
    listMembers(table.id),
    supabase()
      .from("game_scenes")
      .select(SCENE_COLUMNS)
      .eq("table_id", table.id)
      .order("created_at")
      .overrideTypes<SceneRow[], { merge: false }>(),
    table.active_scene_id ? listTokens(table.id, table.active_scene_id) : [],
    supabase().from("users").select("name").eq("id", table.dm_id).maybeSingle(),
  ]);
  return {
    table,
    dmName: (check(dm)?.name as string) ?? "",
    members,
    scenes: (check(scenes) ?? []).map(toScene),
    tokens,
  };
}

// ─── Scenes ───────────────────────────────────────────────

const webp = { contentType: "image/webp", cacheControl: "31536000" };

async function uploadPrivate(path: string, body: Buffer) {
  const { error } = await supabase().storage.from(BUCKETS.tables).upload(path, body, webp);
  if (error) throw error;
}

/** Copy one of the DM's maps into the table. Later edits to the map don't affect it. */
export async function createScene(tableId: string, map: GameMap): Promise<string> {
  const source = pathFromPublicUrl(BUCKETS.maps, map.imageUrl);
  if (!source) throw new TableError(400, "Ese mapa no tiene imagen. Súbela en Mapas.");

  let base: Awaited<ReturnType<typeof normalizeMapImage>>;
  try {
    base = await normalizeMapImage(await downloadObject(BUCKETS.maps, source));
  } catch (err) {
    console.error("[tables] map image", err);
    throw new TableError(422, "No se pudo leer la imagen del mapa.");
  }

  const id = randomUUID();
  const fogZones = map.fogZones ?? [];
  const imagePath = `${tableId}/${id}/${randomUUID()}.webp`;
  const playerImagePath = `${tableId}/${id}/${randomUUID()}.webp`;
  const masked = await maskMapImage(base.data, base, fogZones);
  await Promise.all([uploadPrivate(imagePath, base.data), uploadPrivate(playerImagePath, masked)]);

  // Reuse the calibration of the map editor when it was saved there.
  const { viewport } = map;
  const scale = base.width / (map.imageWidth || base.width);
  const calibrated = viewport?.refWidth
    ? (((viewport.gridCellCm / 2.54) * 96) / viewport.zoom) * scale
    : base.width / 30;
  const grid: SceneGrid = {
    cellPx: Math.round(Math.max(8, Math.min(2000, calibrated)) * 100) / 100,
    offsetX: 0,
    offsetY: 0,
    visible: true,
  };

  check(
    await supabase()
      .from("game_scenes")
      .insert({
        id,
        table_id: tableId,
        name: map.name || "Mapa",
        width: base.width,
        height: base.height,
        grid,
        fog_zones: fogZones,
        image_path: imagePath,
        player_image_path: playerImagePath,
      }),
  );
  return id;
}

export async function updateScene(
  tableId: string,
  scene: SceneState,
  patch: { name?: string; grid?: SceneGrid; fogZones?: FogZone[] },
) {
  const row: Record<string, unknown> = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.grid) row.grid = patch.grid;
  if (patch.fogZones) {
    // The new image must exist before anyone is told about the change.
    const base = await downloadObject(BUCKETS.tables, scene.imagePath);
    const masked = await maskMapImage(base, scene, patch.fogZones);
    const path = `${tableId}/${scene.id}/${randomUUID()}.webp`;
    await uploadPrivate(path, masked);
    // Zones and image change in one write, so they always match.
    row.fog_zones = patch.fogZones;
    row.player_image_path = path;
  }
  if (Object.keys(row).length === 0) return;
  check(
    await supabase().from("game_scenes").update(row).eq("id", scene.id).eq("table_id", tableId),
  );
  if (patch.fogZones) {
    await removeObjects(BUCKETS.tables, [scene.playerImagePath]).catch(() => undefined);
  }
}

export async function deleteScene(tableId: string, sceneId: string) {
  check(
    await supabase().from("game_scenes").delete().eq("id", sceneId).eq("table_id", tableId),
  );
  await removeFolder(BUCKETS.tables, `${tableId}/${sceneId}`).catch(() => undefined);
}

// ─── Tokens ───────────────────────────────────────────────

/** Give every player a token on the scene, in free cells near its visible centre. */
export async function placeMembers(tableId: string, sceneId: string) {
  const [scene, members, tokens] = await Promise.all([
    getScene(tableId, sceneId),
    listMembers(tableId),
    listTokens(tableId, sceneId),
  ]);
  if (!scene) return;
  const memberSize = (m: MemberState | undefined) => sizeToCells(m?.character?.size ?? "");
  const taken = tokens.map((t) => ({
    x: t.x,
    y: t.y,
    size: t.memberId ? memberSize(members.find((m) => m.id === t.memberId)) : t.data.size,
  }));
  const start = visibleStart(scene);

  for (const m of members) {
    if (!m.character || tokens.some((t) => t.memberId === m.id)) continue;
    const size = memberSize(m);
    const at = freeCellNear(scene.grid, scene, start, size, taken);
    taken.push({ ...at, size });
    const data: TokenData = { kind: "pc", name: "", size, hidden: false };
    const { error } = await supabase()
      .from("game_tokens")
      .insert({
        id: randomUUID(),
        table_id: tableId,
        scene_id: sceneId,
        member_id: m.id,
        ...at,
        data,
      });
    if (error && error.code !== UNIQUE_VIOLATION) throw new Error(error.message);
  }
}

/** Cell nearest the centre that players can see, or the centre if all is hidden. */
function visibleStart(scene: SceneState) {
  const { grid, fogZones } = scene;
  const centre = pxToCell(grid, { x: scene.width / 2, y: scene.height / 2 });
  const last = pxToCell(grid, { x: scene.width - 1, y: scene.height - 1 });
  let best: { x: number; y: number } | null = null;
  let bestDistance = Infinity;
  // Step over huge grids so this stays quick.
  const step = Math.max(1, Math.ceil(Math.max(last.x, last.y) / 100));
  for (let y = 0; y <= last.y; y += step) {
    for (let x = 0; x <= last.x; x += step) {
      const d = Math.hypot(x - centre.x, y - centre.y);
      if (d < bestDistance && !isTokenFogged(grid, scene, fogZones, { x, y, size: 1 })) {
        best = { x, y };
        bestDistance = d;
      }
    }
  }
  return best ?? centre;
}

export async function createToken(
  tableId: string,
  scene: SceneState,
  input: TokenData & { x: number; y: number },
) {
  const { x, y, ...data } = input;
  // "Goblin", "Goblin 2", "Goblin 3"…
  const names = new Set((await listTokens(tableId, scene.id)).map((t) => t.data.name));
  let name = data.name;
  for (let n = 2; names.has(name); n++) name = `${data.name} ${n}`;
  check(
    await supabase()
      .from("game_tokens")
      .insert({
        id: randomUUID(),
        table_id: tableId,
        scene_id: scene.id,
        ...clampCell(scene.grid, scene, { x, y }, data.size),
        data: { ...data, name },
      }),
  );
}

export async function getToken(
  tableId: string,
  tokenId: string,
): Promise<(TokenState & { sceneId: string }) | null> {
  const row = check(
    await supabase()
      .from("game_tokens")
      .select("id, scene_id, member_id, x, y, data")
      .eq("table_id", tableId)
      .eq("id", tokenId)
      .maybeSingle<TokenRow & { scene_id: string }>(),
  );
  return row && { ...toToken(row), sceneId: row.scene_id };
}

export async function updateToken(
  tableId: string,
  tokenId: string,
  patch: { x?: number; y?: number; data?: TokenData },
) {
  check(
    await supabase().from("game_tokens").update(patch).eq("id", tokenId).eq("table_id", tableId),
  );
}

export async function deleteToken(tableId: string, tokenId: string) {
  check(
    await supabase().from("game_tokens").delete().eq("id", tokenId).eq("table_id", tableId),
  );
}
