import {
  COOKIE_GRID_NAME,
  COOKIE_LIMIT_BYTES,
  COOKIE_META_NAME,
  COOKIE_SAFE_BUDGET,
  DEFAULT_COLORS,
  DEFAULT_HEIGHT,
  DEFAULT_SETTINGS,
  DEFAULT_TRACKER,
  DEFAULT_WIDTH,
  DEFAULT_YARN,
  LEGACY_KEY_V3,
  LEGACY_KEY_V4,
  STORAGE_KEY_V5,
  buildDefaultBlocks,
  buildInitialBase,
  cloneBlocks,
  cloneColors,
} from './defaults';
import {
  CustomBlock,
  LegacyProjectData,
  PlaidColor,
  PlaidSettings,
  ProjectDataV5,
  StorageStatus,
  TrackerState,
  YarnSettings,
} from '../types/plaid';

/**
 * Compact Run-Length Encoding using base36 tokens separated by commas.
 * Format: "<colorId36>" for run=1, or "<colorId36>x<count36>" for run>1.
 * Very cookie-friendly (only URL-safe ASCII characters, no escaping bloat).
 */
export function encodeRle(grid: Uint16Array): string {
  if (grid.length === 0) return '';
  const parts: string[] = [];
  let prev = grid[0];
  let count = 1;
  for (let i = 1; i < grid.length; i++) {
    const val = grid[i];
    if (val === prev) {
      count++;
    } else {
      parts.push(count === 1 ? prev.toString(36) : `${prev.toString(36)}x${count.toString(36)}`);
      prev = val;
      count = 1;
    }
  }
  parts.push(count === 1 ? prev.toString(36) : `${prev.toString(36)}x${count.toString(36)}`);
  return parts.join(',');
}

export function decodeRle(rle: string, expectedLength: number): Uint16Array {
  const out = new Uint16Array(expectedLength);
  if (!rle) return out;
  let pos = 0;
  const tokens = rle.split(',');
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    const xIdx = tok.indexOf('x');
    let val: number;
    let count: number;
    if (xIdx === -1) {
      val = parseInt(tok, 36);
      count = 1;
    } else {
      val = parseInt(tok.slice(0, xIdx), 36);
      count = parseInt(tok.slice(xIdx + 1), 36);
    }
    if (!Number.isFinite(val) || !Number.isFinite(count) || count <= 0) {
      throw new Error('Повреждены сжатые данные схемы (RLE)');
    }
    const end = Math.min(expectedLength, pos + count);
    out.fill(val, pos, end);
    pos = end;
    if (pos >= expectedLength) break;
  }
  return out;
}

export function byteLength(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return unescape(encodeURIComponent(str)).length;
}

