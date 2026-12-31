/** Supplement books that get a visible badge and notice (the core books get none). */
export const EXTRA_SOURCES = ["ravenloft", "multiverso", "eberron", "faerun", "arcana", "heroes", "warcraft", "astarion", "lorwyn", "witchlight"] as const;
export type ExtraSource = (typeof EXTRA_SOURCES)[number];

export function isExtraSource(source: string): source is ExtraSource {
  return (EXTRA_SOURCES as readonly string[]).includes(source);
}

/** Tailwind classes per supplement: badge pill and detail-page notice. */
export const SOURCE_STYLES: Record<ExtraSource, { badge: string; notice: string }> = {
  ravenloft: {
    badge: "border-[#5b2a6e]/40 bg-[#efe4f3] text-[#4a1f5c]",
    notice: "border-[#5b2a6e]/25 bg-[#f4ecf7] text-[#4a1f5c]",
  },
  multiverso: {
    badge: "border-[#1f5f6e]/40 bg-[#e1f0f2] text-[#174a56]",
    notice: "border-[#1f5f6e]/25 bg-[#eaf4f5] text-[#174a56]",
  },
  eberron: {
    badge: "border-[#8a5a14]/40 bg-[#f8ecd2] text-[#6b430b]",
    notice: "border-[#8a5a14]/25 bg-[#fbf3e1] text-[#6b430b]",
  },
  faerun: {
    badge: "border-[#2f5d3a]/40 bg-[#e3f0e5] text-[#234a2d]",
    notice: "border-[#2f5d3a]/25 bg-[#edf5ee] text-[#234a2d]",
  },
  arcana: {
    badge: "border-[#2f4a9c]/40 bg-[#e3e8f8] text-[#24397a]",
    notice: "border-[#2f4a9c]/25 bg-[#edf0fb] text-[#24397a]",
  },
  heroes: {
    badge: "border-[#9c2f4a]/40 bg-[#f8e3e8] text-[#7a2439]",
    notice: "border-[#9c2f4a]/25 bg-[#fbedf0] text-[#7a2439]",
  },
  warcraft: {
    badge: "border-[#a3521a]/40 bg-[#fbe6d6] text-[#7d3b0e]",
    notice: "border-[#a3521a]/25 bg-[#fdf1e7] text-[#7d3b0e]",
  },
  astarion: {
    badge: "border-[#8f1d1d]/40 bg-[#f7dedc] text-[#701414]",
    notice: "border-[#8f1d1d]/25 bg-[#fbebea] text-[#701414]",
  },
  lorwyn: {
    badge: "border-[#4c7a2a]/40 bg-[#e6f1d8] text-[#375a1d]",
    notice: "border-[#4c7a2a]/25 bg-[#f1f8e8] text-[#375a1d]",
  },
  witchlight: {
    badge: "border-[#a02f86]/40 bg-[#f9e2f3] text-[#7a1f65]",
    notice: "border-[#a02f86]/25 bg-[#fceef8] text-[#7a1f65]",
  },
};

type Translate = (key: string) => string;

/** Short badge label ("Ravenloft", "Multiverso"), or undefined for core books. */
export function sourceShort(t: Translate, source: string): string | undefined {
  return isExtraSource(source) ? t(`sources.${source}Short`) : undefined;
}

/** Banner text for detail pages, or "" for core books. */
export function sourceNotice(t: Translate, source: string): string {
  return isExtraSource(source) ? t(`sources.${source}Notice`) : "";
}

/** Fields for a FilteredList item. */
export function sourceBadge(t: Translate, source: string) {
  const badge = sourceShort(t, source);
  return badge ? { badge, badgeSource: source } : {};
}
