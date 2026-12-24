"use client";

import { useEffect, useRef } from "react";
import { cross, dieFaces, dot, type Vec } from "@/lib/dieGeometry";
import type { DieSides } from "@/lib/tableDice";

/** Time from knowing the result until the die lies still. */
export const SETTLE_MS = 1500;

/** Radians per second while the result is still on its way. */
const SPIN = 14;
const AXIS: Vec = [0.48, 0.72, 0.5];
const LIGHT: Vec = [-0.35, -0.55, 0.76];

function rotate(v: Vec, axis: Vec, angle: number): Vec {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = dot(axis, v) * (1 - c);
  const x = cross(axis, v);
  return [
    v[0] * c + x[0] * s + axis[0] * k,
    v[1] * c + x[1] * s + axis[1] * k,
    v[2] * c + x[2] * s + axis[2] * k,
  ];
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function shade(hex: string, light: number) {
  const target = light > 1 ? 255 : 0;
  const amount = Math.abs(light - 1);
  return `rgb(${channels(hex)
    .map((n) => Math.round(n + (target - n) * amount))
    .join(",")})`;
}

const isPale = (hex: string) => {
  const [r, g, b] = channels(hex);
  return r * 0.3 + g * 0.59 + b * 0.11 > 150;
};

/** Draw the die turned `angle` away from rest, where `value` faces the viewer. */
function paint(canvas: HTMLCanvasElement, sides: DieSides, color: string, value: number, angle: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const half = canvas.width / 2;
  const size = half * 0.92;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const faces = dieFaces(sides);
  const front = faces[value - 1];
  const right = cross(front.normal, front.up);
  const turn = (v: Vec): Vec => {
    // Screen axes: x right, y down, z towards the viewer. A cube seen flat
    // would look like a square, so it rests slightly tilted.
    const rest: Vec = [dot(right, v), -dot(front.up, v), dot(front.normal, v)];
    const tilted = rotate(rotate(rest, [1, 0, 0], -0.3), [0, 1, 0], 0.28);
    return angle === 0 ? tilted : rotate(tilted, AXIS, angle);
  };
  const ink = isPale(color) ? "#1b1512" : "#ffffff";

  faces.forEach((face, i) => {
    const normal = turn(face.normal);
    if (normal[2] <= 0.01) return;
    ctx.setTransform(1, 0, 0, 1, half, half);
    ctx.beginPath();
    for (const p of face.points) {
      const [x, y] = turn(p);
      ctx.lineTo(x * size, y * size);
    }
    ctx.closePath();
    ctx.fillStyle = shade(color, 0.55 + 0.62 * Math.max(0, dot(normal, LIGHT)));
    ctx.fill();
    ctx.strokeStyle = isPale(color) ? "rgba(0,0,0,.45)" : "rgba(255,255,255,.4)";
    ctx.lineWidth = Math.max(1, canvas.width / 90);
    ctx.stroke();

    // The number lies on the face, so it turns and shrinks with it.
    const down = turn(face.up);
    const across = turn(cross(face.normal, face.up));
    const [cx, cy] = turn(face.center);
    ctx.transform(across[0], across[1], -down[0], -down[1], cx * size, cy * size);
    ctx.fillStyle = ink;
    ctx.font = `700 ${face.room * size * (i >= 9 ? 1.05 : 1.25)}px Georgia, serif`;
    ctx.fillText(String(i + 1), 0, 0);
  });
}

type Props = {
  sides: DieSides;
  color: string;
  /** Null while the result is unknown: the die keeps spinning. */
  value: number | null;
  /** Lie still from the start: a picture of the die, not a throw. */
  still?: boolean;
  /** Side in CSS pixels. */
  size: number;
  className?: string;
};

/** A die in 3D. It ends its spin on the result it is given. */
export function Die({ sides, color, value, still = false, size, className = "" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  /** Kept between effects, so the spin goes on smoothly when the result comes. */
  const angle = useRef(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const pixels = Math.round(size * Math.min(3, window.devicePixelRatio || 1));
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || calm) {
      paint(canvas, sides, color, value ?? sides, 0);
      return;
    }

    const from = angle.current;
    // Rest is at whole turns; leave at least two of them to slow down.
    const rest = Math.ceil((from + 4 * Math.PI) / (2 * Math.PI)) * 2 * Math.PI;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      if (value === null) {
        angle.current = from + (elapsed / 1000) * SPIN;
      } else {
        const left = 1 - Math.min(1, elapsed / SETTLE_MS);
        angle.current = rest - (rest - from) * left * left;
      }
      const done = value !== null && elapsed >= SETTLE_MS;
      paint(canvas, sides, color, value ?? sides, done ? 0 : angle.current);
      if (!done) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [sides, color, value, still, size]);

  return (
    <canvas ref={ref} aria-hidden className={className} style={{ width: size, height: size }} />
  );
}
