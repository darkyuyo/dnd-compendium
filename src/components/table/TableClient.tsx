"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { send } from "@/components/table/api";
import { CombatPanel } from "@/components/table/CombatPanel";
import { DiceBar, DiceColors } from "@/components/table/DiceBar";
import { DiceStage } from "@/components/table/DiceStage";
import { Button, Icon, IconButton, Segmented, TOKEN_COLOR } from "@/components/table/controls";
import { TablePanel, type Placement, type PanelTab } from "@/components/table/TablePanel";
import { MonsterSheet } from "@/components/table/MonsterSheet";
import type { NpcRequest } from "@/components/table/adventure/AdventureTab";
import { TokenCard } from "@/components/table/TokenCard";
import {
  TableBoard,
  type BoardHandle,
  type BoardTool,
  type PxRect,
} from "@/components/table/TableBoard";
import type { CharacterOption } from "@/components/table/types";
import { useDiceColor } from "@/hooks/useDiceColor";
import { useDiceStage } from "@/hooks/useDiceStage";
import { useStandalonePlayerLayout } from "@/hooks/useStandalonePlayerLayout";
import { useTableSync } from "@/hooks/useTableSync";
import { normalizeFogZone, subtractFogRect } from "@/lib/mapFog";
import {
  DRAWING_SECONDS,
  DRAW_COLORS,
  type DrawColor,
  type DrawShape,
  type Drawing,
} from "@/lib/tableDrawing";
import type { AdventureOption } from "@/lib/adventureTypes";
import type { FogZone } from "@/lib/mapTypes";
import type { CombatAction } from "@/lib/tableCombat";
import { signed, type DiceColor, type DieSides } from "@/lib/tableDice";
import { DM_KEY, countOnline, liveName } from "@/lib/tableLive";
import type { SceneGrid, TableView } from "@/lib/tableTypes";

type Option = { id: string; name: string };
type Props = {
  initial: TableView;
  maps: Option[];
  characters: CharacterOption[];
  /** Books this DM may attach to the table. */
  adventures: AdventureOption[];
};

/** People who are only once on the map. */
const isUnique = ({ body }: Placement) => "characterId" in body || "npcId" in body;

/** What dragging or clicking on the board does now. Drafts belong to one scene. */
type Mode =
  | { kind: "move" }
  | { kind: "fog"; sceneId: string; brush: "hide" | "reveal"; zones: FogZone[] }
  | { kind: "grid"; sceneId: string; grid: SceneGrid }
  | { kind: "draw" | "measure" | "ping"; sceneId: string }
  | { kind: "place"; sceneId: string; token: Placement };

const MOVE: Mode = { kind: "move" };
const BOARD_TOOL: Record<Mode["kind"], BoardTool> = {
  move: "move",
  fog: "rect",
  grid: "rect",
  place: "place",
  draw: "draw",
  measure: "measure",
  ping: "ping",
};

const floating =
  "absolute z-50 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg";

