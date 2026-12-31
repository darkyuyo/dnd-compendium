import type { Locale } from "@/i18n/routing";
import type { MonsterOption } from "@/lib/adventureTypes";
import { getMonsters } from "@/lib/content";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import { sizeToCells } from "@/lib/tableGrid";
import { parseHitPoints } from "@/lib/tableHp";
import type { Monster } from "@/lib/types";

let monsters: Promise<Monster[]> | null = null;

/** About a thousand files: read once per server instance. */
export function cachedMonsters(): Promise<Monster[]> {
  monsters ??= getMonsters().catch((err) => {
    monsters = null;
    throw err;
  });
  return monsters;
}

/** What the online table needs to list a monster and make a token of it. */
export function toMonsterOption(m: Monster, locale: Locale): MonsterOption {
  return {
    slug: m.slug,
    name: t(m.name, locale),
    subtitle: `${locale === "es" ? "VD" : "CR"} ${m.challengeRating} · ${t(m.type, locale)}`,
    imageUrl: contentImage("monsters", m.slug)?.src ?? "",
    size: sizeToCells(m.size.es || m.size.en),
    hp: parseHitPoints(m.hitPoints),
  };
}
