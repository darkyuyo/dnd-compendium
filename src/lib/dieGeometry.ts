import type { DieSides } from "@/lib/tableDice";

/** Shapes of the dice, worked out from the direction each face looks at. */

export type Vec = readonly [number, number, number];
export type Face = {
  /** Outward direction, and the side of the face where its number points up. */
  normal: Vec;
  up: Vec;
  points: Vec[];
  center: Vec;
  /** Distance from the centre of the face to its nearest edge. */
  room: number;
};

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const minus = (a: Vec, b: Vec) => add(a, scale(b, -1));
const length = (a: Vec) => Math.sqrt(dot(a, a));
const unit = (a: Vec) => scale(a, 1 / length(a));

const PHI = (1 + Math.sqrt(5)) / 2;
const S = [1, -1];
const cube = S.flatMap((x) => S.flatMap((y) => S.map((z): Vec => [x, y, z])));
/** (0, ±a, ±b) and its rotations. */
const cyclic = (a: number, b: number) =>
  S.flatMap((s) =>
    S.flatMap((r): Vec[] => [
      [0, s * a, r * b],
      [s * a, r * b, 0],
      [r * b, 0, s * a],
    ]),
  );

const NORMALS: Record<DieSides, Vec[]> = {
  4: cube.filter(([x, y, z]) => x * y * z > 0),
  6: S.flatMap((s): Vec[] => [
    [s, 0, 0],
    [0, s, 0],
    [0, 0, s],
  ]),
  8: cube,
  10: Array.from({ length: 10 }, (_, i): Vec => {
    const turn = (i * Math.PI) / 5;
    return [Math.cos(turn), Math.sin(turn), i % 2 ? -0.85 : 0.85];
  }),
  12: cyclic(1, PHI),
  20: [...cube, ...cyclic(1 / PHI, PHI)],
};

function build(sides: DieSides): Face[] {
  const normals = NORMALS[sides].map(unit);
  // A corner is where three faces meet, inside all the others.
  const corners: Vec[] = [];
  for (let i = 0; i < normals.length; i++) {
    for (let j = i + 1; j < normals.length; j++) {
      for (let k = j + 1; k < normals.length; k++) {
        const [a, b, c] = [normals[i], normals[j], normals[k]];
        const det = dot(a, cross(b, c));
        if (Math.abs(det) < 1e-6) continue;
        const p = scale(add(add(cross(b, c), cross(c, a)), cross(a, b)), 1 / det);
        if (normals.some((n) => dot(n, p) > 1 + 1e-6)) continue;
        if (!corners.some((q) => length(minus(p, q)) < 1e-6)) corners.push(p);
      }
    }
  }
  const radius = Math.max(...corners.map(length));

  return normals.map((normal) => {
    const own = corners.filter((p) => dot(normal, p) > 1 - 1e-6).map((p) => scale(p, 1 / radius));
    const center = scale(own.reduce(add), 1 / own.length);
    const x = unit(minus(own[0], center));
    const y = cross(normal, x);
    const angle = (p: Vec) => Math.atan2(dot(minus(p, center), y), dot(minus(p, center), x));
    const points = own.sort((p, q) => angle(p) - angle(q));
    const middles = points.map((p, i) => scale(add(p, points[(i + 1) % points.length]), 0.5));
    const farthest = points.reduce((best, p) =>
      length(minus(p, center)) > length(minus(best, center)) + 1e-6 ? p : best,
    );
    return {
      normal,
      // Numbers point to a corner, except on the square faces of a d6.
      up: unit(minus(sides === 6 ? middles[0] : farthest, center)),
      points,
      center,
      room: Math.min(
        ...points.map((p, i) => {
          const edge = unit(minus(points[(i + 1) % points.length], p));
          return length(cross(minus(center, p), edge));
        }),
      ),
    };
  });
}

const cache = new Map<DieSides, Face[]>();

/** Corners are at distance 1 from the centre. */
export function dieFaces(sides: DieSides): Face[] {
  let faces = cache.get(sides);
  if (!faces) cache.set(sides, (faces = build(sides)));
  return faces;
}
