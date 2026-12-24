import type { Hp } from "@/lib/tableTypes";

/** Temporary hit points absorb damage first; current never goes below 0. */
export function applyDamage(hp: Hp, amount: number): Hp {
  const absorbed = Math.min(hp.temp, amount);
  return { ...hp, temp: hp.temp - absorbed, current: Math.max(0, hp.current - (amount - absorbed)) };
}

/** Healing stops at the maximum and does not touch temporary hit points. */
export function applyHealing(hp: Hp, amount: number): Hp {
  return { ...hp, current: Math.max(hp.current, Math.min(hp.max, hp.current + amount)) };
}

/** Average from a stat block: "66 (12d8 + 12)" → 66. */
export function parseHitPoints(text: string): number {
  return Number(text.match(/^\s*(\d+)/)?.[1] ?? 0);
}

/**
 * Hit points for a saved sheet. The sheet editor sends everything it has, so
 * a field it did not change must not undo what happened at an online table.
 */
export function mergeSheetHp<T extends SheetHp>(sent: T, base: Partial<SheetHp>, stored: SheetHp): T {
  const next = { ...sent };
  for (const key of ["hpCurrent", "hpMax", "hpTemp"] as const) {
    if (base[key] !== undefined && base[key] === sent[key]) next[key] = stored[key];
  }
  return next;
}
type SheetHp = { hpCurrent: number; hpMax: number; hpTemp: number };
