import { z } from "zod";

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

const cell = z.number().int().min(-1000).max(1000);
const tokenFields = {
  name: z.string().trim().min(1).max(60),
  kind: z.enum(["ally", "enemy"]),
  size: z.number().int().min(1).max(4),
  hidden: z.boolean(),
};
export const NewTokenSchema = z.object({ ...tokenFields, x: cell, y: cell });
export const MoveTokenSchema = z.strictObject({ x: cell, y: cell });
export const TokenPatchSchema = z
  .strictObject({ ...tokenFields, x: cell, y: cell })
  .partial();

export type TokenKind = "pc" | "ally" | "enemy";
export type TokenData = {
  kind: TokenKind;
  name: string;
  size: number;
  hidden: boolean;
};

// ─── Server state (never sent to a browser as is) ─────────

export type TableRow = {
  id: string;
  dm_id: string;
  name: string;
  join_code: string;
  channel: string;
  version: number;
  active_scene_id: string | null;
};

export type MemberState = {
  id: string;
  userId: string;
  userName: string;
  character: { id: string; name: string; photoUrl: string; size: string } | null;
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

export type TableState = {
  table: TableRow;
  dmName: string;
  members: MemberState[];
  scenes: SceneState[];
  /** Tokens of the active scene. */
  tokens: TokenState[];
};

// ─── What a browser receives ──────────────────────────────

export type TokenView = TokenData & {
  id: string;
  x: number;
  y: number;
  imageUrl: string;
  canMove: boolean;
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
  tokens: TokenView[];
  realtime: { url: string; key: string; channel: string } | null;
};
