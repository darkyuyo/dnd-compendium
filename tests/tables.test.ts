import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { subtractFogRect } from "@/lib/mapFog";
import type { FogZone } from "@/lib/mapTypes";
import {
  cellToPx,
  clampCell,
  distanceCells,
  freeCellNear,
  isTokenFogged,
  measure,
  pxToCell,
  sizeToCells,
} from "@/lib/tableGrid";
import { dieFaces, dot } from "@/lib/dieGeometry";
import {
  addCombatant,
  endTurn,
  reconcile,
  reorder,
  setInitiative,
  startCombat,
  type Combat,
} from "@/lib/tableCombat";
import { DIE_SIDES, monsterInitiative, sheetInitiative } from "@/lib/tableDice";
import { MAX_POINTS, areaMeters, conePoints, simplifyStroke, snapArea } from "@/lib/tableDrawing";
import { applyDamage, applyHealing, mergeSheetHp, parseHitPoints } from "@/lib/tableHp";
import { PingSchema, countOnline, liveKey, liveName } from "@/lib/tableLive";
import { maskMapImage, normalizeMapImage } from "@/lib/tableImage";
import type { TableState } from "@/lib/tableTypes";
import { adventuresFor, canUseAdventures } from "@/lib/adventures";
import { requireAdventure } from "@/lib/tableApi";
import { viewFor } from "@/lib/tableView";

const grid = { cellPx: 100, offsetX: 20, offsetY: 0, visible: true };
const size = { width: 1000, height: 800 };
const zone = (x: number, y: number, width: number, height: number): FogZone => ({
  id: `${x}-${y}`,
  x,
  y,
  width,
  height,
});

test("grid: cells and pixels convert both ways, with offset", () => {
  assert.deepEqual(cellToPx(grid, { x: 2, y: 3 }), { x: 220, y: 300 });
  assert.deepEqual(pxToCell(grid, { x: 219, y: 300 }), { x: 1, y: 3 });
  assert.equal(distanceCells({ x: 0, y: 0 }, { x: 3, y: -2 }), 3);
});

test("ruler: measures whole cells between centres, diagonals cost one", () => {
  const m = measure(grid, { x: 25, y: 5 }, { x: 415, y: 290 });
  assert.deepEqual(m, { a: { x: 70, y: 50 }, b: { x: 370, y: 250 }, cells: 3 });
  assert.equal(measure(grid, { x: 30, y: 10 }, { x: 110, y: 90 }).cells, 0);
});

test("live: only people at the table count, and bad pings are refused", () => {
  const member = { id: "m1", userName: "Ana", characterName: "", photoUrl: "", isMe: true };
  const people = { dmName: "Leo", members: [member] };
  assert.equal(countOnline(people, new Set(["dm", "m1", "stranger"])), 2);
  assert.deepEqual([liveName(people, "m1"), liveName(people, "x")], ["Ana", null]);
  assert.equal(liveKey({ ...people, role: "player" }), "m1");
  assert.equal(liveKey({ ...people, role: "dm" }), "dm");
  const ping = { id: "p", from: "dm", sceneId: "s", x: 1, y: 2 };
  assert.ok(PingSchema.safeParse(ping).success);
  assert.ok(!PingSchema.safeParse({ ...ping, x: "1" }).success);
});

test("grid: tokens stay on the map", () => {
  assert.deepEqual(clampCell(grid, size, { x: 99, y: 99 }, 1), { x: 9, y: 7 });
  assert.deepEqual(clampCell(grid, size, { x: 99, y: 99 }, 3), { x: 7, y: 5 });
  assert.deepEqual(clampCell(grid, size, { x: -99, y: -99 }, 1), { x: -1, y: 0 });
});

test("grid: free cell avoids large tokens", () => {
  const at = freeCellNear(grid, size, { x: 3, y: 3 }, 1, [{ x: 2, y: 2, size: 3 }]);
  assert.ok(at.x < 2 || at.x > 4 || at.y < 2 || at.y > 4);
});

test("sizes, including OCR damage", () => {
  assert.deepEqual(
    ["Grande", "Enorme", "Gargantuesca,", "Pequef!o,", "Mediano o Pequeño", ""].map(sizeToCells),
    [2, 3, 4, 1, 1, 1],
  );
});

