import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bresenhamLine,
  calcRectMetrics,
  calculateYarn,
  countColors,
  extractSubgrid,
  flipBlockH,
  flipBlockV,
  floodFill,
  generateRowInstructions,
  getMirroredCells,
  getMirroredRects,
  getMirroredStampPlacements,
  quantizeRgbaToGrid,
  resizeGridData,
  rotateBlock90,
} from './gridOps';
import { DEFAULT_COLORS, DEFAULT_YARN } from './defaults';

test('bresenhamLine connects diagonal endpoints inclusively', () => {
  const pts = bresenhamLine({ r: 0, c: 0 }, { r: 3, c: 3 });
  assert.deepEqual(pts, [
    { r: 0, c: 0 },
    { r: 1, c: 1 },
    { r: 2, c: 2 },
    { r: 3, c: 3 },
  ]);
});

test('floodFill fills only contiguous matching region and reports bounds', () => {
  const w = 6, h = 6;
  const g = new Uint16Array(w * h);
  // Draw a vertical wall at col 3 splitting 0 regions
  for (let r = 0; r < h; r++) g[r * w + 3] = 2;
  const res = floodFill(g, w, h, 2, 1, 1);
  assert.equal(res.changed, 18);
  assert.deepEqual(res.bounds, { rMin: 0, rMax: 5, cMin: 0, cMax: 2 });
  assert.equal(g[2 * w + 4], 0); // Right side untouched
  assert.equal(g[2 * w + 3], 2); // Wall untouched
});

test('getMirroredCells mirrors across h, v, and hv', () => {
  assert.equal(getMirroredCells(1, 2, 10, 10, 'none').length, 1);
  assert.deepEqual(getMirroredCells(1, 2, 10, 10, 'h'), [
    { r: 1, c: 2 },
    { r: 1, c: 7 },
  ]);
  assert.deepEqual(getMirroredCells(1, 2, 10, 10, 'v'), [
    { r: 1, c: 2 },
    { r: 8, c: 2 },
  ]);
  assert.equal(getMirroredCells(1, 2, 10, 10, 'hv').length, 4);
});

test('getMirroredRects mirrors bounds across h, v, hv and dedupes centered rect', () => {
  const m = { rMin: 1, rMax: 2, cMin: 1, cMax: 3 };
  assert.equal(getMirroredRects(m, 10, 10, 'none').length, 1);
  assert.deepEqual(getMirroredRects(m, 10, 10, 'h'), [
    { rMin: 1, rMax: 2, cMin: 1, cMax: 3, isPrimary: true },
    { rMin: 1, rMax: 2, cMin: 6, cMax: 8, isPrimary: false },
  ]);
  assert.equal(getMirroredRects(m, 10, 10, 'hv').length, 4);
  // Centered rect dedupes to 1
  assert.equal(getMirroredRects({ rMin: 4, rMax: 5, cMin: 4, cMax: 5 }, 10, 10, 'hv').length, 1);
});

test('getMirroredStampPlacements flips mirrored block cells properly', () => {
  // 2x2 asymmetric block: row0=[1,2], row1=[3,4]
  const cells = [1, 2, 3, 4];
  const hPlacements = getMirroredStampPlacements(2, 2, cells, { r: 1, c: 1 }, 10, 10, 'h');
  assert.equal(hPlacements.length, 2);
  assert.equal(hPlacements[1].c, 7);
  assert.deepEqual(hPlacements[1].cells, [2, 1, 4, 3]);

  const hvPlacements = getMirroredStampPlacements(2, 2, cells, { r: 1, c: 1 }, 10, 10, 'hv');
  assert.equal(hvPlacements.length, 4);
  assert.equal(hvPlacements[3].r, 7);
  assert.equal(hvPlacements[3].c, 7);
  assert.deepEqual(hvPlacements[3].cells, [4, 3, 2, 1]);
});

test('rotateBlock90, flipBlockH, flipBlockV preserve cell contents', () => {
  const w = 2, h = 3;
  // row 0: [1, 2], row 1: [3, 4], row 2: [5, 6]
  const cells = [1, 2, 3, 4, 5, 6];
  const r = rotateBlock90(w, h, cells);
  assert.equal(r.w, 3);
  assert.equal(r.h, 2);
  // 4 rotations return to original
  let cur = { w, h, cells };
  for (let i = 0; i < 4; i++) cur = rotateBlock90(cur.w, cur.h, cur.cells);
  assert.deepEqual(cur.cells, cells);

  assert.deepEqual(flipBlockH(w, h, cells), [2, 1, 4, 3, 6, 5]);
  assert.deepEqual(flipBlockV(w, h, cells), [5, 6, 3, 4, 1, 2]);
});

