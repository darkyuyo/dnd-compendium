"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconButton } from "@/components/table/controls";
import { Die } from "@/components/table/Die";
import { useDiceColor } from "@/hooks/useDiceColor";
import { DICE_COLORS, DIE_SIDES, MAX_DICE, type DiceColor, type DieSides } from "@/lib/tableDice";

export function DiceColors({
  value,
  onChange,
}: {
  value: DiceColor;
  onChange: (color: DiceColor) => void;
}) {
  const t = useTranslations("tables");
  return (
    <div className="grid grid-cols-6 gap-1.5" role="group" aria-label={t("diceColor")}>
      {DICE_COLORS.map((color, i) => (
        <button
          key={color}
          type="button"
          aria-label={`${t("diceColor")} ${i + 1}`}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
          className={`h-8 w-8 cursor-pointer rounded-full border-2 ${
            value === color ? "border-[var(--gold)] ring-2 ring-[var(--gold)]" : "border-black/40"
          }`}
          style={{ background: color }}
        />
      ))}
    </div>
  );
}

type Props = {
  isDm: boolean;
  onRoll: (roll: { sides: DieSides; count: number; color: DiceColor; secret: boolean }) => void;
};

/** My dice: tap one to roll it. */
export function DiceBar({ isDm, onRoll }: Props) {
  const t = useTranslations("tables");
  const [color, setColor] = useDiceColor();
  const [count, setCount] = useState(1);
  const [secret, setSecret] = useState(false);
  const [choosing, setChoosing] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <div className="flex" role="group" aria-label={t("dice")}>
        {DIE_SIDES.map((sides) => (
          <button
            key={sides}
            type="button"
            title={t("rollDie", { die: `${count > 1 ? count : ""}d${sides}` })}
            aria-label={t("rollDie", { die: `d${sides}` })}
            onClick={() => onRoll({ sides, count, color, secret })}
            className="flex w-10 cursor-pointer flex-col items-center rounded-lg pb-0.5 text-[11px] font-semibold leading-none text-[var(--muted)] transition-transform hover:bg-[var(--surface-2)] active:scale-90"
          >
            <Die sides={sides} color={color} value={sides} still size={36} />d{sides}
          </button>
        ))}
      </div>
      <div className="flex items-center" role="group" aria-label={t("diceCount")}>
        <IconButton
          icon="minus"
          label={t("fewerDice")}
          disabled={count <= 1}
          className="h-9! w-8!"
          onClick={() => setCount(count - 1)}
        />
        <span className="w-7 text-center text-sm font-bold">×{count}</span>
        <IconButton
          icon="plus"
          label={t("moreDice")}
          disabled={count >= MAX_DICE}
          className="h-9! w-8!"
          onClick={() => setCount(count + 1)}
        />
      </div>
      <div className="relative">
        <button
          type="button"
          aria-label={t("diceColor")}
          title={t("diceColor")}
          aria-expanded={choosing}
          onClick={() => setChoosing(!choosing)}
          className="block h-8 w-8 cursor-pointer rounded-full border-2 border-[var(--border-strong)]"
          style={{ background: color }}
        />
        {choosing ? (
          <div className="fixed bottom-32 left-1/2 z-[70] w-max -translate-x-1/2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg sm:absolute sm:bottom-full sm:mb-3">
            <DiceColors
              value={color}
              onChange={(next) => {
                setColor(next);
                setChoosing(false);
              }}
            />
          </div>
        ) : null}
      </div>
      {isDm ? (
        <IconButton
          icon={secret ? "fog" : "eye"}
          label={secret ? t("secretOn") : t("secretOff")}
          aria-pressed={secret}
          active={secret}
          onClick={() => setSecret(!secret)}
        />
      ) : null}
    </div>
  );
}
