import { useState } from "react";
import { useTranslations } from "next-intl";
import { areaMeters, conePoints, type Drawing } from "@/lib/tableDrawing";
import type { SceneGrid } from "@/lib/tableTypes";

type Props = {
  drawing: Drawing;
  grid: SceneGrid;
  /** Screen zoom, to keep outlines the same width at any distance. */
  zoom: number;
  author?: string;
  /** Fades away after this long. Only the first value counts. */
  expiresInMs?: number | null;
  /** Set when a click may erase it. */
  eraseId?: string;
};

/** One area or stroke, as SVG in scene image pixels. */
export function DrawingShape({
  drawing: d,
  grid,
  zoom,
  author,
  expiresInMs = null,
  eraseId,
}: Props) {
  const t = useTranslations("tables");
  // Later reloads bring a smaller number; restarting the fade would make it jump.
  const [lifetime] = useState(expiresInMs);
  const common = {
    stroke: d.color,
    strokeWidth: 3 / zoom,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const area = { ...common, fill: d.color, fillOpacity: 0.28 };

  let shape: React.ReactNode;
  let label = { x: 0, y: 0 };
  if ("points" in d) {
    const points = d.points.map((p) => `${p.x},${p.y}`).join(" ");
    label = { x: d.points[0].x, y: d.points[0].y - 12 / zoom };
    shape = (
      <>
        {/* Wide invisible stroke: easier to hit when erasing. */}
        {eraseId ? (
          <polyline points={points} fill="none" stroke="transparent" strokeWidth={24 / zoom} />
        ) : null}
        <polyline points={points} fill="none" {...common} strokeWidth={5 / zoom} />
      </>
    );
  } else if (d.shape === "circle") {
    label = d.a;
    shape = <circle cx={d.a.x} cy={d.a.y} r={Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y)} {...area} />;
  } else if (d.shape === "cone") {
    const corners = conePoints(d.a, d.b);
    label = { x: d.a.x + (d.b.x - d.a.x) * 0.66, y: d.a.y + (d.b.y - d.a.y) * 0.66 };
    shape = <polygon points={corners.map((p) => `${p.x},${p.y}`).join(" ")} {...area} />;
  } else {
    label = { x: (d.a.x + d.b.x) / 2, y: (d.a.y + d.b.y) / 2 };
    shape = (
      <rect
        x={Math.min(d.a.x, d.b.x)}
        y={Math.min(d.a.y, d.b.y)}
        width={Math.abs(d.b.x - d.a.x)}
        height={Math.abs(d.b.y - d.a.y)}
        {...area}
      />
    );
  }

  const meters = areaMeters(grid, d).map((m) => m.toLocaleString()).join(" × ");
  const text = [
    author,
    meters && (d.shape === "circle" ? t("radius", { n: meters }) : t("meters", { n: meters })),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <g
      data-drawing={eraseId}
      style={{
        pointerEvents: eraseId ? "auto" : "none",
        cursor: eraseId ? "pointer" : undefined,
        animation: lifetime === null ? undefined : `vtt-fade ${lifetime}ms linear forwards`,
      }}
    >
      {shape}
      {text ? (
        <text
          x={label.x}
          y={label.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={13 / zoom}
          fontWeight={700}
          fill="#fff"
          stroke="#000"
          strokeWidth={3 / zoom}
          paintOrder="stroke"
        >
          {text}
        </text>
      ) : null}
    </g>
  );
}
