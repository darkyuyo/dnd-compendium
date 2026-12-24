"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Die, SETTLE_MS } from "@/components/table/Die";
import type { Throw } from "@/hooks/useDiceStage";
import { signed } from "@/lib/tableDice";

/** How long the result stays on screen. */
const REST_MS = 3000;

type Props = {
  throws: Throw[];
  /** Leave the corner of the turn order free. */
  aside: boolean;
  onSettled: (key: string) => void;
  onGone: (key: string) => void;
};

/** Everyone's dice, rolling over the middle of the board. */
export function DiceStage({ throws, aside, onSettled, onGone }: Props) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-[55] flex flex-wrap content-center items-center justify-center gap-3 overflow-hidden p-4 ${
        aside ? "md:pr-72" : ""
      }`}
    >
      {throws.map((item) => (
        <ThrowCard key={item.key} item={item} onSettled={onSettled} onGone={onGone} />
      ))}
    </div>
  );
}

function ThrowCard({
  item,
  onSettled,
  onGone,
}: { item: Throw } & Pick<Props, "onSettled" | "onGone">) {
  const t = useTranslations("tables");
  const { key, dice, settled } = item;
  const known = dice.every((d) => d.value !== null);

  useEffect(() => {
    if (!known) return;
    const stop = setTimeout(() => onSettled(key), SETTLE_MS);
    const leave = setTimeout(() => onGone(key), SETTLE_MS + REST_MS);
    return () => {
      clearTimeout(stop);
      clearTimeout(leave);
    };
  }, [known, key, onSettled, onGone]);

  // Several creatures: each die has its own total. Otherwise there is one.
  const separate = item.kind === "initiative" && dice.length > 1;
  const sum = dice.reduce((n, d) => n + (d.value ?? 0), 0);
  const bonus = dice[0]?.bonus ?? 0;
  const size = dice.length === 1 ? 120 : dice.length <= 4 ? 84 : 60;
  const who = item.kind === "initiative" && dice.length === 1 ? dice[0].label : item.author;

  return (
    <div
      data-throw={settled ? "settled" : "rolling"}
      className="max-w-lg rounded-2xl bg-black/85 px-4 py-3 text-center text-white shadow-2xl"
    >
      <p className="text-sm font-semibold">
        {who} · {item.kind === "initiative" ? t("initiative") : `${dice.length}d${dice[0].sides}`}
        {item.secret ? ` · ${t("secret")}` : ""}
      </p>
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        {dice.map((d, i) => (
          <div key={i} className="flex flex-col items-center">
            <Die sides={d.sides} color={d.color} value={d.value} size={size} className="vtt-die" />
            {separate ? (
              <span className="max-w-20 truncate text-xs">
                {d.label}
                <strong className="block text-base text-[var(--gold)]">
                  {settled ? (d.value ?? 0) + d.bonus : "…"}
                </strong>
              </span>
            ) : null}
          </div>
        ))}
      </div>
      {!separate ? (
        <p className="text-2xl font-bold text-[var(--gold)]" role={settled ? "status" : undefined}>
          {settled ? (
            <>
              {bonus !== 0 ? (
                <span className="text-base font-semibold text-white">
                  {sum} {signed(bonus)} ={" "}
                </span>
              ) : null}
              {sum + bonus}
            </>
          ) : (
            "…"
          )}
        </p>
      ) : null}
    </div>
  );
}
