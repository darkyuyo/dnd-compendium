import { handleTable, ok, readBody } from "@/lib/tableApi";
import {
  CombatActionSchema,
  addCombatant,
  endTurn,
  reorder,
  setInitiative,
  startCombat,
  type Combat,
} from "@/lib/tableCombat";
import {
  TableError,
  createCombat,
  createRolls,
  deleteCombat,
  loadState,
  notifyChange,
  npcInitiatives,
  rollDice,
  updateCombat,
} from "@/lib/tableDb";
import { rollTotal, sheetInitiative, type RollData } from "@/lib/tableDice";
import { resolveToken } from "@/lib/tableView";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Start a combat, roll initiative, change the order or end a turn. Players may
 * only roll for their own character and end their own turn.
 */
export function POST(request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "member", async ({ table, user, isDm, memberId }) => {
    const action = await readBody(request, CombatActionSchema);
    const state = await loadState(table);
    const scene = state.scenes.find((s) => s.id === table.active_scene_id);
    if (!scene) throw new TableError(409, "Primero elige un mapa.");
    const tokens = state.tokens.map((tk) => ({ tk, ...resolveToken(state, scene, tk) }));
    const isMine = (id: string) =>
      tokens.some((x) => x.tk.id === id && x.tk.memberId !== null && x.tk.memberId === memberId);

    if (!isDm) {
      const allowed =
        (action.type === "next" && isMine(action.turn)) ||
        (action.type === "roll" && action.who !== "npcs" && isMine(action.who.tokenId));
      if (!allowed) throw new TableError(403, "Solo el DM puede hacer esto.");
    }

    const update = (change: (c: Combat) => Combat) =>
      updateCombat(table.id, scene.id, new Set(tokens.map((x) => x.tk.id)), change);

    switch (action.type) {
      case "start":
        if (tokens.length === 0) throw new TableError(409, "Coloca fichas en el mapa primero.");
        await createCombat(
          table.id,
          scene.id,
          startCombat(tokens.map((x) => ({ id: x.tk.id, pc: x.owner !== undefined }))),
        );
        break;

      case "roll": {
        const { who, color, batch } = action;
        const wanted = tokens.filter((x) =>
          who === "npcs" ? x.owner === undefined : x.tk.id === who.tokenId,
        );
        // Dice are thrown once, before any retry of the update below.
        const npcs = await npcInitiatives(wanted.flatMap((x) => (x.sheet ? [] : x.tk)));
        const rolls = wanted.map((x): RollData & { token: { id: string; name: string } } => ({
          kind: "initiative",
          author: isDm ? user.name : x.name,
          sides: 20,
          values: rollDice(20, 1),
          bonus: x.sheet ? sheetInitiative(x.sheet) : (npcs.get(x.tk.id) ?? 0),
          color,
          batch,
          secret: x.secret,
          token: { id: x.tk.id, name: x.name },
        }));
        let used: typeof rolls = [];
        await update((c) => {
          used = rolls.filter((r) =>
            c.order.some((o) => o.tokenId === r.token.id && o.total === null),
          );
          return used.reduce(
            (acc, r) => setInitiative(acc, r.token.id, { total: rollTotal(r), bonus: r.bonus }),
            c,
          );
        });
        if (used.length === 0) throw new TableError(409, "Esa iniciativa ya está tirada.");
        await createRolls(table.id, used);
        break;
      }

      case "next":
        await update((c) => endTurn(c, action.turn));
        break;

      case "add": {
        const x = tokens.find((y) => y.tk.id === action.tokenId);
        if (!x) throw new TableError(404, "Ficha no encontrada.");
        await update((c) => addCombatant(c, { id: x.tk.id, pc: x.owner !== undefined }));
        break;
      }

      case "remove":
        await updateCombat(
          table.id,
          scene.id,
          new Set(tokens.flatMap((x) => (x.tk.id === action.tokenId ? [] : x.tk.id))),
          (c) => c,
        );
        break;

      case "order":
        await update((c) => {
          const next = reorder(c, action.tokenIds);
          if (!next) throw new TableError(409, "El orden ha cambiado. Inténtalo de nuevo.");
          return next;
        });
        break;
    }
    await notifyChange(table);
    return ok();
  });
}

/** End the combat. */
export function DELETE(_request: Request, ctx: Ctx) {
  return handleTable(ctx.params, "dm", async ({ table }) => {
    await deleteCombat(table.id);
    await notifyChange(table);
    return ok();
  });
}