test('resizeGridData handles bottom-left, bottom-center, and center anchors + lost count', () => {
  const g = new Uint16Array(4 * 4);
  g[0] = 1; // bottom-left
  g[3] = 2; // bottom-right
  const grown = resizeGridData(g, 4, 4, 6, 6, 'bc');
  assert.equal(grown.lostCells, 0);
  assert.equal(grown.grid[0 * 6 + 1], 1);
  assert.equal(grown.grid[0 * 6 + 4], 2);

  const shrunk = resizeGridData(g, 4, 4, 2, 2, 'bl');
  assert.equal(shrunk.lostCells, 1); // bottom-right (col 3) lost
  assert.equal(shrunk.grid[0], 1);
});

test('calcRectMetrics flags 1:2 ratio', () => {
  const m1 = calcRectMetrics({ r: 0, c: 0 }, { r: 3, c: 7 });
  assert.equal(m1.width, 8);
  assert.equal(m1.height, 4);
  assert.equal(m1.isRatio1to2, true);

  const m2 = calcRectMetrics({ r: 0, c: 0 }, { r: 3, c: 5 });
  assert.equal(m2.isRatio1to2, false);
});

test('generateRowInstructions follows RS left-to-right and WS right-to-left', () => {
  const w = 6, h = 2;
  const g = new Uint16Array(w * h);
  // Row 1 (index 0): [0, 0, 1, 1, 1, 2]
  g.set([0, 0, 1, 1, 1, 2], 0);
  // Row 2 (index 1): [0, 0, 1, 1, 1, 2]
  g.set([0, 0, 1, 1, 1, 2], 6);

  const r1 = generateRowInstructions(g, w, h, 1, DEFAULT_COLORS, 'rs');
  assert.equal(r1.direction, 'rs');
  assert.equal(r1.runs[0].colorId, 0);
  assert.equal(r1.runs[0].count, 2);
  assert.equal(r1.runs[2].colorId, 2);

  const r2 = generateRowInstructions(g, w, h, 2, DEFAULT_COLORS, 'rs');
  assert.equal(r2.direction, 'ws');
  assert.equal(r2.runs[0].colorId, 2);
  assert.equal(r2.runs[0].count, 1);
  assert.equal(r2.runs[2].colorId, 0);

  // When lockSide is true, row 2 stays RS (left-to-right) when startSide='rs'
  const r2LockedRs = generateRowInstructions(g, w, h, 2, DEFAULT_COLORS, 'rs', 'ru', true);
  assert.equal(r2LockedRs.direction, 'rs');
  assert.equal(r2LockedRs.runs[0].colorId, 0);
  assert.equal(r2LockedRs.runs[0].count, 2);

  // When lockSide is true and startSide='ws', row 1 stays WS (right-to-left)
  const r1LockedWs = generateRowInstructions(g, w, h, 1, DEFAULT_COLORS, 'ws', 'en', true);
  assert.equal(r1LockedWs.direction, 'ws');
  assert.equal(r1LockedWs.runs[0].colorId, 2);
  assert.match(r1LockedWs.text, /Row 1 \(← WS\)/);
});

test('calculateYarn computes physical cm, reserve meters, skeins, grams, and cost', () => {
  const g = new Uint16Array(1000);
  g.fill(1, 0, 500);
  const counts = countColors(g, DEFAULT_COLORS);
  const summary = calculateYarn(100, 10, DEFAULT_COLORS, counts, {
    ...DEFAULT_YARN,
    cols10: 10,
    rows10: 5,
    meters100: 20,
    skeinMeters: 100,
    skeinGrams: 50,
    skeinPrice: 200,
    reservePct: 10,
  });
  assert.equal(summary.widthCm, 100);
  assert.equal(summary.heightCm, 20);
  const yellow = summary.rows.find((x) => x.color.id === 1)!;
  assert.equal(yellow.cells, 500);
  assert.equal(yellow.metersBase, 100);
  assert.equal(yellow.metersWithReserve, 110);
  assert.equal(yellow.cost, 400); // ceil(1.1) = 2 skeins * 200
});

test('quantizeRgbaToGrid maps solid colors accurately and extractSubgrid copies region', () => {
  // 2x2 RGBA: top row red/yellow-ish, bottom row blue/white
  const rgba = new Uint8ClampedArray([
    242, 206, 48, 255,   46, 114, 78, 255,
    38, 64, 98, 255,     250, 250, 248, 255,
  ]);
  const grid = quantizeRgbaToGrid(rgba, 2, 2, DEFAULT_COLORS, false);
  // Bottom row in blanket coords is row 0 (blue, white)
  assert.equal(grid[0], 2);
  assert.equal(grid[1], 0);
  // Top row in blanket coords is row 1 (yellow, green)
  assert.equal(grid[2], 1);
  assert.equal(grid[3], 3);

  const sub = extractSubgrid(grid, 2, { rMin: 0, rMax: 1, cMin: 0, cMax: 0, width: 1, height: 2, isRatio1to2: true });
  assert.deepEqual(sub.cells, [2, 1]);
});
