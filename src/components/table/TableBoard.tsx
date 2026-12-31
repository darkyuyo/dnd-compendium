"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent,
  type Ref,
} from "react";
import { useTranslations } from "next-intl";
import { IconButton, TOKEN_COLOR, initials } from "@/components/table/controls";
import { DrawingShape } from "@/components/table/DrawingShape";
import type { FogZone } from "@/lib/mapTypes";
import { zoomViewportAt } from "@/lib/mapViewport";
import {
  METERS_PER_CELL,
  cellToPx,
  clampCell,
  distanceCells,
  measure,
  pxToCell,
} from "@/lib/tableGrid";
import {
  simplifyStroke,
  snapArea,
  type DrawColor,
  type DrawShape,
  type Drawing,
} from "@/lib/tableDrawing";
import type { DrawingView, Hp, SceneGrid, TableView, TokenKind, TokenView } from "@/lib/tableTypes";

/** What dragging on the map does. */
export type BoardTool = "move" | "rect" | "place" | "draw" | "erase" | "measure" | "ping";
export type PxRect = { x: number; y: number; width: number; height: number };

type Point = { x: number; y: number };
type Viewport = { zoom: number; panX: number; panY: number };

export type BoardHandle = { centerOn: (cell: Point & { size: number }) => void };

type Props = {
  ref?: Ref<BoardHandle>;
  /** Mount with key={scene.id}: the view is fitted once per map. */
  scene: NonNullable<TableView["scene"]>;
  tokens: TokenView[];
  grid: SceneGrid;
  fogZones: FogZone[];
  tool: BoardTool;
  /** Make drawn rectangles follow the grid lines. */
  snapRect: boolean;
  /** Token being placed: a preview follows the pointer. */
  ghost: { name: string; kind: TokenKind; size: number; imageUrl: string } | null;
  /** The ghost comes from a panel, being dragged, and is placed where it drops. */
  dropping: boolean;
  drawings: DrawingView[];
  /** Drawings sent but not yet confirmed by the server. */
  unsaved: Drawing[];
  brush: { shape: DrawShape; color: DrawColor };
  onDraw: (drawing: Drawing) => void;
  onErase: (id: string) => void;
  /** People pointing at a spot right now. */
  pings: { id: string; x: number; y: number; name: string; color: string }[];
  onPing: (at: Point) => void;
  selectedId: string | null;
  /** Token whose turn it is. */
  turnId: string | null;
  onSelect: (id: string | null) => void;
  onMoveToken: (id: string, cell: Point) => void;
  onRect: (rect: PxRect) => void;
  onPlace: (cell: Point) => void;
};

type Gesture =
  | { kind: "pan"; from: Point; start: Viewport; click: "place" | "select" | "ping" | null; tokenId?: string }
  | { kind: "pinch"; distance: number; middle: Point }
  | { kind: "token"; token: TokenView; from: Point; grab: Point }
  | { kind: "rect"; from: Point }
  | { kind: "measure"; from: Point }
  | { kind: "draw"; from: Point; points: Point[] };

/** Pointer travel, in screen pixels, that still counts as a click. */
const CLICK_SLOP = 5;

const travelled = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) > CLICK_SLOP;

function zoomAt(v: Viewport, zoom: number, at: Point): Viewport {
  const next = zoomViewportAt({ ...v, gridCellCm: 0 }, zoom, at.x, at.y);
  return { zoom: next.zoom, panX: next.panX, panY: next.panY };
}

/** Bar over a token: current hit points, plus temporary ones in blue. */
function HpBar({ hp, unit }: { hp: Hp; unit: number }) {
  const total = Math.max(hp.max, hp.current + hp.temp);
  const share = hp.current / hp.max;
  const color = share > 0.5 ? "#2fbf62" : share > 0.25 ? "#e0a92e" : "#e5483f";
  return (
    <div
      className="pointer-events-none absolute inset-x-0 mx-auto flex overflow-hidden rounded-full bg-black/80"
      style={{ top: -unit * 0.1, width: "84%", height: unit * 0.12, padding: unit * 0.02 }}
    >
      <div style={{ width: `${(hp.current / total) * 100}%`, background: color }} />
      <div style={{ width: `${(hp.temp / total) * 100}%`, background: "#5aa9ff" }} />
    </div>
  );
}

