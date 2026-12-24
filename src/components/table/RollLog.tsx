"use client";

import { useTranslations } from "next-intl";
import { Die } from "@/components/table/Die";
import { rollTotal, signed, type RollView } from "@/lib/tableDice";

/** History of rolls, latest first. */
export function RollLog({ rolls }: { rolls: RollView[] }) {
  const t = useTranslations("tables");
  if (rolls.length === 0) return <p className="text-sm text-[var(--muted)]">{t("noRolls")}</p>;
  return (
    <ul className="-mx-1.5 space-y-1" aria-label={t("rolls")}>
      {rolls.map((r) => {
        const detail = r.values.length > 1 || r.bonus !== 0;
        return (
          <li key={r.id} className="flex items-center gap-2 rounded-lg bg-[var(--surface-2)] p-2">
            <Die sides={r.sides} color={r.color} value={r.sides} still size={32} />
            <span className="min-w-0 flex-1 leading-tight">
              <strong className="block truncate text-sm">
                {r.author}
                {r.token && r.token.name !== r.author ? ` · ${r.token.name}` : ""}
              </strong>
              <span className="block break-words text-xs text-[var(--muted)]">
                {r.values.length}d{r.sides}
                {r.kind === "initiative" ? ` · ${t("initiative")}` : ""}
                {r.secret ? ` · ${t("secret")}` : ""}
                {detail
                  ? ` · ${r.values.join(" + ")}${r.bonus !== 0 ? ` ${signed(r.bonus)}` : ""}`
                  : ""}
              </span>
            </span>
            <strong className="text-xl text-[var(--gold)]">{rollTotal(r)}</strong>
          </li>
        );
      })}
    </ul>
  );
}
