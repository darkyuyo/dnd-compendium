"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

type NavKey =
  | "admin"
  | "characters"
  | "maps"
  | "tables"
  | "monsters"
  | "spells"
  | "weapons"
  | "armor"
  | "equipment"
  | "classes"
  | "subclasses"
  | "species"
  | "backgrounds"
  | "feats"
  | "ravenloft"
  | "eberron"
  | "faerun"
  | "arcana"
  | "heroes"
  | "warcraft"
  | "astarion"
  | "lorwyn"
  | "dmGuide"
  | "magicItems"
  | "howToPlay"
  | "characterCreation"
  | "undeadWarlock"
  | "lightCleric"
  | "zealotBarbarian"
  | "fiendWarlock"
  | "shadowSorcerer"
  | "hunterRanger"
  | "spiritsBard"
  | "abjurerWizard"
  | "championFighter";

type NavLink = { href: string; key: NavKey };
type NavGroup = { key: "compendium" | "gear" | "guides"; links: NavLink[] };
type NavEntry = NavLink | NavGroup;

const nav: NavEntry[] = [
  { href: "/characters", key: "characters" },
  { href: "/maps", key: "maps" },
  { href: "/tables", key: "tables" },
  {
    key: "compendium",
    links: [
      { href: "/spells", key: "spells" },
      { href: "/monsters", key: "monsters" },
      { href: "/classes", key: "classes" },
      { href: "/subclasses", key: "subclasses" },
      { href: "/species", key: "species" },
      { href: "/backgrounds", key: "backgrounds" },
      { href: "/feats", key: "feats" },
      { href: "/dm-guide", key: "dmGuide" },
      { href: "/eberron", key: "eberron" },
      { href: "/faerun", key: "faerun" },
      { href: "/arcana", key: "arcana" },
      { href: "/heroes", key: "heroes" },
      { href: "/warcraft", key: "warcraft" },
      { href: "/astarion", key: "astarion" },
      { href: "/lorwyn", key: "lorwyn" },
      { href: "/ravenloft", key: "ravenloft" },
    ],
  },
  {
    key: "gear",
    links: [
      { href: "/weapons", key: "weapons" },
      { href: "/armor", key: "armor" },
      { href: "/equipment", key: "equipment" },
      { href: "/magic-items", key: "magicItems" },
    ],
  },
  {
    key: "guides",
    links: [
      { href: "/how-to-play", key: "howToPlay" },
      { href: "/character-creation", key: "characterCreation" },
      { href: "/undead-warlock", key: "undeadWarlock" },
      { href: "/light-cleric", key: "lightCleric" },
      { href: "/zealot-barbarian", key: "zealotBarbarian" },
      { href: "/fiend-warlock", key: "fiendWarlock" },
      { href: "/shadow-sorcerer", key: "shadowSorcerer" },
      { href: "/hunter-ranger", key: "hunterRanger" },
      { href: "/spirits-bard", key: "spiritsBard" },
      { href: "/abjurer-wizard", key: "abjurerWizard" },
      { href: "/champion-fighter", key: "championFighter" },
    ],
  },
];

const isGroup = (e: NavEntry): e is NavGroup => "links" in e;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden
      className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function D20() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className="h-7 w-7">
      <path
        d="M16 2 28.5 9v14L16 30 3.5 23V9z"
        fill="var(--accent)"
        stroke="var(--gold)"
        strokeWidth="1.5"
      />
      <path
        d="M16 9 25 22H7zM16 2v7M3.5 9 16 9M3.5 9 7 22M28.5 9 16 9M28.5 9 25 22M3.5 23 7 22M28.5 23 25 22M16 30 7 22M16 30 25 22"
        fill="none"
        stroke="var(--gold)"
        strokeWidth="1"
        strokeLinejoin="round"
        opacity="0.8"
      />
    </svg>
  );
}

