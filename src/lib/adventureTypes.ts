import { z } from "zod";

/** Books a DM can attach to a table. Their texts and maps live in Supabase, never here. */
export const ADVENTURES = [
  { slug: "brujaluz", name: "Las Tierras Más Allá de Brujaluz" },
] as const;
export type AdventureOption = { slug: string; name: string };

export const AdventureSlugSchema = z.enum(ADVENTURES.map((a) => a.slug));

const id = z.string().regex(/^[a-z0-9-]{1,64}$/);
const text = z.string().trim().min(1);

/** A creature to put on the map: someone with a name, or monsters of the compendium. */
const CreatureSchema = z.union([
  z.strictObject({ npc: id }),
  z.strictObject({
    monster: id,
    /** Number or dice, as the book gives it. */
    count: z.string().max(20).default("1"),
    /** Replaces the compendium name: "Lornita". */
    name: z.string().max(56).optional(),
    kind: z.enum(["ally", "enemy"]).default("enemy"),
  }),
]);
export type AdventureCreature = z.infer<typeof CreatureSchema>;

const TableSchema = z.strictObject({
  title: text,
  dice: z.string().max(20).default(""),
  /** [result, text] */
  rows: z.array(z.tuple([z.string(), text])).min(1),
});

export const PlaceSchema = z.strictObject({
  id,
  /** Label on the map: "B12". */
  code: z.string().max(8).default(""),
  title: text,
  /** Page of the book. */
  page: z.number().int().positive(),
  /** Heading it is listed under. */
  group: z.string().default(""),
  /** To read or paraphrase to the players. */
  readAloud: z.string().default(""),
  /** Markdown, only for the DM. */
  notes: text,
  creatures: z.array(CreatureSchema).default([]),
  tables: z.array(TableSchema).default([]),
  map: id.optional(),
});
export type AdventurePlace = z.infer<typeof PlaceSchema>;

export const ChapterSchema = z.strictObject({
  id,
  title: text,
  /** Levels, or anything short that helps to choose. */
  summary: z.string().default(""),
  places: z.array(PlaceSchema).min(1),
});
export type AdventureChapter = z.infer<typeof ChapterSchema>;

export const NpcSchema = z.strictObject({
  id,
  name: z.string().min(1).max(56),
  role: text,
  page: z.number().int().positive(),
  /** Compendium stat block. */
  monster: id,
  /** Changes to that stat block, for the DM. */
  changes: z.string().default(""),
  hp: z.number().int().positive().optional(),
  size: z.number().int().min(1).max(4).optional(),
  kind: z.enum(["ally", "enemy"]).default("ally"),
  biography: text,
  personality: z.string().default(""),
  wants: z.array(text).default([]),
  knows: z.array(text).default([]),
  /** Where they appear: "chapter/place". */
  places: z.array(z.string()).default([]),
  /** Whether npcs/<id>.webp exists. */
  portrait: z.boolean().default(false),
});
export type AdventureNpc = z.infer<typeof NpcSchema>;

export const AdventureMapSchema = z.strictObject({
  id,
  name: z.string().min(1).max(80),
  page: z.number().int().positive(),
  chapter: id,
  /** Size of maps/<id>.webp. */
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** In pixels of that image. Hidden when the map has no printed grid. */
  grid: z.strictObject({
    cellPx: z.number().min(8).max(2000),
    offsetX: z.number(),
    offsetY: z.number(),
    visible: z.boolean(),
  }),
  note: z.string().default(""),
});
export type AdventureMap = z.infer<typeof AdventureMapSchema>;

/** adventure.json: what is needed to find everything else. */
export const AdventureSchema = z.strictObject({
  slug: id,
  name: text,
  chapters: z.array(
    z.strictObject({
      id,
      title: text,
      summary: z.string(),
      places: z.array(
        z.strictObject({ id, code: z.string(), title: text, group: z.string() }),
      ),
    }),
  ),
  npcs: z.array(NpcSchema),
  maps: z.array(AdventureMapSchema),
});
export type Adventure = z.infer<typeof AdventureSchema>;

/** Compendium data that a creature needs to become a token. */
export type MonsterOption = {
  slug: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  size: number;
  hp: number;
};
export type MonsterOptions = Record<string, MonsterOption>;
