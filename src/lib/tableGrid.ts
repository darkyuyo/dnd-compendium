import { fogZoneAtPoint } from "@/lib/mapFog";
import type { FogZone } from "@/lib/mapTypes";
import type { SceneGrid } from "@/lib/tableTypes";

export const METERS_PER_CELL = 1.5;

type Size = { width: number; height: number };
type Cell = { x: number; y: number };

/** Top-left corner of a cell, in image pixels. */
export function cellToPx(grid: SceneGrid, cell: Cell): Cell {
  return {
    x: grid.offsetX + cell.x * grid.cellPx,
    y: grid.offsetY + cell.y * grid.cellPx,
  };
}

/** Cell that contains an image pixel. */
export function pxToCell(grid: SceneGrid, px: Cell): Cell {
  return {
    x: Math.floor((px.x - grid.offsetX) / grid.cellPx),
    y: Math.floor((px.y - grid.offsetY) / grid.cellPx),
  };
}

/** Keep a token of `size` cells on the map (partial edge cells allowed). */
export function clampCell(grid: SceneGrid, scene: Size, cell: Cell, size: number): Cell {
  const first = pxToCell(grid, { x: 0, y: 0 });
  const last = pxToCell(grid, { x: scene.width - 1, y: scene.height - 1 });
  const clamp = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(Math.max(min, max), n));
  return {
    x: clamp(cell.x, first.x, last.x - size + 1),
    y: clamp(cell.y, first.y, last.y - size + 1),
  };
}

/** 2024 rules: a diagonal step costs the same as a straight one. */
export function distanceCells(a: Cell, b: Cell): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/** Straight line between the centres of two cells, given any pixel in each. */
export function measure(grid: SceneGrid, from: Cell, to: Cell) {
  const [a, b] = [pxToCell(grid, from), pxToCell(grid, to)];
  const centre = (c: Cell) => cellToPx(grid, { x: c.x + 0.5, y: c.y + 0.5 });
  return { a: centre(a), b: centre(b), cells: distanceCells(a, b) };
}

/** True when at least half of the token's square lies under hidden zones. */
export function isTokenFogged(
  grid: SceneGrid,
  scene: Size,
  zones: FogZone[],
  token: Cell & { size: number },
): boolean {
  if (zones.length === 0) return false;
  const N = 6;
  const origin = cellToPx(grid, token);
  const side = token.size * grid.cellPx;
  let covered = 0;
  let total = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = ((origin.x + ((i + 0.5) / N) * side) / scene.width) * 100;
      const y = ((origin.y + ((j + 0.5) / N) * side) / scene.height) * 100;
      // Ignore the part of an edge cell that falls outside the image.
      if (x < 0 || x > 100 || y < 0 || y > 100) continue;
      total++;
      if (fogZoneAtPoint(zones, x, y)) covered++;
    }
  }
  return total > 0 && covered * 2 >= total;
}

/** Nearest free cell to `from`, searching in growing squares. */
export function freeCellNear(
  grid: SceneGrid,
  scene: Size,
  from: Cell,
  size: number,
  taken: (Cell & { size: number })[],
): Cell {
  const start = clampCell(grid, scene, from, size);
  const isFree = (c: Cell) =>
    !taken.some(
      (t) =>
        c.x < t.x + t.size && t.x < c.x + size && c.y < t.y + t.size && t.y < c.y + size,
    );
  for (let r = 0; r <= 30; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const c = { x: start.x + dx, y: start.y + dy };
        const inside = clampCell(grid, scene, c, size);
        if (inside.x === c.x && inside.y === c.y && isFree(c)) return c;
      }
    }
  }
  return start;
}

/** Cells per side from a size text in Spanish or English. */
export function sizeToCells(text: string): number {
  const s = text.toLowerCase();
  if (/gargant/.test(s)) return 4;
  if (/enorme|huge/.test(s)) return 3;
  if (/grande|large/.test(s)) return 2;
  return 1;
}
