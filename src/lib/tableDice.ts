import { z } from "zod";
import { abilityModifier } from "@/lib/characterTypes";

/** Dice of the online table: what can be rolled and how a roll is recorded. */

export const DIE_SIDES = [4, 6, 8, 10, 12, 20] as const;
export type DieSides = (typeof DIE_SIDES)[number];

export const DICE_COLORS = [
  "#c0392b",
  "#e67e22",
  "#f1c40f",
  "#27ae60",
  "#16a085",
  "#2980d9",
  "#2c3e8f",
  "#8e44ad",
  "#e84393",
  "#7b4a2b",
  "#ecf0f1",
  "#2b2b33",
] as const;
export type DiceColor = (typeof DICE_COLORS)[number];

export const MAX_DICE = 10;

export const DiceColorSchema = z.enum(DICE_COLORS);
/** Made by the browser that rolls, to recognise its own roll when it comes back. */
export const BatchSchema = z.string().min(8).max(64);

export const RollRequestSchema = z.strictObject({
  sides: z.literal(DIE_SIDES),
  count: z.number().int().min(1).max(MAX_DICE),
  color: DiceColorSchema,
  batch: BatchSchema,
  /** DM only: players never hear about it. */
  secret: z.boolean(),
});
export type RollRequest = z.infer<typeof RollRequestSchema>;

export type RollData = {
  kind: "free" | "initiative";
  author: string;
  sides: DieSides;
  values: number[];
  bonus: number;
  color: DiceColor;
  secret: boolean;
  /** Rolls thrown together share it. */
  batch: string;
  /** Initiative only: who it was rolled for. */
  token?: { id: string; name: string };
};
export type RollView = RollData & { id: number };

export const rollTotal = (r: Pick<RollData, "values" | "bonus">) =>
  r.values.reduce((sum, v) => sum + v, 0) + r.bonus;

export const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);

/** An initiative of 0 usually means the box was never filled in: use Dexterity. */
export const sheetInitiative = (c: { initiative: number; dex: number }) =>
  c.initiative || abilityModifier(c.dex);

/** Stat blocks print "+3 (13)"; most have none, and then Dexterity decides. */
export function monsterInitiative(m: {
  initiative?: string;
  abilityScores: { dex: number };
}): number {
  const printed = m.initiative?.replace("−", "-").match(/[+-]?\d+/);
  return printed ? Number(printed[0]) : abilityModifier(m.abilityScores.dex);
}
