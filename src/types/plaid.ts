export interface PlaidColor {
  id: number;
  name: string;
  hex: string;
}

export type AppLanguage = 'ru' | 'en';

export interface PlaidSettings {
  aspect: number;
  showGrid: boolean;
  major: number;
  seam: number;
  highlightColorId: number | null;
  mirror: MirrorMode;
  pngLegend: boolean;
  lang: AppLanguage;
}

export interface YarnSettings {
  cols10: number;
  rows10: number;
  meters100: number;
  skeinMeters: number;
  skeinGrams: number;
  skeinPrice: number;
  reservePct: number;
}

export interface TrackerState {
  active: boolean;
  row: number; // 1-indexed from bottom
  dimOpacity: number;
  startSide: 'rs' | 'ws';
  lockSide: boolean;
}

export interface CustomBlock {
  id: number;
  name: string;
  w: number;
  h: number;
  cells: number[];
}

export type ToolId =
  | 'rect'
  | 'line'
  | 'cell'
  | 'fill'
  | 'eraser'
  | 'eyedropper'
  | 'pan'
  | 'stamp'
  | 'capture';

export type MirrorMode = 'none' | 'h' | 'v' | 'hv';

export type ResizeAnchor = 'bl' | 'bc' | 'c';

export interface GridPoint {
  r: number;
  c: number;
}

export interface ProjectDataV5 {
  version: 5;
  name: string;
  width: number;
  height: number;
  settings: PlaidSettings;
  yarn: YarnSettings;
  tracker: TrackerState;
  colors: PlaidColor[];
  customBlocks: CustomBlock[];
  rle: string;
  savedAt?: number;
}

export interface LegacyProjectData {
  version?: number;
  width?: number;
  height?: number;
  settings?: Partial<PlaidSettings>;
  yarn?: Partial<YarnSettings>;
  tracker?: Partial<TrackerState>;
  colors?: PlaidColor[];
  customBlocks?: CustomBlock[];
  grid?: number[];
  rle?: string;
  savedAt?: number;
}

export interface StorageStatus {
  cookieMetaBytes: number;
  cookieGridStored: boolean;
  cookieGridBytes: number;
  cookieTotalBytes: number;
  cookieLimitBytes: number;
  rawJsonBytes: number;
  rleBytes: number;
  localStorageBytes: number;
  lastSavedAt: number | null;
  source: 'cookie' | 'localStorage' | 'default' | 'legacy';
}

export interface HistoryEntry {
  width: number;
  height: number;
  colors?: PlaidColor[];
  seam?: number;
  /** Either compact RLE or raw Uint16Array slice for fast undo */
  data: Uint16Array;
  label: string;
}

export interface RectMetrics {
  rMin: number;
  rMax: number;
  cMin: number;
  cMax: number;
  width: number;
  height: number;
  isRatio1to2: boolean;
}

export interface RowInstructionRun {
  colorId: number;
  name: string;
  hex: string;
  count: number;
}

export interface YarnRowResult {
  color: PlaidColor;
  cells: number;
  percent: number;
  metersBase: number;
  metersWithReserve: number;
  skeins: number;
  grams: number;
  cost: number;
}

export interface YarnCalcSummary {
  widthCm: number;
  heightCm: number;
  totalCells: number;
  totalMeters: number;
  totalSkeins: number;
  totalGrams: number;
  totalCost: number;
  rows: YarnRowResult[];
}
