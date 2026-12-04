"use client";

type Option = { value: string; label: string };

type Props = {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
};

export function FilterChips({
  label,
  options,
  value,
  onChange,
  allLabel,
}: Props) {
  const chips = [{ value: "all", label: allLabel }, ...options];

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
      <span className="shrink-0 pt-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[var(--accent)] sm:w-24">
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {chips.map((chip) => {
          const active = value === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(chip.value)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-fg)] shadow-sm"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--accent)]/50 hover:text-[var(--accent)]"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
