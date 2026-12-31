import Image from "next/image";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { RichText } from "@/components/RichText";
import { isExtraSource, SOURCE_STYLES } from "@/lib/sources";

/** Title block at the top of list pages. */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="space-y-2">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1 className="font-display text-3xl font-bold text-[var(--accent)] sm:text-4xl">
        {title}
      </h1>
      {subtitle ? (
        <p className="max-w-2xl text-[var(--muted)]">{subtitle}</p>
      ) : null}
      <div className="rule-taper mt-3 w-40" />
    </header>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] transition hover:text-[var(--accent)]"
    >
      <span aria-hidden className="transition group-hover:-translate-x-0.5">
        ←
      </span>
      {label}
    </Link>
  );
}

/** Shell for every compendium detail page: back link + parchment card. */
export function DetailPage({
  backHref,
  backLabel,
  eyebrow,
  title,
  subtitle,
  badge,
  children,
}: {
  backHref: string;
  backLabel: string;
  eyebrow?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackLink href={backHref} label={backLabel} />
      <article className="card overflow-hidden">
        <header className="relative border-b border-[var(--border)] bg-gradient-to-b from-[var(--surface-2)]/70 to-transparent px-6 pb-5 pt-6 sm:px-8">
          {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
          <h1 className="font-display text-3xl font-bold leading-tight text-[var(--accent)] sm:text-4xl">
            {title}
            {badge ? <span className="ml-3 align-middle">{badge}</span> : null}
          </h1>
          {subtitle ? (
            <p className="mt-1.5 font-serif text-lg italic text-[var(--muted)]">
              {subtitle}
            </p>
          ) : null}
          <div className="rule-taper mt-4 w-full" />
        </header>
        <div className="space-y-6 px-6 py-6 sm:px-8">{children}</div>
      </article>
    </div>
  );
}

export type StatItem = {
  label: string;
  value: ReactNode;
  wide?: boolean;
};

/** Grid of small labelled stat tiles. Items with empty values are skipped. */
export function StatGrid({ items }: { items: StatItem[] }) {
  const shown = items.filter(
    (i) => i.value !== undefined && i.value !== null && i.value !== "",
  );
  if (shown.length === 0) return null;
  return (
    <dl className="grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2">
      {shown.map((item) => (
        <div
          key={item.label}
          className={`bg-[var(--surface)] px-4 py-3 ${item.wide ? "sm:col-span-2" : ""}`}
        >
          <dt className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
            {item.label}
          </dt>
          <dd className="mt-0.5 whitespace-pre-line text-[0.95rem]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "gold" | "warning";
}) {
  const tones = {
    neutral: "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]",
    accent: "border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)]",
    gold: "border-[var(--gold)]/40 bg-[var(--gold-soft)] text-[#7a5717]",
    warning: "border-amber-300 bg-amber-50 text-amber-800",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-sans text-xs font-semibold tracking-wide whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Marks content that doesn't come from the core rulebooks. */
export function SourceBadge({ source, label }: { source: string; label?: string }) {
  if (!isExtraSource(source) || !label) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-xs font-bold tracking-wide whitespace-nowrap ${SOURCE_STYLES[source].badge}`}
    >
      <svg viewBox="0 0 16 16" aria-hidden className="h-3 w-3">
        <path d={SOURCE_ICONS[source]} fill="currentColor" />
      </svg>
      {label}
    </span>
  );
}

const SOURCE_ICONS = {
  // skull
  ravenloft:
    "M8 1.5c-3 0-5 2.2-5 5 0 2 1 3.2 1 4.5V13l1.3-1 1.2 1L8 12l1.5 1 1.2-1 1.3 1v-2c0-1.3 1-2.5 1-4.5 0-2.8-2-5-5-5Zm-2 4.2a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z",
  // ringed planet
  multiverso:
    "M8 3.5a4.5 4.5 0 0 1 4.4 3.6c1.6.3 2.6.9 2.6 1.6 0 1.2-3.1 2.3-7 2.3s-7-1-7-2.3c0-.7 1-1.3 2.6-1.6A4.5 4.5 0 0 1 8 3.5Zm-4.3 6.4A4.5 4.5 0 0 0 8 12.5a4.5 4.5 0 0 0 4.3-2.6c-1.2.3-2.7.5-4.3.5s-3.1-.2-4.3-.5Z",
  // dragonshard
  eberron: "M8 1 12.5 6 8 15 3.5 6 8 1Zm0 2.2L5.6 6.2 8 11.2l2.4-5L8 3.2Z",
  // compass star
  faerun: "M8 1l1.6 5.4L15 8l-5.4 1.6L8 15l-1.6-5.4L1 8l5.4-1.6L8 1Z",
  // open spellbook
  arcana: "M1 3c2.5-.8 4.7-.5 6.4.7v9.6C5.7 12.2 3.5 11.9 1 12.7V3Zm14 0c-2.5-.8-4.7-.5-6.4.7v9.6c1.7-1.1 3.9-1.4 6.4-.6V3Z",
  // banner with a star
  heroes: "M3 1h10v14l-5-3.5L3 15V1Zm5 2.2-.9 2.2-2.3.2 1.7 1.5L6 9.4l2-1.2 2 1.2-.5-2.3 1.7-1.5-2.3-.2L8 3.2Z",
  // war hammer
  warcraft: "M3 1.5h10v5H9.2V15H6.8V6.5H3v-5Zm1.6 1.6v1.8h6.8V3.1H4.6Z",
  // drop of blood
  astarion: "M8 1c2.6 3.4 4.5 6 4.5 8.6A4.5 4.5 0 0 1 8 14.2a4.5 4.5 0 0 1-4.5-4.6C3.5 7 5.4 4.4 8 1Z",
  // leaf
  lorwyn: "M14 2c.6 6.6-2.3 10.8-7.3 10.8-1 0-1.9-.2-2.7-.6L2.6 14 1.5 13l1.6-1.9C1.7 6.2 6.5 2.4 14 2Z",
  // butterfly
  witchlight: "M7.3 5.6C6 2.8 3.6 1.6 1.2 2c-.2 3 1 5.4 3.3 6.1-1.6.7-2.3 2.4-1.7 4.5 2 .6 3.7-.4 4.5-2.4V14h1.4v-3.8c.8 2 2.5 3 4.5 2.4.6-2.1-.1-3.8-1.7-4.5 2.3-.7 3.5-3.1 3.3-6.1-2.4-.4-4.8.8-6.1 3.6H7.3Z",
} as const;

/** Banner on detail pages for supplement content (Ravenloft, Multiverso…). */
export function SourceNotice({ source, text }: { source: string; text: string }) {
  if (!isExtraSource(source) || !text) return null;
  return <p className={`rounded-lg border px-4 py-2.5 text-sm ${SOURCE_STYLES[source].notice}`}>{text}</p>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-title">{children}</h2>;
}

/** Level-ordered feature list used by classes, subclasses and species. */
export function FeatureList({
  features,
  levelLabel,
}: {
  features: { level?: number; name: string; description: string }[];
  levelLabel?: string;
}) {
  return (
    <ol className="space-y-5">
      {features.map((f, i) => (
        <li key={i} className="relative pl-5">
          <span
            aria-hidden
            className="absolute left-0 top-2 h-2 w-2 rotate-45 bg-[var(--gold)]"
          />
          <h3 className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-display text-lg font-bold text-[var(--foreground)]">
            {f.level !== undefined && levelLabel ? (
              <Badge tone="accent">
                {levelLabel} {f.level}
              </Badge>
            ) : null}
            <span>{f.name}</span>
          </h3>
          <RichText text={f.description} compact className="mt-1.5" />
        </li>
      ))}
    </ol>
  );
}

/** Book artwork at the top of a detail page. */
export function ContentFigure({
  image,
  alt,
}: {
  image: { src: string; width: number; height: number } | undefined;
  alt: string;
}) {
  if (!image) return null;
  return (
    <figure className="overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-[var(--shadow-card)]">
      <Image
        src={image.src}
        alt={alt}
        width={image.width}
        height={image.height}
        preload
        sizes="(min-width: 768px) 768px, 100vw"
        className="mx-auto h-auto max-h-[28rem] w-auto max-w-full object-contain"
      />
    </figure>
  );
}
