"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { IconButton } from "@/components/table/controls";
import { StatBlock } from "@/components/StatBlock";
import type { Monster } from "@/lib/types";

/** A stat block over the table. Mount with key={slug}. */
export function MonsterSheet({ slug, onClose }: { slug: string; onClose: () => void }) {
  const t = useTranslations("tables");
  const locale = useLocale() as Locale;
  const dialog = useRef<HTMLDialogElement>(null);
  const [monster, setMonster] = useState<Monster | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    const abort = new AbortController();
    fetch(`/api/compendium/monsters/${encodeURIComponent(slug)}`, { signal: abort.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setMonster((await res.json()).monster);
      })
      .catch(() => !abort.signal.aborted && setFailed(true));
    return () => abort.abort();
  }, [slug]);

  return (
    <dialog
      ref={dialog}
      aria-label={t("seeMonster")}
      onClose={onClose}
      // A click on the dialog itself is a click outside its content.
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="m-auto max-h-[90dvh] w-[42rem] max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-xl bg-transparent text-[var(--foreground)] backdrop:bg-black/60"
    >
      <div className="relative">
        {monster ? (
          <StatBlock monster={monster} locale={locale} />
        ) : (
          <p className="rounded-xl bg-[var(--surface)] p-8 text-center">
            {failed ? t("networkError") : t("loading")}
          </p>
        )}
        <IconButton
          icon="close"
          label={t("close")}
          className="!absolute right-2 top-3 bg-[var(--surface)]"
          onClick={() => dialog.current?.close()}
        />
      </div>
    </dialog>
  );
}