export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const locale = useLocale();
  const otherLocale = locale === "es" ? "en" : "es";
  const [user, setUser] = useState<{ name: string; admin?: boolean } | null | undefined>(
    undefined,
  );
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, [pathname]);

  useEffect(() => {
    if (!openGroup && !mobileOpen) return;
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [openGroup, mobileOpen]);

  const close = () => {
    setOpenGroup(null);
    setMobileOpen(false);
  };

  const topItem = (active: boolean) =>
    `flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition ${
      active
        ? "bg-white/10 text-[var(--gold)]"
        : "text-[var(--header-fg)] hover:bg-white/5 hover:text-white"
    }`;

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b-2 border-[var(--gold)]/60 bg-[var(--header-bg)] text-[var(--header-fg)] shadow-lg shadow-black/10"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link href="/" onClick={close} className="flex shrink-0 items-center gap-2.5">
          <D20 />
          <span className="font-display text-base font-bold tracking-wider text-[var(--gold)] sm:text-lg">
            D&amp;D Compendium
          </span>
        </Link>

        <nav className="hidden flex-1 lg:block" aria-label="Main">
          <ul className="flex items-center gap-0.5">
            {nav.map((entry) =>
              isGroup(entry) ? (
                <li key={entry.key} className="relative">
                  <button
                    type="button"
                    aria-expanded={openGroup === entry.key}
                    onClick={() =>
                      setOpenGroup((g) => (g === entry.key ? null : entry.key))
                    }
                    className={topItem(
                      entry.links.some((l) => isActive(pathname, l.href)),
                    )}
                  >
                    {t(entry.key)}
                    <Chevron open={openGroup === entry.key} />
                  </button>
                  {openGroup === entry.key ? (
                    <ul className="absolute left-0 top-full mt-2 min-w-52 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 text-[var(--foreground)] shadow-[var(--shadow-lift)]">
                      {entry.links.map((link) => {
                        const active = isActive(pathname, link.href);
                        return (
                          <li key={link.href}>
                            <Link
                              href={link.href}
                              onClick={close}
                              className={`block border-l-2 px-4 py-2 text-sm transition ${
                                active
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                                  : "border-transparent hover:bg-[var(--surface-2)]"
                              }`}
                            >
                              {t(link.key)}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              ) : (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    onClick={close}
                    className={topItem(isActive(pathname, entry.href))}
                  >
                    {t(entry.key)}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href={pathname}
            locale={otherLocale}
            className="rounded-md border border-white/20 px-2 py-1 text-xs font-bold tracking-wider text-[var(--header-fg)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
            title={otherLocale === "es" ? "Español" : "English"}
          >
            {otherLocale.toUpperCase()}
          </Link>
          {user === undefined ? null : user ? (
            <>
              {user.admin ? (
                <Link
                  href="/admin"
                  onClick={close}
                  className="hidden rounded-md px-2 py-1 text-sm font-semibold text-[var(--gold)] hover:text-white lg:block"
                >
                  {t("admin")}
                </Link>
              ) : null}
              <span className="hidden text-sm text-[var(--header-muted)] sm:inline">
                {user.name}
              </span>
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="rounded-md px-2.5 py-1 text-sm text-[var(--header-muted)] hover:text-white"
                >
                  {t("logout")}
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-md px-2.5 py-1 text-sm text-[var(--header-fg)] hover:text-white sm:block"
              >
                {t("login")}
              </Link>
              <Link
                href="/register"
                className="hidden rounded-md bg-[var(--accent)] px-3 py-1 text-sm font-semibold text-[var(--accent-fg)] ring-1 ring-[var(--gold)]/50 hover:bg-[var(--accent-strong)] sm:block"
              >
                {t("register")}
              </Link>
            </>
          )}
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-label={t("menu")}
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-md p-2 text-[var(--header-fg)] hover:bg-white/10 lg:hidden"
          >
            <svg viewBox="0 0 20 20" aria-hidden className="h-5 w-5">
              {mobileOpen ? (
                <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          aria-label="Main"
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-white/10 px-4 pb-4 lg:hidden"
        >
          <div className="mx-auto grid max-w-6xl gap-4 pt-3 sm:grid-cols-2">
            {[
              {
                key: "main",
                title: null,
                links: [
                  ...nav.filter((e): e is NavLink => !isGroup(e)),
                  ...(user?.admin ? [{ href: "/admin", key: "admin" } as const] : []),
                ],
              },
              ...nav.filter(isGroup).map((g) => ({ key: g.key, title: t(g.key), links: g.links })),
            ].map((section) => (
              <div key={section.key}>
                {section.title ? (
                  <p className="eyebrow mb-1.5 px-3">{section.title}</p>
                ) : null}
                <ul>
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={close}
                        className={topItem(isActive(pathname, link.href))}
                      >
                        {t(link.key)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {user === null ? (
            <div className="mx-auto mt-4 flex max-w-6xl gap-2 border-t border-white/10 pt-4 sm:hidden">
              <Link
                href="/login"
                onClick={close}
                className="flex-1 rounded-md border border-white/20 px-3 py-2 text-center text-sm font-semibold"
              >
                {t("login")}
              </Link>
              <Link
                href="/register"
                onClick={close}
                className="flex-1 rounded-md bg-[var(--accent)] px-3 py-2 text-center text-sm font-semibold text-[var(--accent-fg)]"
              >
                {t("register")}
              </Link>
            </div>
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}
