import { randomInt, randomUUID } from "crypto";
import { getAdventure, mapPath, portraitPath } from "@/lib/adventures";
import { updateCharacter } from "@/lib/db";
import { cachedMonsters, toMonsterOption } from "@/lib/monsterOptions";
import type { FogZone, GameMap } from "@/lib/mapTypes";
import {
  BUCKETS,
  type Bucket,
  downloadObject,
  pathFromPublicUrl,
  removeFolder,
  removeObjects,
  supabase,
} from "@/lib/supabase";
import { clampCell, freeCellNear, isTokenFogged, pxToCell, sizeToCells } from "@/lib/tableGrid";
import { reconcile, type Combat } from "@/lib/tableCombat";
import { TableError } from "@/lib/tableError";
import { monsterInitiative, type DieSides, type RollData } from "@/lib/tableDice";
import { DRAWING_SECONDS, type Drawing } from "@/lib/tableDrawing";
import { maskMapImage, normalizeMapImage } from "@/lib/tableImage";
import type {
  CharacterState,
  DrawingState,
  Hp,
  MemberState,
  NewToken,
  SceneGrid,
  SceneState,
  TableRow,
  TableState,
  TokenData,
  TokenState,
} from "@/lib/tableTypes";

/** Online tables. Supabase only: there is no local file version. */

export { TableError };

type DbError = { message: string; code?: string } | null;

