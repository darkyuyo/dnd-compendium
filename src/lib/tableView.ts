import { contentImage } from "@/lib/contentImages";
import { isTokenFogged, sizeToCells } from "@/lib/tableGrid";
import type { TableState, TableView } from "@/lib/tableTypes";

/** File name without folder or extension: changes whenever the image does. */
function imageVersion(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).split(".")[0];
}

/**
 * The only place that decides what each person may see. Everything sent to a
 * browser about a table goes through here, so secrets are filtered once:
 * players never get hidden tokens, enemy hit points, hidden zones, other scenes, the join code
 * or anything that leads to the full map image.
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

  const scene = scenes.find((s) => s.id === table.active_scene_id) ?? null;

  const tokens = !scene
    ? []
    : state.tokens.flatMap((tk) => {
        const owner = tk.memberId ? members.find((m) => m.id === tk.memberId) : undefined;
        const sheet = owner
          ? owner.character
          : state.dmCharacters.find((c) => c.id === tk.data.characterId);
        const kind = owner ? "pc" : tk.data.kind;
        const hidden = !owner && tk.data.hidden;
        // Characters always show the current name, photo, size and hit points.
        const name = sheet?.name || owner?.userName || tk.data.name;
        const size = sheet || owner ? sizeToCells(sheet?.size ?? "") : tk.data.size;
        if (!isDm && !owner) {
          if (hidden) return [];
          const at = { x: tk.x, y: tk.y, size };
          if (isTokenFogged(scene.grid, scene, scene.fogZones, at)) return [];
        }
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
              (monsterSlug && contentImage("monsters", monsterSlug)?.src) ||
              "",
            canMove: isDm || mine || kind === "ally",
            mine,
            // Enemy hit points are the DM's secret.
            hp: isDm || kind !== "enemy" ? hp : null,
            canEditHp: isDm ? !owner || sheet != null : mine && sheet != null,
            fromSheet: owner !== undefined || sheet != null,
            monsterSlug: isDm ? monsterSlug : null,
          },
        ];
      });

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
      imageUrl: `/api/tables/${table.id}/image?v=${imageVersion(
        isDm ? scene.imagePath : scene.playerImagePath,
      )}`,
      fogZones: isDm ? scene.fogZones : [],
    },
    scenes: isDm ? scenes.map((s) => ({ id: s.id, name: s.name })) : [],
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
    realtime: realtime && { ...realtime, channel: table.channel },
  };
}
