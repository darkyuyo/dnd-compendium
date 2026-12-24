import { isTokenFogged, sizeToCells } from "@/lib/tableGrid";
import type { TableState, TableView, TokenData } from "@/lib/tableTypes";

/** File name without folder or extension: changes whenever the image does. */
function imageVersion(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).split(".")[0];
}

/**
 * The only place that decides what each person may see. Everything sent to a
 * browser about a table goes through here, so secrets are filtered once:
 * players never get hidden tokens, hidden zones, other scenes, the join code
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
        // Player characters always show the current name, photo and size.
        const data: TokenData = owner
          ? {
              kind: "pc",
              name: owner.character?.name || owner.userName,
              size: sizeToCells(owner.character?.size ?? ""),
              hidden: false,
            }
          : tk.data;
        if (!isDm && !owner) {
          if (data.hidden) return [];
          const at = { x: tk.x, y: tk.y, size: data.size };
          if (isTokenFogged(scene.grid, scene, scene.fogZones, at)) return [];
        }
        return [
          {
            id: tk.id,
            x: tk.x,
            y: tk.y,
            kind: data.kind,
            name: data.name,
            size: data.size,
            hidden: data.hidden,
            imageUrl: owner?.character?.photoUrl ?? "",
            canMove: isDm || (owner !== undefined && owner.id === me?.id),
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
    realtime: realtime && { ...realtime, channel: table.channel },
  };
}