test("fog: revealing cuts an exact hole", () => {
  const ids = (() => {
    let n = 0;
    return () => String(n++);
  })();
  const out = subtractFogRect([zone(0, 0, 100, 100)], { x: 20, y: 30, width: 40, height: 10 }, ids);
  const area = out.reduce((sum, z) => sum + z.width * z.height, 0);
  assert.equal(area, 10000 - 400);
  assert.deepEqual(subtractFogRect([zone(0, 0, 10, 10)], zone(10, 0, 5, 5), ids), [
    zone(0, 0, 10, 10),
  ]);
});

test("fog: a token counts as hidden from half covered", () => {
  const token = { x: 0, y: 0, size: 1 }; // pixels 20–120
  assert.equal(isTokenFogged(grid, size, [zone(0, 0, 8, 100)], token), true);
  assert.equal(isTokenFogged(grid, size, [zone(0, 0, 4, 100)], token), false);
});

test("image: hidden zones are black, the rest is kept, size is capped", async () => {
  const white = await sharp({
    create: { width: 5000, height: 2500, channels: 3, background: "#ffffff" },
  })
    .png()
    .toBuffer();
  const base = await normalizeMapImage(white);
  assert.deepEqual([base.width, base.height], [4096, 2048]);
  const masked = await maskMapImage(base.data, base, [zone(25, 25, 50, 50)]);
  const { data, info } = await sharp(masked).raw().toBuffer({ resolveWithObject: true });
  const red = (x: number, y: number) => data[(y * info.width + x) * info.channels];
  assert.ok(red(2048, 1024) < 5);
  assert.ok(red(1030, 520) < 5);
  assert.ok(red(100, 100) > 250);
});

function state(): TableState {
  return {
    table: {
      id: "T",
      dm_id: "USER-DM",
      name: "Mesa",
      join_code: "SECRETCODE",
      channel: "table-chan",
      version: 7,
      active_scene_id: "S1",
    },
    sceneId: "S1",
    dmName: "Dana",
    members: [
      {
        id: "M1",
        userId: "USER-1",
        userName: "Uno",
        character: { id: "C1", name: "Bruenor", photoUrl: "/foto.jpg", size: "Mediano", hpCurrent: 18, hpMax: 20, hpTemp: 3, initiative: 4, dex: 10 },
      },
      {
        id: "M2",
        userId: "USER-2",
        userName: "Dos",
        character: { id: "C2", name: "Ogro bueno", photoUrl: "", size: "Grande", hpCurrent: 30, hpMax: 40, hpTemp: 0, initiative: 0, dex: 14 },
      },
    ],
    scenes: [
      {
        id: "S1",
        name: "Emboscada",
        ...size,
        grid,
        fogZones: [zone(50, 0, 50, 100)],
        imagePath: "T/S1/FULLMAP.webp",
        playerImagePath: "T/S1/masked.webp",
      },
      {
        id: "S2",
        name: "Guarida final",
        ...size,
        grid,
        fogZones: [],
        imagePath: "T/S2/OTHERMAP.webp",
        playerImagePath: "T/S2/OTHERMASK.webp",
      },
    ],
    tokens: [
      { id: "pc1", memberId: "M1", x: 1, y: 1, data: { kind: "pc", name: "", size: 1, hidden: false } },
      { id: "pc2", memberId: "M2", x: 7, y: 1, data: { kind: "pc", name: "", size: 1, hidden: false } },
      { id: "seen", memberId: null, x: 2, y: 2, data: { kind: "enemy", name: "Goblin", size: 1, hidden: false, hp: { max: 7777, current: 6666, temp: 5555 }, monsterSlug: "abishai-azul" } },
      { id: "flagged", memberId: null, x: 3, y: 3, data: { kind: "enemy", name: "Asesino", size: 1, hidden: true } },
      { id: "fogged", memberId: null, x: 8, y: 3, data: { kind: "ally", name: "Dragón", size: 1, hidden: false } },
      { id: "friend", memberId: null, x: 0, y: 5, data: { kind: "ally", name: "viejo", size: 1, hidden: false, characterId: "DMC" } },
    ],
    drawings: [
      { id: "d1", memberId: "M1", expiresAt: null, data: { shape: "circle", color: "#ff5a4f", a: { x: 0, y: 0 }, b: { x: 100, y: 0 } } },
      { id: "d2", memberId: null, expiresAt: new Date(Date.now() + 5000).toISOString(), data: { shape: "circle", color: "#ff5a4f", a: { x: 0, y: 0 }, b: { x: 100, y: 0 } } },
    ],
    combat: null,
    rolls: [
      { id: 2, kind: "free", author: "Dana", sides: 20, values: [17], bonus: 0, color: "#c0392b", secret: true, batch: "SECRETROLL" },
      { id: 1, kind: "free", author: "Bruenor", sides: 6, values: [3, 4], bonus: 0, color: "#c0392b", secret: false, batch: "open-roll" },
    ],
    dmCharacters: [
      { id: "DMC", name: "Elminster", photoUrl: "/e.jpg", size: "Mediano", hpCurrent: 9, hpMax: 50, hpTemp: 0, initiative: 0, dex: 10 },
    ],
  };
}

