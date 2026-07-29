import type { MapViewport } from "@/lib/mapTypes";

export const ZOOM_PERCENT_MIN = 0;
export const ZOOM_PERCENT_MAX = 200;

export function zoomToPercent(zoom: number): number {
  return Math.round(
    Math.min(ZOOM_PERCENT_MAX, Math.max(ZOOM_PERCENT_MIN, zoom * 100)),
  );
}

export function percentToZoom(percent: number): number {
  const p = Math.min(
    ZOOM_PERCENT_MAX,
    Math.max(ZOOM_PERCENT_MIN, Math.round(percent)),
  );
  if (p <= 0) return 0.01;
  return p / 100;
}

export function clampZoom(zoom: number): number {
  return percentToZoom(zoomToPercent(zoom));
}

export function pointerToImagePct(
  clientX: number,
  clientY: number,
  container: HTMLElement,
  panX: number,
  panY: number,
  zoom: number,
  imgW: number,
  imgH: number,
): { x: number; y: number } {
  const rect = container.getBoundingClientRect();
  const cx = clientX - rect.left;
  const cy = clientY - rect.top;
  const imgX = (cx - panX) / zoom;
  const imgY = (cy - panY) / zoom;
  return {
    x: (imgX / imgW) * 100,
    y: (imgY / imgH) * 100,
  };
}

export function adaptViewportToContainer(
  viewport: MapViewport,
  containerW: number,
  containerH: number,
): MapViewport {
  if (
    !viewport.refWidth ||
    !viewport.refHeight ||
    containerW <= 0 ||
    containerH <= 0
  ) {
    return viewport;
  }
  const sx = containerW / viewport.refWidth;
  const sy = containerH / viewport.refHeight;
  return {
    ...viewport,
    zoom: viewport.zoom * sx,
    panX: viewport.panX * sx,
    panY: viewport.panY * sy,
  };
}
