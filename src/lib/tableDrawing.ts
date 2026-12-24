import { z } from "zod";
import { METERS_PER_CELL } from "@/lib/tableGrid";
import type { SceneGrid } from "@/lib/tableTypes";

export const DRAW_COLORS = ["#ff5a4f", "#ffb02e", "#ffe14d", "#4ade80", "#4db8ff", "#c98bff"] as const;
/** How long a temporary drawing stays on the board. */
export const DRAWING_SECONDS = 10;
export const MAX_POINTS = 400;

const n = z.number().min(-10000).max(20000);
const point = z.strictObject({ x: n, y: n });

/** Positions are in scene image pixels. */
export const DrawingSchema = z.union([
  z.strictObject({
    /** circle: centre → edge. cone: tip → middle of the base. rect: two corners. */
    shape: z.enum(["circle", "cone", "rect"]),
    color: z.enum(DRAW_COLORS),
    a: point,
    b: point,
  }),
  z.strictObject({
    shape: z.literal("pen"),
    color: z.enum(DRAW_COLORS),
    points: z.array(point).min(2).max(MAX_POINTS),
  }),
]);
export type Drawing = z.infer<typeof DrawingSchema>;
export type DrawShape = Drawing["shape"];
export type DrawColor = Drawing["color"];

type Point = { x: number; y: number };

const round = (v: number) => Math.round(v * 10) / 10;

/**
 * Area between where the drag began and where it is now, fitted to the grid:
 * spells start at a corner or centre of a cell and measure whole cells.
 * Null while it is too small to exist.
 */
export function snapArea(
  grid: SceneGrid,
  shape: "circle" | "cone" | "rect",
  color: DrawColor,
  from: Point,
  to: Point,
): Drawing | null {
  const snap = (v: number, offset: number, step: number) =>
    offset + Math.round((v - offset) / step) * step;

  if (shape === "rect") {
    const corner = (p: Point) => ({
      x: round(snap(p.x, grid.offsetX, grid.cellPx)),
      y: round(snap(p.y, grid.offsetY, grid.cellPx)),
    });
    const [a, b] = [corner(from), corner(to)];
    return a.x === b.x || a.y === b.y ? null : { shape, color, a, b };
  }

  const half = grid.cellPx / 2;
  const a = { x: snap(from.x, grid.offsetX, half), y: snap(from.y, grid.offsetY, half) };
  const distance = Math.hypot(to.x - a.x, to.y - a.y);
  const length = Math.round(distance / grid.cellPx) * grid.cellPx;
  if (length === 0) return null;
  const k = length / distance;
  return {
    shape,
    color,
    a: { x: round(a.x), y: round(a.y) },
    b: { x: round(a.x + (to.x - a.x) * k), y: round(a.y + (to.y - a.y) * k) },
  };
}

/** Corners of a cone: as wide at its end as it is long, as in the rules. */
export function conePoints(a: Point, b: Point): Point[] {
  const dx = (b.x - a.x) / 2;
  const dy = (b.y - a.y) / 2;
  return [a, { x: b.x - dy, y: b.y + dx }, { x: b.x + dy, y: b.y - dx }];
}

/** Size in metres: radius, length, or both sides. Empty for a free stroke. */
export function areaMeters(grid: SceneGrid, d: Drawing): number[] {
  if (d.shape === "pen") return [];
  const meters = (px: number) => Math.round((px / grid.cellPx) * METERS_PER_CELL * 10) / 10;
  const dx = Math.abs(d.b.x - d.a.x);
  const dy = Math.abs(d.b.y - d.a.y);
  return d.shape === "rect" ? [meters(dx), meters(dy)] : [meters(Math.hypot(dx, dy))];
}

/** Drop points closer than `gap`, then thin evenly to the allowed maximum. */
export function simplifyStroke(points: Point[], gap: number): Point[] {
  const kept: Point[] = [];
  points.forEach((p, i) => {
    const last = kept[kept.length - 1];
    if (!last || i === points.length - 1 || Math.hypot(p.x - last.x, p.y - last.y) >= gap) {
      kept.push({ x: round(p.x), y: round(p.y) });
    }
  });
  if (kept.length <= MAX_POINTS) return kept;
  const step = (kept.length - 1) / (MAX_POINTS - 1);
  return Array.from({ length: MAX_POINTS }, (_, i) => kept[Math.round(i * step)]);
}
