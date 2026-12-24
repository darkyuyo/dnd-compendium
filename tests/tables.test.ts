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
  pxToCell,
  sizeToCells,
} from "@/lib/tableGrid";
import { MAX_POINTS, areaMeters, conePoints, simplifyStroke, snapArea } from "@/lib/tableDrawing";
import { applyDamage, applyHealing, mergeSheetHp, parseHitPoints } from "@/lib/tableHp";
import { maskMapImage, normalizeMapImage } from "@/lib/tableImage";
import type { TableState } from "@/lib/tableTypes";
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
    dmName: "Dana",
    members: [
      {
        id: "M1",
        userId: "USER-1",
        userName: "Uno",
        character: { id: "C1", name: "Bruenor", photoUrl: "/foto.jpg", size: "Mediano", hpCurrent: 18, hpMax: 20, hpTemp: 3 },
      },
      {
        id: "M2",
        userId: "USER-2",
        userName: "Dos",
        character: { id: "C2", name: "Ogro bueno", photoUrl: "", size: "Grande", hpCurrent: 30, hpMax: 40, hpTemp: 0 },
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
    dmCharacters: [
      { id: "DMC", name: "Elminster", photoUrl: "/e.jpg", size: "Mediano", hpCurrent: 9, hpMax: 50, hpTemp: 0 },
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
