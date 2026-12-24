import { z } from "zod";
import type { TableView } from "@/lib/tableTypes";

/**
 * Messages that go straight from browser to browser over the table's secret
 * channel. Nothing is stored, and nothing that matters may depend on them.
 */

/** How long a ping stays on the board. */
export const PING_MS = 3000;
export const MAX_PINGS = 20;

const px = z.number().min(-10000).max(20000);
export const PingSchema = z.object({
  id: z.string().min(1).max(64),
  /** Who points: a live key. */
  from: z.string().max(64),
  sceneId: z.string().max(64),
  /** Scene image pixels. */
  x: px,
  y: px,
});
export type Ping = z.infer<typeof PingSchema>;

export const DM_KEY = "dm";

/** Name of a person on the channel: "dm" or their member id. */
export function liveKey(view: Pick<TableView, "role" | "members">): string {
  return view.role === "dm" ? DM_KEY : (view.members.find((m) => m.isMe)?.id ?? "");
}

type People = Pick<TableView, "dmName" | "members">;

/** Null for someone who is not at the table. */
export function liveName(view: People, key: string): string | null {
  if (key === DM_KEY) return view.dmName;
  const m = view.members.find((x) => x.id === key);
  return m ? m.characterName || m.userName : null;
}

/** People at the table who have it open now, DM included. */
export function countOnline(view: People, online: ReadonlySet<string>): number {
  return [...online].filter((key) => liveName(view, key) !== null).length;
}
