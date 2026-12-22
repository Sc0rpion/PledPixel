import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CustomBlock,
  GridPoint,
  HistoryEntry,
  MirrorMode,
  PlaidColor,
  PlaidSettings,
  RectMetrics,
  ResizeAnchor,
  StorageStatus,
  ToolId,
  TrackerState,
  YarnSettings,
} from './types/plaid';
import { STORAGE_KEY_V5, cloneColors } from './core/defaults';
import {
  clearSavedCookies,
  loadProjectHybrid,
  parseProjectData,
  saveProjectHybrid,
  serializeProjectV5,
} from './core/compression';
import {
  countColors,
  extractSubgrid,
  flipBlockH,
  flipBlockV,
  getMirroredStampPlacements,
  resizeGridData,
  rotateBlock90,
} from './core/gridOps';
import {
  PdfExportOptions,
  exportBlanketPdf,
  exportBlanketPng,
  exportWrittenPatternTxt,
  triggerDownload,
} from './core/exportUtils';
import { getDocumentTitle, getMirrorToast } from './core/i18n';
import { CanvasStage, CanvasStageHandle } from './components/CanvasStage';
import { TopBar } from './components/TopBar';
import { BottomDock } from './components/BottomDock';
import { RowTrackerBar } from './components/RowTrackerBar';
import { SettingsModal } from './components/modals/SettingsModal';
import { ColorModal } from './components/modals/ColorModal';
import { BlocksModal } from './components/modals/BlocksModal';
import { YarnModal } from './components/modals/YarnModal';
import { ImageImportModal } from './components/modals/ImageImportModal';
import { FileMenuModal } from './components/modals/FileMenuModal';
import { HelpModal } from './components/modals/HelpModal';
import { ConfirmDialog } from './components/modals/ConfirmDialog';

const MAX_HISTORY = 35;

