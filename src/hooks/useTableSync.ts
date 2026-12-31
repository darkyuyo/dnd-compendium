"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { MAX_PINGS, PING_MS, PingSchema, liveKey, type Ping } from "@/lib/tableLive";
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
 * The same connection carries pings and who is online; both need it to be live.
 */
export function useTableSync(initial: TableView) {
  const [view, setView] = useState(initial);
  const [live, setLive] = useState(false);
  const [gone, setGone] = useState(false);
  /** Live keys of who has the table open. Null when we can't know. */
  const [online, setOnline] = useState<ReadonlySet<string> | null>(null);
  const [pings, setPings] = useState<Ping[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const url = `/api/tables/${initial.id}`;

  const [{ refresh, openScene }] = useState(() => {
    /** Map the DM is preparing, instead of the one on everyone's screen. */
    let scene: string | null = null;
    const refresh = coalesce(async () => {
      try {
        const query = scene ? `?scene=${encodeURIComponent(scene)}` : "";
        const res = await fetch(url + query, { cache: "no-store" });
        if (res.status === 404 || res.status === 401) return setGone(true);
        if (!res.ok) return;
        const next = ((await res.json()) as { view: TableView }).view;
        setView((cur) => (next.version >= cur.version ? next : cur));
      } catch {
        /* offline: the next poll tries again */
      }
    });
    return {
      refresh,
      openScene(sceneId: string | null) {
        scene = sceneId;
        return refresh();
      },
    };
  });

  const showPing = useCallback((ping: Ping) => {
    setPings((list) => [...list, ping].slice(-MAX_PINGS));
    setTimeout(() => setPings((list) => list.filter((p) => p !== ping)), PING_MS);
  }, []);

  const myKey = liveKey(view);
  const sendPing = useCallback(
    (at: Pick<Ping, "sceneId" | "x" | "y">) => {
      const ping: Ping = { ...at, id: crypto.randomUUID(), from: myKey };
      showPing(ping);
      void channelRef.current?.send({ type: "broadcast", event: "ping", payload: ping });
    },
    [myKey, showPing],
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
    const channel = client.channel(topic, { config: { presence: { key: myKey } } });
    channelRef.current = channel;
    channel
      .on("broadcast", { event: "changed" }, () => void refresh())
      .on("broadcast", { event: "ping" }, ({ payload }) => {
        const ping = PingSchema.safeParse(payload);
        if (ping.success && !closed) showPing(ping.data);
      })
      .on("presence", { event: "sync" }, () => {
        if (!closed) setOnline(new Set(Object.keys(channel.presenceState())));
      })
      .subscribe((status) => {
        if (closed) return;
        setLive(status === "SUBSCRIBED");
        if (status !== "SUBSCRIBED") return setOnline(null);
        void channel.track({});
        // Catch up on anything missed while disconnected.
        void refresh();
      });
    return () => {
      closed = true;
      channelRef.current = null;
      setLive(false);
      setOnline(null);
      void client.removeAllChannels();
    };
  }, [rtUrl, rtKey, topic, myKey, gone, refresh, showPing]);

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

  return { view, live, gone, refresh, openScene, online, pings, sendPing };
}
