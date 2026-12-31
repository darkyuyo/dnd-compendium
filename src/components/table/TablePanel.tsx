"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { send } from "@/components/table/api";
import {
  Avatar,
  Button,
  Icon,
  IconButton,
  TOKEN_COLOR,
  type IconName,
} from "@/components/table/controls";
import { AdventureTab, type NpcRequest } from "@/components/table/adventure/AdventureTab";
import { AddToken, type Placement } from "@/components/table/AddToken";
import { CharacterList } from "@/components/table/CharacterList";
import { RollLog } from "@/components/table/RollLog";
import { HpText } from "@/components/table/HpEditor";
import type { CharacterOption } from "@/components/table/types";
import type { AdventureOption } from "@/lib/adventureTypes";
import { DM_KEY } from "@/lib/tableLive";
import type { RollView } from "@/lib/tableDice";
import type { TableView, TokenView } from "@/lib/tableTypes";

export type { Placement };
export type PanelTab = "adventure" | "players" | "maps" | "tokens" | "rolls";

type Option = { id: string; name: string };
type Props = {
  className: string;
  view: TableView;
  /** Live keys of who has the table open. Null when we can't know. */
  online: ReadonlySet<string> | null;
  tokens: TokenView[];
  /** Rolls whose dice have stopped. */
  rolls: RollView[];
  maps: Option[];
  /** Books this DM may attach to the table. */
  adventures: AdventureOption[];
  npcRequest: NpcRequest | null;
  characters: CharacterOption[];
  busy: boolean;
  run: (action: () => Promise<unknown>) => Promise<boolean>;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onLeave: () => void;
  onShowToken: (token: TokenView) => void;
  onPlace: (token: Placement) => void;
  onDrag: (token: Placement | null) => void;
  onSheet: (monsterSlug: string) => void;
  /** Look at a map without showing it to the players; null for the one they see. */
  onOpenScene: (sceneId: string | null) => void;
};

const field = "h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm";
const heading = "text-xs font-bold uppercase tracking-wider text-[var(--muted)]";
const row = "flex items-center gap-2 rounded-lg p-1.5 hover:bg-[var(--surface-2)]";

/** Side panel; on phones, a sheet over the lower part of the map. */
export function TablePanel(props: Props) {
  const { className, view, tab, onTab } = props;
  const t = useTranslations("tables");
  const isDm = view.role === "dm";
  const reading = tab === "adventure" && view.adventure !== null;
  // Kept once opened, so the DM comes back to the page they were reading.
  const [opened, setOpened] = useState(reading);
  if (reading && !opened) setOpened(true);
  const tabs: { id: PanelTab; icon: IconName; label: string }[] = [
    ...(view.adventure ? ([{ id: "adventure", icon: "book", label: t("adventure") }] as const) : []),
    { id: "players", icon: "players", label: t("players") },
    ...(isDm
      ? ([
          { id: "maps", icon: "map", label: t("maps") },
          { id: "tokens", icon: "token", label: t("tokensTab") },
        ] as const)
      : []),
    { id: "rolls", icon: "dice", label: t("rolls") },
  ];

  return (
    <aside
      className={`${className} flex-col border-[var(--border)] bg-[var(--surface)] max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-[60] max-md:h-[60%] max-md:rounded-t-2xl max-md:border-t md:border-l ${
        reading ? "md:w-[30rem] md:max-w-[45vw]" : "md:w-80"
      }`}
    >
      <div role="tablist" className="flex border-b border-[var(--border)]">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => onTab(x.id)}
            className={`flex flex-1 cursor-pointer flex-col items-center gap-0.5 border-b-2 py-2 text-xs font-semibold ${
              tab === x.id
                ? "border-[var(--gold)] text-[var(--gold)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            <Icon name={x.icon} />
            {x.label}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        {opened && view.adventure ? (
          <div className={reading ? "contents" : "hidden"}>
            <AdventureTab
              key={view.adventure}
              tableId={view.id}
              busy={props.busy}
              hasScene={view.scene !== null}
              request={props.npcRequest}
              run={props.run}
              onPlace={props.onPlace}
              onDrag={props.onDrag}
              onSheet={props.onSheet}
              onOpenScene={props.onOpenScene}
            />
          </div>
        ) : null}
        {tab === "players" ? <Players {...props} /> : null}
        {isDm && tab === "maps" ? <Maps {...props} /> : null}
        {isDm && tab === "tokens" ? <Tokens {...props} /> : null}
        {tab === "rolls" ? <RollLog rolls={props.rolls} /> : null}
      </div>
    </aside>
  );
}

/** Green while the person has the table open. Nothing when we can't know. */
function OnlineDot({ online }: { online: boolean | undefined }) {
  const t = useTranslations("tables");
  if (online === undefined) return null;
  const label = online ? t("online") : t("offline");
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
        online ? "bg-green-500" : "border-2 border-[var(--muted)]"
      }`}
    />
  );
}