export function clampNum(v: number, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeSettings(raw: Partial<PlaidSettings> | undefined, height: number): PlaidSettings {
  const mirror = raw?.mirror === 'h' || raw?.mirror === 'v' || raw?.mirror === 'hv' ? raw.mirror : 'none';
  return {
    aspect: clampNum(raw?.aspect ?? DEFAULT_SETTINGS.aspect, 0.4, 3, DEFAULT_SETTINGS.aspect),
    showGrid: raw?.showGrid !== false,
    major: Math.round(clampNum(raw?.major ?? DEFAULT_SETTINGS.major, 0, 100, DEFAULT_SETTINGS.major)),
    seam: Math.round(clampNum(raw?.seam ?? DEFAULT_SETTINGS.seam, 0, height, 0)),
    highlightColorId:
      typeof raw?.highlightColorId === 'number' && Number.isFinite(raw.highlightColorId)
        ? raw.highlightColorId
        : null,
    mirror,
    pngLegend: raw?.pngLegend !== false,
    lang: raw?.lang === 'en' ? 'en' : 'ru',
  };
}

export function normalizeYarn(raw: Partial<YarnSettings> | undefined): YarnSettings {
  return {
    cols10: clampNum(raw?.cols10 ?? DEFAULT_YARN.cols10, 1, 100, DEFAULT_YARN.cols10),
    rows10: clampNum(raw?.rows10 ?? DEFAULT_YARN.rows10, 1, 100, DEFAULT_YARN.rows10),
    meters100: clampNum(raw?.meters100 ?? DEFAULT_YARN.meters100, 1, 500, DEFAULT_YARN.meters100),
    skeinMeters: clampNum(raw?.skeinMeters ?? DEFAULT_YARN.skeinMeters, 10, 5000, DEFAULT_YARN.skeinMeters),
    skeinGrams: clampNum(raw?.skeinGrams ?? DEFAULT_YARN.skeinGrams, 10, 2000, DEFAULT_YARN.skeinGrams),
    skeinPrice: clampNum(raw?.skeinPrice ?? DEFAULT_YARN.skeinPrice, 0, 1000000, DEFAULT_YARN.skeinPrice),
    reservePct: clampNum(raw?.reservePct ?? DEFAULT_YARN.reservePct, 0, 100, DEFAULT_YARN.reservePct),
  };
}

export function normalizeTracker(raw: Partial<TrackerState> | undefined, height: number): TrackerState {
  return {
    active: Boolean(raw?.active),
    row: Math.round(clampNum(raw?.row ?? DEFAULT_TRACKER.row, 1, Math.max(1, height), 1)),
    dimOpacity: clampNum(raw?.dimOpacity ?? DEFAULT_TRACKER.dimOpacity, 0.15, 0.85, DEFAULT_TRACKER.dimOpacity),
    startSide: raw?.startSide === 'ws' ? 'ws' : 'rs',
    lockSide: Boolean(raw?.lockSide),
  };
}

export interface HydratedProject {
  name: string;
  width: number;
  height: number;
  settings: PlaidSettings;
  yarn: YarnSettings;
  tracker: TrackerState;
  colors: PlaidColor[];
  customBlocks: CustomBlock[];
  grid: Uint16Array;
}

export function serializeProjectV5(project: HydratedProject): ProjectDataV5 {
  return {
    version: 5,
    name: project.name || `Плед ${project.width}×${project.height}`,
    width: project.width,
    height: project.height,
    settings: project.settings,
    yarn: project.yarn,
    tracker: project.tracker,
    colors: project.colors,
    customBlocks: project.customBlocks,
    rle: encodeRle(project.grid),
  };
}

export function parseProjectData(raw: LegacyProjectData): HydratedProject {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Неверный формат файла проекта');
  }
  const hasRle = typeof raw.rle === 'string';
  const hasGrid = Array.isArray(raw.grid);
  if (!hasRle && !hasGrid) {
    throw new Error('В файле отсутствуют данные сетки');
  }

  let width = parseInt(String(raw.width ?? ''), 10);
  let height = parseInt(String(raw.height ?? ''), 10);

  if (hasGrid && raw.grid) {
    if (!(width > 0 && height > 0 && width * height === raw.grid.length)) {
      if (raw.grid.length === DEFAULT_WIDTH * DEFAULT_HEIGHT) {
        width = DEFAULT_WIDTH;
        height = DEFAULT_HEIGHT;
      } else {
        throw new Error('Размер сетки не совпадает с количеством клеток');
      }
    }
  } else {
    if (!(width >= 1 && width <= 400 && height >= 1 && height <= 400)) {
      throw new Error('Некорректные размеры полотна');
    }
  }

  const grid = hasRle
    ? decodeRle(raw.rle!, width * height)
    : Uint16Array.from(raw.grid!.map((v) => Math.max(0, Math.round(Number(v) || 0))));

  const colors =
    Array.isArray(raw.colors) && raw.colors.length > 0
      ? raw.colors
          .filter((c) => c && typeof c.id === 'number' && typeof c.hex === 'string')
          .map((c) => ({ id: c.id, name: String(c.name || `Цвет ${c.id}`), hex: c.hex }))
      : cloneColors(DEFAULT_COLORS);

  const customBlocks = Array.isArray(raw.customBlocks)
    ? raw.customBlocks
        .filter((b) => b && b.w > 0 && b.h > 0 && Array.isArray(b.cells) && b.cells.length === b.w * b.h)
        .map((b) => ({
          id: Number(b.id) || Date.now(),
          name: String(b.name || `Блок ${b.w}×${b.h}`),
          w: Number(b.w),
          h: Number(b.h),
          cells: b.cells.map((v) => Number(v) || 0),
        }))
    : buildDefaultBlocks();

  return {
    name: typeof (raw as ProjectDataV5).name === 'string'
      ? (raw as ProjectDataV5).name
      : `Плед ${width}×${height}`,
    width,
    height,
    settings: normalizeSettings(raw.settings, height),
    yarn: normalizeYarn(raw.yarn),
    tracker: normalizeTracker(raw.tracker, height),
    colors: colors.length > 0 ? colors : cloneColors(DEFAULT_COLORS),
    customBlocks,
    grid,
  };
}

