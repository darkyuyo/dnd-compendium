"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { SearchBar } from "@/components/SearchBar";
import { FilterChips } from "@/components/FilterChips";
import type { Locale } from "@/i18n/routing";
import { isExtraSource, SOURCE_STYLES } from "@/lib/sources";

export type ListItem = {
  slug: string;
  title: string;
  subtitle?: string;
  /** Short marker shown in a medallion (spell level, CR…). */
  tag?: string;
  /** Small label after the title, e.g. "Ravenloft". */
  badge?: string;
  /** Source of the badge, for its colour. */
  badgeSource?: string;
  /** Picture shown at the top of the card. */
  image?: string;
  href: string;
  /** An array matches any of its values. */
  filterValues?: Record<string, string | string[]>;
};

type FilterDef = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
};

type Props = {
  items: ListItem[];
  searchPlaceholder: string;
  allLabel: string;
  noResults: string;
  filters?: FilterDef[];
  locale?: Locale;
  /** "cover": picture across the top of the card; "thumb": small square beside the title. */
  imageStyle?: "cover" | "thumb";
};

/** Lowercase and strip accents so "acido" finds "Ácido". */
const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function FilteredList({
  items,
  searchPlaceholder,
  allLabel,
  noResults,
  filters = [],
  imageStyle = "cover",
}: Props) {
  const t = useTranslations("common");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.map((f) => [f.key, "all"])),
  );

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    return items.filter((item) => {
      if (
        q &&
        !fold(item.title).includes(q) &&
        !fold(item.subtitle || "").includes(q)
      ) {
        return false;
      }
      for (const f of filters) {
        const sel = selected[f.key];
        if (sel && sel !== "all") {
          if (![item.filterValues?.[f.key] ?? ""].flat().includes(sel)) return false;
        }
      }
      return true;
    });
  }, [items, query, selected, filters]);

  const activeFilters =
    query.trim() !== "" || Object.values(selected).some((v) => v !== "all");

  const reset = () => {
    setQuery("");
    setSelected(Object.fromEntries(filters.map((f) => [f.key, "all"])));
  };

  return (
    <div className="space-y-5">
      <div className="card space-y-4 p-4 sm:p-5">
        <SearchBar value={query} onChange={setQuery} placeholder={searchPlaceholder} />
        {filters.map((f) => (
          <FilterChips
            key={f.key}
            label={f.label}
            options={f.options}
            value={selected[f.key] ?? "all"}
            allLabel={allLabel}
            onChange={(value) =>
              setSelected((prev) => ({ ...prev, [f.key]: value }))
            }
          />
        ))}
      </div>

      <div className="flex items-center justify-between px-1 text-sm text-[var(--muted)]">
        <span aria-live="polite">{t("results", { count: filtered.length })}</span>
        {activeFilters ? (
          <button
            type="button"
            onClick={reset}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {t("clear")}
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <p className="card px-5 py-10 text-center text-[var(--muted)]">{noResults}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <li key={item.slug} className="min-w-0">
              <Link
                href={item.href}
                className={`group flex h-full flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-[var(--accent)]/50 hover:shadow-[var(--shadow-lift)] ${
                  item.image && imageStyle === "cover" ? "overflow-hidden pt-0" : ""
                }`}
              >
                {item.image && imageStyle === "thumb" ? (
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-2)]">
                    <Image src={item.image} alt="" fill sizes="44px" className="object-cover object-top" />
                  </span>
                ) : null}
                {item.image && imageStyle === "cover" ? (
                  <span className="relative -mx-4 block aspect-[16/10] w-[calc(100%+2rem)] overflow-hidden border-b border-[var(--border)] bg-[var(--surface-2)]">
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover object-[center_25%] transition duration-300 group-hover:scale-[1.03]"
                    />
                  </span>
                ) : null}
                {item.tag ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/50 bg-[var(--gold-soft)] font-display text-sm font-bold text-[var(--accent-strong)]">
                    {item.tag}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold text-[var(--foreground)] group-hover:text-[var(--accent)]">
                      {item.title}
                    </span>
                    {item.badge ? (
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-px text-[0.65rem] font-bold uppercase tracking-wide ${
                          item.badgeSource && isExtraSource(item.badgeSource)
                            ? SOURCE_STYLES[item.badgeSource].badge
                            : SOURCE_STYLES.ravenloft.badge
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                  {item.subtitle ? (
                    <span className="block truncate text-sm text-[var(--muted)]">
                      {item.subtitle}
                    </span>
                  ) : null}
                </span>
                <span
                  aria-hidden
                  className="text-[var(--border-strong)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
