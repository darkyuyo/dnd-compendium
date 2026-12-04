"use client";

import { useTranslations } from "next-intl";
import type { AutosaveStatus } from "@/hooks/useAutosave";

/** Small "Guardando… / Guardado" indicator for autosaving editors. */
export function SaveStatus({
  status,
  onRetry,
}: {
  status: AutosaveStatus;
  onRetry: () => void;
}) {
  const t = useTranslations("autosave");

  if (status === "error") {
    return (
      <span className="flex items-center gap-2 text-sm font-semibold text-red-700" role="status">
        <span aria-hidden className="h-2 w-2 rounded-full bg-red-600" />
        {t("error")}
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-300 px-2 py-0.5 text-xs hover:bg-red-50"
        >
          {t("retry")}
        </button>
      </span>
    );
  }

  const label =
    status === "saving" ? t("saving") : status === "pending" ? t("pending") : t("saved");
  const dot =
    status === "saved" || status === "idle"
      ? "bg-emerald-600"
      : "animate-pulse bg-[var(--gold)]";

  return (
    <span
      className="flex items-center gap-2 text-sm text-[var(--muted)]"
      role="status"
      aria-live="polite"
    >
      <span aria-hidden className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
