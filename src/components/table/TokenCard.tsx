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
import { HpEditor, HpText } from "@/components/table/HpEditor";
import type { Hp, TokenView } from "@/lib/tableTypes";

type Patch = {
  name?: string;
  kind?: "ally" | "enemy";
  size?: number;
  hidden?: boolean;
  hp?: Partial<Hp>;
  initiative?: number;
};

type Props = {
  /** Mount with key={token.id}: the name field starts from the token. */
  token: TokenView;
  isDm: boolean;
  busy: boolean;
  onClose: () => void;
  onChange: (patch: Patch) => Promise<boolean>;
  onDelete: () => void;
  onSheet: (monsterSlug: string) => void;
  /** Missing when the table has no adventure book. */
  onBiography?: (npcId: string) => void;
};

const NO_HP: Hp = { max: 0, current: 0, temp: 0 };

/** Details of the selected token, with the controls this person may use. */
export function TokenCard({
  token,
  isDm,
  busy,
  onClose,
  onChange,
  onDelete,
  onSheet,
  onBiography,
}: Props) {
  const t = useTranslations("tables");
  const [name, setName] = useState(token.name);
  const newName = name.trim();
  const { kind } = token;

  return (
    <section
      aria-label={t("editToken")}
      className="absolute bottom-3 left-3 z-50 max-h-[calc(100%-1.5rem)] w-72 max-w-[calc(100%-5.5rem)] space-y-2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg"
    >
      <div className="flex items-center gap-3">
        <Avatar
          name={token.name}
          imageUrl={token.imageUrl}
          color={TOKEN_COLOR[kind]}
          className="h-14 w-14 text-base"
        />
        <strong className="min-w-0 flex-1 break-words leading-tight">{token.name}</strong>
        <IconButton icon="close" label={t("close")} className="h-8 w-8" onClick={onClose} />
      </div>

      {token.canEditHp ? (
        <HpEditor hp={token.hp ?? NO_HP} busy={busy} onChange={(hp) => onChange({ hp })} />
      ) : token.hp ? (
        <p className="text-sm">
          {t("hp")}: <HpText hp={token.hp} />
        </p>
      ) : null}

      {isDm && kind !== "pc" ? (
        <>
          {!token.fromSheet ? (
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
          ) : null}
          <KindPicker value={kind} onChange={(next) => void onChange({ kind: next })} />
          {!token.fromSheet ? (
            <SizePicker value={token.size} onChange={(size) => void onChange({ size })} />
          ) : null}
          {!token.fromSheet ? (
            <label className="flex items-center justify-between gap-2 text-sm">
              {t("initiativeBonus")}
              <input
                type="number"
                min={-20}
                max={30}
                defaultValue={token.initiative ?? ""}
                placeholder={t("automatic")}
                onBlur={(e) => {
                  const n = e.target.valueAsNumber;
                  if (Number.isInteger(n) && n >= -20 && n <= 30 && n !== token.initiative) {
                    void onChange({ initiative: n });
                  }
                }}
                className="h-9 w-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2"
              />
            </label>
          ) : null}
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
          <p className="text-xs text-[var(--muted)]">
            {token.hidden ? t("hiddenFromPlayers") : t("visibleToAll")}
            {". "}
            {kind === "enemy" ? t("hpSecret") : token.fromSheet ? t("fromSheet") : null}
          </p>
          {token.monsterSlug ? (
            <Button icon="book" className="w-full" onClick={() => onSheet(token.monsterSlug!)}>
              {t("seeMonster")}
            </Button>
          ) : null}
          {token.npcId && onBiography ? (
            <Button icon="players" className="w-full" onClick={() => onBiography(token.npcId!)}>
              {t("biography")}
            </Button>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export function KindPicker({
  value,
  onChange,
}: {
  value: "ally" | "enemy";
  onChange: (kind: "ally" | "enemy") => void;
}) {
  const t = useTranslations("tables");
  return (
    <Segmented
      label={t("kind")}
      value={value}
      options={[
        { value: "enemy", label: t("enemy") },
        { value: "ally", label: t("ally") },
      ]}
      onChange={onChange}
    />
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
