"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { send } from "@/components/table/api";
import { PageHeader } from "@/components/ui";
import type { Account } from "@/lib/permissions";

export function AdminClient({ accounts: initial }: { accounts: Account[] }) {
  const t = useTranslations("admin");
  const [accounts, setAccounts] = useState(initial);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const wanted = query.trim().toLowerCase();
  const shown = accounts.filter((a) => `${a.name} ${a.email}`.toLowerCase().includes(wanted));

  async function toggle(account: Account) {
    const adventures = !account.adventures;
    setBusy(account.id);
    setError("");
    try {
      await send("PATCH", `/api/admin/users/${account.id}`, { adventures });
      setAccounts((all) => all.map((a) => (a.id === account.id ? { ...a, adventures } : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("search")}
        aria-label={t("search")}
        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
      />
      {error ? (
        <p role="alert" className="text-[var(--accent)]">
          {error}
        </p>
      ) : null}
      <ul className="card divide-y divide-[var(--border)]">
        {shown.map((account) => (
          <li key={account.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <div className="min-w-0 flex-1 basis-56">
              <p className="truncate font-semibold">{account.name}</p>
              <p className="truncate text-sm text-[var(--muted)]">{account.email}</p>
            </div>
            {account.admin ? (
              <span className="text-sm font-semibold text-[var(--accent)]">{t("isAdmin")}</span>
            ) : (
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={account.adventures}
                  disabled={busy !== null}
                  onChange={() => toggle(account)}
                  className="h-5 w-5 accent-[var(--accent)]"
                />
                {t("adventures")}
              </label>
            )}
          </li>
        ))}
        {shown.length === 0 ? <li className="p-4 text-[var(--muted)]">{t("empty")}</li> : null}
      </ul>
    </div>
  );
}
