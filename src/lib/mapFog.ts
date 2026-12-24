import type { FogZone } from "@/lib/mapTypes";

export function clampPct(n: number) {
  return Math.max(0, Math.min(100, n));
}

export function normalizeFogZone(zone: FogZone): FogZone {
  let x = zone.x;
  let y = zone.y;
  let w = zone.width;
  let h = zone.height;
  if (w < 0) {
    x += w;
    w = -w;
  }
  if (h < 0) {
    y += h;
    h = -h;
  }
  return {
    ...zone,
    x: clampPct(x),
    y: clampPct(y),
    width: clampPct(w),
    height: clampPct(h),
  };
}

export function fogZoneAtPoint(
  zones: FogZone[],
  x: number,
  y: number,
): FogZone | null {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (x >= z.x && x <= z.x + z.width && y >= z.y && y <= z.y + z.height) {
      return z;
    }
  }
  return null;
}

/** Remove a rectangle from the hidden zones, splitting the ones it cuts. */
export function subtractFogRect(
  zones: FogZone[],
  rect: Omit<FogZone, "id">,
  newId: () => string,
): FogZone[] {
  const rx2 = rect.x + rect.width;
  const ry2 = rect.y + rect.height;
  return zones.flatMap((z) => {
    const zx2 = z.x + z.width;
    const zy2 = z.y + z.height;
    if (rect.x >= zx2 || rx2 <= z.x || rect.y >= zy2 || ry2 <= z.y) return [z];
    const top = Math.max(z.y, rect.y);
    const bottom = Math.min(zy2, ry2);
    const parts = [
      { x: z.x, y: z.y, width: z.width, height: top - z.y },
      { x: z.x, y: bottom, width: z.width, height: zy2 - bottom },
      { x: z.x, y: top, width: rect.x - z.x, height: bottom - top },
      { x: rx2, y: top, width: zx2 - rx2, height: bottom - top },
    ];
    return parts
      .filter((p) => p.width > 0.001 && p.height > 0.001)
      .map((p) => ({ id: newId(), ...p }));
  });
}