test("view: a player receives nothing secret", () => {
  const view = viewFor(state(), "USER-1", null);
  assert.deepEqual(view.tokens.map((t) => t.id), ["pc1", "pc2", "seen", "friend"]);
  assert.deepEqual(view.tokens.map((t) => t.canMove), [true, false, false, true]);
  assert.deepEqual(view.tokens.map((t) => t.canEditHp), [true, false, false, false]);
  assert.deepEqual(view.tokens[0].hp, { max: 20, current: 18, temp: 3 });
  assert.equal(view.tokens[2].hp, null);
  assert.match(view.tokens[2].imageUrl, /abishai-azul/);
  assert.deepEqual([view.tokens[3].name, view.tokens[3].imageUrl], ["Elminster", "/e.jpg"]);
  assert.equal(view.tokens[1].size, 2);
  const json = JSON.stringify(view);
  for (const secret of [
    "SECRETROLL",
    "SECRETCODE",
    "USER-DM",
    "USER-2",
    "FULLMAP",
    "OTHERMAP",
    "OTHERMASK",
    "Emboscada",
    "Guarida",
    "Asesino",
    "Dragón",
    "7777",
    "6666",
    "5555",
  ]) {
    assert.ok(!json.includes(secret), `leaks ${secret}`);
  }
  assert.deepEqual(view.drawings.map((d) => [d.author, d.canErase]), [["Bruenor", true], ["Dana", false]]);
  assert.equal(view.drawings[0].expiresInMs, null);
  assert.ok(view.drawings[1].expiresInMs! > 3000 && view.drawings[1].expiresInMs! <= 5000);
  assert.deepEqual(view.scene?.fogZones, []);
  assert.match(view.scene!.imageUrl, /v=masked$/);
});

test("view: the DM receives everything and can move every token", () => {
  const view = viewFor(state(), "USER-DM", null);
  assert.equal(view.tokens.length, 6);
  assert.ok(view.tokens.every((t) => t.canMove));
  assert.equal(view.joinCode, "SECRETCODE");
  assert.match(view.scene!.imageUrl, /v=FULLMAP$/);
});

test("view: outsiders are refused", () => {
  assert.throws(() => viewFor(state(), "USER-X", null));
});

test("hp: temporary points absorb first, healing stops at the maximum", () => {
  const hp = { max: 20, current: 10, temp: 5 };
  assert.deepEqual(applyDamage(hp, 3), { max: 20, current: 10, temp: 2 });
  assert.deepEqual(applyDamage(hp, 8), { max: 20, current: 7, temp: 0 });
  assert.deepEqual(applyDamage(hp, 99), { max: 20, current: 0, temp: 0 });
  assert.deepEqual(applyHealing(hp, 99), { max: 20, current: 20, temp: 5 });
  // Above the maximum already: healing must not lower it.
  assert.equal(applyHealing({ max: 10, current: 12, temp: 0 }, 5).current, 12);
  assert.equal(parseHitPoints("66 (12d8 + 12)"), 66);
});

test("hp: saving the sheet keeps table damage unless the editor changed it", () => {
  const base = { hpCurrent: 20, hpMax: 20, hpTemp: 0 };
  const stored = { hpCurrent: 8, hpMax: 20, hpTemp: 4 };
  assert.deepEqual(mergeSheetHp(base, base, stored), stored);
  assert.deepEqual(mergeSheetHp({ ...base, hpCurrent: 15 }, base, stored), {
    ...stored,
    hpCurrent: 15,
  });
  // Old clients send no base: their values are taken as they are.
  assert.deepEqual(mergeSheetHp(base, {}, stored), base);
});

test("drawings: areas snap to the grid and measure in metres", () => {
  const red = "#ff5a4f";
  const circle = snapArea(grid, "circle", red, { x: 222, y: 198 }, { x: 222, y: 595 })!;
  assert.deepEqual(circle, { shape: "circle", color: red, a: { x: 220, y: 200 }, b: { x: 222, y: 600 } });
  assert.deepEqual(areaMeters(grid, circle), [6]);
  const rect = snapArea(grid, "rect", red, { x: 130, y: 90 }, { x: 410, y: 310 })!;
  assert.deepEqual(areaMeters(grid, rect), [4.5, 3]);
  assert.equal(snapArea(grid, "cone", red, { x: 220, y: 200 }, { x: 230, y: 200 }), null);
  // A cone is as wide at its end as it is long.
  const [, left, right] = conePoints({ x: 0, y: 0 }, { x: 300, y: 0 });
  assert.equal(Math.hypot(left.x - right.x, left.y - right.y), 300);
});

