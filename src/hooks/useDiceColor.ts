"use client";

import { useSyncExternalStore } from "react";
import { DICE_COLORS, DiceColorSchema, type DiceColor } from "@/lib/tableDice";

const KEY = "dnd-dice-color";
const listeners = new Set<() => void>();
/** Used when the browser blocks storage. */
let fallback: DiceColor = DICE_COLORS[0];

function read(): DiceColor {
  try {
    const saved = DiceColorSchema.safeParse(localStorage.getItem(KEY));
    return saved.success ? saved.data : fallback;
  } catch {
    return fallback;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function save(color: DiceColor) {
  fallback = color;
  try {
    localStorage.setItem(KEY, color);
  } catch {
    /* kept for this visit only */
  }
  listeners.forEach((listener) => listener());
}

/** The colour of my dice, remembered in this browser. */
export function useDiceColor(): [DiceColor, (color: DiceColor) => void] {
  return [useSyncExternalStore(subscribe, read, () => DICE_COLORS[0]), save];
}
