import {
  AppLanguage,
  PlaidColor,
  PlaidSettings,
  TrackerState,
  YarnSettings,
} from '../types/plaid';
import { calculateYarn, countColors, generateRowInstructions, hexToRgb } from './gridOps';
import { getBrandParts, getCurrencySymbol, getLocale, getUnitLabels } from './i18n';
import { PROJECT_URL } from './defaults';

let cachedLogoImg: HTMLImageElement | null = null;
let logoLoadPromise: Promise<HTMLImageElement | null> | null = null;

function ensureLogoLoaded(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedLogoImg && cachedLogoImg.complete && cachedLogoImg.naturalWidth > 0) {
    return Promise.resolve(cachedLogoImg);
  }
  if (logoLoadPromise) return logoLoadPromise;
  logoLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 1500);
    img.onload = () => {
      clearTimeout(timer);
      cachedLogoImg = img;
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = './logo-icon.png';
  });
  return logoLoadPromise;
}

if (typeof Image !== 'undefined') {
  void ensureLogoLoaded();
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

function buildOffscreenBlanket(
  grid: Uint16Array,
  width: number,
  height: number,
  colors: PlaidColor[]
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const offCtx = off.getContext('2d')!;
  const img = offCtx.createImageData(width, height);
  const u32 = new Uint32Array(img.data.buffer);
  const maxId = colors.reduce((m, c) => Math.max(m, c.id), 0);
  const lut = new Uint32Array(maxId + 1).fill(0xfff8fafa);
  for (const c of colors) {
    const { r, g, b } = hexToRgb(c.hex);
    lut[c.id] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  }
  for (let r = 0; r < height; r++) {
    const destBase = (height - 1 - r) * width;
    const srcBase = r * width;
    for (let c = 0; c < width; c++) {
      const id = grid[srcBase + c];
      u32[destBase + c] = id < lut.length ? lut[id] : 0xfff8fafa;
    }
  }
  offCtx.putImageData(img, 0, 0);
  return off;
}

/**
 * Fast offscreen-blitted PNG export with logo, brand name, project URL, and optional legend/yarn stats.
 */
export async function exportBlanketPng(
  grid: Uint16Array,
  width: number,
  height: number,
  colors: PlaidColor[],
  settings: PlaidSettings,
  yarn: YarnSettings,
  projectName: string
): Promise<void> {
  const logoImg = await ensureLogoLoaded();
  const cw = Math.max(4, Math.min(18, Math.floor(3600 / Math.max(width, height * settings.aspect))));
  const ch = cw * settings.aspect;
  const padLeft = 44;
  const padRight = 32;
  const padTop = settings.pngLegend ? 72 : 34;
  const padBottom = 34;

  const counts = countColors(grid, colors);
  const summary = calculateYarn(width, height, colors, counts, yarn);
  const legendCols = Math.max(1, Math.min(4, Math.floor((width * cw) / 210)));
  const legendRows = settings.pngLegend ? Math.ceil(colors.length / legendCols) : 0;
  const legendHeight = settings.pngLegend ? legendRows * 26 + 18 : 0;
  const brandBarHeight = 46;

  const canvasW = Math.max(560, Math.round(width * cw + padLeft + padRight));
  const chartDrawW = width * cw;
  const chartOffsetX = padLeft + Math.max(0, Math.round((canvasW - padLeft - padRight - chartDrawW) / 2));
  const canvasH = Math.round(height * ch + padTop + padBottom + legendHeight + brandBarHeight);

  const off = buildOffscreenBlanket(grid, width, height, colors);

  const cv = document.createElement('canvas');
  cv.width = canvasW;
  cv.height = canvasH;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const isEn = settings.lang === 'en';
  const brand = getBrandParts(settings.lang);
  const units = getUnitLabels(settings.lang);

  // Header metadata
  if (settings.pngLegend) {
    ctx.fillStyle = '#162032';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(projectName || (isEn ? `Blanket ${width}×${height}` : `Плед ${width}×${height}`), chartOffsetX, 22);
    ctx.fillStyle = '#5b687c';
    ctx.font = '500 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isEn
        ? `${width}×${height} st · ~${summary.widthCm}×${summary.heightCm} cm · total ~${summary.totalMeters} m yarn (reserve +${yarn.reservePct}%)`
        : `${width}×${height} кл. · ~${summary.widthCm}×${summary.heightCm} см · всего ~${summary.totalMeters} м пряжи (запас +${yarn.reservePct}%)`,
      chartOffsetX,
      40
    );

    // Top-right mini brand lockup
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px system-ui, -apple-system, sans-serif';
    const accentW = ctx.measureText(brand.accent).width;
    const primaryW = ctx.measureText(brand.primary).width;
    const rightEdge = canvasW - padRight;
    ctx.fillStyle = '#c8643c';
    ctx.fillText(brand.accent, rightEdge, 24);
    ctx.fillStyle = '#201a16';
    ctx.fillText(brand.primary, rightEdge - accentW, 24);
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(logoImg, rightEdge - accentW - primaryW - 34, 10, 28, 28);
      ctx.imageSmoothingEnabled = true;
    }
    ctx.restore();
  }

  // Blit blanket sharply
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, chartOffsetX, padTop, chartDrawW, height * ch);

  // Fine grid
  if (settings.showGrid && cw >= 5) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let c = 0; c <= width; c++) {
      const x = chartOffsetX + c * cw;
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + height * ch);
    }
    for (let r = 0; r <= height; r++) {
      const y = padTop + r * ch;
      ctx.moveTo(chartOffsetX, y);
      ctx.lineTo(chartOffsetX + chartDrawW, y);
    }
    ctx.stroke();
  }

  // Major grid + rulers
  if (settings.major > 0) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#334155';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.beginPath();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let c = settings.major; c <= width; c += settings.major) {
      const x = chartOffsetX + c * cw;
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + height * ch);
      ctx.fillText(String(c), x, padTop - 4);
      ctx.fillText(String(c), x, padTop + height * ch + 15);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let r = settings.major; r <= height; r += settings.major) {
      const y = padTop + (height - r) * ch;
      ctx.moveTo(chartOffsetX, y);
      ctx.lineTo(chartOffsetX + chartDrawW, y);
      ctx.fillText(String(r), chartOffsetX - 6, y);
    }
    ctx.stroke();
  }

  // Border
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(chartOffsetX, padTop, chartDrawW, height * ch);

  // Legend
  if (settings.pngLegend) {
    const startY = padTop + height * ch + padBottom;
    const colWidth = chartDrawW / legendCols;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    summary.rows.forEach((row, idx) => {
      const colIdx = idx % legendCols;
      const rowIdx = Math.floor(idx / legendCols);
      const x = chartOffsetX + colIdx * colWidth;
      const y = startY + rowIdx * 26 + 10;
      ctx.fillStyle = row.color.hex;
      ctx.fillRect(x, y - 7, 14, 14);
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y - 7, 14, 14);
      ctx.fillStyle = '#162032';
      ctx.fillText(
        `${row.color.name}: ${row.cells} ${units.cellShort} (~${row.metersWithReserve} ${units.meterShort})`,
        x + 20,
        y
      );
    });
  }

  // Brand footer bar (always shown on PNG: logo + name + project link)
  const barTop = canvasH - brandBarHeight;
  ctx.fillStyle = '#faf7f4';
  ctx.fillRect(0, barTop, canvasW, brandBarHeight);
  ctx.strokeStyle = '#e5dfd7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, barTop);
  ctx.lineTo(canvasW, barTop);
  ctx.stroke();

  const barMidY = barTop + brandBarHeight / 2;
  let bx = padLeft;
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(logoImg, bx, barMidY - 13, 26, 26);
    ctx.imageSmoothingEnabled = true;
    bx += 34;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 14px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#201a16';
  ctx.fillText(brand.primary, bx, barMidY);
  const pW = ctx.measureText(brand.primary).width;
  ctx.fillStyle = '#c8643c';
  ctx.fillText(brand.accent, bx + pW, barMidY);

  ctx.textAlign = 'right';
  ctx.font = '600 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#1f3b5c';
  ctx.fillText(PROJECT_URL, canvasW - padRight, barMidY);

  cv.toBlob((blob) => {
    if (blob) triggerDownload(blob, `${isEn ? 'blanket_chart' : 'shema_pleda'}_${width}x${height}.png`);
  }, 'image/png');
}

