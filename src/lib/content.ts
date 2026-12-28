import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";

/** Route params can arrive percent-encoded ("enga%C3%B1o" for "engaño"). */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
import {
  ArmorSchema,
  BackgroundSchema,
  BookPageSchema,
  ClassSchema,
  EquipmentItemSchema,
  FeatSchema,
  MagicItemSchema,
  MonsterSchema,
  RavenloftPageSchema,
  SpeciesSchema,
  SpellSchema,
  SubclassSchema,
  WeaponSchema,
  type Armor,
  type Background,
  type Book,
  type BookPage,
  type Class,
  type EquipmentItem,
  type Feat,
  type MagicItem,
  type Monster,
  type RavenloftPage,
  type Species,
  type Spell,
  type Subclass,
  type Weapon,
} from "@/lib/types";

const contentRoot = path.join(process.cwd(), "content");

async function readJsonFile<T>(filePath: string, schema: z.ZodType<T>): Promise<T> {
  const raw = await fs.readFile(filePath, "utf-8");
  return schema.parse(JSON.parse(raw));
}

async function readJsonArray<T>(
  filePath: string,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const raw = await fs.readFile(filePath, "utf-8");
  return z.array(schema).parse(JSON.parse(raw));
}

async function readJsonDir<T>(
  dirPath: string,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const entries = await fs.readdir(dirPath);
  const jsonFiles = entries.filter((f) => f.endsWith(".json")).sort();
  const items: T[] = [];
  for (const file of jsonFiles) {
    items.push(await readJsonFile(path.join(dirPath, file), schema));
  }
  return items;
}

export async function getSpells(): Promise<Spell[]> {
  return readJsonArray(path.join(contentRoot, "spells.json"), SpellSchema);
}

export async function getSpellBySlug(slug: string): Promise<Spell | undefined> {
  const spells = await getSpells();
  return spells.find((s) => s.slug === decodeSlug(slug));
}

export async function getMonsters(): Promise<Monster[]> {
  return readJsonDir(path.join(contentRoot, "monsters"), MonsterSchema);
}

export async function getMonsterBySlug(
  slug: string,
): Promise<Monster | undefined> {
  const monsters = await getMonsters();
  return monsters.find((m) => m.slug === decodeSlug(slug));
}

export async function getWeapons(): Promise<Weapon[]> {
  return readJsonArray(path.join(contentRoot, "weapons.json"), WeaponSchema);
}

export async function getWeaponBySlug(
  slug: string,
): Promise<Weapon | undefined> {
  const items = await getWeapons();
  return items.find((w) => w.slug === decodeSlug(slug));
}

export async function getEquipment(): Promise<EquipmentItem[]> {
  return readJsonArray(
    path.join(contentRoot, "equipment.json"),
    EquipmentItemSchema,
  );
}

export async function getEquipmentBySlug(
  slug: string,
): Promise<EquipmentItem | undefined> {
  const items = await getEquipment();
  return items.find((e) => e.slug === decodeSlug(slug));
}

export async function getClasses(): Promise<Class[]> {
  return readJsonDir(path.join(contentRoot, "classes"), ClassSchema);
}

export async function getClassBySlug(slug: string): Promise<Class | undefined> {
  const classes = await getClasses();
  return classes.find((c) => c.slug === decodeSlug(slug));
}

export async function getSubclasses(): Promise<Subclass[]> {
  return readJsonDir(path.join(contentRoot, "subclasses"), SubclassSchema);
}

export async function getSubclassBySlug(
  slug: string,
): Promise<Subclass | undefined> {
  const items = await getSubclasses();
  return items.find((s) => s.slug === decodeSlug(slug));
}

export async function getSubclassesByClassSlug(
  classSlug: string,
): Promise<Subclass[]> {
  const items = await getSubclasses();
  return items.filter((s) => s.classSlug === classSlug);
}

export async function getSpecies(): Promise<Species[]> {
  return readJsonArray(path.join(contentRoot, "species.json"), SpeciesSchema);
}

export async function getSpeciesBySlug(
  slug: string,
): Promise<Species | undefined> {
  const items = await getSpecies();
  return items.find((s) => s.slug === decodeSlug(slug));
}

export async function getBackgrounds(): Promise<Background[]> {
  return readJsonArray(
    path.join(contentRoot, "backgrounds.json"),
    BackgroundSchema,
  );
}

export async function getBackgroundBySlug(
  slug: string,
): Promise<Background | undefined> {
  const items = await getBackgrounds();
  return items.find((b) => b.slug === decodeSlug(slug));
}

export async function getFeats(): Promise<Feat[]> {
  return readJsonArray(path.join(contentRoot, "feats.json"), FeatSchema);
}

export async function getFeatBySlug(slug: string): Promise<Feat | undefined> {
  const items = await getFeats();
  return items.find((f) => f.slug === decodeSlug(slug));
}

export async function getArmor(): Promise<Armor[]> {
  return readJsonArray(path.join(contentRoot, "armor.json"), ArmorSchema);
}

export async function getArmorBySlug(slug: string): Promise<Armor | undefined> {
  const items = await getArmor();
  return items.find((a) => a.slug === decodeSlug(slug));
}

export async function getMagicItems(): Promise<MagicItem[]> {
  return readJsonArray(
    path.join(contentRoot, "magic-items.json"),
    MagicItemSchema,
  );
}

export async function getMagicItemBySlug(
  slug: string,
): Promise<MagicItem | undefined> {
  const items = await getMagicItems();
  return items.find((i) => i.slug === decodeSlug(slug));
}

export async function getBookPages(book: Book): Promise<BookPage[]> {
  return readJsonArray(
    path.join(contentRoot, book, "index.json"),
    BookPageSchema,
  );
}

/** Spanish-only summaries; the internal links are rewritten to the current locale. */
export async function getBookPage(
  book: Book,
  slug: string,
  locale: "es" | "en",
): Promise<{ page: BookPage; markdown: string } | undefined> {
  const pages = await getBookPages(book);
  const page = pages.find((p) => p.slug === decodeSlug(slug));
  if (!page) return undefined;
  const markdown = await fs.readFile(
    path.join(contentRoot, book, `${page.slug}.es.md`),
    "utf-8",
  );
  return { page, markdown: markdown.replaceAll("](/es/", `](/${locale}/`) };
}

export async function getGuideMarkdown(
  guide: "how-to-play" | "character-creation" | "undead-warlock" | "light-cleric" | "zealot-barbarian" | "fiend-warlock" | "shadow-sorcerer" | "hunter-ranger" | "spirits-bard" | "abjurer-wizard" | "champion-fighter",
  locale: "es" | "en",
): Promise<string> {
  const filePath = path.join(
    contentRoot,
    "guides",
    `${guide}.${locale}.mdx`,
  );
  return fs.readFile(filePath, "utf-8");
}

export async function getRavenloftPages(): Promise<RavenloftPage[]> {
  return readJsonArray(
    path.join(contentRoot, "ravenloft", "index.json"),
    RavenloftPageSchema,
  );
}

/** Spanish-only summaries; the internal links are rewritten to the current locale. */
export async function getRavenloftPage(
  slug: string,
  locale: "es" | "en",
): Promise<{ page: RavenloftPage; markdown: string } | undefined> {
  const pages = await getRavenloftPages();
  const page = pages.find((p) => p.slug === decodeSlug(slug));
  if (!page) return undefined;
  const markdown = await fs.readFile(
    path.join(contentRoot, "ravenloft", `${page.slug}.es.md`),
    "utf-8",
  );
  return { page, markdown: markdown.replaceAll("](/es/", `](/${locale}/`) };
}
