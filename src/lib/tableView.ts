import { contentImage } from "@/lib/contentImages";
import { isTokenFogged, sizeToCells } from "@/lib/tableGrid";
import { reconcile } from "@/lib/tableCombat";
import { sheetInitiative } from "@/lib/tableDice";
import type { CombatView, SceneState, TableState, TableView, TokenState } from "@/lib/tableTypes";

/** File name without folder or extension: changes whenever the image does. */
function imageVersion(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).split(".")[0];
}

/** What a token shows, taken from its character sheet when it has one. */
export function resolveToken(state: TableState, scene: SceneState, tk: TokenState) {
  const owner = tk.memberId ? state.members.find((m) => m.id === tk.memberId) : undefined;
  const sheet = owner
    ? owner.character
    : state.dmCharacters.find((c) => c.id === tk.data.characterId);
  const size = sheet || owner ? sizeToCells(sheet?.size ?? "") : tk.data.size;
  const hidden = !owner && tk.data.hidden;
  const at = { x: tk.x, y: tk.y, size };
  return {
    owner,
    sheet,
    kind: owner ? ("pc" as const) : tk.data.kind,
    name: sheet?.name || owner?.userName || tk.data.name,
    size,
    hidden,
    /** Players must not know about it. */
    secret: hidden || (!owner && isTokenFogged(scene.grid, scene, scene.fogZones, at)),
  };
}

/**
 * The only place that decides what each person may see. Everything sent to a
 * browser about a table goes through here, so secrets are filtered once:
 * players never get hidden tokens, their place in the turn order, secret rolls,
 * enemy hit points, hidden zones, other scenes, the join code or anything that
 * leads to the full map image.
 */
export function viewFor(
  state: TableState,
  userId: string,
  realtime: { url: string; key: string } | null,
): TableView {
  const { table, members, scenes } = state;
  const isDm = table.dm_id === userId;
  const me = members.find((m) => m.userId === userId);
  if (!isDm && !me) throw new Error("NOT_A_MEMBER");

  // Only the DM may look at a scene that is not on everyone's screen.
  if (!isDm && state.sceneId !== table.active_scene_id) throw new Error("NOT_THE_ACTIVE_SCENE");

  const scene = scenes.find((s) => s.id === state.sceneId) ?? null;

  const tokens = !scene
    ? []
    : state.tokens.flatMap((tk) => {
        const { owner, sheet, kind, name, size, hidden, secret } = resolveToken(state, scene, tk);
        if (!isDm && secret) return [];
        const mine = owner !== undefined && owner.id === me?.id;
        const hp = sheet
          ? { max: sheet.hpMax, current: sheet.hpCurrent, temp: sheet.hpTemp }
          : (tk.data.hp ?? null);
        const monsterSlug = tk.data.monsterSlug ?? null;
        return [
          {
            id: tk.id,
            x: tk.x,
            y: tk.y,
            kind,
            name,
            size,
            hidden,
            imageUrl:
              sheet?.photoUrl ||
              // The address must not tell who it is.
              (tk.data.portrait && `/api/tables/${table.id}/tokens/${tk.id}/image`) ||
              (monsterSlug && contentImage("monsters", monsterSlug)?.src) ||
              "",
            canMove: isDm || mine || kind === "ally",
            mine,
            // Enemy hit points are the DM's secret.
            hp: isDm || kind !== "enemy" ? hp : null,
            canEditHp: isDm ? !owner || sheet != null : mine && sheet != null,
            fromSheet: owner !== undefined || sheet != null,
            monsterSlug: isDm ? monsterSlug : null,
            npcId: isDm ? (tk.data.npcId ?? null) : null,
            initiative: isDm ? (tk.data.initiative ?? null) : null,
          },
        ];
      });

  let combat: CombatView | null = null;
  if (state.combat && scene) {
    const onMap = new Set(state.tokens.map((tk) => tk.id));
    const { status, round, turn, order } = reconcile(state.combat, (id) => onMap.has(id));
    const visible = new Set(tokens.map((tk) => tk.id));
    const mine = tokens.find((tk) => tk.mine)?.id;
    const waiting = order.some((x) => x.tokenId === mine && x.total === null);
    combat = {
      status,
      round,
      // Something hidden is acting: players only learn that it's the DM's turn.
      turn: turn !== null && visible.has(turn) ? turn : null,
      canEndTurn: turn !== null && (isDm || turn === mine),
      order: order
        .filter((x) => visible.has(x.tokenId))
        .map((x) => ({ tokenId: x.tokenId, total: x.total })),
      myRoll:
        waiting && mine !== undefined
          ? { tokenId: mine, bonus: me?.character ? sheetInitiative(me.character) : 0 }
          : null,
    };
  }

  return {
    id: table.id,
    name: table.name,
    version: table.version,
    role: isDm ? "dm" : "player",
    dmName: state.dmName,
    joinCode: isDm ? table.join_code : null,
    members: members.map((m) => ({
      id: m.id,
      userName: m.userName,
      characterName: m.character?.name ?? "",
      photoUrl: m.character?.photoUrl ?? "",
      isMe: m.userId === userId,
    })),
    myCharacterId: me?.character?.id ?? null,
    scene: scene && {
      id: scene.id,
      // Scene names can be spoilers ("Emboscada en el puente").
      name: isDm ? scene.name : "",
      width: scene.width,
      height: scene.height,
      grid: scene.grid,
      imageUrl: `/api/tables/${table.id}/image?${isDm ? `scene=${scene.id}&` : ""}v=${imageVersion(
        isDm ? scene.imagePath : scene.playerImagePath,
      )}`,
      fogZones: isDm ? scene.fogZones : [],
    },
    scenes: isDm ? scenes.map((s) => ({ id: s.id, name: s.name })) : [],
    activeSceneId: isDm ? table.active_scene_id : null,
    adventure: isDm ? (table.adventure_slug ?? null) : null,
    tokens,
    drawings: state.drawings.map((d) => {
      const author = members.find((m) => m.id === d.memberId);
      return {
        id: d.id,
        drawing: d.data,
        author: author ? author.character?.name || author.userName : state.dmName,
        canErase: isDm || (author !== undefined && author.id === me?.id),
        expiresInMs: d.expiresAt ? Math.max(0, Date.parse(d.expiresAt) - Date.now()) : null,
      };
    }),
    combat,
    rolls: state.rolls.filter((r) => isDm || !r.secret),
    realtime: realtime && { ...realtime, channel: table.channel },
  };
}
