"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { send } from "@/components/table/api";
import type { Placement } from "@/components/table/AddToken";
import { Avatar, Button, Icon, IconButton, Segmented, TOKEN_COLOR } from "@/components/table/controls";
import { GuideContent } from "@/components/GuideContent";
import type {
  Adventure,
  AdventureChapter,
  AdventureCreature,
  AdventurePlace,
  MonsterOptions,
} from "@/lib/adventureTypes";

type Screen =
  | { kind: "home" }
  | { kind: "place"; chapter: string; place: string }
  | { kind: "npc"; id: string }
  | { kind: "map"; id: string };
type Section = "chapters" | "npcs" | "maps";

/** Someone to show, asked for from outside. A new object each time. */
export type NpcRequest = { npcId: string };

type Props = {
  tableId: string;
  busy: boolean;
  /** Whether there is a map to put tokens on. */
  hasScene: boolean;
  request: NpcRequest | null;
  run: (action: () => Promise<unknown>) => Promise<boolean>;
  onPlace: (token: Placement) => void;
  /** Dragging started, or ended with null. */
  onDrag: (token: Placement | null) => void;
  onSheet: (monsterSlug: string) => void;
  onOpenScene: (sceneId: string) => void;
};

const heading = "text-xs font-bold uppercase tracking-wider text-[var(--muted)]";
const item =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg p-1.5 text-left hover:bg-[var(--surface-2)]";

/** Lower case, without accents: "aquende" finds "Aquendé". */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

async function load<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data as T;
}

