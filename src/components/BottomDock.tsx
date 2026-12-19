import React from 'react';
import {
  Check,
  FlipHorizontal2,
  FlipVertical2,
  Plus,
  RotateCw,
  X,
  Eye,
  Scissors,
  Square,
  Minus,
  Pencil,
  PaintBucket,
  Eraser,
  Pipette,
  Hand,
} from 'lucide-react';
import { AppLanguage, CustomBlock, GridPoint, MirrorMode, PlaidColor, ToolId } from '../types/plaid';
import { getMirrorButtonLabel, getToolMeta, getUnitLabels } from '../core/i18n';

interface BottomDockProps {
  lang: AppLanguage;
  colors: PlaidColor[];
  colorCounts: Record<number, number>;
  currentColor: number;
  highlightColorId: number | null;
  currentTool: ToolId;
  mirror: MirrorMode;
  activeStamp: CustomBlock | null;
  stampPos: GridPoint | null;
  stampSkipBg: boolean;
  onSelectColor: (id: number) => void;
  onEditColor: (id: number | null) => void;
  onToggleHighlight: (id: number) => void;
  onSelectTool: (tool: ToolId) => void;
  onCycleMirror: () => void;
  onRotateStamp: () => void;
  onFlipStampH: () => void;
  onFlipStampV: () => void;
  onToggleStampSkipBg: () => void;
  onConfirmStamp: () => void;
  onCancelStamp: () => void;
}

const TOOL_ICONS: Record<ToolId, React.FC<{ className?: string }>> = {
  rect: Square,
  line: Minus,
  cell: Pencil,
  fill: PaintBucket,
  eraser: Eraser,
  eyedropper: Pipette,
  capture: Scissors,
  pan: Hand,
  stamp: Square,
};