export function TableBoard({
  ref,
  scene,
  tokens,
  grid,
  fogZones,
  tool,
  snapRect,
  ghost,
  dropping,
  drawings,
  unsaved,
  brush,
  onDraw,
  onErase,
  pings,
  onPing,
  selectedId,
  turnId,
  onSelect,
  onMoveToken,
  onRect,
  onPlace,
}: Props) {
  const t = useTranslations("tables");
  const boxRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<Viewport | null>(null);
  const [drag, setDrag] = useState<{ id: string; at: Point } | null>(null);
  const [rect, setRect] = useState<PxRect | null>(null);
  const [sketch, setSketch] = useState<Drawing | null>(null);
  /** Only on this screen. Stays until the next one or another tool. */
  const [ruler, setRuler] = useState<{ from: Point; to: Point } | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const { width, height } = scene;
  const [lastTool, setLastTool] = useState(tool);
  if (tool !== lastTool) {
    setLastTool(tool);
    setRuler(null);
  }

  const fit = useCallback(() => {
    const box = boxRef.current;
    if (!box || box.clientWidth === 0) return;
    const zoom = Math.min(box.clientWidth / width, box.clientHeight / height);
    setView({
      zoom,
      panX: (box.clientWidth - width * zoom) / 2,
      panY: (box.clientHeight - height * zoom) / 2,
    });
  }, [width, height]);

  // Fit the map the first time the board has a size.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === 0) return;
      observer.disconnect();
      fit();
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [fit]);

  // React registers wheel listeners as passive, which can't stop page scroll.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = box.getBoundingClientRect();
      const at = { x: e.clientX - r.left, y: e.clientY - r.top };
      setView((v) => v && zoomAt(v, v.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), at));
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      centerOn(cell) {
        const box = boxRef.current;
        if (!box) return;
        const origin = cellToPx(grid, cell);
        const half = (cell.size * grid.cellPx) / 2;
        setView(
          (v) =>
            v && {
              ...v,
              panX: box.clientWidth / 2 - (origin.x + half) * v.zoom,
              panY: box.clientHeight / 2 - (origin.y + half) * v.zoom,
            },
        );
      },
    }),
    [grid],
  );

  function zoomCenter(factor: number) {
    const box = boxRef.current;
    if (!box) return;
    const at = { x: box.clientWidth / 2, y: box.clientHeight / 2 };
    setView((v) => v && zoomAt(v, v.zoom * factor, at));
  }

  function boxPoint(e: { clientX: number; clientY: number }): Point {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function toImage(p: Point): Point {
    if (!view) return p;
    return { x: (p.x - view.panX) / view.zoom, y: (p.y - view.panY) / view.zoom };
  }

  function rectBetween(a: Point, b: Point): PxRect {
    let x1 = Math.min(a.x, b.x);
    let y1 = Math.min(a.y, b.y);
    let x2 = Math.max(a.x, b.x);
    let y2 = Math.max(a.y, b.y);
    if (snapRect) {
      // Cover every cell the drag touched.
      const p1 = cellToPx(grid, pxToCell(grid, { x: x1, y: y1 }));
      const last = pxToCell(grid, { x: x2, y: y2 });
      const p2 = cellToPx(grid, { x: last.x + 1, y: last.y + 1 });
      [x1, y1, x2, y2] = [p1.x, p1.y, p2.x, p2.y];
    }
    x1 = Math.max(0, x1);
    y1 = Math.max(0, y1);
    x2 = Math.min(width, x2);
    y2 = Math.min(height, y2);
    return { x: x1, y: y1, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1) };
  }

  /** Cell where a token lands when its top-left corner is at `at`. */
  function dropCell(token: { size: number }, at: Point): Point {
    const cell = {
      x: Math.round((at.x - grid.offsetX) / grid.cellPx),
      y: Math.round((at.y - grid.offsetY) / grid.cellPx),
    };
    return clampCell(grid, scene, cell, token.size);
  }

  /** Cell for a new token centred on the pointer. */
  function placeCell(img: Point, size: number): Point {
    const half = (size * grid.cellPx) / 2;
    return dropCell({ size }, { x: img.x - half, y: img.y - half });
  }

  function drawingFrom(from: Point, points: Point[]): Drawing | null {
    const { shape, color } = brush;
    if (shape !== "pen") return snapArea(grid, shape, color, from, points[points.length - 1]);
    const line = simplifyStroke(points, 3 / (view?.zoom ?? 1));
    return line.length < 2 ? null : { shape, color, points: line };
  }

  function pinchState() {
    const [a, b] = [...pointers.current.values()];
    return {
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }

  function onPointerDown(e: PointerEvent) {
    if (!view || e.button === 2) return;
    const p = boxPoint(e);
    pointers.current.set(e.pointerId, p);
    boxRef.current!.setPointerCapture(e.pointerId);

    if (pointers.current.size === 2) {
      // A second finger turns any gesture into zoom.
      setDrag(null);
      setRect(null);
      setSketch(null);
      setRuler(null);
      gesture.current = { kind: "pinch", ...pinchState() };
      return;
    }
    if (pointers.current.size > 2) return;

    const pan: Gesture = { kind: "pan", from: p, start: view, click: null };
    if (e.button === 1) {
      e.preventDefault();
      gesture.current = pan;
      return;
    }
    const img = toImage(p);
    if (tool === "rect") {
      gesture.current = { kind: "rect", from: img };
      return;
    }
    if (tool === "draw") {
      gesture.current = { kind: "draw", from: img, points: [img] };
      return;
    }
    if (tool === "erase") {
      const hit = (e.target as Element).closest<SVGElement>("[data-drawing]")?.dataset.drawing;
      if (hit) onErase(hit);
      else gesture.current = pan;
      return;
    }
    if (tool === "measure") {
      gesture.current = { kind: "measure", from: img };
      setRuler(null);
      return;
    }
    if (tool === "place" || tool === "ping") {
      // Done on release, so dragging still pans the map.
      gesture.current = { ...pan, click: tool };
      return;
    }
    const id = (e.target as Element).closest<HTMLElement>("[data-token]")?.dataset.token;
    const token = tokens.find((tk) => tk.id === id);
    if (token?.canMove) {
      const origin = cellToPx(grid, token);
      gesture.current = {
        kind: "token",
        token,
        from: p,
        grab: { x: img.x - origin.x, y: img.y - origin.y },
      };
      return;
    }
    gesture.current = { ...pan, click: "select", tokenId: token?.id };
  }

  function onPointerMove(e: PointerEvent) {
    const p = boxPoint(e);
    if (ghost && e.pointerType === "mouse") setHover(toImage(p));
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    if (g.kind === "pan") {
      if (g.click && !travelled(p, g.from)) return;
      gesture.current = { ...g, click: null };
      setView({
        ...g.start,
        panX: g.start.panX + p.x - g.from.x,
        panY: g.start.panY + p.y - g.from.y,
      });
    } else if (g.kind === "pinch" && pointers.current.size >= 2) {
      const next = pinchState();
      const factor = next.distance / g.distance;
      const shift = { x: next.middle.x - g.middle.x, y: next.middle.y - g.middle.y };
      gesture.current = { kind: "pinch", ...next };
      setView((v) => {
        if (!v) return v;
        const z = zoomAt(v, v.zoom * factor, g.middle);
        return { ...z, panX: z.panX + shift.x, panY: z.panY + shift.y };
      });
    } else if (g.kind === "token") {
      if (!drag && !travelled(p, g.from)) return;
      const img = toImage(p);
      setDrag({ id: g.token.id, at: { x: img.x - g.grab.x, y: img.y - g.grab.y } });
    } else if (g.kind === "rect") {
      setRect(rectBetween(g.from, toImage(p)));
    } else if (g.kind === "measure") {
      setRuler({ from: g.from, to: toImage(p) });
    } else if (g.kind === "draw") {
      g.points.push(toImage(p));
      setSketch(drawingFrom(g.from, g.points));
    }
  }

  function endPointer(e: PointerEvent, cancelled: boolean) {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (g?.kind === "pinch" && pointers.current.size > 0) {
      // Ignore the finger that stays down until it is lifted.
      gesture.current = null;
      return;
    }
    gesture.current = null;
    if (!cancelled && g?.kind === "pan") {
      if (g.click === "select") onSelect(g.tokenId ?? null);
      if (g.click === "ping") onPing(toImage(boxPoint(e)));
      if (g.click === "place" && ghost) onPlace(placeCell(toImage(boxPoint(e)), ghost.size));
    }
    if (!cancelled && g?.kind === "token" && !drag) onSelect(g.token.id);
    if (!cancelled && g?.kind === "token" && drag) {
      const img = toImage(boxPoint(e));
      const cell = dropCell(g.token, { x: img.x - g.grab.x, y: img.y - g.grab.y });
      if (cell.x !== g.token.x || cell.y !== g.token.y) onMoveToken(g.token.id, cell);
    }
    if (!cancelled && g?.kind === "rect") {
      const r = rectBetween(g.from, toImage(boxPoint(e)));
      if (r.width > 4 && r.height > 4) onRect(r);
    }
    if (!cancelled && g?.kind === "draw") {
      const drawing = drawingFrom(g.from, [...g.points, toImage(boxPoint(e))]);
      if (drawing) onDraw(drawing);
    }
    setDrag(null);
    setRect(null);
    setSketch(null);
  }

  const measured = ruler && measure(grid, ruler.from, ruler.to);
  const line = view ? 1 / view.zoom : 1;
  const gridLines = (dir: string) =>
    `linear-gradient(${dir}, rgba(255,255,255,.32) ${line}px, rgba(0,0,0,.3) ${line}px, rgba(0,0,0,.3) ${2 * line}px, transparent ${2 * line}px)`;

  return (
    <div
      ref={boxRef}
      role="application"
      aria-label={t("boardLabel")}
      className="relative h-full w-full select-none overflow-hidden bg-[#0e0b09]"
      style={{ touchAction: "none", cursor: tool === "move" ? "grab" : "crosshair" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerLeave={() => setHover(null)}
      onPointerCancel={(e) => endPointer(e, true)}
      onContextMenu={(e) => e.preventDefault()}
      onDragOver={(e) => {
        if (!dropping) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setHover(toImage(boxPoint(e)));
      }}
      onDragLeave={() => setHover(null)}
      onDrop={(e) => {
        if (!dropping || !ghost) return;
        e.preventDefault();
        setHover(null);
        onPlace(placeCell(toImage(boxPoint(e)), ghost.size));
      }}
    >
      {view ? (
        <div
          className="absolute left-0 top-0"
          style={{
            width,
            height,
            transform: `translate(${view.panX}px, ${view.panY}px) scale(${view.zoom})`,
            transformOrigin: "0 0",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={scene.imageUrl}
            alt=""
            draggable={false}
            className="block max-w-none"
            style={{ width, height }}
          />
          {fogZones.map((z) => (
            <div
              key={z.id}
              className="pointer-events-none absolute"
              style={{
                left: `${z.x}%`,
                top: `${z.y}%`,
                width: `${z.width}%`,
                height: `${z.height}%`,
                // Violet, not black: hidden areas must stand out on dark maps.
                background: "rgba(76, 40, 130, .55)",
              }}
            />
          ))}
          {grid.visible ? (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: `${gridLines("to right")}, ${gridLines("to bottom")}`,
                backgroundSize: `${grid.cellPx}px ${grid.cellPx}px`,
                backgroundPosition: `${grid.offsetX}px ${grid.offsetY}px`,
              }}
            />
          ) : null}

          {/* Under the tokens, so it is clear who stands inside an area. */}
          <svg
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            width={width}
            height={height}
          >
            {drawings.map((d) => (
              <DrawingShape
                key={d.id}
                drawing={d.drawing}
                grid={grid}
                zoom={view.zoom}
                author={d.author}
                expiresInMs={d.expiresInMs}
                eraseId={tool === "erase" && d.canErase ? d.id : undefined}
              />
            ))}
            {[...unsaved, ...(sketch ? [sketch] : [])].map((d, i) => (
              <DrawingShape key={i} drawing={d} grid={grid} zoom={view.zoom} />
            ))}
          </svg>

          {tokens.map((tk) => {
            const dragging = drag?.id === tk.id;
            const at = dragging ? drag.at : cellToPx(grid, tk);
            const side = tk.size * grid.cellPx;
            const selected = tk.id === selectedId;
            const own = tk.mine;
            const cells = dragging ? distanceCells(tk, dropCell(tk, drag.at)) : 0;
            return (
              <div
                key={tk.id}
                data-token={tk.id}
                title={tk.name}
                className="absolute left-0 top-0"
                style={{
                  width: side,
                  height: side,
                  transform: `translate(${at.x}px, ${at.y}px)`,
                  transition: dragging ? "none" : "transform 200ms ease-out",
                  zIndex: dragging ? 30 : selected ? 20 : 10,
                  opacity: tk.hidden ? 0.6 : 1,
                  pointerEvents: tool === "erase" ? "none" : undefined,
                  cursor: tool === "move" && tk.canMove ? "move" : undefined,
                }}
              >
                {tk.id === turnId ? (
                  <div
                    className="vtt-turn pointer-events-none absolute rounded-full"
                    style={{
                      inset: -grid.cellPx * 0.1,
                      border: `${grid.cellPx * 0.08}px solid #ffd76a`,
                      boxShadow: `0 0 ${grid.cellPx * 0.35}px #ffb400`,
                    }}
                  />
                ) : null}
                <div
                  className="absolute flex items-center justify-center overflow-hidden rounded-full bg-[#2b211b] font-bold text-white"
                  style={{
                    inset: grid.cellPx * 0.05,
                    border: `${grid.cellPx * 0.06}px ${tk.hidden ? "dashed" : "solid"} ${TOKEN_COLOR[tk.kind]}`,
                    boxShadow: selected || own
                      ? `0 0 0 ${grid.cellPx * 0.05}px ${selected ? "#fff" : "#d9ab57"}, 0 0 ${grid.cellPx * 0.25}px rgba(0,0,0,.8)`
                      : `0 0 ${grid.cellPx * 0.12}px rgba(0,0,0,.8)`,
                    fontSize: side * 0.32,
                  }}
                >
                  {tk.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tk.imageUrl}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    initials(tk.name)
                  )}
                </div>
                {tk.hp && tk.hp.max > 0 ? <HpBar hp={tk.hp} unit={grid.cellPx} /> : null}
                <span
                  className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap rounded bg-black/75 font-semibold text-white"
                  style={{
                    fontSize: grid.cellPx * 0.2,
                    padding: `0 ${grid.cellPx * 0.06}px`,
                    marginTop: -grid.cellPx * 0.1,
                  }}
                >
                  {cells > 0
                    ? t("meters", { n: (cells * METERS_PER_CELL).toLocaleString() })
                    : tk.name}
                </span>
              </div>
            );
          })}

          {ghost && hover ? (
            <div
              className="pointer-events-none absolute grid place-items-center overflow-hidden rounded-full bg-black/50 font-bold text-white"
              style={{
                ...(() => {
                  const at = cellToPx(grid, placeCell(hover, ghost.size));
                  return { left: at.x, top: at.y };
                })(),
                width: ghost.size * grid.cellPx,
                height: ghost.size * grid.cellPx,
                border: `${grid.cellPx * 0.06}px dashed ${TOKEN_COLOR[ghost.kind]}`,
                fontSize: ghost.size * grid.cellPx * 0.32,
              }}
            >
              {ghost.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ghost.imageUrl}
                  alt=""
                  className="h-full w-full object-cover object-top opacity-70"
                />
              ) : (
                initials(ghost.name)
              )}
            </div>
          ) : null}

          {rect ? (
            <div
              className="pointer-events-none absolute z-40 bg-amber-300/25"
              style={{
                left: rect.x,
                top: rect.y,
                width: rect.width,
                height: rect.height,
                outline: `${2 * line}px solid #fbbf24`,
              }}
            />
          ) : null}

          {measured && measured.cells > 0 ? (
            <svg
              className="pointer-events-none absolute left-0 top-0 z-40 overflow-visible"
              width={width}
              height={height}
            >
              {/* Dark edge first, so the line shows on any map. */}
              {[
                ["#000", 7],
                ["#ffd76a", 3],
              ].map(([color, w]) => (
                <g key={color} stroke={String(color)} strokeWidth={Number(w) * line} fill={String(color)}>
                  <line
                    x1={measured.a.x}
                    y1={measured.a.y}
                    x2={measured.b.x}
                    y2={measured.b.y}
                    strokeLinecap="round"
                  />
                  <circle cx={measured.a.x} cy={measured.a.y} r={4 * line} />
                  <circle cx={measured.b.x} cy={measured.b.y} r={4 * line} />
                </g>
              ))}
              <text
                x={measured.b.x}
                // On the side the line does not come from.
                y={measured.b.y + (measured.b.y > measured.a.y ? 28 : -16) * line}
                textAnchor="middle"
                fontSize={16 * line}
                fontWeight={700}
                fill="#fff"
                stroke="#000"
                strokeWidth={4 * line}
                paintOrder="stroke"
              >
                {t("measured", {
                  meters: (measured.cells * METERS_PER_CELL).toLocaleString(),
                  cells: measured.cells,
                })}
              </text>
            </svg>
          ) : null}
        </div>
      ) : null}

      {/* Outside the scaled map: a ping off screen sticks to the nearest edge. */}
      {view
        ? pings.map((p) => (
            <div
              key={p.id}
              className="pointer-events-none absolute z-[51] h-0 w-0"
              style={{
                left: `clamp(28px, ${view.panX + p.x * view.zoom}px, calc(100% - 28px))`,
                top: `clamp(28px, ${view.panY + p.y * view.zoom}px, calc(100% - 48px))`,
              }}
            >
              <span className="vtt-ping" style={{ borderColor: p.color }} />
              <span className="vtt-ping vtt-ping-late" style={{ borderColor: p.color }} />
              <span
                className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-black"
                style={{ background: p.color }}
              />
              <span className="absolute left-0 top-4 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-1.5 text-xs font-semibold text-white">
                {p.name}
              </span>
            </div>
          ))
        : null}

      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 right-3 z-50 flex cursor-default flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg"
      >
        <IconButton icon="plus" label={t("zoomIn")} onClick={() => zoomCenter(1.3)} />
        <IconButton icon="minus" label={t("zoomOut")} onClick={() => zoomCenter(1 / 1.3)} />
        <IconButton icon="fit" label={t("fit")} onClick={fit} />
      </div>
    </div>
  );
}
