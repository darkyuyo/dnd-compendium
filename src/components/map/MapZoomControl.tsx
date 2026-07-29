"use client";

import { useTranslations } from "next-intl";
import {
  ZOOM_PERCENT_MAX,
  ZOOM_PERCENT_MIN,
  percentToZoom,
  zoomToPercent,
} from "@/lib/mapViewport";

export function MapZoomControl({
  zoom,
  onZoomChange,
}: {
  zoom: number;
  onZoomChange: (zoom: number) => void;
}) {
  const t = useTranslations("maps");
  const percent = zoomToPercent(zoom);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--border)] px-3 py-1.5">
      <span className="text-sm font-medium">{t("zoomLabel")}</span>
      <input
        type="range"
        min={ZOOM_PERCENT_MIN}
        max={ZOOM_PERCENT_MAX}
        value={percent}
        onChange={(e) => onZoomChange(percentToZoom(Number(e.target.value)))}
        className="h-2 w-28 cursor-pointer accent-[var(--accent)] sm:w-40"
        aria-label={t("zoomLabel")}
      />
      <input
        type="number"
        min={ZOOM_PERCENT_MIN}
        max={ZOOM_PERCENT_MAX}
        value={percent}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") return;
          onZoomChange(percentToZoom(Number(raw)));
        }}
        className="w-14 rounded border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5 text-center text-sm"
        aria-label={t("zoomLabel")}
      />
      <span className="text-sm text-[var(--muted)]">%</span>
    </div>
  );
}