export const BottomDock: React.FC<BottomDockProps> = ({
  lang,
  colors,
  colorCounts,
  currentColor,
  highlightColorId,
  currentTool,
  mirror,
  activeStamp,
  stampPos,
  stampSkipBg,
  onSelectColor,
  onEditColor,
  onToggleHighlight,
  onSelectTool,
  onCycleMirror,
  onRotateStamp,
  onFlipStampH,
  onFlipStampV,
  onToggleStampSkipBg,
  onConfirmStamp,
  onCancelStamp,
}) => {
  const isEn = lang === 'en';
  const tools = getToolMeta(lang);
  const mirrorLabel = getMirrorButtonLabel(lang, mirror);
  const units = getUnitLabels(lang);

  return (
    <div className="z-20 shrink-0 border-t border-[#d8dfe8] bg-white/96 px-2 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 backdrop-blur-md sm:px-4">
      {/* Interactive confirm-to-place stamp toolbar */}
      {currentTool === 'stamp' && activeStamp && stampPos && (
        <div
          data-testid="stamp-toolbar"
          className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#266b47]/45 bg-[#edf6f1] px-2.5 py-2 text-[12px] font-semibold text-[#1d5739] sm:px-3"
        >
          <div className="min-w-0">
            <div className="truncate font-bold">
              {activeStamp.name} · <span className="font-mono-num">{activeStamp.w}×{activeStamp.h}</span>
            </div>
            <div className="font-mono-num text-[11px] font-medium text-[#2d6a4f]">
              {units.colShort} {stampPos.c + 1} · {units.rowShort} {stampPos.r + 1} —{' '}
              {isEn ? 'drag preview or tap anywhere' : 'тяните блок или нажмите куда угодно'}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onFlipStampH}
              title={isEn ? 'Flip horizontally' : 'Отразить по горизонтали'}
              aria-label={isEn ? 'Flip horizontally' : 'Отразить по горизонтали'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#266b47]/30 bg-white text-[#1d5739] hover:bg-[#f6faf8] cursor-pointer"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onFlipStampV}
              title={isEn ? 'Flip vertically' : 'Отразить по вертикали'}
              aria-label={isEn ? 'Flip vertically' : 'Отразить по вертикали'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#266b47]/30 bg-white text-[#1d5739] hover:bg-[#f6faf8] cursor-pointer"
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRotateStamp}
              title={isEn ? 'Rotate 90°' : 'Повернуть на 90°'}
              aria-label={isEn ? 'Rotate 90 degrees' : 'Повернуть на 90 градусов'}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#266b47]/30 bg-white px-2 text-[12px] font-semibold text-[#1d5739] hover:bg-[#f6faf8] cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">90°</span>
            </button>
            <button
              type="button"
              onClick={onToggleStampSkipBg}
              aria-pressed={stampSkipBg}
              title={
                isEn
                  ? 'Skip background color when placing block'
                  : 'Пропускать фоновый цвет блока при вставке'
              }
              className={`inline-flex h-8 items-center rounded-md border px-2 text-[11.5px] font-semibold whitespace-nowrap cursor-pointer ${
                stampSkipBg
                  ? 'border-[#1f3b5c] bg-[#1f3b5c] text-white'
                  : 'border-[#266b47]/30 bg-white text-[#1d5739] hover:bg-[#f6faf8]'
              }`}
            >
              {isEn ? 'No bg' : 'Без фона'}
            </button>
            <button
              type="button"
              onClick={onCancelStamp}
              aria-label={isEn ? 'Cancel block placement' : 'Отменить вставку блока'}
              title={isEn ? 'Cancel placement (Esc)' : 'Отменить вставку (Esc)'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#d8dfe8] bg-white text-[#b42318] hover:bg-[#fef2f2] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onConfirmStamp}
              data-testid="btn-confirm-stamp"
              className="inline-flex h-8 items-center gap-1 rounded-md bg-[#266b47] px-3 text-[12px] font-bold text-white whitespace-nowrap shadow-sm hover:bg-[#1d5739] cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {isEn ? 'Place' : 'Вставить'}
            </button>
          </div>
        </div>
      )}

      {currentTool === 'capture' && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#1f3b5c]/30 bg-[#f0f4f8] px-3 py-1.5 text-[12.5px] font-semibold text-[#1f3b5c]">
          <span className="truncate">
            {isEn
              ? 'Drag a region on the blanket to save it as a reusable block'
              : 'Выделите область на пледе, чтобы сохранить её как новый блок'}
          </span>
          <button
            type="button"
            onClick={() => onSelectTool('rect')}
            className="inline-flex h-7 items-center rounded-md border border-[#d8dfe8] bg-white px-2.5 text-[12px] font-semibold text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
          >
            {isEn ? 'Cancel' : 'Отмена'}
          </button>
        </div>
      )}

      {/* Unboxed inline color counts */}
      <div className="no-scrollbar mb-1.5 flex items-center gap-3 overflow-x-auto text-[11.5px] text-[#475569]">
        {colors.map((c, idx) => {
          const isHl = highlightColorId === c.id;
          return (
            <React.Fragment key={c.id}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#cbd5e1]">
                  ·
                </span>
              )}
              <button
                type="button"
                onClick={() => onToggleHighlight(c.id)}
                title={
                  isEn
                    ? isHl
                      ? 'Clear color highlight'
                      : `Highlight only "${c.name}" on chart`
                    : isHl
                      ? 'Убрать подсветку цвета'
                      : `Подсветить только «${c.name}» на схеме`
                }
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-1 py-0.5 transition-colors cursor-pointer ${
                  isHl ? 'bg-[#e6eef8] font-bold text-[#1f3b5c]' : 'hover:bg-[#f1f5f9]'
                }`}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-[2px] border border-black/30"
                  style={{ backgroundColor: c.hex }}
                />
                <span>{c.name}</span>
                <span className="font-mono-num font-semibold text-[#162032]">
                  {colorCounts[c.id] || 0}
                </span>
                {isHl && <Eye className="h-3 w-3 text-[#1f3b5c]" />}
              </button>
            </React.Fragment>
          );
        })}
      </div>

      {/* Palette + Tools row */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        {/* Swatch Palette */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
          {colors.map((col) => {
            const selected = col.id === currentColor;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  if (selected && col.id !== 0) onEditColor(col.id);
                  else onSelectColor(col.id);
                }}
                title={
                  selected && col.id !== 0
                    ? isEn
                      ? `${col.name} — tap again to edit RGB`
                      : `${col.name} — нажмите ещё раз для настройки RGB`
                    : `${col.name} (${col.hex})`
                }
                aria-label={isEn ? `Color: ${col.name}` : `Цвет: ${col.name}`}
                aria-pressed={selected}
                className={`relative h-8 w-8 min-w-[32px] rounded-full border-2 transition-transform cursor-pointer ${
                  selected
                    ? 'scale-110 border-[#162032] ring-2 ring-[#162032]/25 ring-offset-1'
                    : 'border-black/25 hover:scale-105'
                }`}
                style={{ backgroundColor: col.hex }}
              />
            );
          })}
          <button
            type="button"
            onClick={() => onEditColor(null)}
            title={isEn ? 'Add new color (RGB)' : 'Добавить новый цвет (RGB)'}
            aria-label={isEn ? 'Add color' : 'Добавить цвет'}
            className="inline-flex h-8 w-8 min-w-[32px] items-center justify-center rounded-full border border-dashed border-[#64748b] bg-[#f8fafc] text-[#334155] transition-colors hover:border-[#1f3b5c] hover:bg-[#eef2f6] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Tool buttons + Mirror symmetry */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          <div className="flex items-center gap-0.5 rounded-lg bg-[#f1f4f8] p-0.5">
            {tools.map(({ id, label, short, keyHint }) => {
              const Icon = TOOL_ICONS[id];
              const active = currentTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTool(id)}
                  title={`${label} (${keyHint})`}
                  aria-label={label}
                  aria-pressed={active}
                  className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer sm:px-2.5 ${
                    active
                      ? 'bg-white text-[#1f3b5c] shadow-sm'
                      : 'text-[#475569] hover:text-[#162032]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{short}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCycleMirror}
            title={
              isEn
                ? 'Drawing symmetry (off / horizontal / vertical / 4-way)'
                : 'Симметрия при рисовании (выкл / гор. / верт. / обе)'
            }
            aria-label={mirrorLabel}
            aria-pressed={mirror !== 'none'}
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              mirror !== 'none'
                ? 'border-[#1f3b5c] bg-[#e6eef8] text-[#1f3b5c]'
                : 'border-[#d8dfe8] bg-white text-[#475569] hover:bg-[#f8fafc]'
            }`}
          >
            {mirror === 'v' ? (
              <FlipVertical2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <FlipHorizontal2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="hidden xl:inline">{mirrorLabel}</span>
            {mirror !== 'none' && <span className="xl:hidden">{mirror === 'h' ? '↔' : mirror === 'v' ? '↕' : '┼'}</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
