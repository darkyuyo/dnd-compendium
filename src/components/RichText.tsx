import type { ReactNode } from "react";

/**
 * Renders rule text stored as paragraphs joined by "\n\n".
 * - Paragraphs starting with "•" become a bulleted list.
 * - A short leading phrase ending in ". " (the book's bold-italic run-in
 *   labels, e.g. "Mejora de característica. Aumenta…") is emphasised.
 */

// Leading words that start an ordinary sentence rather than a label.
const SENTENCE_START =
  /^(Tocas|Modificas|Creas|Conoces|Desciendes|Te|Encarnas|Tienes|Lanzas|Tu|Tus|Las|Los|El|La|Lo|Un|Una|Elige|Haces|Puedes|Si|Cuando|Este|Esta|Estos|Estas|Ese|Esa|Cada|Como|Mientras|You|Your|The|A|An|If|When|This|Each|While|As)$/;

// Book labels longer than the word limit.
const LONG_LABELS =
  /^(Con un espacio de conjuro de nivel superior|Usar un espacio de conjuro de nivel superior|Using a Higher-Level Spell Slot)$/;

const RUN_IN = /^([A-ZÁÉÍÓÚÑ¿][^.:!?\n]{1,55}?)\. (?=[A-ZÁÉÍÓÚÑ¿“"(])/u;

function splitRunIn(paragraph: string): [string | null, string] {
  const m = paragraph.match(RUN_IN);
  if (!m) return [null, paragraph];
  const label = m[1];
  const words = label.split(/\s+/);
  const known = LONG_LABELS.test(label);
  if (!known && (words.length > 5 || SENTENCE_START.test(words[0]))) {
    return [null, paragraph];
  }
  return [label, paragraph.slice(m[0].length)];
}

// "Requisitos: …" lines inside option lists.
const COLON_LABEL = /^(Requisitos?|Prerequisites?):\s/;

// Short line with no closing punctuation: an option name such as an
// invocation, maneuver or table title.
function isSubheading(text: string) {
  return (
    text.length <= 48 &&
    /^[A-ZÁÉÍÓÚÑ¿“]/.test(text) &&
    !/[.:;,!?)]$/.test(text) &&
    text.split(/\s+/).length <= 6
  );
}

function Paragraph({ text }: { text: string }) {
  if (isSubheading(text)) {
    return <h4 className="subheading">{text}</h4>;
  }
  const colon = text.match(COLON_LABEL);
  if (colon) {
    return (
      <p>
        <span className="run-in">{colon[0].trim()} </span>
        {text.slice(colon[0].length)}
      </p>
    );
  }
  const [label, rest] = splitRunIn(text);
  return (
    <p>
      {label ? <span className="run-in">{label}. </span> : null}
      {rest}
    </p>
  );
}

type Props = {
  text: string | undefined | null;
  className?: string;
  compact?: boolean;
};

export function RichText({ text, className = "", compact = false }: Props) {
  if (!text) return null;
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length === 0) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`}>
        {bullets.map((b, i) => {
          const [label, rest] = splitRunIn(b);
          return (
            <li key={i}>
              {label ? <span className="run-in">{label}. </span> : null}
              {rest}
            </li>
          );
        })}
      </ul>,
    );
    bullets = [];
  };

  for (const p of paragraphs) {
    for (const line of p.split("\n")) {
      const trimmed = line.trim();
      if (/^[•·\-–]\s+/.test(trimmed)) {
        bullets.push(trimmed.replace(/^[•·\-–]\s+/, ""));
      } else if (trimmed) {
        flush();
        blocks.push(<Paragraph key={`p-${blocks.length}`} text={trimmed} />);
      }
    }
  }
  flush();

  return (
    <div className={`rich-text ${compact ? "compact" : ""} ${className}`}>
      {blocks}
    </div>
  );
}
