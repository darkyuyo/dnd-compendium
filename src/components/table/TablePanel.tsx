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
  Segmented,
  TOKEN_COLOR,
  type IconName,
} from "@/components/table/controls";
import { SizePicker } from "@/components/table/TokenCard";
import type { TableView, TokenView } from "@/lib/tableTypes";

export type NewToken = {
  name: string;
  kind: "ally" | "enemy";
  size: number;
  hidden: boolean;
};
export type PanelTab = "players" | "maps" | "tokens";

type Option = { id: string; name: string };
type Props = {
  className: string;
  view: TableView;
  tokens: TokenView[];
  maps: Option[];
  characters: Option[];
  busy: boolean;
  run: (action: () => Promise<unknown>) => Promise<boolean>;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onLeave: () => void;
  onShowToken: (token: TokenView) => void;
  onPlace: (token: NewToken) => void;
};

const field =
  "h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm";
const heading = "text-xs font-bold uppercase tracking-wider text-[var(--muted)]";
const row = "flex items-center gap-2 rounded-lg p-1.5 hover:bg-[var(--surface-2)]";

/** Side panel; on phones, a sheet over the lower part of the map. */
export function TablePanel(props: Props) {
  const { className, view, tab, onTab } = props;
  const t = useTranslations("tables");
  const isDm = view.role === "dm";
  const tabs: { id: PanelTab; icon: IconName; label: string }[] = [
    { id: "players", icon: "players", label: t("players") },
    { id: "maps", icon: "map", label: t("maps") },
    { id: "tokens", icon: "token", label: t("tokensTab") },
  ];

  return (
    <aside
      className={`${className} flex-col border-[var(--border)] bg-[var(--surface)] max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-[60] max-md:h-[60%] max-md:rounded-t-2xl max-md:border-t md:w-80 md:border-l`}
    >
      {isDm ? (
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
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        {!isDm || tab === "players" ? <Players {...props} /> : null}
        {isDm && tab === "maps" ? <Maps {...props} /> : null}
        {isDm && tab === "tokens" ? <Tokens {...props} /> : null}
      </div>
    </aside>
  );
}

function Players({ view, characters, busy, run, onLeave }: Props) {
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
        <p className="text-xs text-[var(--muted)]">DM: {view.dmName}</p>
      </section>

      {!isDm ? (
        <label className="block space-y-2">
          <span className={heading}>{t("changeCharacter")}</span>
          <select
            value={view.myCharacterId ?? ""}
            disabled={busy || characters.length === 0}
            onChange={(e) => {
              const characterId = e.target.value;
              void run(() => send("PUT", `${api}/me`, { characterId }));
            }}
            className={field}
          >
            <option value="" disabled>
              {characters.length ? t("chooseCharacter") : t("noCharacters")}
            </option>
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name || t("unnamed")}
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

function Maps({ view, maps, busy, run }: Props) {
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
              const current = s.id === view.scene?.id;
              return (
                <li
                  key={s.id}
                  className={`flex items-center gap-2 rounded-lg border p-2 ${
                    current ? "border-[var(--gold)]" : "border-[var(--border)]"
                  }`}
                >
                  <span className="min-w-0 flex-1 leading-tight">
                    <strong className="block truncate">{s.name}</strong>
                    {current ? (
                      <span className="text-xs text-[var(--gold)]">{t("showing")}</span>
                    ) : null}
                  </span>
                  {!current ? (
                    <Button
                      disabled={busy}
                      onClick={() => run(() => send("PATCH", api, { activeSceneId: s.id }))}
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

function Tokens({ view, tokens, busy, run, onShowToken, onPlace }: Props) {
  const t = useTranslations("tables");
  const [token, setToken] = useState<NewToken>({
    name: "",
    kind: "enemy",
    size: 1,
    hidden: true,
  });
  const api = `/api/tables/${view.id}`;

  if (!view.scene) return <p className="text-sm text-[var(--muted)]">{t("chooseMap")}</p>;
  return (
    <>
      <form
        className="space-y-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (token.name.trim()) onPlace({ ...token, name: token.name.trim() });
        }}
      >
        <h2 className={heading}>{t("addToken")}</h2>
        <input
          value={token.name}
          onChange={(e) => setToken({ ...token, name: e.target.value })}
          placeholder={t("tokenName")}
          aria-label={t("tokenName")}
          maxLength={56}
          required
          className={field}
        />
        <Segmented
          label={t("kind")}
          value={token.kind}
          options={[
            { value: "enemy", label: t("enemy") },
            { value: "ally", label: t("ally") },
          ]}
          onChange={(kind) => setToken({ ...token, kind })}
        />
        <SizePicker value={token.size} onChange={(size) => setToken({ ...token, size })} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={token.hidden}
            onChange={(e) => setToken({ ...token, hidden: e.target.checked })}
          />
          {t("tokenHidden")}
        </label>
        <Button type="submit" tone="on" icon="plus" className="w-full">
          {t("placeToken")}
        </Button>
      </form>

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
                <span className="truncate text-sm font-semibold">{tk.name}</span>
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
