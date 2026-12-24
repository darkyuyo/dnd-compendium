"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Avatar,
  Button,
  IconButton,
  Segmented,
  TOKEN_COLOR,
} from "@/components/table/controls";
import type { TokenView } from "@/lib/tableTypes";

type Patch = { name?: string; kind?: "ally" | "enemy"; size?: number; hidden?: boolean };

type Props = {
  /** Mount with key={token.id}: the name field starts from the token. */
  token: TokenView;
  busy: boolean;
  onClose: () => void;
  onChange: (patch: Patch) => Promise<boolean>;
  onDelete: () => void;
};

/** Editor for the token the DM selected. Player characters are read-only. */
export function TokenCard({ token, busy, onClose, onChange, onDelete }: Props) {
  const t = useTranslations("tables");
  const [name, setName] = useState(token.name);
  const isPc = token.kind === "pc";
  const newName = name.trim();

  return (
    <section
      aria-label={t("editToken")}
      className="absolute bottom-3 left-3 z-50 w-72 max-w-[calc(100%-5.5rem)] space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg"
    >
      <div className="flex items-center gap-2">
        <Avatar name={token.name} imageUrl={token.imageUrl} color={TOKEN_COLOR[token.kind]} />
        <strong className="min-w-0 flex-1 truncate">{token.name}</strong>
        <IconButton icon="close" label={t("close")} className="h-8 w-8" onClick={onClose} />
      </div>

      {token.kind !== "pc" ? (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (newName && newName !== token.name) void onChange({ name: newName });
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label={t("tokenName")}
              maxLength={60}
              className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-sm"
            />
            {newName && newName !== token.name ? (
              <Button type="submit" tone="on" disabled={busy}>
                {t("save")}
              </Button>
            ) : null}
          </form>
          <Segmented
            label={t("kind")}
            value={token.kind}
            options={[
              { value: "enemy", label: t("enemy") },
              { value: "ally", label: t("ally") },
            ]}
            onChange={(kind) => void onChange({ kind })}
          />
          <SizePicker value={token.size} onChange={(size) => void onChange({ size })} />
          <div className="flex gap-2">
            <Button
              icon={token.hidden ? "eye" : "fog"}
              disabled={busy}
              className="flex-1"
              onClick={() => void onChange({ hidden: !token.hidden })}
            >
              {token.hidden ? t("showToken") : t("hideToken")}
            </Button>
            <Button tone="danger" icon="trash" disabled={busy} onClick={onDelete}>
              {t("deleteToken")}
            </Button>
          </div>
        </>
      ) : null}
      {!isPc ? (
        <p className="text-xs text-[var(--muted)]">
          {token.hidden ? t("hiddenFromPlayers") : t("visibleToAll")}
        </p>
      ) : null}
    </section>
  );
}

export function SizePicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (size: number) => void;
}) {
  const t = useTranslations("tables");
  return (
    <Segmented
      label={t("tokenSize")}
      value={value}
      options={([1, 2, 3, 4] as const).map((n) => ({
        value: n as number,
        label: `${n}×${n}`,
        title: t(`size${n}`),
      }))}
      onChange={onChange}
    />
  );
}
