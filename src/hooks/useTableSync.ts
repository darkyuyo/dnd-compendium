"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import type { TableView } from "@/lib/tableTypes";

/** Without a live connection, ask this often. */
const POLL_MS = 3000;
/** With one, still check now and then in case a notice was lost. */
const SAFETY_POLL_MS = 30000;

/**
 * Never two runs at once: calls made during a run share one more that starts
 * after it, so each caller gets data read after its call.
 */
function coalesce(task: () => Promise<void>): () => Promise<void> {
  let running: Promise<void> | null = null;
  let queued: Promise<void> | null = null;
  const start = () => {
    running = task().finally(() => {
      running = null;
    });
    return running;
  };
  return () => {
    if (!running) return start();
    queued ??= running.then(() => {
      queued = null;
      return start();
    });
    return queued;
  };
}

/**
 * Keeps a table's view up to date. Realtime messages only say "something
 * changed"; the data always comes from our API, already filtered for this
 * user. Also reloads on reconnect and when the tab becomes visible.
 */
export function useTableSync(initial: TableView) {
  const [view, setView] = useState(initial);
  const [live, setLive] = useState(false);
  const [gone, setGone] = useState(false);
  const url = `/api/tables/${initial.id}`;

  const [refresh] = useState(() =>
    coalesce(async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 404 || res.status === 401) return setGone(true);
        if (!res.ok) return;
        const next = ((await res.json()) as { view: TableView }).view;
        setView((cur) => (next.version >= cur.version ? next : cur));
      } catch {
        /* offline: the next poll tries again */
      }
    }),
  );

  const rt = view.realtime;
  const rtUrl = rt?.url;
  const rtKey = rt?.key;
  const topic = rt?.channel;
  useEffect(() => {
    if (gone || !rtUrl || !rtKey || !topic) return;
    const client = createClient(rtUrl, rtKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    let closed = false;
    client
      .channel(topic)
      .on("broadcast", { event: "changed" }, () => void refresh())
      .subscribe((status) => {
        if (closed) return;
        setLive(status === "SUBSCRIBED");
        // Catch up on anything missed while disconnected.
        if (status === "SUBSCRIBED") void refresh();
      });
    return () => {
      closed = true;
      setLive(false);
      void client.removeAllChannels();
    };
  }, [rtUrl, rtKey, topic, gone, refresh]);

  useEffect(() => {
    if (gone) return;
    const check = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = setInterval(check, live ? SAFETY_POLL_MS : POLL_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [live, gone, refresh]);

  return { view, live, gone, refresh };
}
