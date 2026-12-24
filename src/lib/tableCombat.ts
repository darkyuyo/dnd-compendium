import { z } from "zod";
import { BatchSchema, DiceColorSchema } from "@/lib/tableDice";

/**
 * Rules of the turn order. Pure functions: they take a combat and return the
 * next one, so the server can retry them when two people act at once.
 */

export type Combatant = {
  tokenId: string;
  /** Belongs to a player: goes first on ties. */
  pc: boolean;
  /** Initiative total; null until rolled. */
  total: number | null;
  bonus: number;
};

export type Combat = {
  /** "rolling" until everyone has initiative. */
  status: "rolling" | "active";
  round: number;
  /** Token whose turn it is. */
  turn: string | null;
  order: Combatant[];
};

const id = z.string().max(64);
export const CombatActionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("start") }),
  z.strictObject({
    type: z.literal("roll"),
    /** One token, or everything the DM controls. */
    who: z.union([z.literal("npcs"), z.strictObject({ tokenId: id })]),
    color: DiceColorSchema,
    batch: BatchSchema,
  }),
  /** `turn` is the turn being ended, so a double click ends only one. */
  z.strictObject({ type: z.literal("next"), turn: id }),
  z.strictObject({ type: z.literal("add"), tokenId: id }),
  z.strictObject({ type: z.literal("remove"), tokenId: id }),
  z.strictObject({ type: z.literal("order"), tokenIds: z.array(id).max(500) }),
]);
export type CombatAction = z.infer<typeof CombatActionSchema>;

const pending = (tokenId: string, pc: boolean): Combatant => ({
  tokenId,
  pc,
  total: null,
  bonus: 0,
});

export function startCombat(tokens: { id: string; pc: boolean }[]): Combat {
  return {
    status: "rolling",
    round: 1,
    turn: null,
    order: tokens.map((t) => pending(t.id, t.pc)),
  };
}

/** Negative when `a` acts before `b`. Whoever has not rolled goes last. */
function compare(a: Combatant, b: Combatant): number {
  if (a.total === null || b.total === null) {
    return Number(a.total === null) - Number(b.total === null);
  }
  return b.total - a.total || b.bonus - a.bonus || Number(b.pc) - Number(a.pc);
}

/** Who acts after `tokenId`, skipping those gone or without initiative. */
function turnAfter(c: Combat, tokenId: string, alive: (id: string) => boolean) {
  const n = c.order.length;
  const from = c.order.findIndex((x) => x.tokenId === tokenId);
  for (let step = 1; from >= 0 && step <= n; step++) {
    const next = c.order[(from + step) % n];
    if (next.total !== null && alive(next.tokenId)) {
      return { turn: next.tokenId, round: c.round + (from + step >= n ? 1 : 0) };
    }
  }
  return { turn: null, round: c.round };
}

/**
 * Bring a combat up to date: drop tokens that left the map, passing on their
 * turn, and start the first round once everyone has rolled.
 */
export function reconcile(c: Combat, alive: (id: string) => boolean): Combat {
  const next: Combat = { ...c, order: c.order.filter((x) => alive(x.tokenId)) };
  if (c.turn !== null && !alive(c.turn)) Object.assign(next, turnAfter(c, c.turn, alive));
  if (
    next.status === "rolling" &&
    next.order.length > 0 &&
    next.order.every((x) => x.total !== null)
  ) {
    next.status = "active";
    next.order.sort(compare);
  }
  if (next.status === "active" && next.turn === null) {
    next.turn = next.order.find((x) => x.total !== null)?.tokenId ?? null;
  }
  return next;
}

export function setInitiative(
  c: Combat,
  tokenId: string,
  roll: { total: number; bonus: number },
): Combat {
  const current = c.order.find((x) => x.tokenId === tokenId);
  if (!current || current.total !== null) return c;
  const done = { ...current, ...roll };
  if (c.status === "rolling") {
    return { ...c, order: c.order.map((x) => (x === current ? done : x)) };
  }
  // Latecomer: slot in without disturbing an order the DM may have changed.
  const rest = c.order.filter((x) => x !== current);
  const at = rest.findIndex((x) => compare(done, x) < 0);
  rest.splice(at < 0 ? rest.length : at, 0, done);
  return { ...c, order: rest };
}

export function endTurn(c: Combat, tokenId: string): Combat {
  if (c.turn !== tokenId) return c;
  return { ...c, ...turnAfter(c, tokenId, () => true) };
}

export function addCombatant(c: Combat, token: { id: string; pc: boolean }): Combat {
  if (c.order.some((x) => x.tokenId === token.id)) return c;
  return { ...c, order: [...c.order, pending(token.id, token.pc)] };
}

/** Null when the list no longer matches: someone joined or left meanwhile. */
export function reorder(c: Combat, tokenIds: string[]): Combat | null {
  const order = tokenIds.flatMap((x) => c.order.find((o) => o.tokenId === x) ?? []);
  if (order.length !== c.order.length || new Set(tokenIds).size !== tokenIds.length) return null;
  return { ...c, order };
}
