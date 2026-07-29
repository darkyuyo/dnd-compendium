import type { FogZone } from "@/lib/mapTypes";

type FogZoneOverlayProps = {
  zones: FogZone[];
  mode: "editor" | "player";
  selectedId?: string | null;
  draft?: FogZone | null;
};

export function FogZoneOverlay({
  zones,
  mode,
  selectedId,
  draft,
}: FogZoneOverlayProps) {
  const allZones = draft ? [...zones, draft] : zones;

  return (
    <>
      {allZones.map((zone) => {
        const isDraft = draft?.id === zone.id;
        const isSelected = selectedId === zone.id;
        const isPlayer = mode === "player";

        return (
          <div
            key={zone.id}
            className="absolute box-border"
            style={{
              left: `${zone.x}%`,
              top: `${zone.y}%`,
              width: `${zone.width}%`,
              height: `${zone.height}%`,
              background: isPlayer
                ? "rgba(0, 0, 0, 0.95)"
                : isDraft
                  ? "rgba(0, 0, 0, 0.45)"
                  : "rgba(0, 0, 0, 0.55)",
              border: isSelected
                ? "2px solid #fbbf24"
                : isDraft
                  ? "2px dashed #fbbf24"
                  : isPlayer
                    ? "none"
                    : "1px dashed rgba(255,255,255,0.5)",
              pointerEvents: "none",
            }}
          />
        );
      })}
    </>
  );
}

export type ResizeHandle = "nw" | "ne" | "sw" | "se";

export function ResizeHandles({
  zone,
  onResizeStart,
}: {
  zone: FogZone;
  onResizeStart: (handle: ResizeHandle, e: React.PointerEvent) => void;
}) {
  const corners: { handle: ResizeHandle; x: number; y: number }[] = [
    { handle: "nw", x: zone.x, y: zone.y },
    { handle: "ne", x: zone.x + zone.width, y: zone.y },
    { handle: "sw", x: zone.x, y: zone.y + zone.height },
    { handle: "se", x: zone.x + zone.width, y: zone.y + zone.height },
  ];

  return (
    <>
      {corners.map((c) => (
        <div
          key={c.handle}
          className="absolute z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black bg-[#fbbf24]"
          style={{ left: `${c.x}%`, top: `${c.y}%` }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onResizeStart(c.handle, e);
          }}
        />
      ))}
    </>
  );
}
