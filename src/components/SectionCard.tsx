import { Link } from "@/i18n/navigation";

export type SectionIcon =
  | "user"
  | "map"
  | "spark"
  | "claw"
  | "shield"
  | "crest"
  | "leaf"
  | "scroll"
  | "star"
  | "sword"
  | "armor"
  | "pack"
  | "book"
  | "quill";

const PATHS: Record<SectionIcon, string> = {
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  spark: "M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M18 6l-2.5 2.5m-7 7L6 18M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  claw: "M5 20c2-6 1-11-1-15m6 15c1-6 1-11 0-16m5 16c0-6 1-10 4-14M3 20h18",
  shield: "M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z",
  crest: "M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Zm0 5 1.5 3 3.2.4-2.4 2.2.6 3.2L12 15.3l-2.9 1.5.6-3.2-2.4-2.2 3.2-.4L12 8Z",
  leaf: "M5 19C5 10 10 5 20 4c-1 10-6 15-15 15Zm0 0 8-8",
  scroll: "M7 4h11a2 2 0 0 1 0 4h-2v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h2V6a2 2 0 0 0-2-2m3 6h5m-5 4h5",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z",
  sword: "M14 4h6v6L9 21l-3-3L17 7m-9 6-3 3m0-3 6 6",
  armor: "M8 3h8l4 4-2 3v10H6V10L4 7l4-4Zm0 0 4 4 4-4M12 7v13",
  pack: "M8 7V5a4 4 0 0 1 8 0v2m-10 0h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm3 6h6",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm0 16a2 2 0 0 1 2-2h13v2H6",
  quill: "M20 4C12 5 7 10 5 19m15-15c0 6-4 10-10 11m-5 4 3-3",
};

export function Icon({ name, className = "h-6 w-6" }: { name: SectionIcon; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

type Props = {
  href: string;
  title: string;
  description: string;
  icon: SectionIcon;
  meta?: string;
};

export function SectionCard({ href, title, description, icon, meta }: Props) {
  return (
    <Link
      href={href}
      className="group relative flex h-full gap-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:shadow-[var(--shadow-lift)]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--gold)]/40 bg-[var(--gold-soft)] text-[var(--accent)] transition group-hover:bg-[var(--accent)] group-hover:text-[var(--gold-soft)]">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="font-display text-lg font-bold text-[var(--foreground)] group-hover:text-[var(--accent)]">
            {title}
          </span>
          {meta ? (
            <span className="shrink-0 text-xs font-semibold text-[var(--muted)]">
              {meta}
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-sm leading-snug text-[var(--muted)]">
          {description}
        </span>
      </span>
    </Link>
  );
}