export function TableClient({ initial, maps, characters, adventures }: Props) {
  const t = useTranslations("tables");
  const router = useRouter();
  const { view, live, gone, refresh, openScene, online, pings, sendPing } = useTableSync(initial);
  const [storedMode, setMode] = useState<Mode>(MOVE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [inviteNote, setInviteNote] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<PanelTab>(initial.adventure ? "adventure" : "players");
  /** Creature being dragged from the panel to the map. */
  const [dragged, setDragged] = useState<Placement | null>(null);
  /** Monster whose stat block is open. */
  const [sheet, setSheet] = useState<string | null>(null);
  const [npcRequest, setNpcRequest] = useState<NpcRequest | null>(null);
  /** null: open on wide screens, closed on phones. */
  const [panelOpen, setPanelOpen] = useState<boolean | null>(null);
  const [pen, setPen] = useState<{ shape: DrawShape | "erase"; color: DrawColor; fixed: boolean }>({
    shape: "circle",
    color: DRAW_COLORS[0],
    fixed: false,
  });
  /** Drawings shown before the server confirms them. */
  const [unsaved, setUnsaved] = useState<{ sceneId: string; drawing: Drawing }[]>([]);
  const board = useRef<BoardHandle>(null);
  /** Moves shown before the server confirms them. */
  const [pending, setPending] = useState<Record<string, { x: number; y: number }>>({});
  const moveQueue = useRef(new Map<string, { last: Promise<void>; count: number }>());

  const stage = useDiceStage(view.rolls);
  const [diceColor, setDiceColor] = useDiceColor();

  // The table fills the window: no site header, no page scroll.
  useStandalonePlayerLayout(!gone);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMode(MOVE);
      setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isDm = view.role === "dm";
  const { scene, combat } = view;
  /** The DM is looking at a map that players can't see. */
  const preparing = isDm && scene !== null && scene.id !== view.activeSceneId;
  const me = view.members.find((m) => m.isMe);
  const api = `/api/tables/${view.id}`;
  // A draft for a map that is no longer on screen is dropped.
  const mode: Mode =
    storedMode.kind !== "move" && storedMode.sceneId !== scene?.id ? MOVE : storedMode;

  /** Run a change, show its error if any, and load the result. */
  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setError("");
    let done = true;
    try {
      await action();
    } catch (err) {
      done = false;
      setError(err instanceof Error ? err.message : t("networkError"));
    }
    await refresh();
    setBusy(false);
    return done;
  }

  /** Moves of one token are sent in order; the newest one decides what we show. */
  function moveToken(id: string, cell: { x: number; y: number }) {
    setPending((p) => ({ ...p, [id]: cell }));
    setError("");
    const before = moveQueue.current.get(id);
    const count = (before?.count ?? 0) + 1;
    const last = (before?.last ?? Promise.resolve()).then(async () => {
      try {
        await send("PATCH", `${api}/tokens/${id}`, cell);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("networkError"));
      }
      await refresh();
      if (moveQueue.current.get(id)?.count !== count) return;
      moveQueue.current.delete(id);
      setPending((p) => {
        const rest = { ...p };
        delete rest[id];
        return rest;
      });
    });
    moveQueue.current.set(id, { last, count });
  }

  function onRect(rect: PxRect) {
    if (!scene) return;
    if (mode.kind === "grid") {
      // The box marks one cell; shift the grid so its lines pass through it.
      const cellPx = Math.max(8, Math.round(((rect.width + rect.height) / 2) * 100) / 100);
      const offset = (n: number) => Math.round((n % cellPx) * 100) / 100;
      setMode({
        ...mode,
        grid: { ...mode.grid, cellPx, offsetX: offset(rect.x), offsetY: offset(rect.y) },
      });
    } else if (mode.kind === "fog") {
      const zone = normalizeFogZone({
        id: crypto.randomUUID(),
        x: (rect.x / scene.width) * 100,
        y: (rect.y / scene.height) * 100,
        width: (rect.width / scene.width) * 100,
        height: (rect.height / scene.height) * 100,
      });
      const rest = subtractFogRect(mode.zones, zone, () => crypto.randomUUID());
      setMode({ ...mode, zones: mode.brush === "hide" ? [...rest, zone] : rest });
    }
  }

  /** Look at a map without showing it; null goes back to the one players see. */
  function showScene(sceneId: string | null) {
    setSelectedId(null);
    setMode(MOVE);
    void openScene(sceneId);
  }

  async function draw(drawing: Drawing) {
    if (!scene) return;
    const entry = { sceneId: scene.id, drawing };
    setUnsaved((list) => [...list, entry]);
    setError("");
    try {
      await send("POST", `${api}/drawings`, { ...entry, fixed: pen.fixed });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("networkError"));
    }
    await refresh();
    setUnsaved((list) => list.filter((x) => x !== entry));
  }

  async function rollDie(roll: {
    sides: DieSides;
    count: number;
    color: DiceColor;
    secret: boolean;
  }) {
    const batch = crypto.randomUUID();
    const { sides, count, color, secret } = roll;
    stage.begin({
      key: batch,
      kind: "free",
      author: isDm ? view.dmName : ((me?.characterName || me?.userName) ?? ""),
      secret,
      dice: Array.from({ length: count }, () => ({ sides, color, value: null, bonus: 0 })),
    });
    if (!(await run(() => send("POST", `${api}/rolls`, { ...roll, batch })))) stage.remove(batch);
  }

  const act = (action: CombatAction) => run(() => send("POST", `${api}/combat`, action));

  async function rollInitiative(who: "npcs" | { tokenId: string }) {
    const batch = crypto.randomUUID();
    const waiting = new Set(
      view.combat?.order.flatMap((x) => (x.total === null ? x.tokenId : [])) ?? [],
    );
    const rolling = view.tokens.filter((x) =>
      who === "npcs" ? x.kind !== "pc" && waiting.has(x.id) : x.id === who.tokenId,
    );
    stage.begin({
      key: batch,
      kind: "initiative",
      author: isDm ? view.dmName : (rolling[0]?.name ?? ""),
      secret: false,
      dice: rolling.map((x) => ({
        sides: 20,
        color: diceColor,
        value: null,
        label: x.name,
        bonus: 0,
      })),
    });
    if (!(await act({ type: "roll", who, color: diceColor, batch }))) stage.remove(batch);
  }

  async function applyDraft(patch: { fogZones: FogZone[] } | { grid: SceneGrid }) {
    if (await run(() => send("PATCH", `${api}/scenes/${scene!.id}`, patch))) setMode(MOVE);
  }

  async function invite() {
    const locale = window.location.pathname.split("/")[1];
    const link = `${window.location.origin}/${locale}/tables/join/${view.joinCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setInviteNote(`${t("copied")} · ${view.joinCode}`);
    } catch {
      setInviteNote(`${t("copyFailed")} ${link}`);
    }
  }

  async function leave() {
    if (!window.confirm(isDm ? t("closeConfirm") : t("leaveConfirm"))) return;
    setBusy(true);
    try {
      await send("DELETE", isDm ? api : `${api}/me`);
      router.push("/tables");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("networkError"));
      setBusy(false);
    }
  }

  if (gone) {
    return (
      <div className="card mx-auto max-w-lg space-y-4 p-8 text-center">
        <p>{t("gone")}</p>
        <Link href="/tables" className="text-[var(--accent)] underline">
          {t("back")}
        </Link>
      </div>
    );
  }

  const tokens = view.tokens.map((tk) => ({ ...tk, ...pending[tk.id] }));
  const selected = tokens.find((tk) => tk.id === selectedId);
  // Results stay out of sight until their dice stop.
  const shownRolls = view.rolls.filter((r) => !stage.spinning.has(r.batch));
  const spinningTokens = new Set(
    view.rolls.flatMap((r) => (r.token && stage.spinning.has(r.batch) ? r.token.id : [])),
  );
  const inTurns = combat?.status === "active" && spinningTokens.size === 0;
  const turnToken = inTurns ? tokens.find((tk) => tk.id === combat.turn) : undefined;
  const statusText = live
    ? [t("live"), online && t("onlineCount", { n: countOnline(view, online) })]
        .filter(Boolean)
        .join(" · ")
    : view.realtime ? t("connecting") : t("polling");

  function togglePanel() {
    setPanelOpen((open) => !(open ?? window.matchMedia("(min-width: 768px)").matches));
  }

  return (
    <div className="vtt fixed inset-0 z-[100] flex flex-col">
      <header className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-2 py-1.5">
        <Link
          href="/tables"
          aria-label={t("back")}
          title={t("back")}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-[var(--surface-2)]"
        >
          <Icon name="back" />
        </Link>
        <h1 className="min-w-0 truncate font-display text-lg font-bold text-[var(--gold)]">
          {view.name}
        </h1>
        <span
          role="status"
          title={statusText}
          className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--muted)]"
        >
          <span
            aria-hidden
            className={`h-2 w-2 rounded-full ${live ? "bg-green-500" : "bg-amber-500"}`}
          />
          <span className="max-sm:sr-only">{statusText}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          {isDm && scene && !preparing ? (
            <Button
              icon="swords"
              disabled={busy}
              aria-label={combat ? t("endCombat") : t("startCombat")}
              onClick={() => {
                if (!combat) void act({ type: "start" });
                else if (window.confirm(t("endCombatConfirm"))) {
                  void run(() => send("DELETE", `${api}/combat`));
                }
              }}
            >
              <span className="max-sm:hidden">{combat ? t("endCombat") : t("startCombat")}</span>
            </Button>
          ) : null}
          {isDm ? (
            <Button tone="on" icon="link" onClick={invite}>
              {t("invite")}
            </Button>
          ) : null}
          <IconButton icon="panel" label={t("panel")} onClick={togglePanel} />
        </span>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            {scene ? (
              <TableBoard
                key={scene.id}
                ref={board}
                scene={scene}
                tokens={tokens}
                grid={mode.kind === "grid" ? mode.grid : scene.grid}
                fogZones={mode.kind === "fog" ? mode.zones : scene.fogZones}
                tool={
                  mode.kind === "draw" && pen.shape === "erase" ? "erase" : BOARD_TOOL[mode.kind]
                }
                snapRect={mode.kind === "fog"}
                ghost={(dragged ?? (mode.kind === "place" ? mode.token : null))?.preview ?? null}
                dropping={dragged !== null}
                drawings={view.drawings}
                unsaved={unsaved.filter((x) => x.sceneId === scene.id).map((x) => x.drawing)}
                brush={{ shape: pen.shape === "erase" ? "pen" : pen.shape, color: pen.color }}
                onDraw={(drawing) => void draw(drawing)}
                onErase={(id) => void run(() => send("DELETE", `${api}/drawings/${id}`))}
                pings={pings.flatMap((p) => {
                  const name = p.sceneId === scene.id ? liveName(view, p.from) : null;
                  if (name === null) return [];
                  return [{ ...p, name, color: p.from === DM_KEY ? "#ffb400" : TOKEN_COLOR.pc }];
                })}
                onPing={(at) => live && sendPing({ sceneId: scene.id, ...at })}
                selectedId={selected?.id ?? null}
                turnId={turnToken?.id ?? null}
                onSelect={setSelectedId}
                onMoveToken={moveToken}
                onRect={onRect}
                onPlace={(cell) => {
                  const token = dragged ?? (mode.kind === "place" ? mode.token : null);
                  if (!token) return;
                  setDragged(null);
                  void run(() =>
                    send("POST", `${api}/tokens?scene=${scene.id}`, { ...token.body, ...cell }),
                  ).then((done) => {
                    if (done && isUnique(token)) setMode(MOVE);
                  });
                }}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-[var(--muted)]">
                <Icon name="map" className="h-14 w-14 opacity-50" />
                <p>{isDm ? t("chooseMap") : t("waiting")}</p>
                {isDm ? (
                  <Button
                    tone="on"
                    onClick={() => {
                      setTab("maps");
                      setPanelOpen(true);
                    }}
                  >
                    {t("openMaps")}
                  </Button>
                ) : null}
              </div>
            )}

            {scene ? (
              <nav
                aria-label={t("boardLabel")}
                className={`${floating} left-3 top-3 flex flex-col gap-1 p-1`}
              >
                <IconButton
                  icon="move"
                  label={t("toolMove")}
                  active={mode.kind === "move"}
                  onClick={() => setMode(MOVE)}
                />
                <IconButton
                  icon="draw"
                  label={t("toolDraw")}
                  disabled={preparing}
                  active={mode.kind === "draw"}
                  onClick={() => {
                    setSelectedId(null);
                    setMode({ kind: "draw", sceneId: scene.id });
                  }}
                />
                <IconButton
                  icon="ruler"
                  label={t("toolMeasure")}
                  active={mode.kind === "measure"}
                  onClick={() => {
                    setSelectedId(null);
                    setMode({ kind: "measure", sceneId: scene.id });
                  }}
                />
                <IconButton
                  icon="ping"
                  label={live ? t("toolPing") : t("pingOffline")}
                  active={mode.kind === "ping"}
                  disabled={!live || preparing}
                  onClick={() => {
                    setSelectedId(null);
                    setMode({ kind: "ping", sceneId: scene.id });
                  }}
                />
                {isDm ? (
                  <>
                    <IconButton
                      icon="fog"
                      label={t("toolFog")}
                      active={mode.kind === "fog"}
                      onClick={() => {
                        setSelectedId(null);
                        setMode({
                          kind: "fog",
                          sceneId: scene.id,
                          brush: "hide",
                          zones: scene.fogZones,
                        });
                      }}
                    />
                    <IconButton
                      icon="grid"
                      label={t("toolGrid")}
                      active={mode.kind === "grid"}
                      onClick={() => {
                        setSelectedId(null);
                        setMode({ kind: "grid", sceneId: scene.id, grid: scene.grid });
                      }}
                    />
                  </>
                ) : null}
              </nav>
            ) : null}

            {/* Options of the current tool, and messages */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-3 z-50 flex flex-col items-center gap-2 pl-18 pr-3 ${
                combat ? "md:pr-72" : ""
              }`}
            >
              {preparing ? (
                <div
                  role="status"
                  className="pointer-events-auto flex max-w-2xl flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-[var(--gold)] bg-[var(--surface)] p-2 text-sm shadow-lg"
                >
                  <span>{t("preparing", { name: scene.name })}</span>
                  <Button
                    tone="on"
                    icon="eye"
                    disabled={busy}
                    onClick={() =>
                      void run(() => send("PATCH", api, { activeSceneId: scene.id })).then(
                        (done) => done && showScene(null),
                      )
                    }
                  >
                    {t("showToPlayers")}
                  </Button>
                  {view.activeSceneId ? (
                    <Button onClick={() => showScene(null)}>{t("backToActive")}</Button>
                  ) : null}
                </div>
              ) : null}
              {mode.kind !== "move" ? (
                <div className="pointer-events-auto max-w-2xl space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {mode.kind === "fog" ? (
                      <>
                        <Segmented
                          label={t("toolFog")}
                          value={mode.brush}
                          options={[
                            { value: "hide", label: t("fogHide") },
                            { value: "reveal", label: t("fogReveal") },
                          ]}
                          onChange={(brush) => setMode({ ...mode, brush })}
                        />
                        <Button
                          onClick={() =>
                            setMode({
                              ...mode,
                              brush: "reveal",
                              zones: [
                                { id: crypto.randomUUID(), x: 0, y: 0, width: 100, height: 100 },
                              ],
                            })
                          }
                        >
                          {t("fogHideAll")}
                        </Button>
                        <Button onClick={() => setMode({ ...mode, brush: "hide", zones: [] })}>
                          {t("fogRevealAll")}
                        </Button>
                      </>
                    ) : null}

                    {mode.kind === "grid" ? (
                      <>
                        {(
                          [
                            ["cellPx", t("gridCell"), 8],
                            ["offsetX", t("gridX"), -2000],
                            ["offsetY", t("gridY"), -2000],
                          ] as const
                        ).map(([key, label, min]) => (
                          <label key={key} className="flex items-center gap-1.5 text-sm">
                            {label}
                            <input
                              type="number"
                              step={0.5}
                              min={min}
                              max={2000}
                              value={mode.grid[key]}
                              onChange={(e) => {
                                const n = e.target.valueAsNumber;
                                if (Number.isNaN(n) || n < min || n > 2000) return;
                                setMode({ ...mode, grid: { ...mode.grid, [key]: n } });
                              }}
                              className="h-9 w-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2"
                            />
                          </label>
                        ))}
                        <label className="flex items-center gap-1.5 text-sm">
                          <input
                            type="checkbox"
                            checked={mode.grid.visible}
                            onChange={(e) =>
                              setMode({
                                ...mode,
                                grid: { ...mode.grid, visible: e.target.checked },
                              })
                            }
                          />
                          {t("gridVisible")}
                        </label>
                      </>
                    ) : null}

                    {mode.kind === "draw" ? (
                      <>
                        <div className="flex" role="group" aria-label={t("toolDraw")}>
                          {(
                            [
                              ["circle", t("shapeCircle")],
                              ["cone", t("shapeCone")],
                              ["rect", t("shapeRect")],
                              ["pen", t("shapePen")],
                              ["erase", t("shapeErase")],
                            ] as const
                          ).map(([shape, label]) => (
                            <IconButton
                              key={shape}
                              icon={shape}
                              label={label}
                              active={pen.shape === shape}
                              aria-pressed={pen.shape === shape}
                              onClick={() => setPen({ ...pen, shape })}
                            />
                          ))}
                        </div>
                        {pen.shape !== "erase" ? (
                          <>
                            <div className="flex gap-1" role="group" aria-label={t("color")}>
                              {DRAW_COLORS.map((color, i) => (
                                <button
                                  key={color}
                                  type="button"
                                  aria-label={`${t("color")} ${i + 1}`}
                                  aria-pressed={pen.color === color}
                                  onClick={() => setPen({ ...pen, color })}
                                  className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                                    pen.color === color ? "border-white" : "border-transparent"
                                  }`}
                                  style={{ background: color }}
                                />
                              ))}
                            </div>
                            <Segmented
                              label={t("duration")}
                              value={pen.fixed ? "fixed" : "short"}
                              options={[
                                { value: "short", label: t("seconds", { n: DRAWING_SECONDS }) },
                                { value: "fixed", label: t("untilErased") },
                              ]}
                              onChange={(v) => setPen({ ...pen, fixed: v === "fixed" })}
                            />
                          </>
                        ) : (
                          <Button
                            icon="trash"
                            disabled={busy}
                            onClick={() => void run(() => send("DELETE", `${api}/drawings`))}
                          >
                            {isDm ? t("eraseAll") : t("eraseMine")}
                          </Button>
                        )}
                        <Button onClick={() => setMode(MOVE)}>{t("done")}</Button>
                      </>
                    ) : null}

                    {mode.kind === "measure" || mode.kind === "ping" ? (
                      <>
                        <p className="text-sm">
                          {mode.kind === "measure"
                            ? t("measureHint")
                            : live
                              ? t("pingHint")
                              : t("pingOffline")}
                        </p>
                        <Button onClick={() => setMode(MOVE)}>{t("done")}</Button>
                      </>
                    ) : null}

                    {mode.kind === "place" ? (
                      <>
                        <p className="text-sm">
                          {t(isUnique(mode.token) ? "placeOneHint" : "placeHint", {
                            name: mode.token.preview.name,
                          })}
                        </p>
                        <Button tone="on" onClick={() => setMode(MOVE)}>
                          {isUnique(mode.token) ? t("cancel") : t("done")}
                        </Button>
                      </>
                    ) : null}

                    {mode.kind === "fog" || mode.kind === "grid" ? (
                      <>
                        <Button
                          tone="on"
                          disabled={busy}
                          onClick={() =>
                            applyDraft(
                              mode.kind === "fog" ? { fogZones: mode.zones } : { grid: mode.grid },
                            )
                          }
                        >
                          {busy ? t("applying") : t("apply")}
                        </Button>
                        <Button onClick={() => setMode(MOVE)}>{t("cancel")}</Button>
                      </>
                    ) : null}
                  </div>
                  {mode.kind === "fog" || mode.kind === "grid" || mode.kind === "draw" ? (
                    <p className="text-center text-xs text-[var(--muted)]">
                      {mode.kind === "fog"
                        ? t("fogHint")
                        : mode.kind === "grid"
                          ? t("gridHint")
                          : pen.shape === "erase"
                            ? isDm
                              ? t("eraseHintDm")
                              : t("eraseHint")
                            : t("drawHint")}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {error ? (
                <p
                  role="alert"
                  className="pointer-events-auto flex items-center gap-2 rounded-lg border border-red-800 bg-red-950 py-1 pl-3 pr-1 text-sm text-red-100"
                >
                  {error}
                  <IconButton
                    icon="close"
                    label={t("close")}
                    className="h-8 w-8"
                    onClick={() => setError("")}
                  />
                </p>
              ) : null}
              {inviteNote ? (
                <p
                  role="status"
                  className="pointer-events-auto flex items-center gap-2 break-all rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 pl-3 pr-1 text-sm shadow-lg"
                >
                  {inviteNote}
                  <IconButton
                    icon="close"
                    label={t("close")}
                    className="h-8 w-8"
                    onClick={() => setInviteNote("")}
                  />
                </p>
              ) : null}
            </div>

            {selected && mode.kind === "move" ? (
              <TokenCard
                key={selected.id}
                token={selected}
                isDm={isDm}
                busy={busy}
                onClose={() => setSelectedId(null)}
                onChange={(patch) =>
                  run(() =>
                    // The position goes along so a bigger token is kept on the map.
                    send("PATCH", `${api}/tokens/${selected.id}`, {
                      ...patch,
                      ...(patch.size ? { x: selected.x, y: selected.y } : {}),
                    }),
                  )
                }
                onDelete={() => run(() => send("DELETE", `${api}/tokens/${selected.id}`))}
                onSheet={setSheet}
                onBiography={
                  view.adventure
                    ? (npcId) => {
                        setNpcRequest({ npcId });
                        setTab("adventure");
                        setPanelOpen(true);
                      }
                    : undefined
                }
              />
            ) : null}

            {combat ? (
              <CombatPanel
                combat={combat}
                tokens={tokens}
                spinning={spinningTokens}
                isDm={isDm}
                busy={busy}
                onRoll={(who) => void rollInitiative(who)}
                onOrder={(tokenIds) => void act({ type: "order", tokenIds })}
                onAdd={(tokenId) => void act({ type: "add", tokenId })}
                onRemove={(tokenId) => void act({ type: "remove", tokenId })}
                onShowToken={(tk) => {
                  board.current?.centerOn(tk);
                  setSelectedId(tk.id);
                  setMode(MOVE);
                }}
              />
            ) : null}

            {combat?.myRoll && stage.throws.every((x) => x.kind !== "initiative" || x.settled) ? (
              <section
                aria-label={t("combatStarts")}
                className="absolute left-1/2 top-1/2 z-[56] w-72 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 space-y-3 rounded-2xl border border-[var(--gold)] bg-[var(--surface)] p-4 text-center shadow-2xl"
              >
                <h2 className="font-display text-xl font-bold text-[var(--gold)]">
                  {t("combatStarts")}
                </h2>
                <p className="text-sm text-[var(--muted)]">{t("chooseDice")}</p>
                <div className="flex justify-center">
                  <DiceColors value={diceColor} onChange={setDiceColor} />
                </div>
                <Button
                  tone="on"
                  icon="dice"
                  disabled={busy}
                  className="min-h-11 w-full"
                  onClick={() => void rollInitiative({ tokenId: combat.myRoll!.tokenId })}
                >
                  {t("rollInitiative", { bonus: signed(combat.myRoll.bonus) })}
                </Button>
              </section>
            ) : null}

            <DiceStage
              throws={stage.throws}
              aside={combat !== null}
              onSettled={stage.settle}
              onGone={stage.remove}
            />
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[var(--border)] bg-[var(--surface)] px-2 py-1.5">
            <DiceBar isDm={isDm} onRoll={(roll) => void rollDie(roll)} />
            {combat ? (
              <div className="ml-auto flex min-w-0 items-center gap-3">
                <p role="status" className="min-w-0 truncate text-sm font-semibold">
                  {!inTurns ? (
                    <span className="text-[var(--muted)]">{t("waitingInitiative")}</span>
                  ) : turnToken?.mine ? (
                    <span className="text-[var(--gold)]">{t("myTurn")}</span>
                  ) : turnToken ? (
                    t("turnOf", { name: turnToken.name })
                  ) : (
                    t("dmTurn")
                  )}
                </p>
                {inTurns && combat.canEndTurn && combat.turn ? (
                  <Button
                    tone="on"
                    disabled={busy}
                    className="min-h-11 shrink-0"
                    onClick={() => void act({ type: "next", turn: combat.turn! })}
                  >
                    {t("endTurn")}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </footer>
        </div>

        <TablePanel
          className={panelOpen === null ? "hidden md:flex" : panelOpen ? "flex" : "hidden"}
          view={view}
          online={online}
          tokens={tokens}
          rolls={shownRolls}
          maps={maps}
          characters={characters}
          adventures={adventures}
          npcRequest={npcRequest}
          onDrag={setDragged}
          onSheet={setSheet}
          onOpenScene={showScene}
          busy={busy}
          run={run}
          tab={tab}
          onTab={setTab}
          onLeave={leave}
          onShowToken={(tk) => {
            board.current?.centerOn(tk);
            setSelectedId(tk.id);
            setMode(MOVE);
          }}
          onPlace={(token) => {
            if (!scene) return;
            setSelectedId(null);
            setMode({ kind: "place", sceneId: scene.id, token });
            // On a phone the panel covers the map.
            if (!window.matchMedia("(min-width: 768px)").matches) setPanelOpen(false);
          }}
        />
      </div>
      {sheet ? <MonsterSheet key={sheet} slug={sheet} onClose={() => setSheet(null)} /> : null}
    </div>
  );
}