test("drawings: long strokes are thinned but keep both ends", () => {
  const long = Array.from({ length: 5000 }, (_, i) => ({ x: i * 5, y: 0 }));
  const out = simplifyStroke(long, 3);
  assert.equal(out.length, MAX_POINTS);
  assert.deepEqual([out[0].x, out[out.length - 1].x], [0, 24995]);
});

const everyone = () => true;
const without = (gone: string) => (id: string) => id !== gone;
const totals = (c: Combat, rolls: Record<string, number>) =>
  Object.entries(rolls).reduce((acc, [id, total]) => setInitiative(acc, id, { total, bonus: 0 }), c);
const fight = () =>
  startCombat([
    { id: "orc", pc: false },
    { id: "hero", pc: true },
    { id: "bat", pc: false },
  ]);
const names = (c: Combat) => c.order.map((x) => x.tokenId).join();

test("combat: starts once all have rolled, highest first, players win ties", () => {
  const partial = reconcile(totals(fight(), { orc: 12, hero: 12 }), everyone);
  assert.deepEqual([partial.status, partial.turn], ["rolling", null]);
  const c = reconcile(totals(partial, { bat: 20 }), everyone);
  assert.deepEqual([c.status, c.round, c.turn, names(c)], ["active", 1, "bat", "bat,hero,orc"]);
  // A second roll changes nothing.
  assert.equal(setInitiative(c, "orc", { total: 99, bonus: 0 }), c);
});

test("combat: turns go round, and a double click ends only one", () => {
  let c = reconcile(totals(fight(), { bat: 20, hero: 15, orc: 5 }), everyone);
  c = endTurn(endTurn(c, "bat"), "bat");
  assert.equal(c.turn, "hero");
  c = endTurn(endTurn(c, "hero"), "orc");
  assert.deepEqual([c.turn, c.round], ["bat", 2]);
});

test("combat: a token that leaves passes on its turn", () => {
  const c = reconcile(totals(fight(), { bat: 20, hero: 15, orc: 5 }), everyone);
  assert.equal(reconcile(c, without("bat")).turn, "hero");
  const last = reconcile(endTurn(endTurn(c, "bat"), "hero"), without("orc"));
  assert.deepEqual([last.turn, last.round, names(last)], ["bat", 2, "bat,hero"]);
  // The only one still to roll leaves: the fight can begin.
  assert.equal(reconcile(totals(fight(), { bat: 1, hero: 2 }), without("orc")).status, "active");
  assert.equal(reconcile(c, () => false).turn, null);
});

test("combat: latecomers wait for their roll and then slot in", () => {
  let c = reconcile(totals(fight(), { bat: 20, hero: 15, orc: 5 }), everyone);
  c = reconcile(addCombatant(c, { id: "late", pc: false }), everyone);
  assert.equal(names(c), "bat,hero,orc,late");
  assert.equal(endTurn({ ...c, turn: "orc" }, "orc").turn, "bat");
  assert.equal(names(setInitiative(c, "late", { total: 10, bonus: 0 })), "bat,hero,late,orc");
});

test("combat: the DM can change the order, but not lose anyone", () => {
  const c = reconcile(totals(fight(), { bat: 20, hero: 15, orc: 5 }), everyone);
  assert.equal(names(reorder(c, ["orc", "bat", "hero"])!), "orc,bat,hero");
  assert.equal(reorder(c, ["orc", "bat"]), null);
  assert.equal(reorder(c, ["orc", "bat", "bat"]), null);
});

test("view: hidden creatures stay out of the players' turn order", () => {
  const s = state();
  s.combat = {
    status: "active",
    round: 1,
    turn: "flagged",
    order: ["flagged", "fogged", "pc1", "seen"].map((tokenId) => ({ tokenId, pc: false, total: 9, bonus: 0 })),
  };
  const player = viewFor(s, "USER-1", null).combat!;
  assert.deepEqual(player.order.map((x) => x.tokenId), ["pc1", "seen"]);
  assert.deepEqual([player.turn, player.canEndTurn], [null, false]);
  assert.ok(!/flagged|fogged/.test(JSON.stringify(player)));
  const dm = viewFor(s, "USER-DM", null).combat!;
  assert.deepEqual([dm.turn, dm.canEndTurn, dm.order.length], ["flagged", true, 4]);
  s.combat = { ...s.combat, status: "rolling", turn: null, order: [{ tokenId: "pc1", pc: true, total: null, bonus: 0 }] };
  assert.deepEqual(viewFor(s, "USER-1", null).combat!.myRoll, { tokenId: "pc1", bonus: 4 });
  assert.equal(viewFor(s, "USER-2", null).combat!.myRoll, null);
});

