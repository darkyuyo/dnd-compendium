"use client";

import { useCallback, useState } from "react";
import type { DieSides, RollView } from "@/lib/tableDice";

/** Dice thrown together, on screen until a moment after they stop. */
export type Throw = {
  /** The batch of its rolls. */
  key: string;
  kind: RollView["kind"];
  author: string;
  secret: boolean;
  dice: { sides: DieSides; color: string; value: number | null; label?: string; bonus: number }[];
  settled: boolean;
};

/** After a while away many rolls can arrive at once; only the last are shown. */
const MAX_THROWS = 4;

function toThrow(rolls: RollView[]): Throw {
  const [{ batch, kind, author, secret }] = rolls;
  return {
    key: batch,
    kind,
    author,
    secret,
    settled: false,
    dice: rolls.flatMap((r) =>
      r.values.map((value) => ({
        sides: r.sides,
        color: r.color,
        value,
        label: r.token?.name,
        bonus: r.bonus,
      })),
    ),
  };
}

function withRolls(throws: Throw[], fresh: RollView[]): Throw[] {
  const batches = new Map<string, RollView[]>();
  for (const roll of fresh) batches.set(roll.batch, [...(batches.get(roll.batch) ?? []), roll]);
  // My own dice are already spinning: give them their result.
  const next = throws.map((x) => {
    const rolls = batches.get(x.key);
    batches.delete(x.key);
    return rolls ? toThrow(rolls) : x;
  });
  return [...next, ...[...batches.values()].map(toThrow)].slice(-MAX_THROWS);
}

/**
 * Which dice are rolling on screen. New rolls in the table's view, from anyone,
 * are thrown once; those already there when the page opened are not.
 */
export function useDiceStage(rolls: RollView[]) {
  const [throws, setThrows] = useState<Throw[]>([]);
  const [lastId, setLastId] = useState(rolls[0]?.id ?? 0);

  const newest = rolls[0]?.id ?? 0;
  if (newest > lastId) {
    setLastId(newest);
    // Oldest first, so names keep the order in which they were rolled.
    setThrows(withRolls(throws, rolls.filter((r) => r.id > lastId).reverse()));
  }

  /** Start spinning before the server answers. */
  const begin = useCallback(
    (item: Omit<Throw, "settled">) =>
      setThrows((list) => [...list, { ...item, settled: false }].slice(-MAX_THROWS)),
    [],
  );
  const settle = useCallback(
    (key: string) =>
      setThrows((list) => list.map((x) => (x.key === key ? { ...x, settled: true } : x))),
    [],
  );
  const remove = useCallback(
    (key: string) => setThrows((list) => list.filter((x) => x.key !== key)),
    [],
  );

  /** Batches whose result must not be told yet. */
  const spinning = new Set(throws.filter((x) => !x.settled).map((x) => x.key));
  return { throws, spinning, begin, settle, remove };
}
