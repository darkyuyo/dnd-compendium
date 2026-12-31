import type { ComponentProps, ReactNode } from "react";

/** Small building blocks shared by the online table screens. */

const PATHS = {
  back: "M15 5l-7 7 7 7",
  move: "M5 3l6 16 2.5-6.5L20 10z",
  fog: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.6 3.5M6.5 6.6A16 16 0 0 0 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2",
  eye: "M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  grid: "M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16",
  players: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.8 3.5 2.8 3.5 5.5",
  map: "M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20",
  token: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7.5 17c.8-1.8 2.5-2.8 4.5-2.8s3.7 1 4.5 2.8",
  draw: "M4 20l1-4.5L16.5 4a2 2 0 0 1 3 0l.5.5a2 2 0 0 1 0 3L8.5 19zM14.5 6l3.5 3.5",
  pen: "M3 16c3-9 6-9 6-4s3 6 5 1 4-5 7-3",
  circle: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  cone: "M12 4l8 16H4z",
  rect: "M4 6h16v12H4z",
  erase: "M9 20h11M6 17.5l-2-2a2 2 0 0 1 0-3L12.5 4a2 2 0 0 1 3 0L20 8.5a2 2 0 0 1 0 3L11.5 20H8.5zM8.5 8l7.5 7.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  trash: "M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5",
  close: "M6 6l12 12M18 6L6 18",
  panel: "M4 5h16v14H4zM15 5v14",
  target: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5",
  swords: "M4 4l11 11M20 4L9 15M4 4h3.5M4 4v3.5M20 4h-3.5M20 4v3.5M13 17l4-4M7 13l4 4M15.5 15.5L20 20M8.5 15.5L4 20",
  dice: "M12 2.5l8.5 5v9l-8.5 5-8.5-5v-9zM12 7.5l5 8H7zM12 2.5v5M3.5 7.5L7 15.5M20.5 7.5L17 15.5M12 21.5v-6",
  ruler: "M3 16.5L16.5 3 21 7.5 7.5 21zM6.5 13l2 2M9.5 10l3 3M12.5 7l2 2",
  ping: "M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5 5a9.9 9.9 0 0 0 0 14M19 5a9.9 9.9 0 0 1 0 14",
  book: "M12 6.5C10 5 7 4.5 3 5v13.5c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5V20",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`}>
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TONE = {
  plain: "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]",
  on: "border-transparent bg-[var(--accent)] text-[var(--accent-fg)] hover:brightness-110",
  danger: "border-red-900 text-red-300 hover:bg-red-950",
} as const;

type ButtonProps = ComponentProps<"button"> & { tone?: keyof typeof TONE; icon?: IconName };

export function Button({ tone = "plain", icon, className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-50 ${TONE[tone]} ${className}`}
    >
      {icon ? <Icon name={icon} className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

/** Square icon button. The label is its accessible name and tooltip. */
export function IconButton({
  icon,
  label,
  active = false,
  className = "",
  ...rest
}: ComponentProps<"button"> & { icon: IconName; label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-lg transition-colors disabled:cursor-default disabled:opacity-50 ${
        active
          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
          : "text-[var(--foreground)] hover:bg-[var(--surface-2)]"
      } ${className}`}
    >
      <Icon name={icon} />
    </button>
  );
}

/** Row of mutually exclusive choices. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          aria-label={o.title}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-8 flex-1 cursor-pointer whitespace-nowrap rounded-md px-2 text-sm font-semibold transition-colors ${
            o.value === value
              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
              : "text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const TOKEN_COLOR = { pc: "#4d94ff", ally: "#2fbf62", enemy: "#e5483f" } as const;

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const last = words[words.length - 1];
  // "Goblin 12" → "G12", so numbered copies can be told apart.
  if (words.length > 1 && /^\d+$/.test(last)) return words[0][0].toUpperCase() + last;
  return words
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}

export function Avatar({
  name,
  imageUrl,
  color,
  className = "h-9 w-9 text-xs",
}: {
  name: string;
  imageUrl: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-[#2b211b] font-bold text-white ${className}`}
      style={{ borderColor: color }}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="h-full w-full object-cover object-top" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
