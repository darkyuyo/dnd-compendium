"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AutosaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

type Options = {
  /** PUT endpoint that accepts the whole value as JSON. */
  url: string;
  /** Wait this long after the last change before saving. */
  delay?: number;
  /** Turn autosave off (e.g. read-only player view). */
  enabled?: boolean;
};

/**
 * Saves `value` to `url` shortly after it stops changing.
 *
 * - Debounced: a burst of edits becomes one request.
 * - Serialized: never two requests in flight; the newest value wins.
 * - The server response is not written back into state, so edits made
 *   while a save is in flight are never overwritten.
 * - Pending changes are flushed with `keepalive` when the tab is hidden,
 *   closed, or the component unmounts (navigating away).
 */
export function useAutosave<T>(value: T, { url, delay = 1000, enabled = true }: Options) {
  const [phase, setPhase] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(value));

  const latest = useRef(value);
  const lastSaved = useRef(JSON.stringify(value));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const again = useRef(false);
  const cancelled = useRef(false);

  const run = useCallback(async () => {
    if (cancelled.current) return;
    if (inFlight.current) {
      // A save is running; it will pick up the newest value when done.
      again.current = true;
      return;
    }
    inFlight.current = true;
    try {
      do {
        again.current = false;
        const body = JSON.stringify(latest.current);
        if (body === lastSaved.current || cancelled.current) break;
        setPhase("saving");
        try {
          const res = await fetch(url, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body,
          });
          if (!res.ok) throw new Error(String(res.status));
          lastSaved.current = body;
          setSavedJson(body);
          setPhase("saved");
        } catch {
          setPhase("error");
          break;
        }
      } while (again.current);
    } finally {
      inFlight.current = false;
    }
  }, [url]);

  /** Send pending changes now, surviving page unload. */
  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (cancelled.current) return;
    const body = JSON.stringify(latest.current);
    if (body === lastSaved.current) return;
    lastSaved.current = body;
    void fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  }, [url]);

  // Schedule a save whenever the value changes.
  useEffect(() => {
    latest.current = value;
    if (!enabled || cancelled.current) return;
    if (JSON.stringify(value) === lastSaved.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void run();
    }, delay);
  }, [value, enabled, delay, run]);

  // Flush when leaving: tab hidden/closed, or component unmounted.
  useEffect(() => {
    if (!enabled) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [enabled, flush]);

  /** Stop saving for good (e.g. right before deleting the item). */
  const cancel = useCallback(() => {
    cancelled.current = true;
    if (timer.current) clearTimeout(timer.current);
  }, []);

  /** Save immediately (for an explicit button). */
  const saveNow = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    void run();
  }, [run]);

  const dirty = JSON.stringify(value) !== savedJson;
  const status: AutosaveStatus =
    phase === "saving" || phase === "error"
      ? phase
      : dirty
        ? "pending"
        : phase;

  return { status, saveNow, cancel };
}