/* ================= Cookie Helpers ================= */

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const list = document.cookie.split(';');
  for (let i = 0; i < list.length; i++) {
    const part = list[i].trim();
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSec = 31536000): boolean {
  if (typeof document === 'undefined') return false;
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`;
    return readCookie(name) === value;
  } catch {
    return false;
  }
}

function clearCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

export interface CompactCookieMeta {
  v: 1;
  w: number;
  h: number;
  s: PlaidSettings;
  y: YarnSettings;
  t: TrackerState;
  c: PlaidColor[];
  gInCookie: boolean;
  ts: number;
}

export function saveProjectHybrid(project: HydratedProject): StorageStatus {
  const ts = Date.now();
  const v5: ProjectDataV5 = { ...serializeProjectV5(project), savedAt: ts };
  const v5Json = JSON.stringify(v5);
  const rleBytes = byteLength(v5.rle);
  const rawJsonBytes = byteLength(JSON.stringify(Array.from(project.grid)));

  let lsBytes = 0;
  try {
    localStorage.setItem(STORAGE_KEY_V5, v5Json);
    lsBytes = byteLength(v5Json);
  } catch {
    // Quota exceeded or disabled
  }

  // Always save compact metadata & settings into cookie
  const metaObj: CompactCookieMeta = {
    v: 1,
    w: project.width,
    h: project.height,
    s: project.settings,
    y: project.yarn,
    t: project.tracker,
    c: project.colors,
    gInCookie: false,
    ts,
  };

  const baseMetaEncodedLen = byteLength(`${COOKIE_META_NAME}=${encodeURIComponent(JSON.stringify(metaObj))}`);
  const gridPayload = `${project.width}x${project.height}|${v5.rle}`;
  const gridCookieEncodedLen = byteLength(`${COOKIE_GRID_NAME}=${encodeURIComponent(gridPayload)}`);

  let cookieGridStored = false;
  let cookieGridBytes = 0;

  if (baseMetaEncodedLen + gridCookieEncodedLen <= COOKIE_SAFE_BUDGET) {
    metaObj.gInCookie = true;
    const okGrid = writeCookie(COOKIE_GRID_NAME, gridPayload);
    if (okGrid) {
      cookieGridStored = true;
      cookieGridBytes = gridCookieEncodedLen;
    }
  } else {
    clearCookie(COOKIE_GRID_NAME);
  }

  const finalMetaStr = JSON.stringify(metaObj);
  const cookieMetaBytes = byteLength(`${COOKIE_META_NAME}=${encodeURIComponent(finalMetaStr)}`);
  writeCookie(COOKIE_META_NAME, finalMetaStr);

  return {
    cookieMetaBytes,
    cookieGridStored,
    cookieGridBytes,
    cookieTotalBytes: cookieMetaBytes + cookieGridBytes,
    cookieLimitBytes: COOKIE_LIMIT_BYTES,
    rawJsonBytes,
    rleBytes,
    localStorageBytes: lsBytes,
    lastSavedAt: ts,
    source: cookieGridStored ? 'cookie' : 'localStorage',
  };
}

export function loadProjectHybrid(): { project: HydratedProject; status: StorageStatus } {
  const cookieMetaRaw = readCookie(COOKIE_META_NAME);
  const cookieGridRaw = readCookie(COOKIE_GRID_NAME);
  const cookieMetaBytes = cookieMetaRaw ? byteLength(`${COOKIE_META_NAME}=${encodeURIComponent(cookieMetaRaw)}`) : 0;
  const cookieGridBytes = cookieGridRaw ? byteLength(`${COOKIE_GRID_NAME}=${encodeURIComponent(cookieGridRaw)}`) : 0;

  let meta: CompactCookieMeta | null = null;
  if (cookieMetaRaw) {
    try {
      const parsed = JSON.parse(cookieMetaRaw) as CompactCookieMeta;
      if (parsed && parsed.v === 1 && parsed.w > 0 && parsed.h > 0) {
        meta = parsed;
      }
    } catch {
      meta = null;
    }
  }

  // 1. Try localStorage v5 (has full custom blocks + grid)
  let lsRaw: string | null = null;
  try {
    lsRaw = localStorage.getItem(STORAGE_KEY_V5);
    if (lsRaw) {
      const parsedLs = JSON.parse(lsRaw) as LegacyProjectData;
      const project = parseProjectData(parsedLs);
      const lsSavedAt = typeof parsedLs.savedAt === 'number' ? parsedLs.savedAt : 0;
      // Overlay cookie settings ONLY if cookie meta is at least as fresh as localStorage
      if (meta && meta.ts >= lsSavedAt) {
        project.settings = normalizeSettings(meta.s, project.height);
        project.yarn = normalizeYarn(meta.y);
        project.tracker = normalizeTracker(meta.t, project.height);
      }
      const rle = encodeRle(project.grid);
      return {
        project,
        status: {
          cookieMetaBytes,
          cookieGridStored: Boolean(cookieGridRaw),
          cookieGridBytes,
          cookieTotalBytes: cookieMetaBytes + cookieGridBytes,
          cookieLimitBytes: COOKIE_LIMIT_BYTES,
          rawJsonBytes: byteLength(JSON.stringify(Array.from(project.grid))),
          rleBytes: byteLength(rle),
          localStorageBytes: byteLength(lsRaw),
          lastSavedAt: Math.max(lsSavedAt, meta?.ts ?? 0) || null,
          source: cookieGridRaw && meta?.gInCookie ? 'cookie' : 'localStorage',
        },
      };
    }
  } catch {
    // Preserve corrupted raw data in a backup key so it is never silently overwritten
    if (lsRaw) {
      try {
        localStorage.setItem(`${STORAGE_KEY_V5}_corrupt_backup`, lsRaw);
      } catch {
        // Ignore backup quota error
      }
    }
    // Fall through to cookie / legacy
  }

  // 2. Try reconstructing directly from cookie (e.g., if localStorage was cleared!)
  if (meta && cookieGridRaw && cookieGridRaw.includes('|')) {
    try {
      const pipeIdx = cookieGridRaw.indexOf('|');
      const rle = cookieGridRaw.slice(pipeIdx + 1);
      const grid = decodeRle(rle, meta.w * meta.h);
      const project: HydratedProject = {
        name: `Плед ${meta.w}×${meta.h}`,
        width: meta.w,
        height: meta.h,
        settings: normalizeSettings(meta.s, meta.h),
        yarn: normalizeYarn(meta.y),
        tracker: normalizeTracker(meta.t, meta.h),
        colors: Array.isArray(meta.c) && meta.c.length ? meta.c : cloneColors(DEFAULT_COLORS),
        customBlocks: buildDefaultBlocks(),
        grid,
      };
      return {
        project,
        status: {
          cookieMetaBytes,
          cookieGridStored: true,
          cookieGridBytes,
          cookieTotalBytes: cookieMetaBytes + cookieGridBytes,
          cookieLimitBytes: COOKIE_LIMIT_BYTES,
          rawJsonBytes: byteLength(JSON.stringify(Array.from(grid))),
          rleBytes: byteLength(rle),
          localStorageBytes: 0,
          lastSavedAt: meta.ts ?? null,
          source: 'cookie',
        },
      };
    } catch {
      // Fall through to legacy
    }
  }

  // 3. Migrate legacy v4 / v3 localStorage keys from original HTML file
  for (const key of [LEGACY_KEY_V4, LEGACY_KEY_V3]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const project = parseProjectData(JSON.parse(raw));
        const status = saveProjectHybrid(project);
        return { project, status: { ...status, source: 'legacy' } };
      }
    } catch {
      // continue
    }
  }

  // 4. Fresh default blanket (18 rows initial base)
  const fresh: HydratedProject = {
    name: `Плед ${DEFAULT_WIDTH}×${DEFAULT_HEIGHT}`,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    settings: meta ? normalizeSettings(meta.s, DEFAULT_HEIGHT) : { ...DEFAULT_SETTINGS },
    yarn: meta ? normalizeYarn(meta.y) : { ...DEFAULT_YARN },
    tracker: meta ? normalizeTracker(meta.t, DEFAULT_HEIGHT) : { ...DEFAULT_TRACKER },
    colors: cloneColors(DEFAULT_COLORS),
    customBlocks: cloneBlocks(buildDefaultBlocks()),
    grid: buildInitialBase(DEFAULT_WIDTH, DEFAULT_HEIGHT),
  };
  const status = saveProjectHybrid(fresh);
  return { project: fresh, status: { ...status, source: 'default' } };
}

export function clearSavedCookies(): void {
  clearCookie(COOKIE_META_NAME);
  clearCookie(COOKIE_GRID_NAME);
}
