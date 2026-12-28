import { NextResponse } from "next/server";
import {
  getArmor,
  getClasses,
  getEquipment,
  getFeats,
  getMagicItems,
  getMonsters,
  getSpells,
  getSubclasses,
  getWeapons,
  getBackgrounds,
  getSpecies,
} from "@/lib/content";
import { contentImage } from "@/lib/contentImages";
import { t } from "@/lib/localized";
import { sizeToCells } from "@/lib/tableGrid";
import { parseHitPoints } from "@/lib/tableHp";
import type { Locale } from "@/i18n/routing";

// 578 files: read once per server instance, not on every keystroke.
let monsters: ReturnType<typeof getMonsters> | null = null;
function cachedMonsters() {
  monsters ??= getMonsters().catch((err) => {
    monsters = null;
    throw err;
  });
  return monsters;
}

/** Lower case, without accents: "dragon" finds "Dragón". */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

/** Monsters for the online table: matches both languages, best matches first. */
async function searchMonsters(q: string, locale: Locale) {
  const query = fold(q);
  return (await cachedMonsters())
    .map((m) => {
      const names = [t(m.name, locale), m.name.es, m.name.en].map(fold);
      const rank = names.some((n) => n.startsWith(query))
        ? 0
        : names.some((n) => n.includes(query))
          ? 1
          : 2;
      return { m, rank };
    })
    .filter((x) => x.rank < 2)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 30)
    .map(({ m }) => ({
      slug: m.slug,
      name: t(m.name, locale),
      subtitle: `${locale === "es" ? "VD" : "CR"} ${m.challengeRating} · ${t(m.type, locale)}`,
      imageUrl: contentImage("monsters", m.slug)?.src ?? "",
      size: sizeToCells(m.size.es || m.size.en),
      hp: parseHitPoints(m.hitPoints),
    }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") || "spells";
  const locale = (searchParams.get("locale") || "es") as Locale;
  const q = (searchParams.get("q") || "").toLowerCase().trim();

  const classSlug = searchParams.get("classSlug") || "";

  if (kind === "monsters") {
    return NextResponse.json({ items: await searchMonsters(q, locale) });
  }

  type Item = {
    slug: string;
    name: string;
    subtitle: string;
    href: string;
    castingTime?: string;
    range?: string;
  };

  let items: Item[] = [];

  if (kind === "spells") {
    items = (await getSpells()).map((s) => ({
      slug: s.slug,
      name: t(s.name, locale),
      subtitle: `Nivel ${s.level} · ${t(s.school, locale)}`,
      href: `/${locale}/spells/${s.slug}`,
      castingTime: t(s.castingTime, locale),
      range: t(s.range, locale),
    }));
  } else if (kind === "weapons") {
    items = (await getWeapons()).map((w) => ({
      slug: w.slug,
      name: t(w.name, locale),
      subtitle: `${w.damage} ${t(w.damageType, locale)}`,
      href: `/${locale}/weapons/${w.slug}`,
    }));
  } else if (kind === "armor") {
    items = (await getArmor()).map((a) => ({
      slug: a.slug,
      name: t(a.name, locale),
      subtitle: `${t(a.category, locale)} · CA ${a.armorClass}`,
      href: `/${locale}/armor/${a.slug}`,
    }));
  } else if (kind === "equipment") {
    items = (await getEquipment()).map((e) => ({
      slug: e.slug,
      name: t(e.name, locale),
      subtitle: t(e.category, locale),
      href: `/${locale}/equipment/${e.slug}`,
    }));
  } else if (kind === "magic-items") {
    items = (await getMagicItems()).map((i) => ({
      slug: i.slug,
      name: t(i.name, locale),
      subtitle: t(i.type, locale),
      href: `/${locale}/magic-items/${i.slug}`,
    }));
  } else if (kind === "feats") {
    items = (await getFeats()).map((f) => ({
      slug: f.slug,
      name: t(f.name, locale),
      subtitle: t(f.category, locale),
      href: `/${locale}/feats/${f.slug}`,
    }));
  } else if (kind === "classes") {
    items = (await getClasses()).map((c) => ({
      slug: c.slug,
      name: t(c.name, locale),
      subtitle: c.hitDie,
      href: `/${locale}/classes/${c.slug}`,
    }));
  } else if (kind === "subclasses") {
    let subclasses = await getSubclasses();
    if (classSlug) {
      subclasses = subclasses.filter((s) => s.classSlug === classSlug);
    }
    items = subclasses.map((s) => ({
      slug: s.slug,
      name: t(s.name, locale),
      subtitle: t(s.className, locale),
      href: `/${locale}/subclasses/${s.slug}`,
    }));
  } else if (kind === "species") {
    items = (await getSpecies()).map((s) => ({
      slug: s.slug,
      name: t(s.name, locale),
      subtitle: t(s.size, locale),
      href: `/${locale}/species/${s.slug}`,
    }));
  } else if (kind === "backgrounds") {
    items = (await getBackgrounds()).map((b) => ({
      slug: b.slug,
      name: t(b.name, locale),
      subtitle: t(b.feat, locale),
      href: `/${locale}/backgrounds/${b.slug}`,
    }));
  }

  if (q) {
    items = items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({ items: items.slice(0, 80) });
}