export default function App() {
  const initialRef = useRef<ReturnType<typeof loadProjectHybrid> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadProjectHybrid();
  }
  const initProject = initialRef.current.project;

  const gridRef = useRef<Uint16Array>(initProject.grid);
  const canvasRef = useRef<CanvasStageHandle | null>(null);

  const [projectName, setProjectName] = useState(initProject.name);
  const [width, setWidth] = useState(initProject.width);
  const [height, setHeight] = useState(initProject.height);
  const [settings, setSettings] = useState<PlaidSettings>(initProject.settings);
  const [yarn, setYarn] = useState<YarnSettings>(initProject.yarn);
  const [tracker, setTracker] = useState<TrackerState>(initProject.tracker);
  const [colors, setColors] = useState<PlaidColor[]>(initProject.colors);
  const [customBlocks, setCustomBlocks] = useState<CustomBlock[]>(initProject.customBlocks);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(initialRef.current.status);

  const [gridVersion, setGridVersion] = useState(0);
  const [currentColor, setCurrentColor] = useState<number>(
    initProject.colors[1]?.id ?? initProject.colors[0]?.id ?? 0
  );
  const [isEditing, setIsEditing] = useState(false);
  const [currentTool, setCurrentTool] = useState<ToolId>('rect');
  const [activeStamp, setActiveStamp] = useState<CustomBlock | null>(null);
  const [stampPos, setStampPos] = useState<GridPoint | null>(null);
  const [stampSkipBg, setStampSkipBg] = useState(false);

  // Undo / Redo stacks stored in refs + counters for UI buttons
  const undoStackRef = useRef<HistoryEntry[]>([]);
  const redoStackRef = useRef<HistoryEntry[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  // Modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [blocksOpen, setBlocksOpen] = useState(false);
  const [yarnOpen, setYarnOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [colorModalOpen, setColorModalOpen] = useState(false);
  const [editingColor, setEditingColor] = useState<PlaidColor | null>(null);

  // Confirm modal
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Продолжить',
    onConfirm: () => {},
  });

  // Toast
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<number>(0);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2000);
  }, []);

  // Debounced hybrid cookie + localStorage save (dirty-only to prevent stale tabs clobbering newer work)
  const saveTimerRef = useRef<number>(0);
  const isDirtyRef = useRef(false);
  const didMountSaveEffectRef = useRef(false);
  const latestRef = useRef({
    projectName,
    width,
    height,
    settings,
    yarn,
    tracker,
    colors,
    customBlocks,
  });
  latestRef.current = { projectName, width, height, settings, yarn, tracker, colors, customBlocks };

  const persistNow = useCallback((force = false) => {
    window.clearTimeout(saveTimerRef.current);
    if (!force && !isDirtyRef.current) return;
    isDirtyRef.current = false;
    const cur = latestRef.current;
    const status = saveProjectHybrid({
      name: cur.projectName,
      width: cur.width,
      height: cur.height,
      settings: cur.settings,
      yarn: cur.yarn,
      tracker: cur.tracker,
      colors: cur.colors,
      customBlocks: cur.customBlocks,
      grid: gridRef.current,
    });
    setStorageStatus(status);
  }, []);

  const scheduleSave = useCallback(() => {
    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => persistNow(false), 380);
  }, [persistNow]);

  useEffect(() => {
    if (!didMountSaveEffectRef.current) {
      didMountSaveEffectRef.current = true;
      return;
    }
    isDirtyRef.current = true;
    scheduleSave();
  }, [projectName, width, height, settings, yarn, tracker, colors, customBlocks, gridVersion, scheduleSave]);

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
    const onHide = () => {
      if (document.hidden) persistNow(false);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_V5 && e.newValue) {
        isDirtyRef.current = false;
        showToast(
          latestRef.current.settings.lang === 'en'
            ? 'Chart updated in another tab — reload to get the latest version'
            : 'Схема обновлена в другой вкладке — перезагрузите страницу'
        );
      }
    };
    const onPageHide = () => persistNow(false);
    const onBeforeSwReload = () => persistNow(false);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('storage', onStorage);
    window.addEventListener('pled:before-sw-reload', onBeforeSwReload);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pled:before-sw-reload', onBeforeSwReload);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [persistNow, showToast]);

  useEffect(() => {
    document.documentElement.lang = settings.lang;
    document.title = getDocumentTitle(settings.lang);
  }, [settings.lang]);

  const isEn = settings.lang === 'en';

  const colorCounts = useMemo(() => {
    // Recompute whenever gridVersion or colors change
    void gridVersion;
    return countColors(gridRef.current, colors);
  }, [gridVersion, colors]);

  // History helpers
  const pushUndo = useCallback((label: string, snapshot?: Uint16Array) => {
    const entry: HistoryEntry = {
      width: latestRef.current.width,
      height: latestRef.current.height,
      colors: cloneColors(latestRef.current.colors),
      seam: latestRef.current.settings.seam,
      data: snapshot ? snapshot.slice() : gridRef.current.slice(),
      label,
    };
    const u = undoStackRef.current;
    if (u.length >= MAX_HISTORY) u.shift();
    u.push(entry);
    redoStackRef.current = [];
    setUndoCount(u.length);
    setRedoCount(0);
  }, []);

  const handleUndo = useCallback(() => {
    const u = undoStackRef.current;
    const prev = u.pop();
    if (!prev) {
      showToast(latestRef.current.settings.lang === 'en' ? 'Nothing to undo' : 'Нечего отменять');
      return;
    }
    const r = redoStackRef.current;
    r.push({
      width: latestRef.current.width,
      height: latestRef.current.height,
      colors: cloneColors(latestRef.current.colors),
      seam: latestRef.current.settings.seam,
      data: gridRef.current.slice(),
      label: prev.label,
    });
    gridRef.current = prev.data;
    setWidth(prev.width);
    setHeight(prev.height);
    if (prev.colors) setColors(prev.colors);
    if (typeof prev.seam === 'number') {
      const seam = prev.seam;
      setSettings((s) => ({ ...s, seam: Math.min(seam, prev.height) }));
    }
    setTracker((t) => ({ ...t, row: Math.max(1, Math.min(prev.height, t.row)) }));
    setUndoCount(u.length);
    setRedoCount(r.length);
    setGridVersion((v) => v + 1);
    canvasRef.current?.markDirty(null, true);
    showToast(latestRef.current.settings.lang === 'en' ? `Undone: ${prev.label}` : `Отменено: ${prev.label}`);
  }, [showToast]);

  const handleRedo = useCallback(() => {
    const r = redoStackRef.current;
    const next = r.pop();
    if (!next) {
      showToast(latestRef.current.settings.lang === 'en' ? 'Nothing to redo' : 'Нечего повторять');
      return;
    }
    const u = undoStackRef.current;
    u.push({
      width: latestRef.current.width,
      height: latestRef.current.height,
      colors: cloneColors(latestRef.current.colors),
      seam: latestRef.current.settings.seam,
      data: gridRef.current.slice(),
      label: next.label,
    });
    gridRef.current = next.data;
    setWidth(next.width);
    setHeight(next.height);
    if (next.colors) setColors(next.colors);
    if (typeof next.seam === 'number') {
      const seam = next.seam;
      setSettings((s) => ({ ...s, seam: Math.min(seam, next.height) }));
    }
    setTracker((t) => ({ ...t, row: Math.max(1, Math.min(next.height, t.row)) }));
    setUndoCount(u.length);
    setRedoCount(r.length);
    setGridVersion((v) => v + 1);
    canvasRef.current?.markDirty(null, true);
    showToast(latestRef.current.settings.lang === 'en' ? `Redone: ${next.label}` : `Повторено: ${next.label}`);
  }, [showToast]);

  const handleGridMutated = useCallback(
    (msg?: string) => {
      setGridVersion((v) => v + 1);
      if (msg) showToast(msg);
    },
    [showToast]
  );

  // Settings & Resize
  const handleUpdateSettings = useCallback((patch: Partial<PlaidSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateYarn = useCallback((patch: Partial<YarnSettings>) => {
    setYarn((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateTracker = useCallback((patch: Partial<TrackerState>) => {
    setTracker((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRequestResize = useCallback(
    (newW: number, newH: number, anchor: ResizeAnchor) => {
      const en = latestRef.current.settings.lang === 'en';
      const result = resizeGridData(gridRef.current, width, height, newW, newH, anchor);
      const execute = () => {
        pushUndo(en ? `Resize ${newW}×${newH}` : `Размер ${newW}×${newH}`);
        gridRef.current = result.grid;
        setWidth(newW);
        setHeight(newH);
        setSettings((s) => ({
          ...s,
          seam: s.seam > 0 ? Math.max(0, Math.min(newH, s.seam + result.dy)) : 0,
        }));
        setTracker((t) => ({ ...t, row: Math.max(1, Math.min(newH, t.row + result.dy)) }));
        setGridVersion((v) => v + 1);
        canvasRef.current?.markDirty(null, false);
        showToast(en ? `Canvas ${newW}×${newH}` : `Полотно ${newW}×${newH}`);
      };
      if (result.lostCells > 0) {
        setConfirmState({
          open: true,
          title: en ? 'Shrink canvas' : 'Уменьшение полотна',
          message: en
            ? `Shrinking to ${newW}×${newH} will crop ${result.lostCells} filled cells. You can undo this change.`
            : `При уменьшении до ${newW}×${newH} будет обрезано закрашенных клеток: ${result.lostCells}. Отмена будет доступна кнопкой «Отменить».`,
          confirmLabel: en ? 'Shrink' : 'Уменьшить',
          danger: true,
          onConfirm: execute,
        });
      } else {
        execute();
      }
    },
    [width, height, pushUndo, showToast]
  );

  // Palette & Colors
  const handleSaveColor = useCallback(
    (name: string, hex: string, existingId: number | null) => {
      const en = latestRef.current.settings.lang === 'en';
      if (existingId !== null) {
        setColors((prev) => prev.map((c) => (c.id === existingId ? { ...c, name, hex } : c)));
        showToast(en ? `Color “${name}” updated` : `Цвет «${name}» обновлён`);
      } else {
        const nextId = colors.reduce((m, c) => Math.max(m, c.id), 0) + 1;
        setColors((prev) => [...prev, { id: nextId, name, hex }]);
        setCurrentColor(nextId);
        showToast(en ? `Added color “${name}”` : `Добавлен цвет «${name}»`);
      }
    },
    [colors, showToast]
  );

  const handleDeleteColor = useCallback(
    (id: number) => {
      if (id <= 3) return;
      const en = latestRef.current.settings.lang === 'en';
      pushUndo(en ? 'Delete color' : 'Удаление цвета');
      const g = gridRef.current;
      for (let i = 0; i < g.length; i++) if (g[i] === id) g[i] = 0;
      const next = colors.filter((c) => c.id !== id);
      setColors(next);
      if (currentColor === id) setCurrentColor(next[0]?.id ?? 0);
      if (settings.highlightColorId === id) {
        setSettings((s) => ({ ...s, highlightColorId: null }));
      }
      setGridVersion((v) => v + 1);
      canvasRef.current?.markDirty(null, true);
      showToast(en ? 'Color deleted' : 'Цвет удалён');
    },
    [colors, currentColor, settings.highlightColorId, pushUndo, showToast]
  );

  const handleReplaceAllColor = useCallback(
    (fromId: number, toId: number) => {
      if (fromId === toId) return;
      const en = latestRef.current.settings.lang === 'en';
      const g = gridRef.current;
      let hasMatch = false;
      for (let i = 0; i < g.length; i++) {
        if (g[i] === fromId) {
          hasMatch = true;
          break;
        }
      }
      if (!hasMatch) {
        showToast(en ? 'No cells of this color' : 'Клеток этого цвета нет');
        return;
      }
      pushUndo(en ? 'Replace color' : 'Замена цвета');
      let changed = 0;
      for (let i = 0; i < g.length; i++) {
        if (g[i] === fromId) {
          g[i] = toId;
          changed++;
        }
      }
      setGridVersion((v) => v + 1);
      canvasRef.current?.markDirty(null, false);
      showToast(en ? `Replaced cells: ${changed}` : `Заменено клеток: ${changed}`);
    },
    [pushUndo, showToast]
  );

  const handleToggleHighlight = useCallback((id: number) => {
    setSettings((s) => ({
      ...s,
      highlightColorId: s.highlightColorId === id ? null : id,
    }));
  }, []);

  // Blocks & Stamp
  const handleSaveBlock = useCallback(
    (block: CustomBlock) => {
      const en = latestRef.current.settings.lang === 'en';
      setCustomBlocks((prev) => {
        const exists = prev.some((b) => b.id === block.id);
        return exists ? prev.map((b) => (b.id === block.id ? block : b)) : [...prev, block];
      });
      showToast(en ? `Block “${block.name}” saved` : `Блок «${block.name}» сохранён`);
    },
    [showToast]
  );

  const handleDeleteBlock = useCallback(
    (id: number) => {
      const en = latestRef.current.settings.lang === 'en';
      setCustomBlocks((prev) => prev.filter((b) => b.id !== id));
      showToast(en ? 'Block deleted' : 'Блок удалён');
    },
    [showToast]
  );

  const handleInsertBlock = useCallback(
    (block: CustomBlock) => {
      const en = latestRef.current.settings.lang === 'en';
      const center = canvasRef.current?.getVisibleCenterCell() ?? {
        r: Math.floor(height / 2),
        c: Math.floor(width / 2),
      };
      const r = Math.max(0, Math.min(Math.max(0, height - block.h), center.r - Math.floor(block.h / 2)));
      const c = Math.max(0, Math.min(Math.max(0, width - block.w), center.c - Math.floor(block.w / 2)));
      setActiveStamp(block);
      setStampPos({ r, c });
      setStampSkipBg(false);
      setCurrentTool('stamp');
      showToast(
        en
          ? 'Drag & rotate the block, then press “Place”'
          : 'Двигайте и вращайте блок, затем нажмите «Вставить»'
      );
    },
    [height, width, showToast]
  );

  const handleConfirmStamp = useCallback(() => {
    if (!activeStamp || !stampPos) return;
    const en = latestRef.current.settings.lang === 'en';
    pushUndo(en ? `Block “${activeStamp.name}”` : `Блок «${activeStamp.name}»`);
    const g = gridRef.current;
    const placements = getMirroredStampPlacements(
      activeStamp.w,
      activeStamp.h,
      activeStamp.cells,
      stampPos,
      width,
      height,
      settings.mirror
    );
    let minC = width;
    let maxC = -1;
    let minR = height;
    let maxR = -1;
    for (const pl of placements) {
      for (let br = 0; br < activeStamp.h; br++) {
        const r = pl.r + br;
        if (r < 0 || r >= height) continue;
        for (let bc = 0; bc < activeStamp.w; bc++) {
          const c = pl.c + bc;
          if (c < 0 || c >= width) continue;
          const val = pl.cells[br * activeStamp.w + bc] ?? 0;
          if (stampSkipBg && val === 0) continue;
          g[r * width + c] = val;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
        }
      }
    }
    const blockName = activeStamp.name;
    setGridVersion((v) => v + 1);
    if (maxC >= minC && maxR >= minR) {
      canvasRef.current?.markDirty({ rMin: minR, rMax: maxR, cMin: minC, cMax: maxC }, false);
    } else {
      canvasRef.current?.markDirty(null, false);
    }
    setActiveStamp(null);
    setStampPos(null);
    setCurrentTool('rect');
    showToast(
      en
        ? placements.length > 1
          ? `Placed “${blockName}” (×${placements.length} mirrored)`
          : `Placed “${blockName}”`
        : placements.length > 1
          ? `Вставлен блок «${blockName}» (×${placements.length} с симметрией)`
          : `Вставлен блок «${blockName}»`
    );
  }, [activeStamp, stampPos, stampSkipBg, settings.mirror, width, height, pushUndo, showToast]);

  const handleCaptureRegion = useCallback(
    (metrics: RectMetrics) => {
      const en = latestRef.current.settings.lang === 'en';
      if (metrics.width * metrics.height > 3600) {
        showToast(en ? 'Region too large (max 60×60)' : 'Слишком большой фрагмент (макс. 60×60)');
        return;
      }
      const sub = extractSubgrid(gridRef.current, width, metrics);
      const blk: CustomBlock = {
        id: Date.now(),
        name: en ? `Snippet ${sub.w}×${sub.h}` : `Фрагмент ${sub.w}×${sub.h}`,
        w: sub.w,
        h: sub.h,
        cells: sub.cells,
      };
      setCustomBlocks((prev) => [...prev, blk]);
      setCurrentTool('rect');
      setBlocksOpen(true);
      showToast(en ? `Captured block ${sub.w}×${sub.h}` : `Захвачен блок ${sub.w}×${sub.h}`);
    },
    [width, showToast]
  );

  // Image Import
  const handleApplyImportedGrid = useCallback(
    (newGrid: Uint16Array) => {
      const en = latestRef.current.settings.lang === 'en';
      pushUndo(en ? 'Image import' : 'Импорт фото');
      gridRef.current = newGrid;
      setGridVersion((v) => v + 1);
      canvasRef.current?.markDirty(null, false);
      canvasRef.current?.fitView(true);
      showToast(en ? 'Image applied to canvas' : 'Изображение перенесено на полотно');
    },
    [pushUndo, showToast]
  );

  // File I/O
  const handleExportJson = useCallback(() => {
    const en = latestRef.current.settings.lang === 'en';
    const payload = serializeProjectV5({
      name: projectName,
      width,
      height,
      settings,
      yarn,
      tracker,
      colors,
      customBlocks,
      grid: gridRef.current,
    });
    const date = new Date().toISOString().slice(0, 10);
    triggerDownload(
      new Blob([JSON.stringify(payload)], { type: 'application/json' }),
      `${en ? 'pled_pixel' : 'pled'}_${width}x${height}_${date}.json`
    );
    showToast(en ? 'Project saved to .json' : 'Проект сохранён в .json');
  }, [projectName, width, height, settings, yarn, tracker, colors, customBlocks, showToast]);

  const handleImportJsonFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const en = latestRef.current.settings.lang === 'en';
        try {
          const parsed = JSON.parse(String(reader.result));
          const hydrated = parseProjectData(parsed);
          pushUndo(en ? 'Load JSON' : 'Загрузка JSON');
          gridRef.current = hydrated.grid;
          setProjectName(hydrated.name);
          setWidth(hydrated.width);
          setHeight(hydrated.height);
          setSettings(hydrated.settings);
          setYarn(hydrated.yarn);
          setTracker(hydrated.tracker);
          setColors(hydrated.colors);
          setCustomBlocks(hydrated.customBlocks);
          if (!hydrated.colors.some((c) => c.id === currentColor)) {
            setCurrentColor(hydrated.colors[0].id);
          }
          setGridVersion((v) => v + 1);
          canvasRef.current?.markDirty(null, true);
          window.setTimeout(() => canvasRef.current?.fitView(true), 40);
          showToast(hydrated.settings.lang === 'en' ? 'Project loaded' : 'Проект загружен');
        } catch (err) {
          showToast(
            en
              ? `File error: ${err instanceof Error ? err.message : 'unknown format'}`
              : `Ошибка файла: ${err instanceof Error ? err.message : 'неизвестный формат'}`
          );
        }
      };
      reader.readAsText(file);
    },
    [currentColor, pushUndo, showToast]
  );

  const handleExportPdf = useCallback(
    async (opts: PdfExportOptions) => {
      const en = settings.lang === 'en';
      try {
        const res = await exportBlanketPdf(
          gridRef.current,
          width,
          height,
          colors,
          settings,
          yarn,
          tracker,
          projectName,
          opts
        );
        showToast(en ? `PDF saved (${res.pages} p.)` : `PDF сохранён (${res.pages} стр.)`);
      } catch (err) {
        showToast(
          en
            ? `PDF error: ${err instanceof Error ? err.message : 'failed to export'}`
            : `Ошибка PDF: ${err instanceof Error ? err.message : 'не удалось создать'}`
        );
      }
    },
    [width, height, colors, settings, yarn, tracker, projectName, showToast]
  );

  const handleClearAll = useCallback(() => {
    const en = latestRef.current.settings.lang === 'en';
    setConfirmState({
      open: true,
      title: en ? 'Clear entire blanket' : 'Очистить весь плед',
      message: en
        ? 'All filled cells will be reset to the base color. You can undo this action.'
        : 'Все закрашенные клетки будут сброшены на фоновый цвет. Действие можно отменить.',
      confirmLabel: en ? 'Clear' : 'Очистить',
      danger: true,
      onConfirm: () => {
        pushUndo(en ? 'Clear blanket' : 'Очистка пледа');
        gridRef.current.fill(0);
        setGridVersion((v) => v + 1);
        canvasRef.current?.markDirty(null, false);
        showToast(en ? 'Canvas cleared' : 'Полотно очищено');
      },
    });
  }, [pushUndo, showToast]);

  const handleClearCookies = useCallback(() => {
    const en = latestRef.current.settings.lang === 'en';
    clearSavedCookies();
    showToast(
      en
        ? 'Cookies reset (data kept in localStorage)'
        : 'Cookie очищены (данные остались в localStorage)'
    );
    persistNow(true);
  }, [persistNow, showToast]);

  const handleToggleEditing = useCallback(() => {
    const en = latestRef.current.settings.lang === 'en';
    setIsEditing((prev) => {
      const next = !prev;
      if (!next) {
        setActiveStamp(null);
        setStampPos(null);
        setCurrentTool('rect');
        setBlocksOpen(false);
        setImageOpen(false);
        setColorModalOpen(false);
        setSettings((s) => (s.highlightColorId !== null ? { ...s, highlightColorId: null } : s));
        showToast(en ? 'View mode' : 'Режим просмотра');
      } else {
        showToast(en ? 'Edit mode' : 'Режим редактирования');
      }
      return next;
    });
  }, [showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (isEditing && (e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (isEditing && (e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '+' || e.key === '=') {
        canvasRef.current?.zoomBy(1.25);
      } else if (e.key === '-') {
        canvasRef.current?.zoomBy(1 / 1.25);
      } else if (e.key === 'Escape') {
        setSettingsOpen(false);
        setBlocksOpen(false);
        setYarnOpen(false);
        setImageOpen(false);
        setHelpOpen(false);
        setMenuOpen(false);
        setColorModalOpen(false);
        if (currentTool === 'stamp' || currentTool === 'capture') {
          setActiveStamp(null);
          setStampPos(null);
          setCurrentTool('rect');
        }
      } else if (isEditing && currentTool === 'stamp' && activeStamp && stampPos && e.key === 'Enter') {
        e.preventDefault();
        handleConfirmStamp();
      } else if (
        isEditing &&
        currentTool === 'stamp' &&
        activeStamp &&
        stampPos &&
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        const maxR = Math.max(0, height - activeStamp.h);
        const maxC = Math.max(0, width - activeStamp.w);
        setStampPos((prev) => {
          if (!prev) return prev;
          let { r, c } = prev;
          if (e.key === 'ArrowUp') r += step;
          else if (e.key === 'ArrowDown') r -= step;
          else if (e.key === 'ArrowLeft') c -= step;
          else if (e.key === 'ArrowRight') c += step;
          return { r: Math.max(0, Math.min(maxR, r)), c: Math.max(0, Math.min(maxC, c)) };
        });
      } else if (tracker.active && e.key === 'ArrowUp') {
        e.preventDefault();
        setTracker((t) => ({ ...t, row: Math.min(height, t.row + 1) }));
      } else if (tracker.active && e.key === 'ArrowDown') {
        e.preventDefault();
        setTracker((t) => ({ ...t, row: Math.max(1, t.row - 1) }));
      } else if (isEditing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'r') setCurrentTool('rect');
        else if (k === 'l') setCurrentTool('line');
        else if (k === 'b') setCurrentTool('cell');
        else if (k === 'g') setCurrentTool('fill');
        else if (k === 'e') setCurrentTool('eraser');
        else if (k === 'i') setCurrentTool('eyedropper');
        else if (k === 'h') setCurrentTool('pan');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditing, handleUndo, handleRedo, handleConfirmStamp, currentTool, activeStamp, stampPos, tracker.active, width, height]);

  const cycleMirror = useCallback(() => {
    const order: MirrorMode[] = ['none', 'h', 'v', 'hv'];
    setSettings((s) => {
      const next = order[(order.indexOf(s.mirror) + 1) % order.length];
      showToast(getMirrorToast(s.lang, next));
      return { ...s, mirror: next };
    });
  }, [showToast]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#eef1f5]">
      <TopBar
        lang={settings.lang}
        width={width}
        height={height}
        isEditing={isEditing}
        canUndo={undoCount > 0}
        canRedo={redoCount > 0}
        undoCount={undoCount}
        redoCount={redoCount}
        trackerActive={tracker.active}
        onToggleEditing={handleToggleEditing}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleTracker={() => {
          setTracker((t) => {
            const nextActive = !t.active;
            if (nextActive) window.setTimeout(() => canvasRef.current?.focusRow(t.row, true), 30);
            return { ...t, active: nextActive };
          });
        }}
        onOpenBlocks={() => setBlocksOpen(true)}
        onOpenYarn={() => setYarnOpen(true)}
        onOpenImageImport={() => setImageOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
      />

      <main className="relative flex min-h-0 flex-1 flex-col">
        <CanvasStage
          ref={canvasRef}
          gridRef={gridRef}
          width={width}
          height={height}
          gridVersion={gridVersion}
          isEditing={isEditing}
          colors={colors}
          settings={settings}
          tracker={tracker}
          currentColor={currentColor}
          currentTool={isEditing ? currentTool : 'pan'}
          activeStamp={isEditing ? activeStamp : null}
          stampPos={isEditing ? stampPos : null}
          stampSkipBg={stampSkipBg}
          onMoveStamp={setStampPos}
          onBeforeMutate={pushUndo}
          onGridMutated={handleGridMutated}
          onPickColor={(id) => {
            setCurrentColor(id);
            setCurrentTool('rect');
            const found = colors.find((c) => c.id === id);
            showToast(`${isEn ? 'Picked' : 'Пипетка'}: ${found?.name ?? id}`);
          }}
          onCaptureRegion={handleCaptureRegion}
        />

        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-15 z-40 -translate-x-1/2 rounded-full bg-[#162032]/92 px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-lg"
          >
            {toast}
          </div>
        )}
      </main>

      {tracker.active && (
        <RowTrackerBar
          lang={settings.lang}
          gridRef={gridRef}
          gridVersion={gridVersion}
          width={width}
          height={height}
          colors={colors}
          tracker={tracker}
          onChangeRow={(row) => {
            setTracker((t) => ({ ...t, row }));
            canvasRef.current?.focusRow(row, true);
          }}
          onToggleStartSide={() =>
            setTracker((t) => ({ ...t, startSide: t.startSide === 'rs' ? 'ws' : 'rs' }))
          }
          onToggleLockSide={() =>
            setTracker((t) => {
              const nextLock = !t.lockSide;
              showToast(
                isEn
                  ? nextLock
                    ? `Locked: ${t.startSide === 'rs' ? '→ RS' : '← WS'}`
                    : 'Auto-alternate RS / WS'
                  : nextLock
                    ? `Фикс: ${t.startSide === 'rs' ? '→ лицевые' : '← изнаночные'}`
                    : 'Чередование лиц. / изн.'
              );
              return { ...t, lockSide: nextLock };
            })
          }
          onFocusRow={() => canvasRef.current?.focusRow(tracker.row, true)}
          onCopyText={(text) => {
            navigator.clipboard?.writeText(text).then(
              () => showToast(isEn ? 'Row instructions copied' : 'Описание ряда скопировано'),
              () => showToast(isEn ? 'Could not copy' : 'Не удалось скопировать')
            );
          }}
          onClose={() => setTracker((t) => ({ ...t, active: false }))}
        />
      )}

      {isEditing && (
        <BottomDock
          lang={settings.lang}
          colors={colors}
          colorCounts={colorCounts}
          currentColor={currentColor}
          highlightColorId={settings.highlightColorId}
          currentTool={currentTool}
          mirror={settings.mirror}
          activeStamp={activeStamp}
          stampPos={stampPos}
          stampSkipBg={stampSkipBg}
          onSelectColor={(id) => {
            setCurrentColor(id);
            if (currentTool === 'pan' || currentTool === 'stamp') {
              setActiveStamp(null);
              setStampPos(null);
              setCurrentTool('rect');
            }
          }}
          onEditColor={(id) => {
            setEditingColor(id !== null ? colors.find((c) => c.id === id) ?? null : null);
            setColorModalOpen(true);
          }}
          onToggleHighlight={handleToggleHighlight}
          onSelectTool={(t) => {
            if (t !== 'stamp') {
              setActiveStamp(null);
              setStampPos(null);
            }
            setCurrentTool(t);
          }}
          onCycleMirror={cycleMirror}
          onRotateStamp={() => {
            if (!activeStamp) return;
            const rot = rotateBlock90(activeStamp.w, activeStamp.h, activeStamp.cells);
            setActiveStamp({ ...activeStamp, w: rot.w, h: rot.h, cells: rot.cells });
            setStampPos((prev) => {
              if (!prev) return prev;
              const maxR = Math.max(0, height - rot.h);
              const maxC = Math.max(0, width - rot.w);
              return {
                r: Math.max(0, Math.min(maxR, prev.r)),
                c: Math.max(0, Math.min(maxC, prev.c)),
              };
            });
          }}
          onFlipStampH={() => {
            if (!activeStamp) return;
            setActiveStamp({
              ...activeStamp,
              cells: flipBlockH(activeStamp.w, activeStamp.h, activeStamp.cells),
            });
          }}
          onFlipStampV={() => {
            if (!activeStamp) return;
            setActiveStamp({
              ...activeStamp,
              cells: flipBlockV(activeStamp.w, activeStamp.h, activeStamp.cells),
            });
          }}
          onToggleStampSkipBg={() => setStampSkipBg((v) => !v)}
          onConfirmStamp={handleConfirmStamp}
          onCancelStamp={() => {
            setActiveStamp(null);
            setStampPos(null);
            setCurrentTool('rect');
          }}
        />
      )}

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        isEditing={isEditing}
        width={width}
        height={height}
        settings={settings}
        yarn={yarn}
        tracker={tracker}
        onUpdateSettings={handleUpdateSettings}
        onUpdateTracker={handleUpdateTracker}
        onRequestResize={handleRequestResize}
        onToast={showToast}
      />

      {isEditing && (
        <ColorModal
          lang={settings.lang}
          open={colorModalOpen}
          onClose={() => setColorModalOpen(false)}
          editingColor={editingColor}
          allColors={colors}
          colorCounts={colorCounts}
          onSave={handleSaveColor}
          onDelete={handleDeleteColor}
          onReplaceAll={handleReplaceAllColor}
        />
      )}

      {isEditing && (
        <BlocksModal
          lang={settings.lang}
          open={blocksOpen}
          onClose={() => setBlocksOpen(false)}
          blocks={customBlocks}
          colors={colors}
          onInsertBlock={handleInsertBlock}
          onSaveBlock={handleSaveBlock}
          onDeleteBlock={handleDeleteBlock}
          onStartCapture={() => {
            setCurrentTool('capture');
            showToast(
              isEn
                ? 'Drag a region on the blanket to save it as a block'
                : 'Выделите область на пледе для сохранения блока'
            );
          }}
        />
      )}

      <YarnModal
        lang={settings.lang}
        open={yarnOpen}
        onClose={() => setYarnOpen(false)}
        width={width}
        height={height}
        colors={colors}
        colorCounts={colorCounts}
        yarn={yarn}
        onUpdateYarn={handleUpdateYarn}
      />

      {isEditing && (
        <ImageImportModal
          lang={settings.lang}
          open={imageOpen}
          onClose={() => setImageOpen(false)}
          width={width}
          height={height}
          colors={colors}
          onApplyGrid={handleApplyImportedGrid}
        />
      )}

      <FileMenuModal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        isEditing={isEditing}
        projectName={projectName}
        onChangeName={setProjectName}
        storageStatus={storageStatus}
        settings={settings}
        tracker={tracker}
        onUpdateSettings={handleUpdateSettings}
        onUpdateTracker={handleUpdateTracker}
        onExportJson={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
        onExportPng={() => {
          void exportBlanketPng(gridRef.current, width, height, colors, settings, yarn, projectName);
        }}
        onExportPdf={(opts) => {
          void handleExportPdf(opts);
        }}
        onExportTxt={() =>
          exportWrittenPatternTxt(
            gridRef.current,
            width,
            height,
            colors,
            tracker,
            projectName,
            settings.lang
          )
        }
        onOpenImageImport={() => setImageOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        onClearAll={handleClearAll}
        onClearCookies={handleClearCookies}
      />

      <HelpModal lang={settings.lang} open={helpOpen} onClose={() => setHelpOpen(false)} />

      <ConfirmDialog
        lang={settings.lang}
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