/** DM only: the table's adventure book, with its people and maps ready to use. */
export function AdventureTab(props: Props) {
  const { tableId, request } = props;
  const t = useTranslations("tables");
  const locale = useLocale();
  const url = `/api/tables/${tableId}/adventure`;
  const [book, setBook] = useState<{ adventure: Adventure; monsters: MonsterOptions } | null>(null);
  const [chapters, setChapters] = useState<
    Record<string, { chapter: AdventureChapter; monsters: MonsterOptions }>
  >({});
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [section, setSection] = useState<Section>("chapters");
  const [query, setQuery] = useState("");
  /** Screens opened so far; the last one is showing. */
  const [trail, setTrail] = useState<Screen[]>([{ kind: "home" }]);

  const [answered, setAnswered] = useState(request);
  if (request !== answered) {
    setAnswered(request);
    if (request) setTrail((list) => [...list, { kind: "npc", id: request.npcId }]);
  }

  const screen = trail[trail.length - 1];
  const open = (next: Screen) => setTrail((list) => [...list, next]);
  const chapterId = screen.kind === "place" ? screen.chapter : null;
  const missing = chapterId !== null && !chapters[chapterId] ? chapterId : null;

  useEffect(() => {
    let stale = false;
    load<{ adventure: Adventure; monsters: MonsterOptions }>(`${url}?locale=${locale}`)
      .then((data) => !stale && setBook(data))
      .catch((err) => !stale && setError(err.message));
    return () => {
      stale = true;
    };
  }, [url, locale, attempt]);

  useEffect(() => {
    if (!missing) return;
    let stale = false;
    const params = new URLSearchParams({ locale, chapter: missing });
    load<{ chapter: AdventureChapter; monsters: MonsterOptions }>(`${url}?${params}`)
      .then((data) => !stale && setChapters((all) => ({ ...all, [missing]: data })))
      .catch((err) => !stale && setError(err.message));
    return () => {
      stale = true;
    };
  }, [url, locale, missing, attempt]);

  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm">
          {error}
        </p>
        <Button
          onClick={() => {
            setError("");
            setAttempt((n) => n + 1);
          }}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (!book) return <p className="text-sm text-[var(--muted)]">{t("loading")}</p>;

  const { adventure } = book;
  const loaded = chapterId ? chapters[chapterId] : null;
  const back =
    trail.length > 1 ? (
      <Button icon="back" onClick={() => setTrail((list) => list.slice(0, -1))} className="self-start">
        {t("goBack")}
      </Button>
    ) : null;

  const row = (creature: AdventureCreature, monsters: MonsterOptions, key: string) => (
    <CreatureRow
      key={key}
      {...props}
      creature={creature}
      adventure={adventure}
      monsters={{ ...book.monsters, ...monsters }}
      onNpc={(id) => open({ kind: "npc", id })}
    />
  );

  if (screen.kind === "place") {
    const place = loaded?.chapter.places.find((p) => p.id === screen.place);
    const list = loaded?.chapter.places ?? [];
    const at = place ? list.indexOf(place) : -1;
    /** Neighbours replace the screen, so "back" still leads to the list. */
    const step = (to: AdventurePlace | undefined, label: string, icon: "up" | "down") =>
      to ? (
        <Button
          icon={icon}
          title={to.title}
          className="min-w-0 flex-1"
          onClick={() =>
            setTrail((all) => [...all.slice(0, -1), { ...screen, place: to.id }])
          }
        >
          {label}
        </Button>
      ) : null;
    return (
      <>
        {back}
        {!loaded ? (
          <p className="text-sm text-[var(--muted)]">{t("loading")}</p>
        ) : place ? (
          <Place
            key={place.id}
            place={place}
            chapter={loaded.chapter.title}
            map={adventure.maps.find((m) => m.id === place.map)}
            onMap={(id) => open({ kind: "map", id })}
            creatures={place.creatures.map((c, i) => row(c, loaded.monsters, String(i)))}
            nav={
              <div className="flex gap-2">
                {step(list[at - 1], t("previous"), "up")}
                {step(list[at + 1], t("next"), "down")}
              </div>
            }
          />
        ) : null}
      </>
    );
  }

  if (screen.kind === "npc") {
    const npc = adventure.npcs.find((n) => n.id === screen.id);
    return (
      <>
        {back}
        {npc ? (
          <article key={npc.id} className="space-y-4">
            <header>
              <h2 className="font-display text-2xl font-bold text-[var(--gold)]">{npc.name}</h2>
              <p className="text-sm text-[var(--muted)]">
                {npc.role} · {t("page", { n: npc.page })}
              </p>
            </header>
            {npc.portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${url}/image?npc=${npc.id}`}
                alt=""
                className="max-h-72 rounded-lg border border-[var(--border)]"
              />
            ) : null}
            {row({ npc: npc.id }, {}, npc.id)}
            <GuideContent markdown={npc.biography} />
            {npc.personality ? (
              <Block title={t("personality")}>
                <GuideContent markdown={npc.personality} />
              </Block>
            ) : null}
            {(
              [
                [t("wants"), npc.wants],
                [t("knows"), npc.knows],
              ] as const
            ).map(([title, lines]) =>
              lines.length > 0 ? (
                <Block key={title} title={title}>
                  <GuideContent markdown={lines.map((l) => `- ${l}`).join("\n")} />
                </Block>
              ) : null,
            )}
            {npc.changes ? (
              <Block title={t("sheetChanges")}>
                <GuideContent markdown={npc.changes} />
              </Block>
            ) : null}
            {npc.places.length > 0 ? (
              <Block title={t("appearsIn")}>
                <ul>
                  {npc.places.map((ref) => {
                    const [chapter, id] = ref.split("/");
                    const place = adventure.chapters
                      .find((c) => c.id === chapter)
                      ?.places.find((p) => p.id === id);
                    return place ? (
                      <li key={ref}>
                        <PlaceLink
                          place={place}
                          onClick={() => open({ kind: "place", chapter, place: id })}
                        />
                      </li>
                    ) : null;
                  })}
                </ul>
              </Block>
            ) : null}
          </article>
        ) : (
          <p className="text-sm text-[var(--muted)]">{t("noResults")}</p>
        )}
      </>
    );
  }

  if (screen.kind === "map") {
    const map = adventure.maps.find((m) => m.id === screen.id);
    return (
      <>
        {back}
        {map ? (
          <article className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-[var(--gold)]">{map.name}</h2>
            <a href={`${url}/image?map=${map.id}`} target="_blank" title={t("openImage")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${url}/image?map=${map.id}`}
                alt={map.name}
                width={map.width}
                height={map.height}
                className="h-auto w-full rounded-lg border border-[var(--border)]"
              />
            </a>
            <p className="text-sm text-[var(--muted)]">{t("previewOnlyDm")}</p>
            <Button
              tone="on"
              icon="map"
              disabled={props.busy}
              className="w-full"
              onClick={() => {
                let id = "";
                void props
                  .run(async () => {
                    ({ id } = await send<{ id: string }>("POST", `/api/tables/${tableId}/scenes`, {
                      adventureMapId: map.id,
                    }));
                  })
                  .then((done) => done && props.onOpenScene(id));
              }}
            >
              {props.busy ? t("addingMap") : t("prepareMap")}
            </Button>
            <p className="text-sm text-[var(--muted)]">{t("prepareHint")}</p>
            {map.note ? <GuideContent markdown={map.note} /> : null}
          </article>
        ) : null}
      </>
    );
  }

  const q = fold(query.trim());
  const matches = (...texts: string[]) => texts.some((x) => fold(x).includes(q));
  const npcs = adventure.npcs.filter((n) => matches(n.name, n.role));
  const maps = adventure.maps.filter((m) => matches(m.name));
  const found = adventure.chapters.map((c) => ({
    ...c,
    places: q ? c.places.filter((p) => matches(p.title, p.code)) : c.places,
  }));
  const npcList = (
    <ul className="space-y-1">
      {npcs.map((n) => (
        <li key={n.id}>{row({ npc: n.id }, {}, n.id)}</li>
      ))}
    </ul>
  );
  const mapList = (
    <ul className="space-y-1">
      {maps.map((m) => (
        <li key={m.id}>
          <button type="button" className={item} onClick={() => open({ kind: "map", id: m.id })}>
            <Icon name="map" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{m.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <h2 className="font-display text-xl font-bold text-[var(--gold)]">{adventure.name}</h2>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("searchAdventure")}
        aria-label={t("searchAdventure")}
        className="h-10 w-full shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
      />
      {q ? (
        <>
          {found
            .filter((c) => c.places.length > 0)
            .map((c) => (
              <Block key={c.id} title={c.title}>
                {c.places.map((p) => (
                  <PlaceLink
                    key={p.id}
                    place={p}
                    onClick={() => open({ kind: "place", chapter: c.id, place: p.id })}
                  />
                ))}
              </Block>
            ))}
          {npcs.length > 0 ? <Block title={t("people")}>{npcList}</Block> : null}
          {maps.length > 0 ? <Block title={t("maps")}>{mapList}</Block> : null}
          {npcs.length + maps.length + found.flatMap((c) => c.places).length === 0 ? (
            <p className="text-sm text-[var(--muted)]">{t("noResults")}</p>
          ) : null}
        </>
      ) : (
        <>
          <Segmented
            label={t("adventure")}
            value={section}
            options={[
              { value: "chapters", label: t("chapters") },
              { value: "npcs", label: t("people") },
              { value: "maps", label: t("maps") },
            ]}
            onChange={setSection}
          />
          {section === "chapters"
            ? found.map((c) => (
                <details
                  key={c.id}
                  className="shrink-0 rounded-lg border border-[var(--border)] open:pb-2"
                >
                  <summary className="cursor-pointer p-3 hover:bg-[var(--surface-2)]">
                    <strong>{c.title}</strong>
                    {c.summary ? (
                      <span className="block text-sm text-[var(--muted)]">{c.summary}</span>
                    ) : null}
                  </summary>
                  <div className="px-2">
                    {c.places.map((p, i) => (
                      <div key={p.id}>
                        {p.group && p.group !== c.places[i - 1]?.group ? (
                          <h3 className={`${heading} px-1.5 pb-1 pt-3`}>{p.group}</h3>
                        ) : null}
                        <PlaceLink
                          place={p}
                          onClick={() => open({ kind: "place", chapter: c.id, place: p.id })}
                        />
                      </div>
                    ))}
                  </div>
                </details>
              ))
            : null}
          {section === "npcs" ? npcList : null}
          {section === "maps" ? mapList : null}
        </>
      )}
    </>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className={heading}>{title}</h3>
      {children}
    </section>
  );
}

function PlaceLink({
  place,
  onClick,
}: {
  place: { code: string; title: string };
  onClick: () => void;
}) {
  return (
    <button type="button" className={item} onClick={onClick}>
      {place.code ? (
        <span className="min-w-9 rounded bg-[var(--surface-2)] px-1.5 text-center text-xs font-bold text-[var(--gold)]">
          {place.code}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 text-sm">{place.title}</span>
    </button>
  );
}

function Place({
  place,
  chapter,
  map,
  onMap,
  creatures,
  nav,
}: {
  place: AdventurePlace;
  chapter: string;
  map: { id: string; name: string } | undefined;
  onMap: (id: string) => void;
  creatures: ReactNode[];
  nav: ReactNode;
}) {
  const t = useTranslations("tables");
  return (
    <article className="space-y-4">
      <header>
        <p className="text-sm text-[var(--muted)]">
          {chapter} · {t("page", { n: place.page })}
        </p>
        <h2 className="font-display text-2xl font-bold text-[var(--gold)]">
          {place.code ? `${place.code}. ` : ""}
          {place.title}
        </h2>
      </header>
      {map ? (
        <Button icon="map" onClick={() => onMap(map.id)}>
          {map.name}
        </Button>
      ) : null}
      {place.readAloud ? (
        <section className="rounded-lg border-l-4 border-[var(--gold)] bg-[var(--surface-2)] p-3">
          <h3 className={heading}>{t("readAloud")}</h3>
          <GuideContent markdown={place.readAloud} />
        </section>
      ) : null}
      {creatures.length > 0 ? (
        <Block title={t("creaturesHere")}>
          <div className="space-y-1">{creatures}</div>
        </Block>
      ) : null}
      <GuideContent markdown={place.notes} />
      {place.tables.map((table) => (
        <Block key={table.title} title={[table.title, table.dice].filter(Boolean).join(" · ")}>
          <table className="w-full text-sm">
            <tbody>
              {table.rows.map(([result, text]) => (
                <tr key={result} className="border-t border-[var(--border)] align-top">
                  <th scope="row" className="w-14 py-1.5 pr-2 text-left text-[var(--gold)]">
                    {result}
                  </th>
                  <td className="py-1.5">{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Block>
      ))}
      {nav}
    </article>
  );
}

/** A creature of the book: drag it onto the map, or press the button and then the map. */
function CreatureRow({
  tableId,
  hasScene,
  creature,
  adventure,
  monsters,
  onNpc,
  onPlace,
  onDrag,
  onSheet,
}: Props & {
  creature: AdventureCreature;
  adventure: Adventure;
  monsters: MonsterOptions;
  onNpc: (id: string) => void;
}) {
  const t = useTranslations("tables");
  const npc = "npc" in creature ? adventure.npcs.find((n) => n.id === creature.npc) : undefined;
  const slug = npc?.monster ?? ("monster" in creature ? creature.monster : "");
  const monster = monsters[slug];
  if (!monster || ("npc" in creature && !npc)) return null;

  const kind = npc ? npc.kind : "monster" in creature ? creature.kind : "enemy";
  const name = npc?.name ?? ("name" in creature && creature.name ? creature.name : monster.name);
  const size = npc?.size ?? monster.size;
  const imageUrl = npc?.portrait
    ? `/api/tables/${tableId}/adventure/image?npc=${npc.id}`
    : monster.imageUrl;
  const count = "count" in creature && creature.count !== "1" ? `${creature.count} × ` : "";
  // Hidden at first: the DM decides when players see it.
  const placement: Placement = {
    body: npc
      ? { npcId: npc.id, kind, hidden: true }
      : {
          name: name.slice(0, 56),
          kind,
          size,
          hidden: true,
          hp: monster.hp ? { max: monster.hp, current: monster.hp, temp: 0 } : null,
          monsterSlug: slug,
        },
    preview: { name, kind, size, imageUrl },
  };

  return (
    <div
      draggable={hasScene}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "copy";
        // Firefox only drags when there is data.
        e.dataTransfer.setData("text/plain", name);
        onDrag(placement);
      }}
      onDragEnd={() => onDrag(null)}
      className={`flex items-center gap-2 rounded-lg border border-[var(--border)] p-1.5 ${
        hasScene ? "cursor-grab" : ""
      }`}
    >
      <button
        type="button"
        title={npc ? t("biography") : t("seeMonster")}
        onClick={() => (npc ? onNpc(npc.id) : onSheet(slug))}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
      >
        <Avatar name={name} imageUrl={imageUrl} color={TOKEN_COLOR[kind]} />
        <span className="min-w-0 leading-tight">
          <strong className="block truncate text-sm">
            {count}
            {name}
          </strong>
          <span className="block truncate text-xs text-[var(--muted)]">
            {npc ? npc.role : monster.subtitle}
          </span>
        </span>
      </button>
      {npc ? (
        <IconButton
          icon="book"
          label={`${t("seeMonster")}: ${name}`}
          className="h-9 w-9"
          onClick={() => onSheet(slug)}
        />
      ) : null}
      <IconButton
        icon="plus"
        label={hasScene ? `${t("placeToken")}: ${name}` : t("chooseMap")}
        disabled={!hasScene}
        className="h-9 w-9"
        onClick={() => onPlace(placement)}
      />
    </div>
  );
}
