import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SectionCard, type SectionIcon } from "@/components/SectionCard";
import {
  getArmor,
  getBackgrounds,
  getClasses,
  getEquipment,
  getFeats,
  getMagicItems,
  getMonsters,
  getSpecies,
  getSpells,
  getSubclasses,
  getWeapons,
} from "@/lib/content";

type Props = { params: Promise<{ locale: string }> };

type Section = {
  href: string;
  title: string;
  description: string;
  icon: SectionIcon;
  count?: number;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  const [spells, monsters, classes, subclasses, species, backgrounds, feats, weapons, armor, equipment, magicItems] =
    await Promise.all([
      getSpells(),
      getMonsters(),
      getClasses(),
      getSubclasses(),
      getSpecies(),
      getBackgrounds(),
      getFeats(),
      getWeapons(),
      getArmor(),
      getEquipment(),
      getMagicItems(),
    ]);

  const groups: { title: string; sections: Section[] }[] = [
    {
      title: t("home.groupTools"),
      sections: [
        {
          href: "/characters",
          title: t("nav.characters"),
          icon: "user",
          description:
            locale === "es"
              ? "Crea y edita hojas de personaje con foto y equipo del compendio."
              : "Create and edit character sheets with photo and compendium gear.",
        },
        { href: "/maps", title: t("nav.maps"), icon: "map", description: t("maps.subtitle") },
      ],
    },
    {
      title: t("home.groupCompendium"),
      sections: [
        { href: "/spells", title: t("nav.spells"), icon: "spark", description: t("spells.subtitle"), count: spells.length },
        { href: "/monsters", title: t("nav.monsters"), icon: "claw", description: t("monsters.subtitle"), count: monsters.length },
        { href: "/classes", title: t("nav.classes"), icon: "shield", description: t("classes.subtitle"), count: classes.length },
        { href: "/subclasses", title: t("nav.subclasses"), icon: "crest", description: t("subclasses.subtitle"), count: subclasses.length },
        { href: "/species", title: t("nav.species"), icon: "leaf", description: t("species.subtitle"), count: species.length },
        { href: "/backgrounds", title: t("nav.backgrounds"), icon: "scroll", description: t("backgrounds.subtitle"), count: backgrounds.length },
        { href: "/feats", title: t("nav.feats"), icon: "star", description: t("feats.subtitle"), count: feats.length },
        { href: "/dm-guide", title: t("nav.dmGuide"), icon: "book", description: t("dmGuide.subtitle") },
        { href: "/eberron", title: t("nav.eberron"), icon: "map", description: t("eberron.subtitle") },
        { href: "/faerun", title: t("nav.faerun"), icon: "map", description: t("faerun.subtitle") },
        { href: "/arcana", title: t("nav.arcana"), icon: "spark", description: t("arcana.subtitle") },
        { href: "/heroes", title: t("nav.heroes"), icon: "crest", description: t("heroes.subtitle") },
        { href: "/warcraft", title: t("nav.warcraft"), icon: "sword", description: t("warcraft.subtitle") },
        { href: "/astarion", title: t("nav.astarion"), icon: "claw", description: t("astarion.subtitle") },
        { href: "/lorwyn", title: t("nav.lorwyn"), icon: "leaf", description: t("lorwyn.subtitle") },
      ],
    },
    {
      title: t("home.groupGear"),
      sections: [
        { href: "/weapons", title: t("nav.weapons"), icon: "sword", description: t("weapons.subtitle"), count: weapons.length },
        { href: "/armor", title: t("nav.armor"), icon: "armor", description: t("armor.subtitle"), count: armor.length },
        { href: "/equipment", title: t("nav.equipment"), icon: "pack", description: t("equipment.subtitle"), count: equipment.length },
        { href: "/magic-items", title: t("nav.magicItems"), icon: "spark", description: t("magicItems.subtitle"), count: magicItems.length },
      ],
    },
    {
      title: t("home.groupGuides"),
      sections: [
        { href: "/how-to-play", title: t("nav.howToPlay"), icon: "book", description: t("home.howToPlayDesc") },
        {
          href: "/character-creation",
          title: t("nav.characterCreation"),
          icon: "quill",
          description: t("home.characterCreationDesc"),
        },
        {
          href: "/undead-warlock",
          title: t("nav.undeadWarlock"),
          icon: "sword",
          description: t("home.undeadWarlockDesc"),
        },
        {
          href: "/light-cleric",
          title: t("nav.lightCleric"),
          icon: "star",
          description: t("home.lightClericDesc"),
        },
        {
          href: "/zealot-barbarian",
          title: t("nav.zealotBarbarian"),
          icon: "claw",
          description: t("home.zealotBarbarianDesc"),
        },
        {
          href: "/fiend-warlock",
          title: t("nav.fiendWarlock"),
          icon: "spark",
          description: t("home.fiendWarlockDesc"),
        },
        {
          href: "/shadow-sorcerer",
          title: t("nav.shadowSorcerer"),
          icon: "crest",
          description: t("home.shadowSorcererDesc"),
        },
        {
          href: "/hunter-ranger",
          title: t("nav.hunterRanger"),
          icon: "leaf",
          description: t("home.hunterRangerDesc"),
        },
        {
          href: "/spirits-bard",
          title: t("nav.spiritsBard"),
          icon: "quill",
          description: t("home.spiritsBardDesc"),
        },
        {
          href: "/abjurer-wizard",
          title: t("nav.abjurerWizard"),
          icon: "shield",
          description: t("home.abjurerWizardDesc"),
        },
        {
          href: "/champion-fighter",
          title: t("nav.championFighter"),
          icon: "sword",
          description: t("home.championFighterDesc"),
        },
      ],
    },
  ];

  return (
    <div className="space-y-12">
      <header className="relative overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-[var(--header-bg)] px-6 py-10 text-[var(--header-fg)] shadow-[var(--shadow-lift)] sm:px-10 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(600px 300px at 85% 20%, rgb(139 42 29 / 0.55), transparent 70%), radial-gradient(500px 260px at 0% 100%, rgb(184 137 58 / 0.25), transparent 70%)",
          }}
        />
        <svg
          aria-hidden
          viewBox="0 0 32 32"
          className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-[var(--gold)] opacity-10 sm:right-6"
        >
          <path
            d="M16 2 28.5 9v14L16 30 3.5 23V9zM16 9 25 22H7zM16 2v7M3.5 9 16 9M3.5 9 7 22M28.5 9 16 9M28.5 9 25 22M3.5 23 7 22M28.5 23 25 22M16 30 7 22M16 30 25 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        </svg>
        <div className="relative max-w-2xl space-y-4">
          <p className="eyebrow">{t("home.eyebrow")}</p>
          <h1 className="font-display text-4xl font-bold leading-tight text-[var(--gold)] sm:text-5xl">
            {t("home.title")}
          </h1>
          <p className="text-lg text-[var(--header-fg)]/85">{t("home.subtitle")}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/spells"
              className="rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-fg)] ring-1 ring-[var(--gold)]/50 transition hover:bg-[var(--accent-strong)]"
            >
              {t("home.cta")}
            </Link>
            <Link
              href="/character-creation"
              className="rounded-lg border border-[var(--gold)]/50 px-5 py-2.5 font-semibold text-[var(--gold)] transition hover:bg-white/5"
            >
              {t("home.cta2")}
            </Link>
          </div>
        </div>
      </header>

      {groups.map((group) => (
        <section key={group.title} className="space-y-4">
          <h2 className="rule-ornament font-display text-sm font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
            {group.title}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.sections.map((s) => (
              <SectionCard
                key={s.href}
                href={s.href}
                title={s.title}
                description={s.description}
                icon={s.icon}
                meta={s.count !== undefined ? t("home.entries", { count: s.count }) : undefined}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