function check<T>(result: { data: T; error: DbError }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

const UNIQUE_VIOLATION = "23505";

/**
 * All of them: naming adventure_slug would fail on projects where
 * supabase/schema.sql has not been run again since it was added.
 */
const TABLE_COLUMNS = "*";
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

/** The column was added after the table; the project may not have it yet. */
const checkAdventureColumn = (error: DbError) => {
  if (error?.code === "PGRST204" || error?.code === "42703") {
    throw new TableError(
      503,
      "Para usar libros de aventuras, ejecuta de nuevo supabase/schema.sql en Supabase.",
    );
  }
};

export async function createTable(
  dmId: string,
  name: string,
  adventure: string | null,
): Promise<string> {
  const id = randomUUID();
  const result = await supabase()
    .from("game_tables")
    .insert({
      id,
      dm_id: dmId,
      name,
      join_code: newJoinCode(),
      channel: newChannel(),
      ...(adventure ? { adventure_slug: adventure } : {}),
    });
  checkAdventureColumn(result.error);
  check(result);
  return id;
}

export async function updateTable(
  id: string,
  patch: { name?: string; active_scene_id?: string | null; adventure_slug?: string | null },
) {
  const result = await supabase().from("game_tables").update(patch).eq("id", id);
  checkAdventureColumn(result.error);
  check(result);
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

/** The parts of a character sheet that a table shows. */
const CHARACTER_COLUMNS =
  "id, name:data->>name, photoUrl:data->>photoUrl, size:data->>size, " +
  "hpCurrent:data->hpCurrent, hpMax:data->hpMax, hpTemp:data->hpTemp, " +
  "initiative:data->initiative, dex:data->abilities->dex->score";

/** Older sheets may lack a number. */
const toCharacter = (c: CharacterState): CharacterState => ({
  ...c,
  hpCurrent: c.hpCurrent ?? 0,
  hpMax: c.hpMax ?? 0,
  hpTemp: c.hpTemp ?? 0,
  initiative: c.initiative ?? 0,
  dex: c.dex ?? 10,
});

async function listDmCharacters(dmId: string, tokens: TokenState[]): Promise<CharacterState[]> {
  const ids = tokens.flatMap((t) => t.data.characterId ?? []);
  if (ids.length === 0) return [];
  const rows = check(
    await supabase()
      .from("characters")
      .select(CHARACTER_COLUMNS)
      .eq("user_id", dmId)
      .in("id", ids)
      .overrideTypes<CharacterState[], { merge: false }>(),
  );
  return (rows ?? []).map(toCharacter);
}

// ─── Full state ───────────────────────────────────────────

type MemberRow = {
  id: string;
  user_id: string;
  users: { name: string };
  characters: MemberState["character"];
};

export async function listMembers(tableId: string): Promise<MemberState[]> {
  const rows = check(
    await supabase()
      .from("game_members")
      .select(
        `id, user_id, users(name), characters(${CHARACTER_COLUMNS})`,
      )
      .eq("table_id", tableId)
      .order("joined_at")
      .overrideTypes<MemberRow[], { merge: false }>(),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: r.users.name,
    character: r.characters && toCharacter(r.characters),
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

/**
 * `table` must be read before calling, so its version is never too new.
 * `sceneId` is another scene for the DM to prepare; players get the active one.
 */
export async function loadState(
  table: TableRow,
  sceneId: string | null = table.active_scene_id,
): Promise<TableState> {
  const [members, scenes, { tokens, dmCharacters }, dm, drawings, combat, rolls] = await Promise.all([
    listMembers(table.id),
    supabase()
      .from("game_scenes")
      .select(SCENE_COLUMNS)
      .eq("table_id", table.id)
      .order("created_at")
      .overrideTypes<SceneRow[], { merge: false }>(),
    (async () => {
      if (!sceneId) return { tokens: [], dmCharacters: [] };
      const list = await listTokens(table.id, sceneId);
      return { tokens: list, dmCharacters: await listDmCharacters(table.dm_id, list) };
    })(),
    supabase().from("users").select("name").eq("id", table.dm_id).maybeSingle(),
    sceneId ? listDrawings(table.id, sceneId) : [],
    sceneId ? getCombat(table.id, sceneId) : null,
    listRolls(table.id),
  ]);
  return {
    table,
    dmName: (check(dm)?.name as string) ?? "",
    members,
    scenes: (check(scenes) ?? []).map(toScene),
    sceneId,
    tokens,
    dmCharacters,
    drawings,
    combat: combat?.data ?? null,
    rolls,
  };
}

// ─── Scenes ───────────────────────────────────────────────

const webp = { contentType: "image/webp", cacheControl: "31536000" };

async function uploadPrivate(path: string, body: Buffer) {
  const { error } = await supabase().storage.from(BUCKETS.tables).upload(path, body, webp);
  if (error) throw error;
}

type BaseImage = Awaited<ReturnType<typeof normalizeMapImage>>;

/** Copy one of the DM's maps into the table. Later edits to the map don't affect it. */
export async function createScene(tableId: string, map: GameMap): Promise<string> {
  const source = pathFromPublicUrl(BUCKETS.maps, map.imageUrl);
  if (!source) throw new TableError(400, "Ese mapa no tiene imagen. Súbela en Mapas.");
  return addScene(tableId, {
    name: map.name || "Mapa",
    source: [BUCKETS.maps, source],
    fogZones: map.fogZones ?? [],
    grid(base) {
      // Reuse the calibration of the map editor when it was saved there.
      const { viewport } = map;
      const scale = base.width / (map.imageWidth || base.width);
      const calibrated = viewport?.refWidth
        ? (((viewport.gridCellCm / 2.54) * 96) / viewport.zoom) * scale
        : base.width / 30;
      return { cellPx: calibrated, offsetX: 0, offsetY: 0, visible: true };
    },
  });
}

/** Copy a map of the adventure book. Players see nothing of it until the DM uncovers it. */
export async function createAdventureScene(
  tableId: string,
  slug: string,
  mapId: string,
): Promise<string> {
  const map = (await getAdventure(slug)).maps.find((m) => m.id === mapId);
  if (!map) throw new TableError(404, "Mapa no encontrado.");
  return addScene(tableId, {
    name: map.name,
    source: [BUCKETS.adventures, mapPath(slug, map.id)],
    fogZones: [{ id: randomUUID(), x: 0, y: 0, width: 100, height: 100 }],
    grid(base) {
      const scale = base.width / map.width;
      return {
        ...map.grid,
        cellPx: map.grid.cellPx * scale,
        offsetX: map.grid.offsetX * scale,
        offsetY: map.grid.offsetY * scale,
      };
    },
  });
}

async function addScene(
  tableId: string,
  input: {
    name: string;
    source: [Bucket, string];
    fogZones: FogZone[];
    grid: (base: BaseImage) => SceneGrid;
  },
): Promise<string> {
  let base: BaseImage;
  try {
    base = await normalizeMapImage(await downloadObject(...input.source));
  } catch (err) {
    console.error("[tables] map image", err);
    throw new TableError(422, "No se pudo leer la imagen del mapa.");
  }

  const id = randomUUID();
  const { fogZones } = input;
  const imagePath = `${tableId}/${id}/${randomUUID()}.webp`;
  const playerImagePath = `${tableId}/${id}/${randomUUID()}.webp`;
  const masked = await maskMapImage(base.data, base, fogZones);
  await Promise.all([uploadPrivate(imagePath, base.data), uploadPrivate(playerImagePath, masked)]);

  const wanted = input.grid(base);
  const grid: SceneGrid = {
    ...wanted,
    cellPx: Math.round(Math.max(8, Math.min(2000, wanted.cellPx)) * 100) / 100,
  };

  check(
    await supabase()
      .from("game_scenes")
      .insert({
        id,
        table_id: tableId,
        name: input.name,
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

export async function createToken(table: TableRow, scene: SceneState, input: NewToken) {
  const tokens = await listTokens(table.id, scene.id);
  let data: TokenData;
  if ("characterId" in input) {
    const { characterId, kind, hidden } = input;
    if (tokens.some((t) => t.data.characterId === characterId)) {
      throw new TableError(409, "Ese personaje ya está en el mapa.");
    }
    const sheet = check(
      await supabase()
        .from("characters")
        .select(CHARACTER_COLUMNS)
        .eq("id", characterId)
        .eq("user_id", table.dm_id)
        .maybeSingle<CharacterState>(),
    );
    if (!sheet) throw new TableError(404, "Personaje no encontrado.");
    // Name and size are only used if the character is deleted later.
    const name = sheet.name || "Personaje";
    data = { characterId, kind, hidden, name, size: sizeToCells(sheet.size ?? "") };
  } else if ("npcId" in input) {
    data = await npcTokenData(table, input);
  } else {
    const { kind, size, hidden, hp, monsterSlug } = input;
    data = { kind, name: input.name, size, hidden, hp, monsterSlug };
  }
  if (!("characterId" in input)) {
    // "Goblin", "Goblin 2", "Goblin 3"…
    const names = new Set(tokens.map((t) => t.data.name));
    const { name } = data;
    for (let n = 2; names.has(data.name); n++) data.name = `${name} ${n}`;
  }
  check(
    await supabase()
      .from("game_tokens")
      .insert({
        id: randomUUID(),
        table_id: table.id,
        scene_id: scene.id,
        ...clampCell(scene.grid, scene, input, data.size),
        data,
      }),
  );
}

/** Token of someone from the adventure book, with their stat block's numbers. */
async function npcTokenData(
  table: TableRow,
  { npcId, kind, hidden }: { npcId: string; kind: "ally" | "enemy"; hidden: boolean },
): Promise<TokenData> {
  const slug = table.adventure_slug;
  const npc = slug && (await getAdventure(slug)).npcs.find((n) => n.id === npcId);
  if (!npc) throw new TableError(404, "Personaje no encontrado en el libro.");
  const monster = (await cachedMonsters()).find((m) => m.slug === npc.monster);
  const base = monster && toMonsterOption(monster, "es");
  const max = npc.hp ?? base?.hp ?? 0;
  return {
    npcId,
    kind,
    hidden,
    name: npc.name,
    size: npc.size ?? base?.size ?? 1,
    hp: max ? { max, current: max, temp: 0 } : null,
    monsterSlug: npc.monster,
    ...(npc.portrait ? { portrait: portraitPath(slug, npc.id) } : {}),
  };
}

type TokenDetail = TokenState & {
  sceneId: string;
  /** Sheet that holds this token's hit points, if any. */
  sheet: { userId: string; characterId: string } | null;
};

export async function getToken(table: TableRow, tokenId: string): Promise<TokenDetail | null> {
  type Row = TokenRow & {
    scene_id: string;
    game_members: { user_id: string; character_id: string | null } | null;
  };
  const row = check(
    await supabase()
      .from("game_tokens")
      .select("id, scene_id, member_id, x, y, data, game_members(user_id, character_id)")
      .eq("table_id", table.id)
      .eq("id", tokenId)
      .maybeSingle<Row>(),
  );
  if (!row) return null;
  const member = row.game_members;
  const [userId, characterId] = member
    ? [member.user_id, member.character_id]
    : [table.dm_id, row.data.characterId];
  return {
    ...toToken(row),
    sceneId: row.scene_id,
    sheet: characterId ? { userId, characterId } : null,
  };
}

export async function updateToken(
  tableId: string,
  tokenId: string,
  patch: { x?: number; y?: number; data?: TokenData },
) {
  if (Object.keys(patch).length === 0) return;
  check(
    await supabase().from("game_tokens").update(patch).eq("id", tokenId).eq("table_id", tableId),
  );
}

/** Save hit points in the character sheet. False if the sheet is gone. */
export async function updateSheetHp(
  sheet: NonNullable<TokenDetail["sheet"]>,
  hp: Partial<Hp>,
): Promise<boolean> {
  const saved = await updateCharacter(sheet.userId, sheet.characterId, (current) => ({
    ...current,
    hpMax: hp.max ?? current.hpMax,
    hpCurrent: hp.current ?? current.hpCurrent,
    hpTemp: hp.temp ?? current.hpTemp,
  }));
  return saved !== null;
}

export async function deleteToken(tableId: string, tokenId: string) {
  check(
    await supabase().from("game_tokens").delete().eq("id", tokenId).eq("table_id", tableId),
  );
}

// ─── Drawings ─────────────────────────────────────────────

const MAX_DRAWINGS = 200;

/** The table was added after the others; the project may not have it yet. */
const isMissingTable = (error: DbError) =>
  error?.code === "PGRST205" || error?.code === "42P01";

async function listDrawings(tableId: string, sceneId: string): Promise<DrawingState[]> {
  const { data, error } = await supabase()
    .from("game_drawings")
    .select("id, member_id, data, expires_at")
    .eq("table_id", tableId)
    .eq("scene_id", sceneId)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("created_at")
    .overrideTypes<
      { id: string; member_id: string | null; data: Drawing; expires_at: string | null }[],
      { merge: false }
    >();
  // Without drawings the rest of the table must keep working.
  if (isMissingTable(error)) return [];
  return (check({ data, error }) ?? []).map((r) => ({
    id: r.id,
    memberId: r.member_id,
    data: r.data,
    expiresAt: r.expires_at,
  }));
}

export async function createDrawing(
  tableId: string,
  sceneId: string,
  memberId: string | null,
  drawing: Drawing,
  fixed: boolean,
) {
  const now = Date.now();
  const cleanup = await supabase()
    .from("game_drawings")
    .delete()
    .eq("table_id", tableId)
    .lt("expires_at", new Date(now).toISOString());
  if (isMissingTable(cleanup.error)) {
    throw new TableError(503, "Para dibujar, ejecuta de nuevo supabase/schema.sql en Supabase.");
  }
  check(cleanup);

  const { count, error } = await supabase()
    .from("game_drawings")
    .select("id", { count: "exact", head: true })
    .eq("table_id", tableId);
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= MAX_DRAWINGS) {
    throw new TableError(409, "Hay demasiados dibujos. Borra algunos.");
  }

  check(
    await supabase()
      .from("game_drawings")
      .insert({
        id: randomUUID(),
        table_id: tableId,
        scene_id: sceneId,
        member_id: memberId,
        data: drawing,
        expires_at: fixed ? null : new Date(now + DRAWING_SECONDS * 1000).toISOString(),
      }),
  );
}

/** Erase one drawing or all, limited to one player's when `only` is given. */
export async function clearDrawings(
  tableId: string,
  only: { memberId: string } | null,
  drawingId?: string,
) {
  let query = supabase().from("game_drawings").delete().eq("table_id", tableId);
  if (only) query = query.eq("member_id", only.memberId);
  if (drawingId) query = query.eq("id", drawingId);
  const result = await query;
  if (!isMissingTable(result.error)) check(result);
}

// ─── Dice ─────────────────────────────────────────────────

/** Rolls a browser receives, and how many are kept. */
const SHOWN_ROLLS = 60;
const KEPT_ROLLS = 300;

export const rollDice = (sides: DieSides, count: number) =>
  Array.from({ length: count }, () => randomInt(1, sides + 1));

async function listRolls(tableId: string): Promise<(RollData & { id: number })[]> {
  const { data, error } = await supabase()
    .from("game_rolls")
    .select("id, data")
    .eq("table_id", tableId)
    .order("id", { ascending: false })
    .limit(SHOWN_ROLLS)
    .overrideTypes<{ id: number; data: RollData }[], { merge: false }>();
  if (isMissingTable(error)) return [];
  return (check({ data, error }) ?? []).map((r) => ({ ...r.data, id: r.id }));
}

export async function createRolls(tableId: string, rolls: RollData[]) {
  const { error } = await supabase()
    .from("game_rolls")
    .insert(rolls.map((data) => ({ table_id: tableId, data })));
  if (isMissingTable(error)) throw needsSchema();
  check({ data: null, error });

  const oldest = check(
    await supabase()
      .from("game_rolls")
      .select("id")
      .eq("table_id", tableId)
      .order("id", { ascending: false })
      .range(KEPT_ROLLS, KEPT_ROLLS)
      .maybeSingle<{ id: number }>(),
  );
  if (oldest) {
    check(
      await supabase().from("game_rolls").delete().eq("table_id", tableId).lte("id", oldest.id),
    );
  }
}

// ─── Combat ───────────────────────────────────────────────

const needsSchema = () =>
  new TableError(
    503,
    "Para los dados y el combate, ejecuta de nuevo supabase/schema.sql en Supabase.",
  );

/** Initiative modifiers of tokens without a character sheet, by token id. */
export async function npcInitiatives(tokens: TokenState[]): Promise<Map<string, number>> {
  // The first time, every monster is read from disk: only when some token needs it.
  const needed = tokens.some((t) => t.data.initiative === undefined && t.data.monsterSlug);
  const monsters = needed ? await cachedMonsters() : [];
  return new Map(
    tokens.map((t) => {
      const monster = monsters.find((m) => m.slug === t.data.monsterSlug);
      return [t.id, t.data.initiative ?? (monster ? monsterInitiative(monster) : 0)];
    }),
  );
}

type CombatRow = { scene_id: string; data: Combat; rev: number };

async function getCombat(tableId: string, sceneId: string): Promise<CombatRow | null> {
  const { data, error } = await supabase()
    .from("game_combats")
    .select("scene_id, data, rev")
    .eq("table_id", tableId)
    .eq("scene_id", sceneId)
    .maybeSingle<CombatRow>();
  if (isMissingTable(error)) return null;
  return check({ data, error });
}

/** Replaces a combat left on another map; the one on this map must be ended first. */
export async function createCombat(tableId: string, sceneId: string, combat: Combat) {
  if (await getCombat(tableId, sceneId)) throw new TableError(409, "Ya hay un combate en marcha.");
  const { error } = await supabase()
    .from("game_combats")
    .upsert({ table_id: tableId, scene_id: sceneId, data: combat, rev: Date.now() });
  if (isMissingTable(error)) throw needsSchema();
  check({ data: null, error });
}

/**
 * Apply a change to the current combat. If someone else changed it in the
 * meantime, the change is applied again to the newer version.
 */
export async function updateCombat(
  tableId: string,
  sceneId: string,
  onMap: Set<string>,
  change: (combat: Combat) => Combat,
) {
  const tidy = (c: Combat) => reconcile(c, (id) => onMap.has(id));
  for (let attempt = 0; attempt < 15; attempt++) {
    const row = await getCombat(tableId, sceneId);
    if (!row) throw new TableError(409, "No hay ningún combate en marcha.");
    const saved = check(
      await supabase()
        .from("game_combats")
        .update({ data: tidy(change(tidy(row.data))), rev: row.rev + 1 })
        .eq("table_id", tableId)
        .eq("rev", row.rev)
        .select("rev"),
    );
    if (saved?.length) return;
    await new Promise((done) => setTimeout(done, randomInt(20, 120)));
  }
  throw new TableError(409, "Demasiados cambios a la vez. Inténtalo de nuevo.");
}

export async function deleteCombat(tableId: string) {
  const result = await supabase().from("game_combats").delete().eq("table_id", tableId);
  if (!isMissingTable(result.error)) check(result);
}
