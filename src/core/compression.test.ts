import test from 'node:test';
import assert from 'node:assert/strict';
import {
  byteLength,
  decodeRle,
  encodeRle,
  parseProjectData,
  serializeProjectV5,
} from './compression';
import { buildDefaultBlocks, buildInitialBase, DEFAULT_COLORS, DEFAULT_SETTINGS, DEFAULT_TRACKER, DEFAULT_YARN } from './defaults';

test('RLE round-trip preserves initial 180x200 blanket with huge compression', () => {
  const grid = buildInitialBase(180, 200);
  const encoded = encodeRle(grid);
  const decoded = decodeRle(encoded, 180 * 200);
  assert.deepEqual(Array.from(decoded), Array.from(grid));

  const rawBytes = byteLength(JSON.stringify(Array.from(grid)));
  const rleBytes = byteLength(encoded);
  // Sparse 18-row blanket compresses far below 4KB cookie limit
  assert.ok(rleBytes < 1000, `Expected RLE < 1000 bytes, got ${rleBytes}`);
  assert.ok(rleBytes * 20 < rawBytes, `Expected >20x compression: ${rleBytes} vs ${rawBytes}`);
});

test('RLE handles singletons, empty arrays, and large color IDs', () => {
  const empty = new Uint16Array(0);
  assert.equal(encodeRle(empty), '');
  assert.equal(decodeRle('', 0).length, 0);

  const mixed = Uint16Array.from([0, 1, 2, 3, 3, 3, 42, 42, 0, 15, 0, 0, 0]);
  const enc = encodeRle(mixed);
  const dec = decodeRle(enc, mixed.length);
  assert.deepEqual(Array.from(dec), Array.from(mixed));
});

test('RLE rejects corrupted tokens', () => {
  assert.throws(() => decodeRle('0x-5', 10));
});

test('parseProjectData accepts both legacy v4 JSON grid and v5 RLE payload', () => {
  const grid = buildInitialBase(180, 200);
  const v4 = {
    version: 4,
    width: 180,
    height: 200,
    settings: { aspect: 1.25, showGrid: false, major: 5, seam: 20 },
    colors: DEFAULT_COLORS,
    customBlocks: buildDefaultBlocks(),
    grid: Array.from(grid),
  };
  const h4 = parseProjectData(v4);
  assert.equal(h4.width, 180);
  assert.equal(h4.height, 200);
  assert.equal(h4.settings.aspect, 1.25);
  assert.equal(h4.settings.showGrid, false);
  assert.equal(h4.tracker.lockSide, false);
  assert.deepEqual(Array.from(h4.grid), Array.from(grid));

  const v5 = serializeProjectV5({
    name: 'Test Blanket',
    width: 180,
    height: 200,
    settings: DEFAULT_SETTINGS,
    yarn: DEFAULT_YARN,
    tracker: { ...DEFAULT_TRACKER, startSide: 'ws', lockSide: true },
    colors: DEFAULT_COLORS,
    customBlocks: buildDefaultBlocks(),
    grid,
  });
  const h5 = parseProjectData(v5);
  assert.equal(h5.name, 'Test Blanket');
  assert.equal(h5.tracker.startSide, 'ws');
  assert.equal(h5.tracker.lockSide, true);
  assert.deepEqual(Array.from(h5.grid), Array.from(grid));
});
