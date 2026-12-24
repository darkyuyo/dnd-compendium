"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar, Button, Icon, IconButton, TOKEN_COLOR } from "@/components/table/controls";
import type { CombatView, TokenView } from "@/lib/tableTypes";

type Props = {
  combat: CombatView;
  tokens: TokenView[];
  /** Tokens whose initiative die is still spinning. */
  spinning: Set<string>;
  isDm: boolean;
  busy: boolean;
  onRoll: (who: "npcs" | { tokenId: string }) => void;
  onOrder: (tokenIds: string[]) => void;
  onAdd: (tokenId: string) => void;
  onRemove: (tokenId: string) => void;
  onShowToken: (token: TokenView) => void;
};

/** Turn order, in a corner of the board. */
export function CombatPanel({
  combat,
  tokens,
  spinning,
  isDm,
  busy,
  onRoll,
  onOrder,
  onAdd,
  onRemove,
  onShowToken,
}: Props) {
  const t = useTranslations("tables");
  /** null: open on wide screens, closed on phones. */
  const [open, setOpen] = useState<boolean | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);

  // The last die is still rolling: don't give the order away.
  const rolling = combat.status === "rolling" || spinning.size > 0;
  const rows = combat.order.flatMap(({ tokenId, total }) => {
    const token = tokens.find((x) => x.id === tokenId);
    return token ? [{ token, total: spinning.has(tokenId) ? null : total }] : [];
  });
  const ids = combat.order.map((x) => x.tokenId);
  const pendingNpcs = rows.filter(
    (x) => x.total === null && x.token.kind !== "pc" && !spinning.has(x.token.id),
  ).length;
  const outside = isDm ? tokens.filter((x) => !ids.includes(x.id)) : [];

  function place(tokenId: string, to: number) {
    const rest = ids.filter((x) => x !== tokenId);
    rest.splice(to, 0, tokenId);
    if (rest.join() !== ids.join()) onOrder(rest);
  }

  return (
    <section
      aria-label={t("turnOrder")}
      className="absolute right-3 top-3 z-40 flex max-h-[calc(100%-11rem)] w-64 max-w-[calc(100%-5.5rem)] flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg"
    >
      <button
        type="button"
        aria-expanded={open ?? undefined}
        onClick={() => setOpen(!(open ?? window.matchMedia("(min-width: 768px)").matches))}
        className="flex shrink-0 cursor-pointer items-center gap-2 px-3 py-2 text-left"
      >
        <Icon name="swords" className="h-5 w-5 text-[var(--gold)]" />
        <strong className="flex-1">
          {rolling ? t("initiative") : t("round", { n: combat.round })}
        </strong>
        <Icon name="down" className="h-4 w-4 opacity-60" />
      </button>

      <div
        className={`min-h-0 flex-col gap-2 overflow-y-auto border-t border-[var(--border)] p-2 ${
          open === null ? "hidden md:flex" : open ? "flex" : "hidden"
        }`}
      >
        {isDm && pendingNpcs > 0 ? (
          <Button tone="on" icon="dice" disabled={busy} onClick={() => onRoll("npcs")}>
            {t("rollNpcs", { n: pendingNpcs })}
          </Button>
        ) : null}
        <ol className="space-y-1">
          {rows.map(({ token, total }, i) => {
            const current = !rolling && token.id === combat.turn;
            return (
              <li
                key={token.id}
                data-combatant={token.id}
                aria-current={current ? "step" : undefined}
                draggable={isDm && !rolling}
                onDragStart={() => setDragged(token.id)}
                onDragEnd={() => setDragged(null)}
                onDragOver={(e) => dragged && e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragged) place(dragged, i);
                  setDragged(null);
                }}
                className={`flex items-center gap-1.5 rounded-lg border p-1 ${
                  current ? "border-[var(--gold)] bg-[var(--surface-2)]" : "border-transparent"
                } ${dragged === token.id ? "opacity-50" : ""} ${isDm && !rolling ? "cursor-grab" : ""}`}
              >
                <button
                  type="button"
                  title={t("centerOn", { name: token.name })}
                  onClick={() => onShowToken(token)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <Avatar
                    name={token.name}
                    imageUrl={token.imageUrl}
                    color={TOKEN_COLOR[token.kind]}
                    className="h-8 w-8 text-[10px]"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-sm font-semibold ${token.hidden ? "opacity-60" : ""}`}
                  >
                    {token.name}
                  </span>
                  <strong
                    className={total === null ? "text-[var(--muted)]" : "text-[var(--gold)]"}
                    title={total === null ? t("notRolled") : t("initiative")}
                  >
                    {total ?? "…"}
                  </strong>
                </button>
                {isDm ? (
                  <span className="flex shrink-0">
                    {total === null && !spinning.has(token.id) ? (
                      <IconButton
                        icon="dice"
                        label={t("rollFor", { name: token.name })}
                        disabled={busy}
                        className="h-7! w-7!"
                        onClick={() => onRoll({ tokenId: token.id })}
                      />
                    ) : null}
                    {!rolling ? (
                      <>
                        <IconButton
                          icon="up"
                          label={t("moveUp", { name: token.name })}
                          disabled={busy || i === 0}
                          className="h-7! w-6!"
                          onClick={() => place(token.id, i - 1)}
                        />
                        <IconButton
                          icon="down"
                          label={t("moveDown", { name: token.name })}
                          disabled={busy || i === rows.length - 1}
                          className="h-7! w-6!"
                          onClick={() => place(token.id, i + 1)}
                        />
                      </>
                    ) : null}
                    <IconButton
                      icon="close"
                      label={t("removeFromCombat", { name: token.name })}
                      disabled={busy}
                      className="h-7! w-6!"
                      onClick={() => onRemove(token.id)}
                    />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        {outside.length > 0 ? (
          <div className="border-t border-[var(--border)] pt-2">
            <p className="text-xs text-[var(--muted)]">{t("outsideCombat")}</p>
            <ul>
              {outside.map((token) => (
                <li key={token.id} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{token.name}</span>
                  <IconButton
                    icon="plus"
                    label={t("addToCombat", { name: token.name })}
                    disabled={busy}
                    className="h-8! w-8!"
                    onClick={() => onAdd(token.id)}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
