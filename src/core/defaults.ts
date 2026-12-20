import {
  CustomBlock,
  PlaidColor,
  PlaidSettings,
  TrackerState,
  YarnSettings,
} from '../types/plaid';

export const DEFAULT_WIDTH = 180;
export const DEFAULT_HEIGHT = 200;
export const MAX_GRID_DIM = 400;
export const MAX_CELLS = 160000;
export const COOKIE_LIMIT_BYTES = 4096;
export const COOKIE_SAFE_BUDGET = 3500;
export const PROJECT_URL = 'https://sc0rpion.github.io/PledPixel/';

export const STORAGE_KEY_V5 = 'plaid_project_v5';
export const LEGACY_KEY_V4 = 'plaid_project_v4';
export const LEGACY_KEY_V3 = 'plaid_180x200_project_v3_pinch';

export const COOKIE_META_NAME = 'pled_meta_v1';
export const COOKIE_GRID_NAME = 'pled_grid_v1';

export const SIZE_PRESETS: Array<[number, number]> = [
  [90, 100],
  [120, 150],
  [150, 180],
  [180, 200],
  [200, 220],
  [100, 100],
];

export const DEFAULT_COLORS: PlaidColor[] = [
  { id: 0, name: 'Белый', hex: '#fafaf8' },
  { id: 1, name: 'Жёлтый', hex: '#f2ce30' },
  { id: 2, name: 'Синий', hex: '#264062' },
  { id: 3, name: 'Зелёный', hex: '#2e724e' },
];

export const DEFAULT_SETTINGS: PlaidSettings = {
  aspect: 1,
  showGrid: true,
  major: 10,
  seam: 0,
  highlightColorId: null,
  mirror: 'none',
  pngLegend: true,
  lang: 'ru',
};

export const DEFAULT_YARN: YarnSettings = {
  cols10: 14,
  rows10: 8,
  meters100: 22,
  skeinMeters: 250,
  skeinGrams: 100,
  skeinPrice: 0,
  reservePct: 10,
};

export const DEFAULT_TRACKER: TrackerState = {
  active: false,
  row: 1,
  dimOpacity: 0.52,
  startSide: 'rs',
  lockSide: false,
};

export function buildInitialBase(width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT): Uint16Array {
  const g = new Uint16Array(width * height);
  const fillRect = (r1: number, r2: number, c1: number, c2: number, col: number) => {
    for (let r = r1; r < r2; r++) {
      if (r < 0 || r >= height) continue;
      const rowBase = r * width;
      for (let c = c1; c < c2; c++) {
        if (c >= 0 && c < width) g[rowBase + c] = col;
      }
    }
  };
  fillRect(11, 14, 5, 12, 3);
  fillRect(2, 10, 6, 16, 1);
  fillRect(5, 8, 12, 16, 3);
  fillRect(2, 13, 15, 36, 2);
  fillRect(6, 12, 26, 31, 1);
  fillRect(12, 14, 38, 42, 2);
  fillRect(13, 14, 44, 46, 2);
  fillRect(4, 10, 42, 47, 3);
  fillRect(10, 14, 49, 57, 1);
  fillRect(7, 13, 56, 66, 2);
  fillRect(14, 16, 65, 76, 2);
  fillRect(1, 7, 65, 74, 3);
  fillRect(15, 17, 76, 86, 3);
  fillRect(11, 15, 84, 89, 2);
  fillRect(2, 15, 73, 88, 1);
  fillRect(16, 18, 92, 95, 1);
  fillRect(11, 16, 102, 120, 3);
  fillRect(6, 11, 102, 107, 1);
  fillRect(3, 12, 107, 120, 2);
  fillRect(10, 16, 132, 139, 2);
  fillRect(16, 18, 142, 150, 2);
  fillRect(4, 18, 139, 177, 1);
  fillRect(7, 12, 148, 158, 3);
  fillRect(14, 18, 162, 172, 3);
  return g;
}

export function buildDefaultBlocks(): CustomBlock[] {
  const mk = (id: number, name: string, w: number, h: number, fn: (r: number, c: number) => number): CustomBlock => {
    const cells = new Array<number>(w * h);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        cells[r * w + c] = fn(r, c);
      }
    }
    return { id, name, w, h, cells };
  };
  return [
    mk(1, 'Жёлтый с зелёным центром', 8, 16, (r, c) =>
      r >= 4 && r < 12 && c >= 2 && c < 6 ? 3 : 1
    ),
    mk(2, 'Сине-жёлтый дуэт', 6, 12, (r) => (r < 6 ? 2 : 1)),
    mk(3, 'Шахматка 2×2', 8, 8, (r, c) => ((Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0 ? 2 : 0)),
  ];
}

export function cloneColors(colors: PlaidColor[]): PlaidColor[] {
  return colors.map((c) => ({ ...c }));
}

export function cloneBlocks(blocks: CustomBlock[]): CustomBlock[] {
  return blocks.map((b) => ({ ...b, cells: [...b.cells] }));
}
