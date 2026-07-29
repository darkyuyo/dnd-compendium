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
