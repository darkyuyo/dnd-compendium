"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

type Card = {
  id: string;
  name: string;
  imageUrl: string;
  updatedAt: string;
};

export function MapsClient({
  userName,
  initial,
}: {
  userName: string;
  initial: Card[];
}) {
  const t = useTranslations("maps");
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [creating, setCreating] = useState(false);

  async function create() {
    setCreating(true);
    const res = await fetch("/api/maps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: t("newMap") }),
    });
    setCreating(false);
    if (!res.ok) return;
    const data = await res.json();
    router.push(`/maps/${data.map.id}`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--muted)]">Hola, {userName}</p>
          <h1 className="font-display text-3xl font-bold text-[var(--accent)]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{t("subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={create}
          disabled={creating}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-fg)] disabled:opacity-60"
        >
          {creating ? t("creating") : t("create")}
        </button>
      </header>

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[var(--muted)]">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m) => (
            <li key={m.id}>
              <Link
                href={`/maps/${m.id}`}
                className="block overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm transition hover:border-[var(--accent)]"
              >
                <div className="aspect-[4/3] bg-[var(--surface-2)]">
                  {m.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.imageUrl}
                      alt={m.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
                      {t("noImage")}
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {new Date(m.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
