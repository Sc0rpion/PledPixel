import {
  GridPoint,
  MirrorMode,
  PlaidColor,
  RectMetrics,
  ResizeAnchor,
  RowInstructionRun,
  YarnCalcSummary,
  YarnSettings,
} from '../types/plaid';

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return { r: 250, g: 250, b: 248 };
  return {
    r: parseInt(m[1], 16),
    g: parseInt(m[2], 16),
    b: parseInt(m[3], 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const k = (x: number) => Math.max(0, Math.min(255, Math.round(Number(x) || 0)));
  return '#' + [k(r), k(g), k(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function bresenhamLine(a: GridPoint, b: GridPoint): GridPoint[] {
  const pts: GridPoint[] = [];
  let r0 = a.r;
  let c0 = a.c;
  const r1 = b.r;
  const c1 = b.c;
  const dr = Math.abs(r1 - r0);
  const dc = Math.abs(c1 - c0);
  const sr = r0 < r1 ? 1 : -1;
  const sc = c0 < c1 ? 1 : -1;
  let err = dc - dr;
  for (;;) {
    pts.push({ r: r0, c: c0 });
    if (r0 === r1 && c0 === c1) break;
    const e2 = 2 * err;
    if (e2 > -dr) {
      err -= dr;
      c0 += sc;
    }
    if (e2 < dc) {
      err += dc;
      r0 += sr;
    }
  }
  return pts;
}

export function getMirroredCells(
  r: number,
  c: number,
  width: number,
  height: number,
  mirror: MirrorMode
): GridPoint[] {
  const res: GridPoint[] = [{ r, c }];
  if (mirror === 'none') return res;
  const mc = width - 1 - c;
  const mr = height - 1 - r;
  if (mirror === 'h' || mirror === 'hv') {
    if (mc !== c) res.push({ r, c: mc });
  }
  if (mirror === 'v' || mirror === 'hv') {
    if (mr !== r) res.push({ r: mr, c });
  }
  if (mirror === 'hv' && mr !== r && mc !== c) {
    res.push({ r: mr, c: mc });
  }
  return res;
}

export interface MirrorRectBounds {
  rMin: number;
  rMax: number;
  cMin: number;
  cMax: number;
  isPrimary: boolean;
}

export function getMirroredRects(
  m: { rMin: number; rMax: number; cMin: number; cMax: number },
  width: number,
  height: number,
  mirror: MirrorMode
): MirrorRectBounds[] {
  const res: MirrorRectBounds[] = [{ rMin: m.rMin, rMax: m.rMax, cMin: m.cMin, cMax: m.cMax, isPrimary: true }];
  if (mirror === 'none') return res;

  const seen = new Set<string>([`${m.rMin},${m.rMax},${m.cMin},${m.cMax}`]);
  const pushUnique = (rMin: number, rMax: number, cMin: number, cMax: number) => {
    const key = `${rMin},${rMax},${cMin},${cMax}`;
    if (seen.has(key)) return;
    seen.add(key);
    res.push({ rMin, rMax, cMin, cMax, isPrimary: false });
  };

  const mcMin = width - 1 - m.cMax;
  const mcMax = width - 1 - m.cMin;
  const mrMin = height - 1 - m.rMax;
  const mrMax = height - 1 - m.rMin;

  if (mirror === 'h' || mirror === 'hv') pushUnique(m.rMin, m.rMax, mcMin, mcMax);
  if (mirror === 'v' || mirror === 'hv') pushUnique(mrMin, mrMax, m.cMin, m.cMax);
  if (mirror === 'hv') pushUnique(mrMin, mrMax, mcMin, mcMax);

  return res;
}

export interface MirrorStampPlacement {
  r: number;
  c: number;
  cells: number[];
  isPrimary: boolean;
}

export function getMirroredStampPlacements(
  blockW: number,
  blockH: number,
  cells: number[],
  base: GridPoint,
  width: number,
  height: number,
  mirror: MirrorMode
): MirrorStampPlacement[] {
  const res: MirrorStampPlacement[] = [{ r: base.r, c: base.c, cells, isPrimary: true }];
  if (mirror === 'none') return res;

  const seen = new Set<string>([`${base.r},${base.c}`]);
  const pushUnique = (r: number, c: number, nextCells: number[]) => {
    const key = `${r},${c}`;
    if (seen.has(key)) return;
    seen.add(key);
    res.push({ r, c, cells: nextCells, isPrimary: false });
  };

  const mc = width - base.c - blockW;
  const mr = height - base.r - blockH;

  if (mirror === 'h' || mirror === 'hv') {
    pushUnique(base.r, mc, flipBlockH(blockW, blockH, cells));
  }
  if (mirror === 'v' || mirror === 'hv') {
    pushUnique(mr, base.c, flipBlockV(blockW, blockH, cells));
  }
  if (mirror === 'hv') {
    pushUnique(mr, mc, flipBlockV(blockW, blockH, flipBlockH(blockW, blockH, cells)));
  }

  return res;
}

export interface DirtyRect {
  rMin: number;
  rMax: number;
  cMin: number;
  cMax: number;
}

export function mergeDirtyRect(prev: DirtyRect | null, r: number, c: number): DirtyRect {
  if (!prev) return { rMin: r, rMax: r, cMin: c, cMax: c };
  return {
    rMin: Math.min(prev.rMin, r),
    rMax: Math.max(prev.rMax, r),
    cMin: Math.min(prev.cMin, c),
    cMax: Math.max(prev.cMax, c),
  };
}

/**
 * Iterative scanline-friendly flood fill safe for 400x400 grids.
 * Mutates grid in place and returns number of changed cells plus dirty bounds.
 */
export function floodFill(
  grid: Uint16Array,
  width: number,
  height: number,
  startR: number,
  startC: number,
  fillColor: number
): { changed: number; bounds: DirtyRect | null } {
  if (startR < 0 || startR >= height || startC < 0 || startC >= width) {
    return { changed: 0, bounds: null };
  }
  const target = grid[startR * width + startC];
  if (target === fillColor) return { changed: 0, bounds: null };

  const stack = new Int32Array(width * height);
  let sp = 0;
  stack[sp++] = startR * width + startC;

  let changed = 0;
  let rMin = startR;
  let rMax = startR;
  let cMin = startC;
  let cMax = startC;

  while (sp > 0) {
    const i = stack[--sp];
    if (grid[i] !== target) continue;
    const r = (i / width) | 0;
    let left = i - (i % width);
    const rightLimit = left + width - 1;

    let cL = i;
    while (cL > left && grid[cL - 1] === target) cL--;
    let cR = i;
    while (cR < rightLimit && grid[cR + 1] === target) cR++;

    const colL = cL - left;
    const colR = cR - left;
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (colL < cMin) cMin = colL;
    if (colR > cMax) cMax = colR;

    for (let x = cL; x <= cR; x++) {
      grid[x] = fillColor;
      changed++;
    }

    // Push spans above and below
    for (const nr of [r - 1, r + 1]) {
      if (nr < 0 || nr >= height) continue;
      const nBase = nr * width;
      let inSpan = false;
      for (let c = colL; c <= colR; c++) {
        const ni = nBase + c;
        if (grid[ni] === target) {
          if (!inSpan) {
            stack[sp++] = ni;
            inSpan = true;
          }
        } else {
          inSpan = false;
        }
      }
    }
  }

  return { changed, bounds: changed > 0 ? { rMin, rMax, cMin, cMax } : null };
}

export function calcRectMetrics(a: GridPoint, b: GridPoint): RectMetrics {
  const rMin = Math.min(a.r, b.r);
  const rMax = Math.max(a.r, b.r);
  const cMin = Math.min(a.c, b.c);
  const cMax = Math.max(a.c, b.c);
  const width = cMax - cMin + 1;
  const height = rMax - rMin + 1;
  const isRatio1to2 = width === height * 2 || height === width * 2;
  return { rMin, rMax, cMin, cMax, width, height, isRatio1to2 };
}

export function rotateBlock90(w: number, h: number, cells: number[]): { w: number; h: number; cells: number[] } {
  const nw = h;
  const nh = w;
  const rot = new Array<number>(nw * nh).fill(0);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      rot[(w - 1 - c) * nw + r] = cells[r * w + c];
    }
  }
  return { w: nw, h: nh, cells: rot };
}

export function flipBlockH(w: number, h: number, cells: number[]): number[] {
  const out = new Array<number>(w * h);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      out[r * w + (w - 1 - c)] = cells[r * w + c];
    }
  }
  return out;
}

