"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/table/controls";
import { applyDamage, applyHealing } from "@/lib/tableHp";
import type { Hp } from "@/lib/tableTypes";

const field =
  "h-9 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-center text-sm";

/** Whole number from 0 to 9999, or null. */
export function parsePoints(text: string): number | null {
  return /^\d{1,4}$/.test(text.trim()) ? Number(text) : null;
}

type Props = {
  hp: Hp;
  busy: boolean;
  onChange: (patch: Partial<Hp>) => Promise<unknown>;
};

/** Hit points: three editable numbers, and quick damage or healing. */
export function HpEditor({ hp, busy, onChange }: Props) {
  const t = useTranslations("tables");
  const [amount, setAmount] = useState("");
  const points = parsePoints(amount);

  function apply(next: Hp) {
    setAmount("");
    void onChange({ current: next.current, temp: next.temp });
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <PointsField
          label={t("hpCurrent")}
          value={hp.current}
          onCommit={(current) => onChange({ current })}
        />
        <PointsField label={t("hpMax")} value={hp.max} onCommit={(max) => onChange({ max })} />
        <PointsField label={t("hpTemp")} value={hp.temp} onCommit={(temp) => onChange({ temp })} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <input
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={t("amount")}
          aria-label={t("amount")}
          className={field}
        />
        <Button
          tone="danger"
          className="px-1"
          disabled={busy || !points}
          onClick={() => points && apply(applyDamage(hp, points))}
        >
          {t("damage")}
        </Button>
        <Button
          className="px-1"
          disabled={busy || !points}
          onClick={() => points && apply(applyHealing(hp, points))}
        >
          {t("heal")}
        </Button>
      </div>
    </div>
  );
}

/** Saves on Enter or when leaving the field; Escape or bad input restores it. */
function PointsField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  async function commit() {
    if (draft === null) return;
    const next = parsePoints(draft);
    // Keep showing the typed number until the saved one arrives.
    if (next !== null && next !== value) await onCommit(next);
    setDraft(null);
  }

  return (
    <label className="block text-center text-xs text-[var(--muted)]">
      {label}
      <input
        inputMode="numeric"
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setDraft(null);
        }}
        className={`${field} mt-1 font-semibold text-[var(--foreground)]`}
      />
    </label>
  );
}

/** "12 / 20 +5" */
export function HpText({ hp }: { hp: Hp }) {
  return (
    <span className="tabular-nums">
      {hp.current} / {hp.max}
      {hp.temp > 0 ? <span className="text-[#7dbbff]"> +{hp.temp}</span> : null}
    </span>
  );
}
