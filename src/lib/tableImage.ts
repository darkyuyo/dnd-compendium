import sharp from "sharp";
import type { FogZone } from "@/lib/mapTypes";

const MAX_SIDE = 4096;

/** Upright WebP copy of an uploaded map, at most 4096 px per side. */
export async function normalizeMapImage(input: Buffer) {
  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88, effort: 2 })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Copy of the map with the hidden zones painted solid black. */
export async function maskMapImage(
  base: Buffer,
  size: { width: number; height: number },
  zones: FogZone[],
): Promise<Buffer> {
  // Round outwards so no sliver of a hidden zone shows at its edges.
  const rects = zones.map((z) => {
    const x1 = Math.max(0, Math.floor((z.x / 100) * size.width));
    const y1 = Math.max(0, Math.floor((z.y / 100) * size.height));
    const x2 = Math.min(size.width, Math.ceil(((z.x + z.width) / 100) * size.width));
    const y2 = Math.min(size.height, Math.ceil(((z.y + z.height) / 100) * size.height));
    return `<rect x="${x1}" y="${y1}" width="${Math.max(0, x2 - x1)}" height="${Math.max(0, y2 - y1)}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}">${rects.join("")}</svg>`;
  return sharp(base)
    .composite([{ input: Buffer.from(svg) }])
    .webp({ quality: 82, effort: 2 })
    .toBuffer();
}
