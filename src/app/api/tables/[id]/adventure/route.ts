import { NextResponse } from "next/server";
import type { MonsterOptions } from "@/lib/adventureTypes";
import { getAdventure, getChapter } from "@/lib/adventures";
import { cachedMonsters, toMonsterOption } from "@/lib/monsterOptions";
import { handleTable, requireAdventure } from "@/lib/tableApi";

type Ctx = { params: Promise<{ id: string }> };

const noStore = { headers: { "Cache-Control": "no-store" } };

/** Creatures named by the book, with what is needed to make tokens of them. */
async function options(slugs: string[], locale: "es" | "en"): Promise<MonsterOptions> {
  const wanted = new Set(slugs);
  return Object.fromEntries(
    (await cachedMonsters())
      .filter((m) => wanted.has(m.slug))
      .map((m) => [m.slug, toMonsterOption(m, locale)]),
  );
}

/** The table's adventure book: its index, or one chapter with `?chapter=`. DM only. */
export function GET(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table, user }) => {
    const slug = await requireAdventure(table, user);
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") === "en" ? "en" : "es";
    const chapterId = searchParams.get("chapter");
    if (chapterId) {
      const chapter = await getChapter(slug, chapterId);
      const slugs = chapter.places.flatMap((p) =>
        p.creatures.flatMap((c) => ("monster" in c ? c.monster : [])),
      );
      return NextResponse.json({ chapter, monsters: await options(slugs, locale) }, noStore);
    }
    const adventure = await getAdventure(slug);
    const monsters = await options(adventure.npcs.map((n) => n.monster), locale);
    return NextResponse.json({ adventure, monsters }, noStore);
  });
}