export function flipBlockV(w: number, h: number, cells: number[]): number[] {
  const out = new Array<number>(w * h);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      out[(h - 1 - r) * w + c] = cells[r * w + c];
    }
  }
  return out;
}

export function resizeGridData(
  grid: Uint16Array,
  oldW: number,
  oldH: number,
  newW: number,
  newH: number,
  anchor: ResizeAnchor
): { grid: Uint16Array; lostCells: number; dy: number; dx: number } {
  const dx = anchor === 'bl' ? 0 : Math.floor((newW - oldW) / 2);
  const dy = anchor === 'c' ? Math.floor((newH - oldH) / 2) : 0;
  let lostCells = 0;
  const ng = new Uint16Array(newW * newH);

  for (let r = 0; r < oldH; r++) {
    const nr = r + dy;
    const oldBase = r * oldW;
    for (let c = 0; c < oldW; c++) {
      const val = grid[oldBase + c];
      const nc = c + dx;
      if (nr < 0 || nr >= newH || nc < 0 || nc >= newW) {
        if (val !== 0) lostCells++;
      } else {
        ng[nr * newW + nc] = val;
      }
    }
  }
  return { grid: ng, lostCells, dy, dx };
}

export function countColors(grid: Uint16Array, colors: PlaidColor[]): Record<number, number> {
  const counts: Record<number, number> = {};
  for (let i = 0; i < colors.length; i++) counts[colors[i].id] = 0;
  for (let i = 0; i < grid.length; i++) {
    const x = grid[i];
    counts[x] = (counts[x] || 0) + 1;
  }
  return counts;
}