function Players({ view, online, characters, adventures, busy, run, onLeave }: Props) {
  const t = useTranslations("tables");
  const isDm = view.role === "dm";
  const api = `/api/tables/${view.id}`;
  return (
    <>
      <section className="space-y-2">
        <h2 className={heading}>{t("players")}</h2>
        {view.members.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">{t("noPlayers")}</p>
        ) : (
          <ul className="-mx-1.5">
            {view.members.map((m) => (
              <li key={m.id} className={row}>
                <Avatar
                  name={m.characterName || m.userName}
                  imageUrl={m.photoUrl}
                  color={m.isMe ? "var(--gold)" : TOKEN_COLOR.pc}
                />
                <span className="min-w-0 flex-1 leading-tight">
                  <strong className="block truncate">{m.characterName || m.userName}</strong>
                  <span className="block truncate text-xs text-[var(--muted)]">
                    {[m.characterName ? m.userName : t("watching"), m.isMe ? t("you") : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <OnlineDot online={online?.has(m.id)} />
                {isDm ? (
                  <IconButton
                    icon="close"
                    label={`${t("kick")}: ${m.userName}`}
                    disabled={busy}
                    className="h-9 w-9 text-red-300"
                    onClick={() => {
                      if (!window.confirm(t("kickConfirm", { name: m.userName }))) return;
                      void run(() => send("DELETE", `${api}/members/${m.id}`));
                    }}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <p className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
          DM: {view.dmName}
          <OnlineDot online={online?.has(DM_KEY)} />
        </p>
      </section>

      {!isDm ? (
        <section className="space-y-2">
          <h2 className={heading}>{t("changeCharacter")}</h2>
          {characters.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              {t("noCharacters")}{" "}
              <Link href="/characters" className="text-[var(--gold)] underline">
                {t("createCharacter")}
              </Link>
            </p>
          ) : (
            <CharacterList
              characters={characters}
              currentId={view.myCharacterId}
              disabled={busy}
              onPick={(c) => void run(() => send("PUT", `${api}/me`, { characterId: c.id }))}
            />
          )}
        </section>
      ) : null}

      {isDm && (adventures.length > 0 || view.adventure) ? (
        <label className="block space-y-2">
          <span className={heading}>{t("adventure")}</span>
          <select
            value={view.adventure ?? ""}
            disabled={busy}
            onChange={(e) =>
              void run(() => send("PATCH", api, { adventure: e.target.value || null }))
            }
            className={field}
          >
            <option value="">{t("noAdventure")}</option>
            {adventures.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <Button tone="danger" disabled={busy} onClick={onLeave} className="mt-auto w-full">
        {isDm ? t("closeTable") : t("leave")}
      </Button>
    </>
  );
}

function Maps({ view, maps, busy, run, onOpenScene }: Props) {
  const t = useTranslations("tables");
  const [adding, setAdding] = useState(false);
  const api = `/api/tables/${view.id}`;

  async function addMap(mapId: string) {
    setAdding(true);
    await run(() => send("POST", `${api}/scenes`, { mapId }));
    setAdding(false);
  }

  return (
    <>
      {view.scenes.length > 0 ? (
        <section className="space-y-2">
          <h2 className={heading}>{t("maps")}</h2>
          <ul className="space-y-1.5">
            {view.scenes.map((s) => {
              const open = s.id === view.scene?.id;
              const current = s.id === view.activeSceneId;
              return (
                <li
                  key={s.id}
                  className={`flex items-center gap-2 rounded-lg border p-2 ${
                    open ? "border-[var(--gold)]" : "border-[var(--border)]"
                  }`}
                >
                  <span className="min-w-0 flex-1 leading-tight">
                    <strong className="block truncate">{s.name}</strong>
                    {current ? (
                      <span className="text-xs text-[var(--gold)]">{t("showing")}</span>
                    ) : null}
                  </span>
                  {!open ? (
                    <IconButton
                      icon="eye"
                      label={`${t("openForDm")}: ${s.name}`}
                      className="h-9 w-9"
                      onClick={() => onOpenScene(current ? null : s.id)}
                    />
                  ) : null}
                  {!current ? (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        void run(() => send("PATCH", api, { activeSceneId: s.id })).then(
                          (done) => done && onOpenScene(null),
                        )
                      }
                    >
                      {t("show")}
                    </Button>
                  ) : null}
                  <IconButton
                    icon="trash"
                    label={`${t("removeMap")}: ${s.name}`}
                    disabled={busy}
                    className="h-9 w-9"
                    onClick={() => {
                      if (window.confirm(t("removeMapConfirm", { name: s.name }))) {
                        void run(() => send("DELETE", `${api}/scenes/${s.id}`));
                      }
                    }}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className={heading}>{t("addMapTitle")}</h2>
        {maps.length > 0 ? (
          <select
            value=""
            disabled={busy}
            aria-label={t("addMap")}
            onChange={(e) => void addMap(e.target.value)}
            className={field}
          >
            <option value="" disabled>
              {adding ? t("addingMap") : t("addMap")}
            </option>
            {maps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name || t("unnamed")}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            {t("noMaps")}{" "}
            <Link href="/maps" className="text-[var(--gold)] underline">
              {t("goToMaps")}
            </Link>
          </p>
        )}
      </section>
    </>
  );
}

function Tokens({ view, tokens, characters, busy, run, onShowToken, onPlace }: Props) {
  const t = useTranslations("tables");
  const api = `/api/tables/${view.id}`;

  if (!view.scene) return <p className="text-sm text-[var(--muted)]">{t("chooseMap")}</p>;
  return (
    <>
      <section className="space-y-2.5">
        <h2 className={heading}>{t("addToken")}</h2>
        <AddToken characters={characters} onPlace={onPlace} />
      </section>

      <section className="space-y-2">
        <h2 className={heading}>{t("onMap")}</h2>
        <p className="text-xs text-[var(--muted)]">{t("moveHint")}</p>
        <ul className="-mx-1.5">
          {tokens.map((tk) => (
            <li key={tk.id} className={row}>
              <button
                type="button"
                title={t("centerOn", { name: tk.name })}
                onClick={() => onShowToken(tk)}
                className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left ${
                  tk.hidden ? "opacity-60" : ""
                }`}
              >
                <Avatar name={tk.name} imageUrl={tk.imageUrl} color={TOKEN_COLOR[tk.kind]} />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-semibold">{tk.name}</span>
                  {tk.hp ? (
                    <span className="block text-xs text-[var(--muted)]">
                      <HpText hp={tk.hp} />
                    </span>
                  ) : null}
                </span>
              </button>
              {tk.kind !== "pc" ? (
                <IconButton
                  icon={tk.hidden ? "fog" : "eye"}
                  label={`${tk.hidden ? t("showToken") : t("hideToken")}: ${tk.name}`}
                  disabled={busy}
                  className="h-9 w-9"
                  onClick={() =>
                    run(() => send("PATCH", `${api}/tokens/${tk.id}`, { hidden: !tk.hidden }))
                  }
                />
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
