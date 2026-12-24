"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { send } from "@/components/table/api";

type Props = {
  code: string;
  tableName: string;
  characters: { id: string; name: string; photoUrl: string }[];
};

export function JoinTable({ code, tableName, characters }: Props) {
  const t = useTranslations("tables");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join(characterId: string | null) {
    setBusy(true);
    setError("");
    try {
      const { id } = await send<{ id: string }>("POST", "/api/tables/join", { code, characterId });
      router.push(`/tables/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("networkError"));
      setBusy(false);
    }
  }

  return (
    <div className="card mx-auto max-w-lg space-y-5 p-6">
      <header>
        <p className="text-sm text-[var(--muted)]">{t("invitedTo")}</p>
        <h1 className="font-display text-2xl font-bold text-[var(--accent)]">{tableName}</h1>
      </header>

      {characters.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-semibold">{t("chooseCharacter")}</h2>
          <ul className="space-y-2">
            {characters.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => join(c.id)}
                  className="flex w-full items-center gap-3 rounded-lg border border-[var(--border)] p-2 text-left hover:border-[var(--accent)] disabled:opacity-60"
                >
                  <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    {c.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.photoUrl} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span className="font-semibold">{c.name || t("unnamed")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-sm">
          {t("noCharacters")}{" "}
          <Link href="/characters" className="text-[var(--accent)] underline">
            {t("createCharacter")}
          </Link>
        </p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => join(null)}
        className="text-sm text-[var(--muted)] underline disabled:opacity-60"
      >
        {t("joinWithoutCharacter")}
      </button>
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
