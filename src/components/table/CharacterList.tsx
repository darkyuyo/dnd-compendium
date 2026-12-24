"use client";

import { useTranslations } from "next-intl";
import { Avatar } from "@/components/table/controls";
import type { CharacterOption } from "@/components/table/types";

/** The user's characters with their photos, to pick one. */
export function CharacterList({
  characters,
  currentId,
  disabled = false,
  onPick,
}: {
  characters: CharacterOption[];
  currentId?: string | null;
  disabled?: boolean;
  onPick: (character: CharacterOption) => void;
}) {
  const t = useTranslations("tables");
  return (
    <ul className="space-y-1.5">
      {characters.map((c) => {
        const current = c.id === currentId;
        return (
          <li key={c.id}>
            <button
              type="button"
              disabled={disabled || current}
              aria-pressed={current}
              onClick={() => onPick(c)}
              className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left ${
                current
                  ? "border-[var(--gold)]"
                  : "cursor-pointer border-[var(--border)] hover:bg-[var(--surface-2)] disabled:opacity-60"
              }`}
            >
              <Avatar
                name={c.name || t("unnamed")}
                imageUrl={c.photoUrl}
                color={current ? "var(--gold)" : "var(--border-strong)"}
                className="h-11 w-11 text-sm"
              />
              <strong className="min-w-0 truncate text-sm">{c.name || t("unnamed")}</strong>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
