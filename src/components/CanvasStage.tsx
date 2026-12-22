import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  CustomBlock,
  GridPoint,
  PlaidColor,
  PlaidSettings,
  RectMetrics,
  ToolId,
  TrackerState,
} from '../types/plaid';
import {
  DirtyRect,
  bresenhamLine,
  calcRectMetrics,
  floodFill,
  getMirroredCells,
  getMirroredRects,
  getMirroredStampPlacements,
  getRowDirection,
  hexToRgb,
  mergeDirtyRect,
} from '../core/gridOps';
import { getUnitLabels } from '../core/i18n';
import { ZoomIn, ZoomOut, Maximize2, ArrowDownToLine, Crosshair } from 'lucide-react';

const MIN_S = 1.2;
const MAX_S = 64;
const WHITE32 = 0xfff8fafa;

function cl(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function effStep(step: number, px: number): number {
  let e = Math.max(1, step);
  while (e * px < 28) e *= 2;
  return e;
}

export interface CanvasStageHandle {
  fitView: (animate?: boolean) => void;
  focusBottom: (animate?: boolean) => void;
  focusRow: (row1Indexed: number, animate?: boolean) => void;
  zoomBy: (factor: number) => void;
  markDirty: (rect?: DirtyRect | null, rebuildLut?: boolean) => void;
  getVisibleCenterCell: () => GridPoint;
}

interface CanvasStageProps {
  gridRef: React.MutableRefObject<Uint16Array>;
  width: number;
  height: number;
  gridVersion: number;
  isEditing: boolean;
  colors: PlaidColor[];
  settings: PlaidSettings;
  tracker: TrackerState;
  currentColor: number;
  currentTool: ToolId;
  activeStamp: CustomBlock | null;
  stampPos: GridPoint | null;
  stampSkipBg: boolean;
  onMoveStamp: (pos: GridPoint) => void;
  onBeforeMutate: (label: string, snapshot?: Uint16Array) => void;
  onGridMutated: (message?: string) => void;
  onPickColor: (colorId: number) => void;
  onCaptureRegion: (metrics: RectMetrics) => void;
}

export const CanvasStage = forwardRef<CanvasStageHandle, CanvasStageProps>(function CanvasStage(
  {
    gridRef,
    width,
    height,
    gridVersion,
    isEditing,
    colors,
    settings,
    tracker,
    currentColor,
    currentTool,
    activeStamp,
    stampPos,
    stampSkipBg,
    onMoveStamp,
    onBeforeMutate,
    onGridMutated,
    onPickColor,
    onCaptureRegion,
  },
  ref
) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomBadgeRef = useRef<HTMLButtonElement | null>(null);
  const coordTextRef = useRef<HTMLSpanElement | null>(null);

  // Keep latest props in refs so the imperative Canvas/RAF engine never tears down
  const stateRef = useRef({
    width,
    height,
    isEditing,
    colors,
    settings,
    tracker,
    currentColor,
    currentTool,
    activeStamp,
    stampPos,
    stampSkipBg,
    onMoveStamp,
    onBeforeMutate,
    onGridMutated,
    onPickColor,
    onCaptureRegion,
  });
  stateRef.current = {
    width,
    height,
    isEditing,
    colors,
    settings,
    tracker,
    currentColor,
    currentTool,
    activeStamp,
    stampPos,
    stampSkipBg,
    onMoveStamp,
    onBeforeMutate,
    onGridMutated,
    onPickColor,
    onCaptureRegion,
  };

  const engineRef = useRef<{
    v: { x: number; y: number; s: number };
    vp: { w: number; h: number; dpr: number };
    off: HTMLCanvasElement;
    offCtx: CanvasRenderingContext2D | null;
    offImg: ImageData | null;
    offU32: Uint32Array | null;
    lut: Uint32Array;
    lutDirty: boolean;
    fullDirty: boolean;
    dirtyRect: DirtyRect | null;
    raf: number;
    lastT: number;
    anim: null | { fx: number; fy: number; fs: number; tx: number; ty: number; ts: number; t0: number; dur: number };
    inertia: null | { vx: number; vy: number };
    zt: null | { s: number; ax: number; ay: number };
    ptrs: Map<number, { x: number; y: number }>;
    mode: null | 'draw' | 'pan' | 'pinch';
    locked: boolean;
    pinch: { d: number; mx: number; my: number };
    vel: { x: number; y: number; t: number };
    stroke: null | {
      tool: ToolId;
      start: GridPoint;
      cur: GridPoint;
      snap?: Uint16Array;
      changed?: boolean;
      stampOffset?: GridPoint;
    };
    panStartPt: { x: number; y: number } | null;
    hoverCell: GridPoint | null;
    spaceDown: boolean;
    lastZoomText: string;
    lastCoordText: string;
    colorHexMap: Map<number, string>;
    initialized: boolean;
    requestDraw: () => void;
    fitView: (animate?: boolean) => void;
    focusBottom: (animate?: boolean) => void;
    focusRow: (row1: number, animate?: boolean) => void;
    zoomBy: (f: number, ax?: number, ay?: number) => void;
    markDirty: (rect?: DirtyRect | null, rebuildLut?: boolean) => void;
    getVisibleCenterCell: () => GridPoint;
  } | null>(null);

  // Initialize engine once on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const off = document.createElement('canvas');

    const eng = {
      v: { x: 0, y: 0, s: 6 },
      vp: { w: 300, h: 300, dpr: 1 },
      off,
      offCtx: null as CanvasRenderingContext2D | null,
      offImg: null as ImageData | null,
      offU32: null as Uint32Array | null,
      lut: new Uint32Array(1),
      lutDirty: true,
      fullDirty: true,
      dirtyRect: null as DirtyRect | null,
      raf: 0,
      lastT: 0,
      anim: null as null | { fx: number; fy: number; fs: number; tx: number; ty: number; ts: number; t0: number; dur: number },
      inertia: null as null | { vx: number; vy: number },
      zt: null as null | { s: number; ax: number; ay: number },
      ptrs: new Map<number, { x: number; y: number }>(),
      mode: null as null | 'draw' | 'pan' | 'pinch',
      locked: false,
      pinch: { d: 1, mx: 0, my: 0 },
      vel: { x: 0, y: 0, t: 0 },
      stroke: null as null | {
        tool: ToolId;
        start: GridPoint;
        cur: GridPoint;
        snap?: Uint16Array;
        changed?: boolean;
        stampOffset?: GridPoint;
      },
      panStartPt: null as { x: number; y: number } | null,
      hoverCell: null as GridPoint | null,
      spaceDown: false,
      lastZoomText: '',
      lastCoordText: '',
      colorHexMap: new Map<number, string>(),
      initialized: false,
      requestDraw: (() => {}) as () => void,
      fitView: (() => {}) as (animate?: boolean) => void,
      focusBottom: (() => {}) as (animate?: boolean) => void,
      focusRow: (() => {}) as (row1: number, animate?: boolean) => void,
      zoomBy: (() => {}) as (f: number, ax?: number, ay?: number) => void,
      markDirty: (() => {}) as (rect?: DirtyRect | null, rebuildLut?: boolean) => void,
      getVisibleCenterCell: (() => ({ r: 0, c: 0 })) as () => GridPoint,
    };
    engineRef.current = eng;

    const getHex = (id: number) => eng.colorHexMap.get(id) ?? '#fafaf8';
    const sy = () => eng.v.s * stateRef.current.settings.aspect;

    const bounds = (s: number) => {
      const { width: W, height: H, settings } = stateRef.current;
      const pw = W * s;
      const ph = H * s * settings.aspect;
      const m = Math.min(72, eng.vp.w * 0.25, eng.vp.h * 0.25);
      return { minX: m - pw, maxX: eng.vp.w - m, minY: m - ph, maxY: eng.vp.h - m };
    };

    const requestDraw = () => {
      if (!eng.raf) {
        eng.lastT = performance.now();
        eng.raf = requestAnimationFrame(frame);
      }
    };
    eng.requestDraw = requestDraw;

    const markDirty = (rect?: DirtyRect | null, rebuildLut = false) => {
      if (rebuildLut) {
        eng.lutDirty = true;
        eng.fullDirty = true;
      } else if (!rect) {
        eng.fullDirty = true;
      } else if (!eng.fullDirty) {
        if (!eng.dirtyRect) {
          eng.dirtyRect = { ...rect };
        } else {
          eng.dirtyRect.rMin = Math.min(eng.dirtyRect.rMin, rect.rMin);
          eng.dirtyRect.rMax = Math.max(eng.dirtyRect.rMax, rect.rMax);
          eng.dirtyRect.cMin = Math.min(eng.dirtyRect.cMin, rect.cMin);
          eng.dirtyRect.cMax = Math.max(eng.dirtyRect.cMax, rect.cMax);
        }
      }
      requestDraw();
    };
    eng.markDirty = markDirty;

    const buildLut = () => {
      const { colors: cols, settings } = stateRef.current;
      const maxId = cols.reduce((m, c) => Math.max(m, c.id), 0);
      const lut = new Uint32Array(maxId + 1).fill(WHITE32);
      eng.colorHexMap.clear();
      const hl = settings.highlightColorId;
      for (const c of cols) {
        eng.colorHexMap.set(c.id, c.hex);
        let { r, g, b } = hexToRgb(c.hex);
        if (hl !== null && c.id !== hl) {
          // Softly desaturate and lighten non-highlighted colors toward neutral paper
          r = Math.round(r * 0.22 + 235 * 0.78);
          g = Math.round(g * 0.22 + 238 * 0.78);
          b = Math.round(b * 0.22 + 242 * 0.78);
        }
        lut[c.id] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
      }
      eng.lut = lut;
      eng.lutDirty = false;
    };

    const syncOffscreen = () => {
      const { width: W, height: H } = stateRef.current;
      const grid = gridRef.current;
      if (eng.lutDirty) buildLut();

      const sizeChanged = off.width !== W || off.height !== H || !eng.offCtx || !eng.offImg || !eng.offU32;
      if (sizeChanged) {
        off.width = W;
        off.height = H;
        // CPU-backed bitmap: not lost together with the GPU process
        eng.offCtx = off.getContext('2d', { willReadFrequently: true });
        eng.offImg = eng.offCtx!.createImageData(W, H);
        eng.offU32 = new Uint32Array(eng.offImg.data.buffer);
        eng.fullDirty = true;
      }

      const offCtx = eng.offCtx!;
      const offImg = eng.offImg!;
      const offU32 = eng.offU32!;
      const lut = eng.lut;
      const n = lut.length;

      if (eng.fullDirty) {
        for (let r = 0; r < H; r++) {
          const base = (H - 1 - r) * W;
          const src = r * W;
          for (let c = 0; c < W; c++) {
            const id = grid[src + c];
            offU32[base + c] = id < n ? lut[id] : WHITE32;
          }
        }
        offCtx.putImageData(offImg, 0, 0);
        eng.fullDirty = false;
        eng.dirtyRect = null;
      } else if (eng.dirtyRect) {
        const d = eng.dirtyRect;
        const rMin = cl(d.rMin, 0, H - 1);
        const rMax = cl(d.rMax, 0, H - 1);
        const cMin = cl(d.cMin, 0, W - 1);
        const cMax = cl(d.cMax, 0, W - 1);
        for (let r = rMin; r <= rMax; r++) {
          const base = (H - 1 - r) * W;
          const src = r * W;
          for (let c = cMin; c <= cMax; c++) {
            const id = grid[src + c];
            offU32[base + c] = id < n ? lut[id] : WHITE32;
          }
        }
        const imgY = H - 1 - rMax;
        const imgH = rMax - rMin + 1;
        const imgW = cMax - cMin + 1;
        offCtx.putImageData(offImg, 0, 0, cMin, imgY, imgW, imgH);
        eng.dirtyRect = null;
      }
    };

    const drawPill = (
      t: string,
      x: number,
      y: number,
      align: 'left' | 'center' | 'right',
      bg: string,
      fg: string
    ) => {
      ctx.font = '600 10.5px "JetBrains Mono", ui-monospace, monospace';
      const w = ctx.measureText(t).width + 10;
      const lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      ctx.fillStyle = bg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, y - 8, w, 16, 5);
      else ctx.rect(lx, y - 8, w, 16);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(t, lx + 5, y + 0.5);
    };

    const drawStampGhost = (stamp: CustomBlock, base: GridPoint, skipBg: boolean) => {
      const { width: W, height: H, settings, isEditing: editing } = stateRef.current;
      const effectiveMirror = editing ? settings.mirror : 'none';
      const placements = getMirroredStampPlacements(stamp.w, stamp.h, stamp.cells, base, W, H, effectiveMirror);
      const sx = eng.v.s;
      const syy = sy();
      const bw = stamp.w * sx;
      const bh = stamp.h * syy;

      for (const pl of placements) {
        const bx = eng.v.x + pl.c * sx;
        const by = eng.v.y + (H - pl.r - stamp.h) * syy;

        // Subtle translucent backing highlight when skipping background
        if (skipBg) {
          ctx.fillStyle = pl.isPrimary ? 'rgba(38, 107, 71, 0.08)' : 'rgba(31, 59, 92, 0.08)';
          ctx.fillRect(bx, by, bw, bh);
        }

        ctx.globalAlpha = pl.isPrimary ? 0.92 : 0.72;
        for (let br = 0; br < stamp.h; br++) {
          for (let bc = 0; bc < stamp.w; bc++) {
            const val = pl.cells[br * stamp.w + bc];
            if (skipBg && val === 0) continue;
            const r = pl.r + br;
            const c = pl.c + bc;
            if (r < 0 || r >= H || c < 0 || c >= W) continue;
            ctx.fillStyle = getHex(val);
            ctx.fillRect(eng.v.x + c * sx, eng.v.y + (H - 1 - r) * syy, sx + 0.4, syy + 0.4);
          }
        }
        ctx.globalAlpha = 1;

        ctx.strokeStyle = pl.isPrimary ? '#15803d' : 'rgba(31, 59, 92, 0.75)';
        ctx.lineWidth = pl.isPrimary ? 2.2 : 1.75;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.setLineDash([]);

        if (pl.isPrimary) {
          const hs = 6;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 1.8;
          const corners = [
            [bx, by],
            [bx + bw, by],
            [bx, by + bh],
            [bx + bw, by + bh],
          ];
          for (const [cx, cy] of corners) {
            ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
            ctx.strokeRect(cx - hs / 2, cy - hs / 2, hs, hs);
          }

          const u = getUnitLabels(settings.lang);
          drawPill(
            `${u.colShort} ${pl.c + 1} · ${u.rowShort} ${pl.r + 1} (${stamp.w}×${stamp.h})`,
            cl(bx + bw / 2, 70, eng.vp.w - 76),
            by - 14 < 26 ? by + bh + 14 : by - 14,
            'center',
            '#15803d',
            '#ffffff'
          );
        }
      }
    };

    const draw = () => {
      const { width: W, height: H, isEditing: editing, settings, tracker: trk, currentColor, currentTool, activeStamp, stampPos, stampSkipBg } =
        stateRef.current;
      const effectiveMirror = editing ? settings.mirror : 'none';
      if (eng.lutDirty || eng.fullDirty || eng.dirtyRect) syncOffscreen();
      const { w: vw, h: vh, dpr } = eng.vp;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const sx = eng.v.s;
      const syy = sy();
      const x0 = eng.v.x;
      const y0 = eng.v.y;
      const pw = W * sx;
      const ph = H * syy;

      // Fast layered shadow (no slow shadowBlur!) + paper backing
      const ix0 = Math.max(x0, -24);
      const iy0 = Math.max(y0, -24);
      const ix1 = Math.min(x0 + pw, vw + 24);
      const iy1 = Math.min(y0 + ph, vh + 24);
      if (ix1 > ix0 && iy1 > iy0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.fillRect(ix0 + 3, iy0 + 5, ix1 - ix0, iy1 - iy0);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.05)';
        ctx.fillRect(ix0 - 1, iy0 + 2, ix1 - ix0 + 2, iy1 - iy0 + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.max(x0, 0), Math.max(y0, 0), Math.min(x0 + pw, vw) - Math.max(x0, 0), Math.min(y0 + ph, vh) - Math.max(y0, 0));
      }

      const c0 = Math.max(0, Math.floor(-x0 / sx));
      const c1 = Math.min(W, Math.ceil((vw - x0) / sx));
      const d0 = Math.max(0, Math.floor(-y0 / syy));
      const d1 = Math.min(H, Math.ceil((vh - y0) / syy));

      if (c1 > c0 && d1 > d0) {
        ctx.imageSmoothingEnabled = sx < 2.2;
        ctx.drawImage(
          off,
          c0,
          d0,
          c1 - c0,
          d1 - d0,
          x0 + c0 * sx,
          y0 + d0 * syy,
          (c1 - c0) * sx,
          (d1 - d0) * syy
        );

        const xl = x0 + c0 * sx;
        const xr = x0 + c1 * sx;
        const yt = y0 + d0 * syy;
        const yb = y0 + d1 * syy;
        const k0 = H - d1;
        const k1 = H - d0;

        // Fine grid
        if (settings.showGrid && sx >= 4 && syy >= 4) {
          const a = Math.min(1, (Math.min(sx, syy) - 3) / 8) * 0.18;
          ctx.strokeStyle = `rgba(15,23,42,${a.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let c = c0; c <= c1; c++) {
            const x = Math.round(x0 + c * sx) + 0.5;
            ctx.moveTo(x, yt);
            ctx.lineTo(x, yb);
          }
          for (let k = k0; k <= k1; k++) {
            const y = Math.round(y0 + (H - k) * syy) + 0.5;
            ctx.moveTo(xl, y);
            ctx.lineTo(xr, y);
          }
          ctx.stroke();
        }

        // Major grid
        const labels: Array<['c' | 'r', number, number]> = [];
        if (settings.major > 0) {
          const ec = effStep(settings.major, sx);
          const er = effStep(settings.major, syy);
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let c = Math.ceil(c0 / ec) * ec; c <= c1; c += ec) {
            const x = Math.round(x0 + c * sx) + 0.5;
            ctx.moveTo(x, yt);
            ctx.lineTo(x, yb);
            if (c > 0 && c <= W) labels.push(['c', c, x]);
          }
          for (let k = Math.ceil(k0 / er) * er; k <= k1; k += er) {
            const y = Math.round(y0 + (H - k) * syy) + 0.5;
            ctx.moveTo(xl, y);
            ctx.lineTo(xr, y);
            if (k > 0 && k <= H) labels.push(['r', k, y]);
          }
          ctx.stroke();
        }

        // Mirror symmetry guide lines (only visible in Edit mode)
        if (effectiveMirror === 'h' || effectiveMirror === 'hv') {
          const mx = Math.round(x0 + pw / 2) + 0.5;
          ctx.strokeStyle = 'rgba(31, 59, 92, 0.55)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(mx, yt);
          ctx.lineTo(mx, yb);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (effectiveMirror === 'v' || effectiveMirror === 'hv') {
          const my = Math.round(y0 + ph / 2) + 0.5;
          ctx.strokeStyle = 'rgba(31, 59, 92, 0.55)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(xl, my);
          ctx.lineTo(xr, my);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Blanket border
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(x0, y0, pw, ph);

        // Row tracker dim mask
        if (trk.active) {
          const activeIdx = cl(trk.row, 1, H) - 1;
          const rowTopY = y0 + (H - 1 - activeIdx) * syy;
          const rowBotY = rowTopY + syy;
          ctx.fillStyle = `rgba(15, 23, 42, ${trk.dimOpacity.toFixed(2)})`;
          if (rowTopY > y0) ctx.fillRect(x0, y0, pw, Math.max(0, rowTopY - y0));
          if (rowBotY < y0 + ph) ctx.fillRect(x0, rowBotY, pw, Math.max(0, y0 + ph - rowBotY));

          // Highlight active row frame
          ctx.strokeStyle = '#266b47';
          ctx.lineWidth = 2;
          ctx.strokeRect(x0 - 1, rowTopY, pw + 2, syy);

          const dir = getRowDirection(trk.row, trk.startSide, trk.lockSide);
          const u = getUnitLabels(settings.lang);
          const dirText = dir === 'rs' ? `${u.rowShort} ${trk.row} →` : `← ${u.rowShort} ${trk.row}`;
          const pillY = cl(rowBotY + 13, 30, vh - 46);
          drawPill(
            dirText,
            cl(dir === 'rs' ? x0 + 8 : x0 + pw - 8, 52, vw - 66),
            pillY,
            dir === 'rs' ? 'left' : 'right',
            '#266b47',
            '#ffffff'
          );
        }

        // Edge rulers
        for (const [t, n, p] of labels) {
          if (t === 'c' && p > 34 && p < vw - 16) {
            drawPill(String(n), p, 12, 'center', 'rgba(255,255,255,0.92)', '#334155');
          } else if (t === 'r' && p > 24 && p < vh - 44) {
            drawPill(String(n), 6, p, 'left', 'rgba(255,255,255,0.92)', '#334155');
          }
        }
      }

      // Active tool overlay
      const st = eng.stroke;
      if (currentTool === 'stamp' && activeStamp && stampPos) {
        drawStampGhost(activeStamp, stampPos, stampSkipBg);
      } else if (!st) {
        if (editing && eng.hoverCell && sx >= 5 && currentTool !== 'pan') {
          const mirrored = getMirroredCells(eng.hoverCell.r, eng.hoverCell.c, W, H, effectiveMirror);
          mirrored.forEach((mp, idx) => {
            const hx = x0 + mp.c * sx;
            const hy = y0 + (H - 1 - mp.r) * syy;
            if (idx === 0) {
              ctx.strokeStyle = 'rgba(31, 59, 92, 0.72)';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(hx, hy, sx, syy);
            } else {
              ctx.strokeStyle = 'rgba(31, 59, 92, 0.48)';
              ctx.lineWidth = 1.25;
              ctx.setLineDash([3, 2]);
              ctx.strokeRect(hx, hy, sx, syy);
              ctx.setLineDash([]);
            }
          });
        }
      } else if (st.tool === 'rect' || st.tool === 'capture') {
        const m = calcRectMetrics(st.start, st.cur);
        const rx = x0 + m.cMin * sx;
        const ry = y0 + (H - 1 - m.rMax) * syy;
        const rw = m.width * sx;
        const rh = m.height * syy;
        if (st.tool === 'rect') {
          const rects = getMirroredRects(m, W, H, effectiveMirror);
          const strokeColor = m.isRatio1to2 ? '#16a34a' : '#ea580c';
          const hex = getHex(currentColor);
          for (const mr of rects) {
            const mx = x0 + mr.cMin * sx;
            const my = y0 + (H - 1 - mr.rMax) * syy;
            ctx.globalAlpha = mr.isPrimary ? 0.72 : 0.62;
            ctx.fillStyle = hex;
            ctx.fillRect(mx, my, rw, rh);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = mr.isPrimary ? 2 : 1.6;
            if (!mr.isPrimary) ctx.setLineDash([5, 4]);
            ctx.strokeRect(mx, my, rw, rh);
            if (!mr.isPrimary) ctx.setLineDash([]);
          }
          const lbl = `${m.width}×${m.height}${m.isRatio1to2 ? ' (1:2 ✓)' : ''}`;
          drawPill(lbl, cl(rx + rw / 2, 48, vw - 48), ry - 14 < 18 ? ry + rh + 14 : ry - 12, 'center', m.isRatio1to2 ? '#15803d' : '#1f2937', '#fff');
        } else {
          ctx.fillStyle = 'rgba(38, 107, 71, 0.16)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = '#266b47';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(rx, ry, rw, rh);
          ctx.setLineDash([]);
          const u = getUnitLabels(settings.lang);
          drawPill(`${u.blockWord} ${m.width}×${m.height}`, cl(rx + rw / 2, 56, vw - 56), ry - 14 < 18 ? ry + rh + 14 : ry - 12, 'center', '#266b47', '#fff');
        }
      } else if (st.tool === 'line') {
        const pts = bresenhamLine(st.start, st.cur);
        const drawn = new Set<number>();
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = getHex(currentColor);
        for (const p of pts) {
          for (const mp of getMirroredCells(p.r, p.c, W, H, effectiveMirror)) {
            const key = mp.r * W + mp.c;
            if (drawn.has(key)) continue;
            drawn.add(key);
            ctx.fillRect(x0 + mp.c * sx, y0 + (H - 1 - mp.r) * syy, sx + 0.3, syy + 0.3);
          }
        }
        ctx.globalAlpha = 1;
        const m = calcRectMetrics(st.start, st.cur);
        const u = getUnitLabels(settings.lang);
        drawPill(
          `${u.lineWord} · ${pts.length} ${u.cellShort} (${m.width}×${m.height})`,
          cl(x0 + st.cur.c * sx, 68, vw - 68),
          cl(y0 + (H - 1 - st.cur.r) * syy - 16, 22, vh - 18),
          'center',
          '#1e293b',
          '#fff'
        );
      }

      // HUD badges (direct DOM update, zero React re-renders)
      const zoomText = sx >= 10 ? `${Math.round(sx)} px` : `${sx.toFixed(1)} px`;
      if (zoomText !== eng.lastZoomText && zoomBadgeRef.current) {
        zoomBadgeRef.current.textContent = zoomText;
        eng.lastZoomText = zoomText;
      }
      const uHud = getUnitLabels(settings.lang);
      const coordText = eng.hoverCell
        ? `${uHud.colShort} ${eng.hoverCell.c + 1} · ${uHud.rowShort} ${eng.hoverCell.r + 1}`
        : `${W} × ${H}`;
      if (coordText !== eng.lastCoordText && coordTextRef.current) {
        coordTextRef.current.textContent = coordText;
        eng.lastCoordText = coordText;
      }
    };

    const setScaleAt = (ns: number, ax: number, ay: number) => {
      const f = ns / eng.v.s;
      eng.v.x = ax - (ax - eng.v.x) * f;
      eng.v.y = ay - (ay - eng.v.y) * f;
      eng.v.s = ns;
    };

    const animateTo = (tx: number, ty: number, ts: number, dur = 360) => {
      eng.inertia = null;
      eng.zt = null;
      eng.anim = { fx: eng.v.x, fy: eng.v.y, fs: eng.v.s, tx, ty, ts, t0: performance.now(), dur };
      requestDraw();
    };

    const settle = () => {
      const b = bounds(eng.v.s);
      const tx = cl(eng.v.x, b.minX, b.maxX);
      const ty = cl(eng.v.y, b.minY, b.maxY);
      if (Math.abs(tx - eng.v.x) > 0.5 || Math.abs(ty - eng.v.y) > 0.5) {
        animateTo(tx, ty, eng.v.s, 280);
      }
    };

    const frame = (now: number) => {
      eng.raf = 0;
      const dt = Math.min(48, Math.max(1, now - eng.lastT));
      eng.lastT = now;
      let again = false;

      if (eng.anim) {
        const p = Math.min(1, (now - eng.anim.t0) / eng.anim.dur);
        const e = 1 - Math.pow(1 - p, 4);
        eng.v.s = eng.anim.fs * Math.pow(eng.anim.ts / eng.anim.fs, e);
        eng.v.x = eng.anim.fx + (eng.anim.tx - eng.anim.fx) * e;
        eng.v.y = eng.anim.fy + (eng.anim.ty - eng.anim.fy) * e;
        if (p >= 1) eng.anim = null;
        else again = true;
      }

      if (eng.zt) {
        const k = 1 - Math.exp(-dt / 70);
        const ns = eng.v.s + (eng.zt.s - eng.v.s) * k;
        if (Math.abs(ns - eng.zt.s) / eng.zt.s < 0.003) {
          const z = eng.zt;
          eng.zt = null;
          setScaleAt(z.s, z.ax, z.ay);
          settle();
        } else {
          setScaleAt(ns, eng.zt.ax, eng.zt.ay);
          again = true;
        }
      }

      if (eng.inertia) {
        eng.v.x += eng.inertia.vx * dt;
        eng.v.y += eng.inertia.vy * dt;
        const f = Math.exp(-dt / 300);
        eng.inertia.vx *= f;
        eng.inertia.vy *= f;
        const b = bounds(eng.v.s);
        if (eng.v.x < b.minX) { eng.v.x = b.minX; eng.inertia.vx = 0; }
        else if (eng.v.x > b.maxX) { eng.v.x = b.maxX; eng.inertia.vx = 0; }
        if (eng.v.y < b.minY) { eng.v.y = b.minY; eng.inertia.vy = 0; }
        else if (eng.v.y > b.maxY) { eng.v.y = b.maxY; eng.inertia.vy = 0; }
        if (Math.hypot(eng.inertia.vx, eng.inertia.vy) < 0.02) eng.inertia = null;
        else again = true;
      }

      draw();
      if (again) requestDraw();
    };

    const zoomBy = (f: number, ax = eng.vp.w / 2, ay = eng.vp.h / 2) => {
      eng.anim = null;
      eng.inertia = null;
      const base = eng.zt ? eng.zt.s : eng.v.s;
      eng.zt = { s: cl(base * f, MIN_S, MAX_S), ax, ay };
      requestDraw();
    };
    eng.zoomBy = zoomBy;

    const fitView = (animate = true) => {
      const { width: W, height: H, settings } = stateRef.current;
      const s = cl(Math.min((eng.vp.w - 44) / W, (eng.vp.h - 44) / (H * settings.aspect)), MIN_S, MAX_S);
      const tx = (eng.vp.w - W * s) / 2;
      const ty = (eng.vp.h - H * s * settings.aspect) / 2;
      if (animate) animateTo(tx, ty, s, 400);
      else { eng.v.s = s; eng.v.x = tx; eng.v.y = ty; requestDraw(); }
    };
    eng.fitView = fitView;

    const focusBottom = (animate = true) => {
      const { width: W, height: H, settings } = stateRef.current;
      const s = cl(Math.max(6, Math.min(10, (eng.vp.w - 48) / W)), MIN_S, MAX_S);
      const pw = W * s;
      const ph = H * s * settings.aspect;
      const tx = pw + 32 <= eng.vp.w ? (eng.vp.w - pw) / 2 : 24;
      const ty = eng.vp.h - ph - 28;
      if (animate) animateTo(tx, ty, s, 420);
      else { eng.v.s = s; eng.v.x = tx; eng.v.y = ty; requestDraw(); }
    };
    eng.focusBottom = focusBottom;

    const focusRow = (row1: number, animate = true) => {
      const { height: H, settings } = stateRef.current;
      const s = eng.v.s;
      const targetRowIdx = cl(row1, 1, H) - 1;
      const ty = eng.vp.h / 2 - (H - 0.5 - targetRowIdx) * s * settings.aspect;
      if (animate) animateTo(eng.v.x, ty, s, 320);
      else { eng.v.y = ty; requestDraw(); }
    };
    eng.focusRow = focusRow;

    const getVisibleCenterCell = (): GridPoint => {
      const { width: W, height: H } = stateRef.current;
      const c = Math.floor((eng.vp.w / 2 - eng.v.x) / eng.v.s);
      const r = H - 1 - Math.floor((eng.vp.h / 2 - eng.v.y) / sy());
      return { r: cl(r, 0, H - 1), c: cl(c, 0, W - 1) };
    };
    eng.getVisibleCenterCell = getVisibleCenterCell;

    const resizeCanvas = () => {
      const w = stage.clientWidth || 300;
      const h = stage.clientHeight || 300;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      if (eng.initialized) {
        eng.v.x += (w - eng.vp.w) / 2;
        eng.v.y += (h - eng.vp.h) / 2;
      }
      eng.vp.w = w;
      eng.vp.h = h;
      eng.vp.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (!eng.initialized && w > 50 && h > 50) {
        eng.initialized = true;
        focusBottom(false);
      } else {
        requestDraw();
      }
    };

    // Mobile browsers may silently drop canvas bitmaps (background tab, low memory).
    // The grid data stays intact, so re-upload it and repaint.
    const repaintAll = () => {
      if (document.hidden) return;
      eng.fullDirty = true;
      requestDraw();
    };
    off.addEventListener('contextrestored', repaintAll);
    canvas.addEventListener('contextrestored', repaintAll);
    document.addEventListener('visibilitychange', repaintAll);
    window.addEventListener('pageshow', repaintAll);
    window.addEventListener('focus', repaintAll);

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(stage);
    resizeCanvas();

    const cellAt = (px: number, py: number, clamp: boolean): GridPoint | null => {
      const { width: W, height: H } = stateRef.current;
      const c = Math.floor((px - eng.v.x) / eng.v.s);
      const r = H - 1 - Math.floor((py - eng.v.y) / sy());
      if (clamp) return { r: cl(r, 0, H - 1), c: cl(c, 0, W - 1) };
      if (c < 0 || c >= W || r < 0 || r >= H) return null;
      return { r, c };
    };

    const ptFromEvent = (e: PointerEvent | WheelEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const twoPointers = () => {
      const it = eng.ptrs.values();
      return [it.next().value!, it.next().value!];
    };

    const startPinch = () => {
      const [a, b] = twoPointers();
      eng.pinch.d = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      eng.pinch.mx = (a.x + b.x) / 2;
      eng.pinch.my = (a.y + b.y) / 2;
      eng.vel.x = 0;
      eng.vel.y = 0;
      eng.vel.t = 0;
    };

    const paintCellWithMirror = (r: number, c: number, colorId: number) => {
      const { width: W, height: H, settings, isEditing: editing } = stateRef.current;
      const grid = gridRef.current;
      const pts = getMirroredCells(r, c, W, H, editing ? settings.mirror : 'none');
      for (const p of pts) {
        const i = p.r * W + p.c;
        if (grid[i] !== colorId) {
          grid[i] = colorId;
          if (eng.stroke) eng.stroke.changed = true;
          eng.dirtyRect = mergeDirtyRect(eng.dirtyRect, p.r, p.c);
        }
      }
    };

    const cancelStroke = () => {
      if (!eng.stroke) return;
      if ((eng.stroke.tool === 'cell' || eng.stroke.tool === 'eraser') && eng.stroke.changed && eng.stroke.snap) {
        gridRef.current.set(eng.stroke.snap);
        eng.fullDirty = true;
      }
      eng.stroke = null;
      eng.mode = null;
      requestDraw();
    };

    const commitStroke = () => {
      const s = eng.stroke;
      eng.stroke = null;
      if (!s) return;
      const { width: W, height: H, isEditing: editing, settings, currentColor, activeStamp, onBeforeMutate, onGridMutated, onCaptureRegion } =
        stateRef.current;
      const effectiveMirror = editing ? settings.mirror : 'none';
      const grid = gridRef.current;

      const isEn = settings.lang === 'en';
      if (s.tool === 'cell' || s.tool === 'eraser') {
        if (s.changed && s.snap) {
          onBeforeMutate(s.tool === 'eraser' ? (isEn ? 'Eraser' : 'Ластик') : (isEn ? 'Brush' : 'Кисть'), s.snap);
          onGridMutated();
        }
      } else if (s.tool === 'rect') {
        const m = calcRectMetrics(s.start, s.cur);
        onBeforeMutate(isEn ? `Rectangle ${m.width}×${m.height}` : `Прямоугольник ${m.width}×${m.height}`);
        for (let r = m.rMin; r <= m.rMax; r++) {
          for (let c = m.cMin; c <= m.cMax; c++) {
            for (const mp of getMirroredCells(r, c, W, H, effectiveMirror)) {
              grid[mp.r * W + mp.c] = currentColor;
              eng.dirtyRect = mergeDirtyRect(eng.dirtyRect, mp.r, mp.c);
            }
          }
        }
        onGridMutated(
          isEn
            ? `Added block ${m.width}×${m.height}${m.isRatio1to2 ? ' (1:2)' : ''}`
            : `Добавлен блок ${m.width}×${m.height}${m.isRatio1to2 ? ' (1:2)' : ''}`
        );
      } else if (s.tool === 'line') {
        const pts = bresenhamLine(s.start, s.cur);
        onBeforeMutate(isEn ? 'Line' : 'Линия');
        for (const p of pts) {
          for (const mp of getMirroredCells(p.r, p.c, W, H, effectiveMirror)) {
            grid[mp.r * W + mp.c] = currentColor;
            eng.dirtyRect = mergeDirtyRect(eng.dirtyRect, mp.r, mp.c);
          }
        }
        onGridMutated(isEn ? `Line drawn (${pts.length} st)` : `Проведена линия (${pts.length} кл.)`);
      } else if (s.tool === 'capture') {
        const m = calcRectMetrics(s.start, s.cur);
        onCaptureRegion(m);
      }
      requestDraw();
    };

    const onPointerDown = (e: PointerEvent) => {
      const p = ptFromEvent(e);
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      eng.ptrs.set(e.pointerId, { x: p.x, y: p.y });
      eng.anim = null;
      eng.inertia = null;
      eng.zt = null;

      if (eng.ptrs.size === 2) {
        cancelStroke();
        eng.mode = 'pinch';
        eng.locked = true;
        startPinch();
        canvas.classList.add('cursor-grabbing');
        return;
      }
      if (eng.ptrs.size > 2 || eng.locked) return;

      const { currentTool, currentColor, activeStamp, stampPos, width: W, height: H, onBeforeMutate, onGridMutated, onPickColor } =
        stateRef.current;

      const wantsPan = (e.pointerType === 'mouse' && e.button !== 0) || currentTool === 'pan' || eng.spaceDown;
      if (wantsPan) {
        eng.mode = 'pan';
        eng.panStartPt = { x: p.x, y: p.y };
        canvas.classList.add('cursor-grabbing');
        eng.vel.x = 0;
        eng.vel.y = 0;
        eng.vel.t = performance.now();
        return;
      }

      if (currentTool === 'stamp' && activeStamp && stampPos) {
        const c = cellAt(p.x, p.y, true)!;
        const inside =
          c.c >= stampPos.c &&
          c.c < stampPos.c + activeStamp.w &&
          c.r >= stampPos.r &&
          c.r < stampPos.r + activeStamp.h;
        if (inside) {
          // Drag the unconfirmed stamp preview around!
          eng.mode = 'draw';
          eng.stroke = {
            tool: 'stamp',
            start: c,
            cur: c,
            stampOffset: { r: c.r - stampPos.r, c: c.c - stampPos.c },
          };
          canvas.classList.add('cursor-grabbing');
          return;
        }
        // Outside preview: allow panning OR quick tap to teleport preview!
        eng.mode = 'pan';
        eng.panStartPt = { x: p.x, y: p.y };
        canvas.classList.add('cursor-grabbing');
        eng.vel.x = 0;
        eng.vel.y = 0;
        eng.vel.t = performance.now();
        return;
      }

      const cell = cellAt(p.x, p.y, false);
      if (!cell) {
        eng.mode = 'pan';
        canvas.classList.add('cursor-grabbing');
        eng.vel.x = 0;
        eng.vel.y = 0;
        eng.vel.t = performance.now();
        return;
      }

      // Eyedropper or Alt+Click
      if (currentTool === 'eyedropper' || e.altKey) {
        onPickColor(gridRef.current[cell.r * W + cell.c]);
        return;
      }

      // Flood fill
      if (currentTool === 'fill') {
        const snap = gridRef.current.slice();
        const res = floodFill(gridRef.current, W, H, cell.r, cell.c, currentColor);
        if (res.changed > 0 && res.bounds) {
          const isEn = stateRef.current.settings.lang === 'en';
          onBeforeMutate(isEn ? 'Fill' : 'Заливка', snap);
          eng.dirtyRect = res.bounds;
          onGridMutated(isEn ? `Filled ${res.changed} st` : `Залито ${res.changed} кл.`);
          requestDraw();
        }
        return;
      }

      eng.mode = 'draw';
      if (currentTool === 'cell' || currentTool === 'eraser') {
        const col = currentTool === 'eraser' ? 0 : currentColor;
        eng.stroke = { tool: currentTool, start: cell, cur: cell, snap: gridRef.current.slice(), changed: false };
        paintCellWithMirror(cell.r, cell.c, col);
      } else {
        eng.stroke = { tool: currentTool, start: cell, cur: cell };
      }
      requestDraw();
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = ptFromEvent(e);
      const rec = eng.ptrs.get(e.pointerId);
      if (!rec) {
        const nextHover = cellAt(p.x, p.y, false);
        const changed =
          nextHover?.r !== eng.hoverCell?.r || nextHover?.c !== eng.hoverCell?.c;
        if (changed) {
          eng.hoverCell = nextHover;
          requestDraw();
        }
        return;
      }

      const now = performance.now();
      const px = rec.x;
      const py = rec.y;
      rec.x = p.x;
      rec.y = p.y;

      if (eng.mode === 'pinch' && eng.ptrs.size >= 2) {
        const [a, b] = twoPointers();
        const d = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const ns = cl((eng.v.s * d) / eng.pinch.d, MIN_S, MAX_S);
        const f = ns / eng.v.s;
        eng.v.x = mx - (eng.pinch.mx - eng.v.x) * f;
        eng.v.y = my - (eng.pinch.my - eng.v.y) * f;
        eng.v.s = ns;
        const dtm = Math.max(1, now - (eng.vel.t || now - 16));
        eng.vel.x = eng.vel.x * 0.6 + ((mx - eng.pinch.mx) / dtm) * 0.4;
        eng.vel.y = eng.vel.y * 0.6 + ((my - eng.pinch.my) / dtm) * 0.4;
        eng.vel.t = now;
        eng.pinch.d = d;
        eng.pinch.mx = mx;
        eng.pinch.my = my;
        requestDraw();
        return;
      }

      if (eng.mode === 'pan' && eng.ptrs.size === 1) {
        const dx = p.x - px;
        const dy = p.y - py;
        eng.v.x += dx;
        eng.v.y += dy;
        const dtm = Math.max(1, now - (eng.vel.t || now - 16));
        eng.vel.x = eng.vel.x * 0.6 + (dx / dtm) * 0.4;
        eng.vel.y = eng.vel.y * 0.6 + (dy / dtm) * 0.4;
        eng.vel.t = now;
        requestDraw();
        return;
      }

      if (eng.mode === 'draw' && eng.stroke) {
        const cell = cellAt(p.x, p.y, true)!;
        eng.hoverCell = cell;
        if (eng.stroke.tool === 'stamp' && stateRef.current.activeStamp && eng.stroke.stampOffset) {
          const stp = stateRef.current.activeStamp;
          const nextR = cl(cell.r - eng.stroke.stampOffset.r, 0, Math.max(0, stateRef.current.height - stp.h));
          const nextC = cl(cell.c - eng.stroke.stampOffset.c, 0, Math.max(0, stateRef.current.width - stp.w));
          stateRef.current.onMoveStamp({ r: nextR, c: nextC });
        } else if (eng.stroke.tool === 'cell' || eng.stroke.tool === 'eraser') {
          const col = eng.stroke.tool === 'eraser' ? 0 : stateRef.current.currentColor;
          const pts = bresenhamLine(eng.stroke.cur, cell);
          for (const pt of pts) paintCellWithMirror(pt.r, pt.c, col);
        }
        eng.stroke.cur = cell;
        requestDraw();
      }
    };

    const endPointer = (e: PointerEvent, cancelled: boolean) => {
      if (!eng.ptrs.has(e.pointerId)) return;
      eng.ptrs.delete(e.pointerId);
      try { canvas.releasePointerCapture(e.pointerId); } catch {}

      if (eng.mode === 'pinch') {
        if (eng.ptrs.size >= 2) { startPinch(); return; }
        if (eng.ptrs.size === 1) { eng.mode = 'pan'; eng.vel.t = performance.now(); return; }
      }
      if (eng.ptrs.size > 0) return;

      const prevMode = eng.mode;
      const startPt = eng.panStartPt;
      eng.panStartPt = null;
      eng.mode = null;
      eng.locked = false;
      canvas.classList.remove('cursor-grabbing');

      if (prevMode === 'draw') {
        if (cancelled) cancelStroke();
        else commitStroke();
        return;
      }
      if (prevMode === 'pan' || prevMode === 'pinch') {
        // Quick tap outside active stamp preview moves it centered there
        if (
          !cancelled &&
          prevMode === 'pan' &&
          startPt &&
          stateRef.current.currentTool === 'stamp' &&
          stateRef.current.activeStamp
        ) {
          const p = ptFromEvent(e);
          if (Math.hypot(p.x - startPt.x, p.y - startPt.y) < 8) {
            const c = cellAt(p.x, p.y, true);
            if (c) {
              const stp = stateRef.current.activeStamp;
              const nr = cl(c.r - Math.floor(stp.h / 2), 0, Math.max(0, stateRef.current.height - stp.h));
              const nc = cl(c.c - Math.floor(stp.w / 2), 0, Math.max(0, stateRef.current.width - stp.w));
              stateRef.current.onMoveStamp({ r: nr, c: nc });
              return;
            }
          }
        }
        const idle = performance.now() - eng.vel.t;
        const sp = Math.hypot(eng.vel.x, eng.vel.y);
        if (!cancelled && idle < 80 && sp > 0.12) {
          eng.inertia = { vx: eng.vel.x, vy: eng.vel.y };
          requestDraw();
        } else {
          settle();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => endPointer(e, false);
    const onPointerCancel = (e: PointerEvent) => endPointer(e, true);
    const onPointerLeave = () => {
      if (!eng.stroke && eng.hoverCell) {
        eng.hoverCell = null;
        requestDraw();
      }
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = ptFromEvent(e);
      if (e.ctrlKey || e.metaKey || (!e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX) && !e.altKey)) {
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        zoomBy(Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0018)), p.x, p.y);
      } else {
        eng.anim = null;
        eng.inertia = null;
        const dx = e.shiftKey ? e.deltaY : e.deltaX;
        const dy = e.shiftKey ? 0 : e.deltaY;
        eng.v.x -= dx;
        eng.v.y -= dy;
        settle();
        requestDraw();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        eng.spaceDown = true;
        canvas.style.cursor = 'grab';
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        eng.spaceDown = false;
        canvas.style.cursor = stateRef.current.currentTool === 'pan' ? 'grab' : 'crosshair';
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      ro.disconnect();
      off.removeEventListener('contextrestored', repaintAll);
      canvas.removeEventListener('contextrestored', repaintAll);
      document.removeEventListener('visibilitychange', repaintAll);
      window.removeEventListener('pageshow', repaintAll);
      window.removeEventListener('focus', repaintAll);
      if (eng.raf) cancelAnimationFrame(eng.raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gridRef]);

  // Trigger redraws when React visual settings or data version change
  useEffect(() => {
    engineRef.current?.markDirty(null, true);
  }, [colors, settings.highlightColorId]);

  useEffect(() => {
    engineRef.current?.markDirty(null, false);
  }, [width, height, gridVersion]);

  useEffect(() => {
    engineRef.current?.requestDraw();
  }, [isEditing, settings.lang, settings.aspect, settings.showGrid, settings.major, settings.mirror, tracker, activeStamp, stampPos, stampSkipBg, currentTool]);

  useImperativeHandle(ref, () => ({
    fitView: (animate = true) => engineRef.current?.fitView(animate),
    focusBottom: (animate = true) => engineRef.current?.focusBottom(animate),
    focusRow: (row1: number, animate = true) => engineRef.current?.focusRow(row1, animate),
    zoomBy: (factor: number) => engineRef.current?.zoomBy(factor),
    markDirty: (rect?: DirtyRect | null, rebuildLut = false) => engineRef.current?.markDirty(rect, rebuildLut),
    getVisibleCenterCell: () => engineRef.current?.getVisibleCenterCell() ?? { r: 0, c: 0 },
  }));

  const cursorClass =
    currentTool === 'pan'
      ? 'cursor-grab'
      : currentTool === 'eyedropper'
      ? 'cursor-cell'
      : 'cursor-crosshair';

  const isEn = settings.lang === 'en';

  return (
    <div ref={stageRef} className="studio-stage relative flex-1 min-h-0 overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        data-testid="plaid-canvas"
        tabIndex={0}
        aria-label={isEn ? 'Blanket chart canvas' : 'Рабочее полотно схемы пледа'}
        className={`absolute inset-0 block w-full h-full touch-none outline-none ${cursorClass}`}
      />

      {/* Minimal bottom-left canvas HUD (clear of top & left rulers) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-1.5">
        <button
          ref={zoomBadgeRef}
          type="button"
          onClick={() => engineRef.current?.fitView(true)}
          title={isEn ? 'Click to fit entire blanket' : 'Нажмите, чтобы вписать весь плед'}
          aria-label={isEn ? 'Canvas zoom — click to fit entire blanket' : 'Масштаб полотна — нажмите, чтобы вписать весь плед'}
          className="pointer-events-auto font-mono-num rounded-md border border-[#d8dfe8] bg-white/94 px-2 py-1 text-[11px] font-semibold text-[#334155] shadow-sm backdrop-blur-sm transition-colors hover:bg-white cursor-pointer"
        >
          6.0 px
        </button>
        <div
          className="font-mono-num hidden sm:flex items-center gap-1 rounded-md border border-[#d8dfe8] bg-white/92 px-2 py-1 text-[11px] font-medium text-[#5b687c] shadow-sm backdrop-blur-sm"
        >
          <Crosshair className="h-3 w-3 opacity-60" />
          <span ref={coordTextRef}>{width} × {height}</span>
        </div>
      </div>

      {/* Floating view controls */}
      <div className="absolute right-3 bottom-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => engineRef.current?.zoomBy(1.4)}
          title={isEn ? 'Zoom in (+)' : 'Приблизить (+)'}
          aria-label={isEn ? 'Zoom in' : 'Приблизить'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white/94 text-[#162032] shadow-sm backdrop-blur-sm transition-transform hover:bg-white active:scale-95 cursor-pointer"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => engineRef.current?.zoomBy(1 / 1.4)}
          title={isEn ? 'Zoom out (−)' : 'Отдалить (−)'}
          aria-label={isEn ? 'Zoom out' : 'Отдалить'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white/94 text-[#162032] shadow-sm backdrop-blur-sm transition-transform hover:bg-white active:scale-95 cursor-pointer"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => engineRef.current?.fitView(true)}
          title={isEn ? 'Fit entire blanket' : 'Вписать весь плед'}
          aria-label={isEn ? 'Fit entire blanket' : 'Вписать весь плед'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white/94 text-[#162032] shadow-sm backdrop-blur-sm transition-transform hover:bg-white active:scale-95 cursor-pointer"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => engineRef.current?.focusBottom(true)}
          title={isEn ? 'Jump to bottom row' : 'К началу вязания (низ)'}
          aria-label={isEn ? 'Jump to bottom row' : 'К началу вязания'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white/94 text-[#162032] shadow-sm backdrop-blur-sm transition-transform hover:bg-white active:scale-95 cursor-pointer"
        >
          <ArrowDownToLine className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
});
