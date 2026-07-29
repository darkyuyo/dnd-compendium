export type FogZone = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type MapViewport = {
  zoom: number;
  panX: number;
  panY: number;
  gridCellCm: number;
  /** Offset of grid origin in image pixels */
  gridOffsetX?: number;
  gridOffsetY?: number;
  /** Editor canvas size when zoom was saved — used to scale player view */
  refWidth?: number;
  refHeight?: number;
};

export type GameMap = {
  id: string;
  userId: string;
  name: string;
  imageUrl: string;
  imageWidth?: number;
  imageHeight?: number;
  fogZones: FogZone[];
  viewport: MapViewport;
  showGrid?: boolean;
  createdAt: string;
  updatedAt: string;
};

export function createEmptyMap(userId: string): GameMap {
  const now = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    id,
    userId,
    name: "",
    imageUrl: "",
    fogZones: [],
    showGrid: false,
    viewport: {
      zoom: 1,
      panX: 0,
      panY: 0,
      gridCellCm: 2.5,
    },
    createdAt: now,
    updatedAt: now,
  };
}
