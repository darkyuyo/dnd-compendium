"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { send } from "@/components/table/api";
import { PageHeader } from "@/components/ui";
import type { AdventureOption } from "@/lib/adventureTypes";

const input =
  "min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2";
const button =
  "rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-fg)] disabled:opacity-60";

export function TablesClient({
  tables,
  adventures,
}: {
  tables: { id: string; name: string; isDm: boolean }[];
  /** Books this account may use; usually none. */
  adventures: AdventureOption[];
}) {
  const t = useTranslations("tables");
  const router = useRouter();
  const [name, setName] = useState("");
  const [adventure, setAdventure] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id } = await send<{ id: string }>("POST", "/api/tables", {
        name,
        adventure: adventure || null,
      });
      router.push(`/tables/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("networkError"));
      setBusy(false);
    }
  }

  function join(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/tables/join/${encodeURIComponent(code.trim().toUpperCase())}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={create} className="card flex flex-wrap gap-2 p-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("namePlaceholder")}
            aria-label={t("namePlaceholder")}
            maxLength={80}
            required
            className={input}
          />
          <button type="submit" disabled={busy} className={button}>
            {t("create")}
          </button>
          {adventures.length > 0 ? (
            <label className="w-full space-y-1 text-sm">
              <span className="text-[var(--muted)]">{t("adventureOptional")}</span>
              <select
                value={adventure}
                onChange={(e) => setAdventure(e.target.value)}
                className={`${input} block w-full`}
              >
                <option value="">{t("noAdventure")}</option>
                {adventures.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </form>
        <form onSubmit={join} className="card flex items-start gap-2 p-4">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t("codePlaceholder")}
            aria-label={t("joinTitle")}
            maxLength={20}
            required
            autoComplete="off"
            className={`${input} uppercase`}
          />
          <button type="submit" className={button}>
            {t("join")}
          </button>
        </form>
      </div>
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}

      {tables.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[var(--muted)]">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((tb) => (
            <li key={tb.id}>
              <Link
                href={`/tables/${tb.id}`}
                className="card block p-4 transition hover:border-[var(--accent)]"
              >
                <p className="eyebrow">{tb.isDm ? t("asDm") : t("asPlayer")}</p>
                <p className="font-display text-xl font-bold">{tb.name}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