test("dice: initiative modifiers", () => {
  assert.equal(sheetInitiative({ initiative: 5, dex: 10 }), 5);
  assert.equal(sheetInitiative({ initiative: 0, dex: 14 }), 2);
  const dex = { abilityScores: { dex: 8 } };
  assert.equal(monsterInitiative({ ...dex, initiative: "−2 (8)" }), -2);
  assert.equal(monsterInitiative({ ...dex, initiative: "+3 (13)" }), 3);
  assert.equal(monsterInitiative(dex), -1);
});

test("dice: every solid has the right faces", () => {
  const corners = { 4: 3, 6: 4, 8: 3, 10: 4, 12: 5, 20: 3 };
  for (const sides of DIE_SIDES) {
    const faces = dieFaces(sides);
    assert.equal(faces.length, sides);
    for (const f of faces) {
      assert.equal(f.points.length, corners[sides], `d${sides}`);
      assert.ok(Math.abs(dot(f.normal, f.up)) < 1e-6);
      assert.ok(f.room > 0.15);
    }
  }
});

test("adventure: players get no trace of the book, only portraits of tokens they see", () => {
  const s = state();
  s.table.adventure_slug = "brujaluz";
  const npc = { kind: "enemy" as const, name: "Anciana", size: 1, npcId: "NPC-SECRET", portrait: "brujaluz/npcs/NPC-SECRET.webp" };
  s.tokens.push(
    { id: "npc-seen", memberId: null, x: 4, y: 1, data: { ...npc, hidden: false } },
    { id: "npc-hidden", memberId: null, x: 4, y: 2, data: { ...npc, hidden: true } },
  );
  const player = viewFor(s, "USER-1", null);
  assert.equal(
    player.tokens.find((t) => t.id === "npc-seen")!.imageUrl,
    "/api/tables/T/tokens/npc-seen/image",
  );
  assert.ok(!/brujaluz|NPC-SECRET|npc-hidden/i.test(JSON.stringify(player)));
  const dm = viewFor(s, "USER-DM", null);
  assert.equal(dm.adventure, "brujaluz");
  assert.equal(dm.tokens.find((t) => t.id === "npc-hidden")!.npcId, "NPC-SECRET");
});

test("adventure: a scene being prepared is only for the DM", () => {
  const s = { ...state(), sceneId: "S2", tokens: [], drawings: [] };
  assert.equal(viewFor(s, "USER-DM", null).scene!.id, "S2");
  assert.throws(() => viewFor(s, "USER-1", null), /NOT_THE_ACTIVE_SCENE/);
});

test("adventure: a map covered in full reaches the players in black", async () => {
  const white = await sharp({ create: { width: 90, height: 60, channels: 3, background: "#ffffff" } }).png().toBuffer();
  const base = await normalizeMapImage(white);
  const masked = await maskMapImage(base.data, base, [zone(0, 0, 100, 100)]);
  const { channels } = await sharp(masked).stats();
  assert.ok(channels.slice(0, 3).every((c) => c.max < 5));
});

test("adventure: only the listed accounts may use the books", () => {
  const before = process.env.ADVENTURE_DM_EMAILS;
  try {
    delete process.env.ADVENTURE_DM_EMAILS;
    assert.equal(canUseAdventures({ email: "dm@example.com" }), false);
    process.env.ADVENTURE_DM_EMAILS = " DM@example.com, other@example.com ";
    assert.equal(canUseAdventures({ email: "dm@Example.com" }), true);
    assert.deepEqual(adventuresFor({ email: "player@example.com" }), []);
    const table = { ...state().table, adventure_slug: "brujaluz" };
    assert.throws(() => requireAdventure(table, { email: "player@example.com" }), { status: 403 });
    assert.equal(requireAdventure(table, { email: "dm@example.com" }), "brujaluz");
  } finally {
    if (before === undefined) delete process.env.ADVENTURE_DM_EMAILS;
    else process.env.ADVENTURE_DM_EMAILS = before;
  }
});
