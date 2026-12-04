"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { FogZone, GameMap, MapViewport } from "@/lib/mapTypes";
import { MapCanvas, type MapTool } from "@/components/map/MapCanvas";
import { MapZoomControl } from "@/components/map/MapZoomControl";
import { useMapBroadcast } from "@/hooks/useMapBroadcast";
import { useStandalonePlayerLayout } from "@/hooks/useStandalonePlayerLayout";
import {
  centerViewport,
  zoomViewportAt,
} from "@/lib/mapViewport";

type MapEditorProps = {
  initial: GameMap;
  standalonePlayer?: boolean;
};

export function MapEditor({ initial, standalonePlayer = false }: MapEditorProps) {
  const t = useTranslations("maps");
  const [map, setMap] = useState<GameMap>(initial);
  const [tool, setTool] = useState<MapTool>("select");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [isEditorFullscreen, setIsEditorFullscreen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const editorFsRef = useRef<HTMLDivElement>(null);

  const { viewport, fogZones, showGrid } = {
    viewport: map.viewport,
    fogZones: map.fogZones,
    showGrid: map.showGrid ?? false,
  };

  useStandalonePlayerLayout(standalonePlayer);

  const onSync = useCallback(
    (payload: {
      fogZones: FogZone[];
      viewport: MapViewport;
      showGrid: boolean;
    }) => {
      if (!standalonePlayer) return;
      setMap((m) => ({
        ...m,
        fogZones: payload.fogZones,
        viewport: payload.viewport,
        showGrid: payload.showGrid,
      }));
    },
    [standalonePlayer],
  );

  const { broadcast } = useMapBroadcast(map.id, onSync);

  const applyMap = useCallback(
    (updater: (current: GameMap) => GameMap) => {
      setMap((current) => {
        const next = updater(current);
        broadcast(next.fogZones, next.viewport, next.showGrid ?? false);
        return next;
      });
    },
    [broadcast],
  );

  const updateFogZones = useCallback(
    (zones: FogZone[]) => {
      applyMap((m) => ({ ...m, fogZones: zones }));
    },
    [applyMap],
  );

  const updateViewport = useCallback(
    (nextViewport: MapViewport) => {
      applyMap((m) => ({ ...m, viewport: nextViewport }));
    },
    [applyMap],
  );

  const toggleShowGrid = useCallback(() => {
    applyMap((m) => ({ ...m, showGrid: !m.showGrid }));
  }, [applyMap]);

  const handleContainerResize = useCallback((w: number, h: number) => {
    setContainerSize((prev) =>
      prev.w === w && prev.h === h ? prev : { w, h },
    );
  }, []);

  const imgW = map.imageWidth || 1000;
  const imgH = map.imageHeight || 1000;

  // Center map on first load before zoom has been saved.
  useEffect(() => {
    if (!map.imageUrl || !map.imageWidth || containerSize.w <= 0) return;
    if (map.viewport.refWidth) return;
    if (map.viewport.panX !== 0 || map.viewport.panY !== 0) return;

    updateViewport(
      centerViewport(map.viewport, containerSize.w, containerSize.h, imgW, imgH),
    );
  }, [
    map.imageUrl,
    map.imageWidth,
    map.viewport.refWidth,
    map.viewport.panX,
    map.viewport.panY,
    containerSize.w,
    containerSize.h,
    imgW,
    imgH,
    updateViewport,
  ]);

  function handleZoomChange(zoom: number) {
    if (containerSize.w <= 0 || containerSize.h <= 0) {
      updateViewport({ ...viewport, zoom });
      return;
    }
    updateViewport(
      zoomViewportAt(
        viewport,
        zoom,
        containerSize.w / 2,
        containerSize.h / 2,
      ),
    );
  }

  function centerView() {
    if (containerSize.w <= 0 || containerSize.h <= 0) return;
    updateViewport(
      centerViewport(viewport, containerSize.w, containerSize.h, imgW, imgH),
    );
  }

  async function save(mapToSave = map) {
    setSaving(true);
    setSaveMsg("");
    const res = await fetch(`/api/maps/${mapToSave.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mapToSave),
    });
    setSaving(false);
    if (!res.ok) return;
    const data = await res.json();
    setMap(data.map);
    setSaveMsg(t("saved"));
    setTimeout(() => setSaveMsg(""), 2000);
  }

  async function saveZoom() {
    const viewportWithRef: MapViewport = {
      ...viewport,
      refWidth: containerSize.w > 0 ? containerSize.w : viewport.refWidth,
      refHeight: containerSize.h > 0 ? containerSize.h : viewport.refHeight,
    };
    const nextMap = { ...map, viewport: viewportWithRef };
    setMap(nextMap);
    await save(nextMap);
    setSaveMsg(t("zoomSaved"));
    setTimeout(() => setSaveMsg(""), 2000);
  }

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const endpoint = `/api/maps/${map.id}/image`;
      // Step 1: ask the server how to upload (direct to storage or multipart).
      const start = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      if (!start.ok) return;
      const plan = (await start.json()) as
        | { mode: "direct"; uploadUrl: string; path: string }
        | { mode: "multipart" };

      let res: Response;
      if (plan.mode === "direct") {
        // Step 2: send the file straight to Supabase Storage…
        const put = await fetch(plan.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type, "x-upsert": "true" },
          body: file,
        });
        if (!put.ok) return;
        // …then tell the server to attach it to the map.
        res = await fetch(endpoint, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: plan.path }),
        });
      } else {
        const form = new FormData();
        form.append("image", file);
        res = await fetch(endpoint, { method: "POST", body: form });
      }
      if (!res.ok) return;
      const data = await res.json();
      // Keep unsaved fog/viewport edits; take only the new image.
      setMap((m) => ({ ...m, imageUrl: data.map.imageUrl }));
    } finally {
      setUploading(false);
    }
  }

  function deleteSelectedZone() {
    if (!selectedZoneId) return;
    applyMap((m) => ({
      ...m,
      fogZones: m.fogZones.filter((z) => z.id !== selectedZoneId),
    }));
    setSelectedZoneId(null);
  }

  function openPlayerWindow() {
    const parts = window.location.pathname.split("/");
    const locale = parts[1] === "en" || parts[1] === "es" ? parts[1] : "es";
    const url = `${window.location.origin}/${locale}/maps/${map.id}?view=player`;
    const win = window.open(
      url,
      `map-player-${map.id}`,
      `width=${screen.availWidth},height=${screen.availHeight},left=0,top=0`,
    );
    win?.focus();
  }

  async function toggleEditorFullscreen() {
    if (!editorFsRef.current) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await editorFsRef.current.requestFullscreen();
      }
    } catch {
      /* fullscreen not available */
    }
  }

  useEffect(() => {
    function onFsChange() {
      setIsEditorFullscreen(document.fullscreenElement === editorFsRef.current);
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (standalonePlayer) {
          window.close();
          return;
        }
        if (document.fullscreenElement === editorFsRef.current) {
          e.preventDefault();
          document.exitFullscreen().catch(() => {});
          return;
        }
        setSelectedZoneId(null);
        return;
      }

      if (standalonePlayer) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedZoneId && !(e.target instanceof HTMLInputElement)) {
          e.preventDefault();
          deleteSelectedZone();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [standalonePlayer, selectedZoneId, applyMap]);

  const toolBtn = (active: boolean) =>
    active
      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
      : "bg-[var(--surface-2)]";

  if (standalonePlayer) {
    return (
      <div className="fixed inset-0 z-50 h-screen w-screen bg-[#111]">
        {map.imageUrl ? (
          <MapCanvas
            imageUrl={map.imageUrl}
            imageWidth={imgW}
            imageHeight={imgH}
            fogZones={fogZones}
            viewport={viewport}
            mode="player"
            fullscreen
            adaptViewport
            showGrid={showGrid}
            onImageLoad={(w, h) =>
              setMap((m) => ({ ...m, imageWidth: w, imageHeight: h }))
            }
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[var(--muted)]">
            {t("noImageYet")}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Link
            href="/maps"
            className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
          >
            ← {t("title")}
          </Link>
          <input
            type="text"
            value={map.name}
            onChange={(e) => setMap((m) => ({ ...m, name: e.target.value }))}
            placeholder={t("mapName")}
            className="font-display text-2xl font-bold text-[var(--accent)] w-full max-w-md rounded-md border border-transparent bg-transparent px-1 focus:border-[var(--border)] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {saveMsg ? (
            <span className="text-sm text-[var(--muted)]">{saveMsg}</span>
          ) : null}
          <button
            type="button"
            onClick={openPlayerWindow}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-2)]"
          >
            {t("openPlayerWindow")}
          </button>
          <button
            type="button"
            onClick={() => save()}
            disabled={saving}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-60"
          >
            {saving ? t("saving") : t("save")}
          </button>
        </div>
      </header>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadImage(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--surface-2)] disabled:opacity-60"
          >
            {uploading
              ? t("uploading")
              : map.imageUrl
                ? t("changeImage")
                : t("uploadImage")}
          </button>

          <button
            type="button"
            onClick={() => setTool("select")}
            className={`rounded-md px-3 py-1.5 text-sm ${toolBtn(tool === "select")}`}
          >
            {t("toolSelect")}
          </button>
          <button
            type="button"
            onClick={() => setTool("add")}
            className={`rounded-md px-3 py-1.5 text-sm ${toolBtn(tool === "add")}`}
          >
            {t("toolAdd")}
          </button>
          <button
            type="button"
            onClick={() => setTool("pan")}
            className={`rounded-md px-3 py-1.5 text-sm ${toolBtn(tool === "pan")}`}
          >
            {t("toolPan")}
          </button>

          {selectedZoneId ? (
            <button
              type="button"
              onClick={deleteSelectedZone}
              className="rounded-md border border-red-400 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
            >
              {t("deleteZone")}
            </button>
          ) : null}

          <button
            type="button"
            onClick={toggleShowGrid}
            className={`rounded-md px-3 py-1.5 text-sm ${toolBtn(showGrid)}`}
          >
            {t("showGrid")}
          </button>

          <MapZoomControl zoom={viewport.zoom} onZoomChange={handleZoomChange} />

          <button
            type="button"
            onClick={centerView}
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--surface-2)]"
          >
            {t("centerView")}
          </button>

          <button
            type="button"
            onClick={saveZoom}
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--surface-2)]"
          >
            {t("saveZoom")}
          </button>
        </div>

        <p className="text-xs text-[var(--muted)]">
          {t("gridHint")} {t("panHint")}
        </p>

        {!map.imageUrl ? (
          <p className="rounded-lg border border-dashed border-[var(--border)] p-8 text-center text-[var(--muted)]">
            {t("noImageYet")}
          </p>
        ) : (
          <div ref={editorFsRef} className="relative bg-[#111]">
            <button
              type="button"
              onClick={toggleEditorFullscreen}
              className="absolute right-3 top-3 z-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm hover:bg-[var(--surface-2)]"
            >
              {isEditorFullscreen ? t("exitFullscreen") : t("fullscreen")}
            </button>
            <MapCanvas
              imageUrl={map.imageUrl}
              imageWidth={imgW}
              imageHeight={imgH}
              fogZones={fogZones}
              viewport={viewport}
              mode="editor"
              tool={tool}
              selectedZoneId={selectedZoneId}
              showGrid={showGrid}
              fullscreen={isEditorFullscreen}
              onFogZonesChange={updateFogZones}
              onSelectZone={setSelectedZoneId}
              onViewportChange={updateViewport}
              onImageLoad={(w, h) =>
                setMap((m) => ({ ...m, imageWidth: w, imageHeight: h }))
              }
              onContainerResize={handleContainerResize}
            />
          </div>
        )}
      </div>
    </div>
  );
}