export function calculateYarn(
  width: number,
  height: number,
  colors: PlaidColor[],
  counts: Record<number, number>,
  yarn: YarnSettings
): YarnCalcSummary {
  const cols10 = Math.max(1, yarn.cols10 || 14);
  const rows10 = Math.max(1, yarn.rows10 || 8);
  const m100 = Math.max(1, yarn.meters100 || 22);
  const skeinM = Math.max(10, yarn.skeinMeters || 250);
  const skeinG = Math.max(10, yarn.skeinGrams || 100);
  const price = Math.max(0, yarn.skeinPrice || 0);
  const mult = 1 + Math.max(0, yarn.reservePct || 0) / 100;

  const totalCells = width * height;
  let totalMeters = 0;
  let totalSkeins = 0;
  let totalGrams = 0;
  let totalCost = 0;

  const rows = colors.map((color) => {
    const cells = counts[color.id] || 0;
    const percent = totalCells > 0 ? (cells / totalCells) * 100 : 0;
    const metersBase = Math.ceil((cells / 100) * m100 - 1e-9);
    const metersWithReserve = Math.ceil(metersBase * mult - 1e-9);
    const skeins = metersWithReserve / skeinM;
    const grams = Math.round(skeins * skeinG);
    const cost = Math.ceil(skeins - 1e-9) * price;

    totalMeters += metersWithReserve;
    totalSkeins += skeins;
    totalGrams += grams;
    totalCost += cost;

    return { color, cells, percent, metersBase, metersWithReserve, skeins, grams, cost };
  });

  return {
    widthCm: Math.round((width / cols10) * 10),
    heightCm: Math.round((height / rows10) * 10),
    totalCells,
    totalMeters,
    totalSkeins,
    totalGrams,
    totalCost,
    rows,
  };
}

export function getRowDirection(
  row1Indexed: number,
  startSide: 'rs' | 'ws',
  lockSide = false
): 'rs' | 'ws' {
  if (lockSide) return startSide;
  const isOdd = row1Indexed % 2 === 1;
  if (startSide === 'rs') return isOdd ? 'rs' : 'ws';
  return isOdd ? 'ws' : 'rs';
}

