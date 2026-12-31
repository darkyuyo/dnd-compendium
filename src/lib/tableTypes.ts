import { z } from "zod";
import type { Combat } from "@/lib/tableCombat";
import type { RollData, RollView } from "@/lib/tableDice";
import type { Drawing } from "@/lib/tableDrawing";

export const GridSchema = z.object({
  /** Side of one cell, in scene image pixels. */
  cellPx: z.number().min(8).max(2000),
  offsetX: z.number().min(-2000).max(2000),
  offsetY: z.number().min(-2000).max(2000),
  visible: z.boolean(),
});
export type SceneGrid = z.infer<typeof GridSchema>;

const pct = z.number().min(0).max(100);
export const FogZonesSchema = z
  .array(z.object({ id: z.string().max(64), x: pct, y: pct, width: pct, height: pct }))
  .max(1000);

const points = z.number().int().min(0).max(9999);
const HpSchema = z.strictObject({ max: points, current: points, temp: points });
export type Hp = z.infer<typeof HpSchema>;

const cell = z.number().int().min(-1000).max(1000);
const tokenFields = {
  name: z.string().trim().min(1).max(60),
  kind: z.enum(["ally", "enemy"]),
  size: z.number().int().min(1).max(4),
  hidden: z.boolean(),
};
const kind = tokenFields.kind;
export const NewTokenSchema = z.union([
  /** One of the DM's own characters: name, photo, size and HP come from its sheet. */
  z.strictObject({
    characterId: z.string().max(64),
    kind,
    hidden: tokenFields.hidden,
    x: cell,
    y: cell,
  }),
  /** Someone from the table's adventure book; the rest comes from the book. */
  z.strictObject({
    npcId: z.string().max(64),
    kind,
    hidden: tokenFields.hidden,
    x: cell,
    y: cell,
  }),
  z.strictObject({
    ...tokenFields,
    x: cell,
    y: cell,
    hp: HpSchema.nullable(),
    /** Compendium monster, for its picture and stat block. */
    monsterSlug: z.string().max(100).nullable(),
  }),
]);
export type NewToken = z.infer<typeof NewTokenSchema>;

/** Only the numbers that change are sent, so two edits don't undo each other. */
const hpPatch = HpSchema.partial();
export const PlayerTokenPatchSchema = z.strictObject({ x: cell, y: cell, hp: hpPatch }).partial();
export const TokenPatchSchema = z
  .strictObject({
    ...tokenFields,
    x: cell,
    y: cell,
    hp: hpPatch,
    initiative: z.number().int().min(-20).max(30),
  })
  .partial();

export type TokenKind = "pc" | "ally" | "enemy";
export type TokenData = {
  kind: TokenKind;
  name: string;
  size: number;
  hidden: boolean;
  /** Hit points kept on the token. Tokens with a character use its sheet. */
  hp?: Hp | null;
  monsterSlug?: string | null;
  /** One of the DM's own characters. */
  characterId?: string;
  /** Someone from the adventure book. */
  npcId?: string;
  /** Their picture, in the private adventures bucket. */
  portrait?: string;
  /** Initiative modifier. Missing: taken from the monster. */
  initiative?: number;
};

export type CharacterState = {
  id: string;
  name: string;
  photoUrl: string;
  size: string;
  hpCurrent: number;
  hpMax: number;
  hpTemp: number;
  initiative: number;
  /** Dexterity score. */
  dex: number;
};

// ─── Server state (never sent to a browser as is) ─────────

export type TableRow = {
  id: string;
  dm_id: string;
  name: string;
  join_code: string;
  channel: string;
  version: number;
  /** What players see. */
  active_scene_id: string | null;
  /** Missing until supabase/schema.sql is run again. */
  adventure_slug?: string | null;
};

export type MemberState = {
  id: string;
  userId: string;
  userName: string;
  character: CharacterState | null;
};

export type SceneState = {
  id: string;
  name: string;
  width: number;
  height: number;
  grid: SceneGrid;
  fogZones: z.infer<typeof FogZonesSchema>;
  imagePath: string;
  playerImagePath: string;
};

export type TokenState = {
  id: string;
  memberId: string | null;
  x: number;
  y: number;
  data: TokenData;
};

export type DrawingState = {
  id: string;
  /** Null for the DM. */
  memberId: string | null;
  data: Drawing;
  expiresAt: string | null;
};

export type TableState = {
  table: TableRow;
  dmName: string;
  members: MemberState[];
  scenes: SceneState[];
  /** Scene that was loaded: the active one, or another the DM is preparing. */
  sceneId: string | null;
  /** Tokens of that scene. */
  tokens: TokenState[];
  /** The DM's characters used by those tokens. */
  dmCharacters: CharacterState[];
  /** Drawings on that scene that have not expired. */
  drawings: DrawingState[];
  /** Fight on that scene. */
  combat: Combat | null;
  /** Latest first. */
  rolls: (RollData & { id: number })[];
};

// ─── What a browser receives ──────────────────────────────

export type TokenView = {
  id: string;
  kind: TokenKind;
  name: string;
  size: number;
  hidden: boolean;
  x: number;
  y: number;
  imageUrl: string;
  canMove: boolean;
  /** The viewer's own character. */
  mine: boolean;
  /** Null when unknown, or when the viewer may not know it (enemies). */
  hp: Hp | null;
  canEditHp: boolean;
  /** Name and size come from a character sheet, so they can't be edited here. */
  fromSheet: boolean;
  /** DM only: compendium entry of the monster. */
  monsterSlug: string | null;
  /** DM only: person of the adventure book. */
  npcId: string | null;
  /** DM only: modifier set on the token, if any. */
  initiative: number | null;
};

export type CombatView = {
  status: Combat["status"];
  round: number;
  /** Null while rolling, or when it is the turn of something the viewer can't see. */
  turn: string | null;
  canEndTurn: boolean;
  /** Only tokens the viewer can see. */
  order: { tokenId: string; total: number | null }[];
  /** The viewer's own pending initiative roll. */
  myRoll: { tokenId: string; bonus: number } | null;
};

export type DrawingView = {
  id: string;
  drawing: Drawing;
  author: string;
  canErase: boolean;
  /** Relative, so it works even if the viewer's clock is wrong. */
  expiresInMs: number | null;
};

export type TableView = {
  id: string;
  name: string;
  version: number;
  role: "dm" | "player";
  dmName: string;
  /** DM only. */
  joinCode: string | null;
  members: {
    id: string;
    userName: string;
    characterName: string;
    photoUrl: string;
    isMe: boolean;
  }[];
  /** The viewer's own character, if they are a player. */
  myCharacterId: string | null;
  scene: {
    id: string;
    name: string;
    width: number;
    height: number;
    grid: SceneGrid;
    imageUrl: string;
    /** DM only; players get an image with these areas already black. */
    fogZones: z.infer<typeof FogZonesSchema>;
  } | null;
  /** DM only. */
  scenes: { id: string; name: string }[];
  /** DM only: the scene players see, when it may differ from `scene`. */
  activeSceneId: string | null;
  /** DM only: book attached to the table. */
  adventure: string | null;
  tokens: TokenView[];
  drawings: DrawingView[];
  combat: CombatView | null;
  /** Latest first. */
  rolls: RollView[];
  realtime: { url: string; key: string; channel: string } | null;
};
