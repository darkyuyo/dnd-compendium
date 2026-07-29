"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { FogZone, MapViewport } from "@/lib/mapTypes";
import {
  FogZoneOverlay,
  ResizeHandles,
  type ResizeHandle,
} from "@/components/map/FogZoneOverlay";
import { clampPct, fogZoneAtPoint, normalizeFogZone } from "@/lib/mapFog";
import {
  adaptViewportToContainer,
  clampZoom,
  pointerToImagePct,
} from "@/lib/mapViewport";

export type MapTool = "select" | "add" | "pan";

type MapCanvasProps = {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  fogZones: FogZone[];
  viewport: MapViewport;
  mode: "editor" | "player";
  tool?: MapTool;
  selectedZoneId?: string | null;
  showGrid?: boolean;
  fullscreen?: boolean;
  adaptViewport?: boolean;
  onFogZonesChange?: (zones: FogZone[]) => void;
  onSelectZone?: (id: string | null) => void;
  onViewportChange?: (viewport: MapViewport) => void;
  onImageLoad?: (w: number, h: number) => void;
  onContainerResize?: (w: number, h: number) => void;
};

export function MapCanvas({
  imageUrl,
  imageWidth,
  imageHeight,
  fogZones,
  viewport,
  mode,
  tool = "select",
  selectedZoneId = null,
  showGrid = false,
  fullscreen = false,
  adaptViewport = false,
  onFogZonesChange,
  onSelectZone,
  onViewportChange,
  onImageLoad,
  onContainerResize,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<FogZone | null>(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const onContainerResizeRef = useRef(onContainerResize);
  onContainerResizeRef.current = onContainerResize;
  const lastReportedSizeRef = useRef({ w: 0, h: 0 });
  const dragRef = useRef<{
    kind: "pan" | "move" | "add" | "resize";
    startX: number;
    startY: number;
    zoneId?: string;
    handle?: ResizeHandle;
    originZone?: FogZone;
    startPanX?: number;
    startPanY?: number;
  } | null>(null);

  const imgW = imageWidth || 1000;
  const imgH = imageHeight || 1000;

  const displayViewport =
    adaptViewport && containerSize.w > 0 && containerSize.h > 0
      ? adaptViewportToContainer(
          viewport,
          containerSize.w,
          containerSize.h,
          imgW,
          imgH,
        )
      : viewport;

  // Grid lives in image space; parent applies scale(zoom), so divide by zoom for 2.5cm on screen.
  const screenCellPx = (displayViewport.gridCellCm / 2.54) * 96;
  const gridPx = screenCellPx / displayViewport.zoom;
  const gridOffsetX = displayViewport.gridOffsetX ?? 0;
  const gridOffsetY = displayViewport.gridOffsetY ?? 0;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const report = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (
        lastReportedSizeRef.current.w === w &&
        lastReportedSizeRef.current.h === h
      ) {
        return;
      }
      lastReportedSizeRef.current = { w, h };
      setContainerSize({ w, h });
      onContainerResizeRef.current?.(w, h);
    };

    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (!containerRef.current || !onViewportChange) return;
      e.preventDefault();
      const rect = containerRef.current.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = clampZoom(viewport.zoom * factor);
      const scale = newZoom / viewport.zoom;
      onViewportChange({
        ...viewport,
        zoom: newZoom,
        panX: cx - (cx - viewport.panX) * scale,
        panY: cy - (cy - viewport.panY) * scale,
      });
    },
    [onViewportChange, viewport],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onViewportChange) return;
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [handleWheel, onViewportChange]);

  function getPct(clientX: number, clientY: number) {
    if (!containerRef.current) return { x: 0, y: 0 };
    return pointerToImagePct(
      clientX,
      clientY,
      containerRef.current,
      displayViewport.panX,
      displayViewport.panY,
      displayViewport.zoom,
      imgW,
      imgH,
    );
  }

  function zoneAtPoint(x: number, y: number) {
    return fogZoneAtPoint(fogZones, x, y);
  }

  function startPan(clientX: number, clientY: number, pointerId: number) {
    if (!onViewportChange || !containerRef.current) return;
    dragRef.current = {
      kind: "pan",
      startX: clientX,
      startY: clientY,
      startPanX: viewport.panX,
      startPanY: viewport.panY,
    };
    containerRef.current.setPointerCapture(pointerId);
  }

  function onPointerDown(e: ReactPointerEvent) {
    const isMiddle = e.button === 1;
    const canPan =
      onViewportChange &&
      (tool === "pan" || isMiddle || (mode === "editor" && tool === "select"));

    if (canPan && (tool === "pan" || isMiddle)) {
      e.preventDefault();
      startPan(e.clientX, e.clientY, e.pointerId);
      return;
    }

    if (mode !== "editor" || !onFogZonesChange) return;
    const pct = getPct(e.clientX, e.clientY);

    if (tool === "add") {
      const id = crypto.randomUUID();
      setDraft({
        id,
        x: pct.x,
        y: pct.y,
        width: 0,
        height: 0,
      });
      dragRef.current = {
        kind: "add",
        startX: pct.x,
        startY: pct.y,
        zoneId: id,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const hit = zoneAtPoint(pct.x, pct.y);
    if (hit && tool === "select") {
      onSelectZone?.(hit.id);
      dragRef.current = {
        kind: "move",
        startX: pct.x,
        startY: pct.y,
        zoneId: hit.id,
        originZone: { ...hit },
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (tool === "select" && onViewportChange) {
      onSelectZone?.(null);
      startPan(e.clientX, e.clientY, e.pointerId);
    } else {
      onSelectZone?.(null);
    }
  }

  function onPointerMove(e: ReactPointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;

    if (
      drag.kind === "pan" &&
      onViewportChange &&
      drag.startPanX !== undefined &&
      drag.startPanY !== undefined
    ) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      onViewportChange({
        ...viewport,
        panX: drag.startPanX + dx,
        panY: drag.startPanY + dy,
      });
      return;
    }

    if (mode !== "editor" || !onFogZonesChange) return;

    const pct = getPct(e.clientX, e.clientY);

    if (drag.kind === "add" && draft) {
      setDraft(
        normalizeFogZone({
          ...draft,
          width: pct.x - drag.startX,
          height: pct.y - drag.startY,
        }),
      );
      return;
    }

    if (
      drag.kind === "move" &&
      drag.originZone &&
      drag.zoneId &&
      onFogZonesChange
    ) {
      const dx = pct.x - drag.startX;
      const dy = pct.y - drag.startY;
      onFogZonesChange(
        fogZones.map((z) =>
          z.id === drag.zoneId
            ? {
                ...z,
                x: clampPct(drag.originZone!.x + dx),
                y: clampPct(drag.originZone!.y + dy),
              }
            : z,
        ),
      );
      return;
    }

    if (
      drag.kind === "resize" &&
      drag.originZone &&
      drag.zoneId &&
      drag.handle &&
      onFogZonesChange
    ) {
      const o = drag.originZone;
      let x = o.x;
      let y = o.y;
      let w = o.width;
      let h = o.height;
      const px = pct.x;
      const py = pct.y;

      if (drag.handle.includes("w")) {
        w = o.x + o.width - px;
        x = px;
      } else {
        w = px - o.x;
      }
      if (drag.handle.includes("n")) {
        h = o.y + o.height - py;
        y = py;
      } else {
        h = py - o.y;
      }

      onFogZonesChange(
        fogZones.map((z) =>
          z.id === drag.zoneId
            ? normalizeFogZone({ ...z, x, y, width: w, height: h })
            : z,
        ),
      );
    }
  }

  function onPointerUp(e: ReactPointerEvent) {
    if (dragRef.current?.kind === "add" && draft && onFogZonesChange) {
      if (draft.width > 0.5 && draft.height > 0.5) {
        onFogZonesChange([...fogZones, normalizeFogZone(draft)]);
        onSelectZone?.(draft.id);
      }
      setDraft(null);
    }
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  function onResizeStart(
    handle: ResizeHandle,
    zone: FogZone,
    e: ReactPointerEvent,
  ) {
    if (!onFogZonesChange || !containerRef.current) return;
    dragRef.current = {
      kind: "resize",
      startX: 0,
      startY: 0,
      zoneId: zone.id,
      handle,
      originZone: { ...zone },
    };
    containerRef.current.setPointerCapture(e.pointerId);
  }

  const selectedZone = fogZones.find((z) => z.id === selectedZoneId);

  const cursor =
    tool === "pan"
      ? "grab"
      : tool === "add"
        ? "crosshair"
        : "default";

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#1a1a1a] ${
        fullscreen
          ? "h-full w-full min-h-0"
          : "h-[min(70vh,800px)] w-full rounded-lg border border-[var(--border)]"
      }`}
      style={{ cursor, touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <div
        style={{
          transform: `translate(${displayViewport.panX}px, ${displayViewport.panY}px) scale(${displayViewport.zoom})`,
          transformOrigin: "0 0",
          width: imgW,
          height: imgH,
        }}
      >
        <div className="relative" style={{ width: imgW, height: imgH }}>
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt=""
              width={imgW}
              height={imgH}
              className="block max-w-none"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                onImageLoad?.(img.naturalWidth, img.naturalHeight);
              }}
            />
          ) : null}

          <FogZoneOverlay
            zones={fogZones}
            mode={mode}
            selectedId={selectedZoneId}
            draft={draft}
          />

          {showGrid && gridPx > 2 ? (
            <div
              className={`pointer-events-none absolute inset-0 ${mode === "player" ? "z-40" : "z-30"}`}
              style={{
                backgroundImage: `
                  linear-gradient(to right, rgba(255,255,255,0.75) 3px, transparent 3px),
                  linear-gradient(to bottom, rgba(255,255,255,0.75) 3px, transparent 3px)
                `,
                backgroundSize: `${gridPx}px ${gridPx}px`,
                backgroundPosition: `${gridOffsetX}px ${gridOffsetY}px`,
              }}
            />
          ) : null}

          {mode === "editor" && selectedZone && tool === "select" ? (
            <ResizeHandles
              zone={selectedZone}
              onResizeStart={(handle, e) =>
                onResizeStart(handle, selectedZone, e)
              }
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