export function generateRowInstructions(
  grid: Uint16Array,
  width: number,
  height: number,
  row1Indexed: number,
  colors: PlaidColor[],
  startSide: 'rs' | 'ws',
  lang: 'ru' | 'en' = 'ru',
  lockSide = false
): { direction: 'rs' | 'ws'; runs: RowInstructionRun[]; text: string } {
  const r = Math.max(0, Math.min(height - 1, row1Indexed - 1));
  const direction = getRowDirection(row1Indexed, startSide, lockSide);
  const colorMap = new Map(colors.map((c) => [c.id, c]));
  const runs: RowInstructionRun[] = [];

  const rowBase = r * width;
  const startC = direction === 'rs' ? 0 : width - 1;
  const endC = direction === 'rs' ? width : -1;
  const step = direction === 'rs' ? 1 : -1;

  let curId = grid[rowBase + startC];
  let count = 0;

  for (let c = startC; c !== endC; c += step) {
    const id = grid[rowBase + c];
    if (id === curId) {
      count++;
    } else {
      const col = colorMap.get(curId) ?? { id: curId, name: `#${curId}`, hex: '#fafaf8' };
      runs.push({ colorId: curId, name: col.name, hex: col.hex, count });
      curId = id;
      count = 1;
    }
  }
  const lastCol = colorMap.get(curId) ?? { id: curId, name: `#${curId}`, hex: '#fafaf8' };
  runs.push({ colorId: curId, name: lastCol.name, hex: lastCol.hex, count });

  const arrow =
    lang === 'en'
      ? direction === 'rs'
        ? '→ RS'
        : '← WS'
      : direction === 'rs'
        ? '→ лиц.'
        : '← изн.';
  const body = runs.map((x) => `${x.count} ${x.name}`).join(', ');
  return {
    direction,
    runs,
    text: lang === 'en' ? `Row ${row1Indexed} (${arrow}): ${body}` : `Ряд ${row1Indexed} (${arrow}): ${body}`,
  };
}

/**
 * Nearest-color Euclidean RGB matcher with optional Floyd-Steinberg dithering.
 * Input RGBA array has row 0 at TOP; output Uint16Array has row 0 at BOTTOM (blanket coords).
 */
export function quantizeRgbaToGrid(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: PlaidColor[],
  dither: boolean
): Uint16Array {
  const palRgb = palette.map((c) => ({ id: c.id, ...hexToRgb(c.hex) }));
  const buf = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    const alpha = rgba[p + 3] / 255;
    buf[i * 3] = rgba[p] * alpha + 250 * (1 - alpha);
    buf[i * 3 + 1] = rgba[p + 1] * alpha + 250 * (1 - alpha);
    buf[i * 3 + 2] = rgba[p + 2] * alpha + 248 * (1 - alpha);
  }

  const out = new Uint16Array(width * height);
  const nearest = (r: number, g: number, b: number) => {
    let best = palRgb[0];
    let bestDist = Infinity;
    for (let k = 0; k < palRgb.length; k++) {
      const p = palRgb[k];
      const dr = r - p.r;
      const dg = g - p.g;
      const db = b - p.b;
      // Weighted perceptual RGB distance
      const d = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  };

  for (let y = 0; y < height; y++) {
    const destRow = (height - 1 - y) * width;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const r = buf[i * 3];
      const g = buf[i * 3 + 1];
      const b = buf[i * 3 + 2];
      const m = nearest(r, g, b);
      out[destRow + x] = m.id;

      if (dither) {
        const er = r - m.r;
        const eg = g - m.g;
        const eb = b - m.b;
        const add = (nx: number, ny: number, f: number) => {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
          const ni = (ny * width + nx) * 3;
          buf[ni] += er * f;
          buf[ni + 1] += eg * f;
          buf[ni + 2] += eb * f;
        };
        add(x + 1, y, 7 / 16);
        add(x - 1, y + 1, 3 / 16);
        add(x, y + 1, 5 / 16);
        add(x + 1, y + 1, 1 / 16);
      }
    }
  }
  return out;
}

export function extractSubgrid(
  grid: Uint16Array,
  width: number,
  metrics: RectMetrics
): { w: number; h: number; cells: number[] } {
  const cells = new Array<number>(metrics.width * metrics.height);
  for (let r = metrics.rMin; r <= metrics.rMax; r++) {
    for (let c = metrics.cMin; c <= metrics.cMax; c++) {
      cells[(r - metrics.rMin) * metrics.width + (c - metrics.cMin)] = grid[r * width + c];
    }
  }
  return { w: metrics.width, h: metrics.height, cells };
}