function formatRowModeNote(tracker: TrackerState, lang: AppLanguage): string {
  const isEn = lang === 'en';
  if (tracker.lockSide) {
    if (isEn) {
      return tracker.startSide === 'rs'
        ? 'All rows locked — Right side (→)'
        : 'All rows locked — Wrong side (←)';
    }
    return tracker.startSide === 'rs'
      ? 'Все ряды зафиксированы — лицевые (→)'
      : 'Все ряды зафиксированы — изнаночные (←)';
  }
  if (isEn) {
    return `Row 1 — ${tracker.startSide === 'rs' ? 'Right side (→)' : 'Wrong side (←)'}, alternating`;
  }
  return `1-й ряд — ${tracker.startSide === 'rs' ? 'лицевой (→)' : 'изнаночный (←)'}, с чередованием`;
}

export function exportWrittenPatternTxt(
  grid: Uint16Array,
  width: number,
  height: number,
  colors: PlaidColor[],
  tracker: TrackerState,
  projectName: string,
  lang: AppLanguage = 'ru'
): void {
  const isEn = lang === 'en';
  const brand = getBrandParts(lang);
  const modeNote = formatRowModeNote(tracker, lang);
  const lines: string[] = isEn
    ? [
        `${brand.full} — ${projectName || `Blanket ${width}×${height}`}`,
        PROJECT_URL,
        `Size: ${width} stitches × ${height} rows`,
        `Row count: bottom to top, ${modeNote}`,
        '',
      ]
    : [
        `${brand.full} (PLEDPIXEL) — ${projectName || `Плед ${width}×${height}`}`,
        PROJECT_URL,
        `Размер: ${width} столбиков × ${height} рядов`,
        `Счёт рядов: снизу вверх, ${modeNote}`,
        '',
      ];
  for (let row = 1; row <= height; row++) {
    const info = generateRowInstructions(
      grid,
      width,
      height,
      row,
      colors,
      tracker.startSide,
      lang,
      tracker.lockSide
    );
    lines.push(info.text);
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${isEn ? 'blanket_pattern' : 'instrukcia_pleda'}_${width}x${height}.txt`);
}

/* ================= PDF Export (high-DPI Canvas pages → jsPDF) ================= */

export interface PdfExportOptions {
  includeTiles: boolean;
  includeInstructions: boolean;
}

export interface PdfTile {
  cStart: number; // 0-indexed inclusive
  cEnd: number;   // 0-indexed inclusive
  rStart: number; // 0-indexed bottom inclusive
  rEnd: number;   // 0-indexed top inclusive
  colTileIdx: number;
  rowTileIdx: number;
  totalCols: number;
  totalRows: number;
}

export function computePdfTiles(
  width: number,
  height: number,
  tileMaxW = 90,
  tileMaxH = 70
): PdfTile[] {
  const totalCols = Math.max(1, Math.ceil(width / tileMaxW));
  const totalRows = Math.max(1, Math.ceil(height / tileMaxH));
  const stepW = Math.ceil(width / totalCols);
  const stepH = Math.ceil(height / totalRows);

  const tiles: PdfTile[] = [];
  // Order from bottom rows (start of knitting) to top rows, left to right
  for (let rt = 0; rt < totalRows; rt++) {
    const rStart = rt * stepH;
    const rEnd = Math.min(height - 1, rStart + stepH - 1);
    for (let ct = 0; ct < totalCols; ct++) {
      const cStart = ct * stepW;
      const cEnd = Math.min(width - 1, cStart + stepW - 1);
      tiles.push({
        cStart,
        cEnd,
        rStart,
        rEnd,
        colTileIdx: ct + 1,
        rowTileIdx: rt + 1,
        totalCols,
        totalRows,
      });
    }
  }
  return tiles;
}

function createA4Canvas(landscape: boolean): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; W: number; H: number } {
  // 200 DPI A4 dimensions for sharp print and compact PDF file size
  const W = landscape ? 2338 : 1654;
  const H = landscape ? 1654 : 2338;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  return { cv, ctx, W, H };
}

interface LinkRectPx {
  x: number;
  y: number;
  w: number;
  h: number;
}

function addPdfLinkPx(
  doc: import('jspdf').jsPDF,
  rect: LinkRectPx,
  canvasW: number,
  canvasH: number,
  pageWmm: number,
  pageHmm: number
): void {
  doc.link(
    (rect.x / canvasW) * pageWmm,
    (rect.y / canvasH) * pageHmm,
    (rect.w / canvasW) * pageWmm,
    (rect.h / canvasH) * pageHmm,
    { url: PROJECT_URL }
  );
}

function drawPdfFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  title: string,
  pageNum: number,
  totalPages: number,
  lang: AppLanguage,
  logoImg: HTMLImageElement | null
): LinkRectPx {
  const brand = getBrandParts(lang);
  ctx.save();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, H - 74);
  ctx.lineTo(W - 96, H - 74);
  ctx.stroke();

  const midY = H - 39;
  let lx = 96;
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(logoImg, lx, midY - 15, 30, 30);
    ctx.imageSmoothingEnabled = true;
    lx += 40;
  }

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#201a16';
  ctx.fillText(brand.primary, lx, midY);
  const pW = ctx.measureText(brand.primary).width;
  ctx.fillStyle = '#c8643c';
  ctx.fillText(brand.accent, lx + pW, midY);
  const aW = ctx.measureText(brand.accent).width;

  const afterBrandX = lx + pW + aW + 12;
  ctx.font = '500 21px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#64748b';
  const maxTitleChars = W > 2000 ? 48 : 26;
  const shortTitle = title.length > maxTitleChars ? title.slice(0, maxTitleChars - 1) + '…' : title;
  const titlePrefix = `· ${shortTitle} · `;
  ctx.fillText(titlePrefix, afterBrandX, midY);
  const prefW = ctx.measureText(titlePrefix).width;

  const urlX = afterBrandX + prefW;
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#1f3b5c';
  ctx.fillText(PROJECT_URL, urlX, midY);
  const urlW = ctx.measureText(PROJECT_URL).width;

  ctx.textAlign = 'right';
  ctx.font = '500 21px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText(
    lang === 'en' ? `Page ${pageNum} of ${totalPages}` : `Страница ${pageNum} из ${totalPages}`,
    W - 96,
    midY
  );
  ctx.restore();

  return { x: urlX - 4, y: midY - 18, w: urlW + 8, h: 36 };
}

export async function exportBlanketPdf(
  grid: Uint16Array,
  width: number,
  height: number,
  colors: PlaidColor[],
  settings: PlaidSettings,
  yarn: YarnSettings,
  tracker: TrackerState,
  projectName: string,
  options: PdfExportOptions = { includeTiles: true, includeInstructions: true }
): Promise<{ pages: number; filename: string }> {
  const logoImg = await ensureLogoLoaded();
  const lang = settings.lang;
  const isEn = lang === 'en';
  const brand = getBrandParts(lang);
  const units = getUnitLabels(lang);
  const locale = getLocale(lang);
  const currency = getCurrencySymbol(lang);
  const modeNote = formatRowModeNote(tracker, lang);

  const title = projectName.trim() || (isEn ? `Blanket ${width}×${height}` : `Плед ${width}×${height}`);
  const dateStr = new Date().toLocaleDateString(locale, {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const counts = countColors(grid, colors);
  const summary = calculateYarn(width, height, colors, counts, yarn);
  const off = buildOffscreenBlanket(grid, width, height, colors);
  const major = settings.major > 0 ? settings.major : 10;

  // Prepare instruction rows compressed by identical consecutive solid-background rows
  type InstrItem =
    | { kind: 'row'; row: number; dir: 'rs' | 'ws'; text: string; runs: ReturnType<typeof generateRowInstructions>['runs'] }
    | { kind: 'range'; from: number; to: number; name: string; hex: string };

  const instrItems: InstrItem[] = [];
  if (options.includeInstructions) {
    let i = 1;
    while (i <= height) {
      const info = generateRowInstructions(
        grid,
        width,
        height,
        i,
        colors,
        tracker.startSide,
        lang,
        tracker.lockSide
      );
      if (info.runs.length === 1) {
        const only = info.runs[0];
        let j = i;
        while (j + 1 <= height) {
          const next = generateRowInstructions(
            grid,
            width,
            height,
            j + 1,
            colors,
            tracker.startSide,
            lang,
            tracker.lockSide
          );
          if (next.runs.length === 1 && next.runs[0].colorId === only.colorId) j++;
          else break;
        }
        if (j > i) {
          instrItems.push({ kind: 'range', from: i, to: j, name: only.name, hex: only.hex });
        } else {
          instrItems.push({ kind: 'row', row: i, dir: info.direction, text: info.text, runs: info.runs });
        }
        i = j + 1;
      } else {
        instrItems.push({ kind: 'row', row: i, dir: info.direction, text: info.text, runs: info.runs });
        i++;
      }
    }
  }

  // Compute tile pages
  const tiles = options.includeTiles ? computePdfTiles(width, height, 90, 70) : [];

  // Paginate instructions onto portrait A4 pages (full-width wrapped rows, never truncated)
  const instrMeasureCv = document.createElement('canvas');
  const instrMeasureCtx = instrMeasureCv.getContext('2d')!;
  const INSTR_W = 1654;
  const INSTR_H = 2338;
  const INSTR_MARGIN_X = 84;
  const INSTR_BOX_W = INSTR_W - INSTR_MARGIN_X * 2;
  const INSTR_PREFIX_W = 118;
  const INSTR_CHIP_START_X = INSTR_MARGIN_X + INSTR_PREFIX_W;
  const INSTR_CHIP_MAX_X = INSTR_MARGIN_X + INSTR_BOX_W - 18;
  const INSTR_LINE_H = 34;
  const INSTR_PAD_Y = 12;
  const INSTR_GAP_Y = 8;
  const INSTR_START_Y = 152;
  const INSTR_MAX_Y = INSTR_H - 96;

  interface MeasuredInstrLine {
    item: InstrItem;
    height: number;
    chipPositions: Array<{ run: { colorId: number; name: string; hex: string; count: number }; rx: number; lineIdx: number; label: string }>;
  }

  const instrPages: Array<Array<MeasuredInstrLine>> = [];
  if (options.includeInstructions && instrItems.length > 0) {
    instrMeasureCtx.font = '600 18px system-ui, -apple-system, sans-serif';
    let curPage: MeasuredInstrLine[] = [];
    let curY = INSTR_START_Y;
    for (const item of instrItems) {
      let blockH = 54;
      const chipPositions: MeasuredInstrLine['chipPositions'] = [];
      if (item.kind === 'row') {
        let rx = INSTR_CHIP_START_X;
        let lineIdx = 0;
        for (const run of item.runs) {
          const label = `${run.count} ${run.name}`;
          const tw = Math.ceil(instrMeasureCtx.measureText(label).width) + 28;
          if (rx > INSTR_CHIP_START_X && rx + tw > INSTR_CHIP_MAX_X) {
            lineIdx++;
            rx = INSTR_CHIP_START_X;
          }
          chipPositions.push({ run, rx, lineIdx, label });
          rx += tw + 10;
        }
        blockH = Math.max(54, INSTR_PAD_Y * 2 + (lineIdx + 1) * INSTR_LINE_H);
      }
      if (curPage.length > 0 && curY + blockH > INSTR_MAX_Y) {
        instrPages.push(curPage);
        curPage = [];
        curY = INSTR_START_Y;
      }
      curPage.push({ item, height: blockH, chipPositions });
      curY += blockH + INSTR_GAP_Y;
    }
    if (curPage.length > 0) instrPages.push(curPage);
  }

  const totalPages = 1 + tiles.length + instrPages.length;
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });

  /* ---------- PAGE 1: Паспорт проекта (A4 Landscape) ---------- */
  {
    const { cv, ctx, W, H } = createA4Canvas(true);

    // Top accent bar (brand terracotta + slate)
    ctx.fillStyle = '#c8643c';
    ctx.fillRect(0, 0, W, 18);

    // Title block
    ctx.fillStyle = '#162032';
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 96, 56);

    ctx.fillStyle = '#5b687c';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isEn
        ? `Crochet blanket chart passport  ·  ${dateStr}`
        : `Паспорт схемы вязаного пледа  ·  ${dateStr}`,
      96,
      126
    );

    // Right-aligned brand lockup with logo + clickable URL
    let headerUrlRect: LinkRectPx = { x: W - 96, y: 120, w: 0, h: 0 };
    ctx.save();
    {
      const rightX = W - 96;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.font = '800 36px system-ui, -apple-system, sans-serif';
      const pixW = ctx.measureText(brand.accent).width;
      const pledW = ctx.measureText(brand.primary).width;
      ctx.fillStyle = '#c8643c';
      ctx.fillText(brand.accent, rightX, 54);
      ctx.fillStyle = '#201a16';
      ctx.fillText(brand.primary, rightX - pixW, 54);
      ctx.fillStyle = '#5f574f';
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.fillText(brand.subtitle, rightX, 98);
      ctx.fillStyle = '#1f3b5c';
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(PROJECT_URL, rightX, 122);
      const uW = ctx.measureText(PROJECT_URL).width;
      headerUrlRect = { x: rightX - uW - 4, y: 118, w: uW + 8, h: 28 };
      if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
        const iconSize = 90;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(logoImg, rightX - Math.max(pixW + pledW, uW) - iconSize - 22, 48, iconSize, iconSize);
        ctx.imageSmoothingEnabled = true;
      }
    }
    ctx.restore();

    // Summary KPI strip
    const kpiY = 186;
    const kpis: Array<[string, string]> = isEn
      ? [
          ['Grid size', `${width} × ${height} st`],
          ['Finished size', `~${summary.widthCm} × ${summary.heightCm} cm`],
          ['Total yarn (+' + yarn.reservePct + '%)', `~${summary.totalMeters} m · ${summary.totalSkeins.toFixed(1)} sk.`],
          ['Est. weight', `~${summary.totalGrams} g`],
        ]
      : [
          ['Размер в клетках', `${width} × ${height} кл.`],
          ['Размер готового пледа', `~${summary.widthCm} × ${summary.heightCm} см`],
          ['Всего пряжи (+' + yarn.reservePct + '%)', `~${summary.totalMeters} м · ${summary.totalSkeins.toFixed(1)} мот.`],
          ['Ориентировочный вес', `~${summary.totalGrams} г`],
        ];
    const kpiW = (W - 192 - 48) / 4;
    kpis.forEach(([label, val], idx) => {
      const x = 96 + idx * (kpiW + 16);
      ctx.fillStyle = '#f5f7fa';
      ctx.strokeStyle = '#d8dfe8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, kpiY, kpiW, 104, 14);
      else ctx.rect(x, kpiY, kpiW, 104);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#5b687c';
      ctx.font = '600 19px system-ui, -apple-system, sans-serif';
      ctx.fillText(label, x + 22, kpiY + 20);
      ctx.fillStyle = '#162032';
      ctx.font = '700 29px system-ui, -apple-system, sans-serif';
      ctx.fillText(val, x + 22, kpiY + 54);
    });

    // Left column: Full overview preview of the blanket
    const prevBoxX = 96;
    const prevBoxY = 330;
    const prevBoxW = 1040;
    const prevBoxH = 1190;

    ctx.fillStyle = '#162032';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(isEn ? 'Full chart overview' : 'Общий вид схемы', prevBoxX, prevBoxY);

    const chartAreaX = prevBoxX + 54;
    const chartAreaY = prevBoxY + 56;
    const chartAreaW = prevBoxW - 70;
    const chartAreaH = prevBoxH - 96;
    const cellScale = Math.min(chartAreaW / width, chartAreaH / (height * settings.aspect));
    const drawW = width * cellScale;
    const drawH = height * cellScale * settings.aspect;
    const ox = chartAreaX + (chartAreaW - drawW) / 2;
    const oy = chartAreaY + (chartAreaH - drawH) / 2;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, ox, oy, drawW, drawH);

    // Major lines on overview
    const stepC = Math.max(major, Math.ceil(width / 12 / 10) * 10);
    const stepR = Math.max(major, Math.ceil(height / 14 / 10) * 10);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.fillStyle = '#475569';
    ctx.font = '600 18px ui-monospace, monospace';
    ctx.beginPath();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let c = stepC; c <= width; c += stepC) {
      const x = ox + c * cellScale;
      ctx.moveTo(x, oy);
      ctx.lineTo(x, oy + drawH);
      ctx.fillText(String(c), x, oy - 6);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let r = stepR; r <= height; r += stepR) {
      const y = oy + (height - r) * cellScale * settings.aspect;
      ctx.moveTo(ox, y);
      ctx.lineTo(ox + drawW, y);
      ctx.fillText(String(r), ox - 8, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ox, oy, drawW, drawH);

    // Right column: Yarn calculation table & knitting specs
    const rightX = 1190;
    const rightW = W - rightX - 96;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#162032';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(isEn ? 'Yarn calculation & palette' : 'Расчёт пряжи и палитра', rightX, prevBoxY);

    let ty = prevBoxY + 54;
    const hasPrice = yarn.skeinPrice > 0;
    // Header row
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(rightX, ty, rightW, 48);
    ctx.fillStyle = '#475569';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(isEn ? 'Color' : 'Цвет', rightX + 14, ty + 24);
    ctx.textAlign = 'right';
    ctx.fillText(isEn ? 'Cells' : 'Клетки', rightX + (hasPrice ? 460 : 540), ty + 24);
    ctx.fillText('%', rightX + (hasPrice ? 550 : 640), ty + 24);
    ctx.fillText(isEn ? 'Meters' : 'Метры', rightX + (hasPrice ? 690 : 800), ty + 24);
    ctx.fillText(isEn ? 'Skeins' : 'Мотки', rightX + (hasPrice ? 815 : 930), ty + 24);
    ctx.fillText(hasPrice ? (isEn ? 'Cost' : 'Сумма') : (isEn ? 'Weight' : 'Вес'), rightX + rightW - 14, ty + 24);
    ty += 48;

    const maxVisibleRows = Math.min(summary.rows.length, 14);
    for (let i = 0; i < maxVisibleRows; i++) {
      const r = summary.rows[i];
      if (i % 2 === 1) {
        ctx.fillStyle = '#fafbfc';
        ctx.fillRect(rightX, ty, rightW, 50);
      }
      ctx.strokeStyle = '#e5eaf0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rightX, ty + 50);
      ctx.lineTo(rightX + rightW, ty + 50);
      ctx.stroke();

      // Color swatch
      ctx.fillStyle = r.color.hex;
      ctx.fillRect(rightX + 14, ty + 13, 24, 24);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rightX + 14, ty + 13, 24, 24);

      ctx.fillStyle = '#162032';
      ctx.textAlign = 'left';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      const cname = r.color.name.length > 18 ? r.color.name.slice(0, 17) + '…' : r.color.name;
      ctx.fillText(cname, rightX + 50, ty + 25);

      ctx.textAlign = 'right';
      ctx.font = '600 21px ui-monospace, monospace';
      ctx.fillText(String(r.cells), rightX + (hasPrice ? 460 : 540), ty + 25);
      ctx.fillStyle = '#5b687c';
      ctx.fillText(`${r.percent.toFixed(1)}`, rightX + (hasPrice ? 550 : 640), ty + 25);
      ctx.fillStyle = '#162032';
      ctx.fillText(`${r.metersWithReserve} ${units.meterShort}`, rightX + (hasPrice ? 690 : 800), ty + 25);
      ctx.fillText(r.skeins.toFixed(1), rightX + (hasPrice ? 815 : 930), ty + 25);
      ctx.fillText(
        hasPrice ? `${r.cost.toLocaleString(locale)} ${currency}` : `${r.grams} ${units.gramShort}`,
        rightX + rightW - 14,
        ty + 25
      );
      ty += 50;
    }

    // Total row
    ctx.fillStyle = '#e8eef5';
    ctx.fillRect(rightX, ty, rightW, 54);
    ctx.fillStyle = '#162032';
    ctx.textAlign = 'left';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(isEn ? `Total (+${yarn.reservePct}%)` : `Итого (+${yarn.reservePct}%)`, rightX + 14, ty + 27);
    ctx.textAlign = 'right';
    ctx.font = '700 21px ui-monospace, monospace';
    ctx.fillText(String(summary.totalCells), rightX + (hasPrice ? 460 : 540), ty + 27);
    ctx.fillText('100', rightX + (hasPrice ? 550 : 640), ty + 27);
    ctx.fillText(`${summary.totalMeters} ${units.meterShort}`, rightX + (hasPrice ? 690 : 800), ty + 27);
    ctx.fillText(summary.totalSkeins.toFixed(1), rightX + (hasPrice ? 815 : 930), ty + 27);
    ctx.fillText(
      hasPrice ? `${summary.totalCost.toLocaleString(locale)} ${currency}` : `${summary.totalGrams} ${units.gramShort}`,
      rightX + rightW - 14,
      ty + 27
    );
    ty += 86;

    // Parameters card
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#d8dfe8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(rightX, ty, rightW, 250, 14);
    else ctx.rect(rightX, ty, rightW, 250);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#162032';
    ctx.font = '700 23px system-ui, -apple-system, sans-serif';
    ctx.fillText(isEn ? 'Gauge & print specifications' : 'Параметры расчёта и вязки', rightX + 26, ty + 24);

    const specLines = isEn
      ? [
          `Gauge: ${yarn.cols10} st × ${yarn.rows10} rows per 10 cm`,
          `Consumption per 100 st: ${yarn.meters100} m  ·  Reserve: +${yarn.reservePct}%`,
          `Skein specs: ${yarn.skeinMeters} m / ${yarn.skeinGrams} g${hasPrice ? ` · ${currency}${yarn.skeinPrice}` : ''}`,
          `Cell ratio: ${settings.aspect.toFixed(2)}  ·  ${modeNote}`,
          `PDF contents: ${tiles.length} tiled chart pages, ${instrPages.length} instruction pages`,
        ]
      : [
          `Плотность образца: ${yarn.cols10} ст. × ${yarn.rows10} рядов в 10 см`,
          `Расход на 100 столбиков: ${yarn.meters100} м  ·  Запас на хвостики: +${yarn.reservePct}%`,
          `Параметры мотка: ${yarn.skeinMeters} м / ${yarn.skeinGrams} г${hasPrice ? ` · ${yarn.skeinPrice} ₽` : ''}`,
          `Пропорция клетки: ${settings.aspect.toFixed(2)}  ·  ${modeNote}`,
          `В комплекте PDF: ${tiles.length} стр. детальной сетки, ${instrPages.length} стр. описаний рядов`,
        ];
    ctx.fillStyle = '#334155';
    ctx.font = '500 21px system-ui, -apple-system, sans-serif';
    specLines.forEach((line, idx) => {
      ctx.fillText(line, rightX + 26, ty + 70 + idx * 34);
    });

    const footerUrlRect = drawPdfFooter(ctx, W, H, title, 1, totalPages, lang, logoImg);
    doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 297, 210);
    if (headerUrlRect.w > 0) addPdfLinkPx(doc, headerUrlRect, W, H, 297, 210);
    addPdfLinkPx(doc, footerUrlRect, W, H, 297, 210);
  }

  /* ---------- PAGE 2+: Детальная сетка по фрагментам (A4 Landscape) ---------- */
  tiles.forEach((tile, idx) => {
    doc.addPage('a4', 'landscape');
    const pageNum = 2 + idx;
    const { cv, ctx, W, H } = createA4Canvas(true);

    const tw = tile.cEnd - tile.cStart + 1;
    const th = tile.rEnd - tile.rStart + 1;

    ctx.fillStyle = '#266b47';
    ctx.fillRect(0, 0, W, 14);

    ctx.fillStyle = '#162032';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isEn
        ? `Chart · Tile ${idx + 1} of ${tiles.length}`
        : `Схема · Фрагмент ${idx + 1} из ${tiles.length}`,
      96,
      40
    );
    ctx.fillStyle = '#5b687c';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isEn
        ? `Stitches ${tile.cStart + 1}–${tile.cEnd + 1}  ·  Rows ${tile.rStart + 1}–${tile.rEnd + 1} (bottom to top)  ·  Sector ${tile.colTileIdx}/${tile.totalCols} across, ${tile.rowTileIdx}/${tile.totalRows} up`
        : `Столбики ${tile.cStart + 1}–${tile.cEnd + 1}  ·  Ряды ${tile.rStart + 1}–${tile.rEnd + 1} (снизу вверх)  ·  Сектор ${tile.colTileIdx}/${tile.totalCols} по ширине, ${tile.rowTileIdx}/${tile.totalRows} по высоте`,
      96,
      86
    );

    // Draw grid tile
    const areaX = 110;
    const areaY = 162;
    const areaW = W - 220;
    const areaH = H - 280;
    const cw = Math.min(areaW / tw, areaH / (th * settings.aspect));
    const ch = cw * settings.aspect;
    const drawW = tw * cw;
    const drawH = th * ch;
    const ox = areaX + (areaW - drawW) / 2;
    const oy = areaY + (areaH - drawH) / 2;

    // Source subrect in offscreen canvas (row 0 in offscreen is TOP = height-1)
    const srcY = height - 1 - tile.rEnd;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, tile.cStart, srcY, tw, th, ox, oy, drawW, drawH);

    // Fine grid lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= tw; c++) {
      const x = ox + c * cw;
      ctx.moveTo(x, oy);
      ctx.lineTo(x, oy + drawH);
    }
    for (let r = 0; r <= th; r++) {
      const y = oy + r * ch;
      ctx.moveTo(ox, y);
      ctx.lineTo(ox + drawW, y);
    }
    ctx.stroke();

    // Major lines & crisp coordinate labels on all 4 sides
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#162032';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.beginPath();
    ctx.textAlign = 'center';
    for (let c = tile.cStart; c <= tile.cEnd + 1; c++) {
      if (c % major === 0 || c === tile.cStart || c === tile.cEnd + 1) {
        const x = ox + (c - tile.cStart) * cw;
        if (c > tile.cStart && c <= tile.cEnd) {
          ctx.moveTo(x, oy);
          ctx.lineTo(x, oy + drawH);
        }
        if (c > 0 && c <= width && (c % 5 === 0 || c === tile.cStart + 1 || c === tile.cEnd + 1)) {
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(c), x, oy - 16);
          ctx.textBaseline = 'top';
          ctx.fillText(String(c), x, oy + drawH + 16);
        }
      }
    }
    ctx.textBaseline = 'middle';
    for (let r = tile.rStart; r <= tile.rEnd + 1; r++) {
      if (r % major === 0 || r === tile.rStart || r === tile.rEnd + 1) {
        const y = oy + (tile.rEnd + 1 - r) * ch;
        if (r > tile.rStart && r <= tile.rEnd) {
          ctx.moveTo(ox, y);
          ctx.lineTo(ox + drawW, y);
        }
        if (r > 0 && r <= height) {
          ctx.textAlign = 'right';
          ctx.fillText(String(r), ox - 16, y);
          ctx.textAlign = 'left';
          ctx.fillText(String(r), ox + drawW + 16, y);
        }
      }
    }
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, drawW, drawH);

    const footerUrlRect = drawPdfFooter(ctx, W, H, title, pageNum, totalPages, lang, logoImg);
    doc.addImage(cv.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 297, 210);
    addPdfLinkPx(doc, footerUrlRect, W, H, 297, 210);
  });

  /* ---------- LAST PAGE(S): Пошаговая текстовая инструкция (A4 Portrait) ---------- */
  instrPages.forEach((items, pIdx) => {
    doc.addPage('a4', 'portrait');
    const pageNum = 2 + tiles.length + pIdx;
    const { cv, ctx, W, H } = createA4Canvas(false);

    ctx.fillStyle = '#1f3b5c';
    ctx.fillRect(0, 0, W, 14);

    ctx.fillStyle = '#162032';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isEn
        ? `Written row instructions (${pIdx + 1}/${instrPages.length})`
        : `Текстовое описание рядов (${pIdx + 1}/${instrPages.length})`,
      84,
      48
    );
    ctx.fillStyle = '#5b687c';
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isEn
        ? `Bottom to top · ${modeNote} · Consecutive solid rows grouped`
        : `Счёт снизу вверх · ${modeNote} · Однотонные ряды объединены`,
      84,
      98
    );

    let curY = INSTR_START_Y;
    items.forEach((entry, idx) => {
      const it = entry.item;
      const boxH = entry.height;
      ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
      ctx.fillRect(INSTR_MARGIN_X, curY, INSTR_BOX_W, boxH);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(INSTR_MARGIN_X, curY, INSTR_BOX_W, boxH);

      ctx.textBaseline = 'middle';
      if (it.kind === 'range') {
        const midY = curY + boxH / 2;
        ctx.fillStyle = it.hex;
        ctx.fillRect(INSTR_MARGIN_X + 16, midY - 11, 22, 22);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.strokeRect(INSTR_MARGIN_X + 16, midY - 11, 22, 22);
        ctx.fillStyle = '#334155';
        ctx.font = '600 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          isEn
            ? `Rows ${it.from}–${it.to}: solid “${it.name}” (${width} st)`
            : `Ряды ${it.from}–${it.to}: полностью «${it.name}» (${width} ст.)`,
          INSTR_MARGIN_X + 52,
          midY
        );
      } else {
        const firstLineMidY = curY + INSTR_PAD_Y + INSTR_LINE_H / 2;
        ctx.fillStyle = it.dir === 'rs' ? '#1f3b5c' : '#266b47';
        ctx.font = '700 19px ui-monospace, monospace';
        const prefix = `${isEn ? 'R' : 'Р'}.${it.row} ${it.dir === 'rs' ? '→' : '←'}`;
        ctx.fillText(prefix, INSTR_MARGIN_X + 16, firstLineMidY);

        ctx.font = '600 18px system-ui, -apple-system, sans-serif';
        for (const cp of entry.chipPositions) {
          const lineMidY = curY + INSTR_PAD_Y + cp.lineIdx * INSTR_LINE_H + INSTR_LINE_H / 2;
          ctx.fillStyle = cp.run.hex;
          ctx.fillRect(cp.rx, lineMidY - 8, 16, 16);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1;
          ctx.strokeRect(cp.rx, lineMidY - 8, 16, 16);
          ctx.fillStyle = '#162032';
          ctx.fillText(cp.label, cp.rx + 22, lineMidY);
        }
      }
      curY += boxH + INSTR_GAP_Y;
    });

    const footerUrlRect = drawPdfFooter(ctx, W, H, title, pageNum, totalPages, lang, logoImg);
    doc.addImage(cv.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 210, 297);
    addPdfLinkPx(doc, footerUrlRect, W, H, 210, 297);
  });

  const safeSlug = `${width}x${height}_${new Date().toISOString().slice(0, 10)}`;
  const filename = `${isEn ? 'pled_pixel_chart' : 'shema_pleda'}_${safeSlug}.pdf`;
  doc.save(filename);
  return { pages: totalPages, filename };
}
