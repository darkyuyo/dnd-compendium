import { useEffect, useRef } from "react";
import type { FogZone, MapViewport } from "@/lib/mapTypes";

export type MapSyncPayload = {
  type: "sync";
  fogZones: FogZone[];
  viewport: MapViewport;
  showGrid: boolean;
};

export function useMapBroadcast(
  mapId: string,
  onSync?: (payload: Omit<MapSyncPayload, "type">) => void,
) {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  useEffect(() => {
    const channel = new BroadcastChannel(`map-${mapId}`);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<MapSyncPayload>) => {
      if (event.data?.type === "sync" && onSyncRef.current) {
        onSyncRef.current({
          fogZones: event.data.fogZones,
          viewport: event.data.viewport,
          showGrid: event.data.showGrid ?? false,
        });
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [mapId]);

  function broadcast(
    fogZones: FogZone[],
    viewport: MapViewport,
    showGrid: boolean,
  ) {
    channelRef.current?.postMessage({
      type: "sync",
      fogZones,
      viewport,
      showGrid,
    } satisfies MapSyncPayload);
  }

  return { broadcast };
}
