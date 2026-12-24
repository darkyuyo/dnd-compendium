"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CharacterList } from "@/components/table/CharacterList";
import { Avatar, Button, IconButton, Segmented, TOKEN_COLOR } from "@/components/table/controls";
import { parsePoints } from "@/components/table/HpEditor";
import { KindPicker, SizePicker } from "@/components/table/TokenCard";
import type { CharacterOption } from "@/components/table/types";
import type { NewToken, TokenKind } from "@/lib/tableTypes";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A token ready to be put on a cell. */
export type Placement = {
  body: DistributiveOmit<NewToken, "x" | "y">;
  preview: { name: string; kind: TokenKind; size: number; imageUrl: string };
};

type MonsterItem = {
  slug: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  size: number;
  hp: number;
  unverified: boolean;
};

const field =
  "h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm";

/** DM form: a creature (optionally from the compendium) or one of their characters. */
export function AddToken({
  characters,
  onPlace,
}: {
  characters: CharacterOption[];
  onPlace: (placement: Placement) => void;
}) {
  const t = useTranslations("tables");
  const [source, setSource] = useState<"creature" | "character">("creature");
  const [kind, setKind] = useState<"ally" | "enemy">("enemy");
  const [hidden, setHidden] = useState(true);
  const [name, setName] = useState("");
  const [size, setSize] = useState(1);
  const [hp, setHp] = useState("");
  const [monster, setMonster] = useState<MonsterItem | null>(null);

  function pickMonster(m: MonsterItem) {
    setMonster(m);
    setName(m.name.slice(0, 56));
    setSize(m.size);
    setHp(m.hp > 0 ? String(m.hp) : "");
  }

  function placeCreature(e: React.FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    const max = parsePoints(hp);
    onPlace({
      body: {
        name: clean,
        kind,
        size,
        hidden,
        hp: max ? { max, current: max, temp: 0 } : null,
        monsterSlug: monster?.slug ?? null,
      },
      preview: { name: clean, kind, size, imageUrl: monster?.imageUrl ?? "" },
    });
  }

  const hiddenBox = (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
      {t("tokenHidden")}
    </label>
  );

  return (
    <div className="space-y-2.5">
      <Segmented
        label={t("addToken")}
        value={source}
        options={[
          { value: "creature", label: t("sourceCreature") },
          { value: "character", label: t("sourceCharacter") },
        ]}
        onChange={(next) => {
          setSource(next);
          // Your own characters are usually on the players' side and in sight.
          setKind(next === "character" ? "ally" : "enemy");
          setHidden(next !== "character");
        }}
      />

      {source === "character" ? (
        <>
          <KindPicker value={kind} onChange={setKind} />
          {hiddenBox}
          {characters.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              {t("noCharacters")}{" "}
              <Link href="/characters" className="text-[var(--gold)] underline">
                {t("createCharacter")}
              </Link>
            </p>
          ) : (
            <CharacterList
              characters={characters}
              onPick={(c) =>
                onPlace({
                  body: { characterId: c.id, kind, hidden },
                  preview: {
                    name: c.name || t("unnamed"),
                    kind,
                    size: c.size,
                    imageUrl: c.photoUrl,
                  },
                })
              }
            />
          )}
        </>
      ) : (
        <form className="space-y-2.5" onSubmit={placeCreature}>
          {monster ? (
            <div className="flex items-center gap-3 rounded-lg border border-[var(--gold)] p-2">
              <Avatar
                name={monster.name}
                imageUrl={monster.imageUrl}
                color={TOKEN_COLOR[kind]}
                className="h-14 w-14 text-base"
              />
              <span className="min-w-0 flex-1 leading-tight">
                <strong className="block">{monster.name}</strong>
                <span className="text-xs text-[var(--muted)]">{monster.subtitle}</span>
              </span>
              <IconButton
                icon="close"
                label={t("clearMonster")}
                className="h-8 w-8"
                onClick={() => setMonster(null)}
              />
            </div>
          ) : (
            <MonsterSearch onPick={pickMonster} />
          )}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("tokenName")}
            aria-label={t("tokenName")}
            maxLength={56}
            required
            className={field}
          />
          <KindPicker value={kind} onChange={setKind} />
          <SizePicker value={size} onChange={setSize} />
          <label className="flex items-center gap-2 text-sm">
            <span className="flex-1">{t("hp")}</span>
            <input
              inputMode="numeric"
              pattern="\d{0,4}"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              placeholder="—"
              className={`${field} max-w-24 text-center`}
            />
          </label>
          {monster?.unverified ? (
            <p className="rounded-lg border border-amber-700 bg-amber-950 p-2 text-xs text-amber-200">
              {t("unverifiedHp")}
            </p>
          ) : null}
          <p className="text-xs text-[var(--muted)]">
            {kind === "enemy" ? t("hpSecret") : t("shownToPlayers")}
          </p>
          {hiddenBox}
          <Button type="submit" tone="on" icon="plus" className="w-full">
            {t("placeToken")}
          </Button>
        </form>
      )}
    </div>
  );
}

function MonsterSearch({ onPick }: { onPick: (monster: MonsterItem) => void }) {
  const t = useTranslations("tables");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; items: MonsterItem[] } | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ kind: "monsters", locale, q });
        const res = await fetch(`/api/compendium/search?${params}`, { signal: abort.signal });
        if (res.ok) setFound({ query: q, items: (await res.json()).items });
      } catch {
        /* a newer search replaced this one, or the network failed */
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q, locale]);

  return (
    <div className="space-y-1">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Enter here must not place a half-filled token.
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder={t("searchMonster")}
        aria-label={t("searchMonster")}
        className={field}
      />
      {q.length < 2 || !found ? (
        <p className="text-xs text-[var(--muted)]">{t("searchHint")}</p>
      ) : found.items.length === 0 ? (
        <p className="text-xs text-[var(--muted)]">{t("noResults")}</p>
      ) : (
        <ul className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1">
          {found.items.map((m) => (
            <li key={m.slug}>
              <button
                type="button"
                onClick={() => onPick(m)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md p-1.5 text-left hover:bg-[var(--surface-2)]"
              >
                <Avatar name={m.name} imageUrl={m.imageUrl} color="var(--border-strong)" />
                <span className="min-w-0 leading-tight">
                  <strong className="block truncate text-sm">{m.name}</strong>
                  <span className="block truncate text-xs text-[var(--muted)]">{m.subtitle}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
