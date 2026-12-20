import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Copy, Crosshair, Lock, Unlock, X } from 'lucide-react';
import { AppLanguage, PlaidColor, TrackerState } from '../types/plaid';
import { generateRowInstructions } from '../core/gridOps';

interface RowTrackerBarProps {
  lang: AppLanguage;
  gridRef: React.MutableRefObject<Uint16Array>;
  gridVersion: number;
  width: number;
  height: number;
  colors: PlaidColor[];
  tracker: TrackerState;
  onChangeRow: (row: number) => void;
  onToggleStartSide: () => void;
  onToggleLockSide: () => void;
  onFocusRow: () => void;
  onCopyText: (text: string) => void;
  onClose: () => void;
}

export const RowTrackerBar: React.FC<RowTrackerBarProps> = ({
  lang,
  gridRef,
  gridVersion,
  width,
  height,
  colors,
  tracker,
  onChangeRow,
  onToggleStartSide,
  onToggleLockSide,
  onFocusRow,
  onCopyText,
  onClose,
}) => {
  const isEn = lang === 'en';
  const info = useMemo(
    () =>
      generateRowInstructions(
        gridRef.current,
        width,
        height,
        tracker.row,
        colors,
        tracker.startSide,
        lang,
        tracker.lockSide
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gridRef, gridVersion, width, height, tracker.row, colors, tracker.startSide, tracker.lockSide, lang]
  );

  return (
    <div
      data-testid="row-tracker-bar"
      className="z-20 shrink-0 border-t border-[#266b47]/25 bg-[#f4faf6] px-2 py-2 sm:px-4"
    >
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeRow(Math.max(1, tracker.row - 1))}
            disabled={tracker.row <= 1}
            aria-label={isEn ? 'Previous row' : 'Предыдущий ряд'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#c7dfd0] bg-white text-[#1d5739] hover:bg-[#edf6f1] disabled:opacity-40 cursor-pointer sm:h-8 sm:w-8"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono-num whitespace-nowrap px-0.5 text-center text-[12px] font-bold text-[#1d5739] sm:min-w-[84px] sm:text-[13px]">
            <span className="hidden sm:inline">{isEn ? 'Row ' : 'Ряд '}</span>
            {tracker.row}/{height}
          </span>
          <button
            type="button"
            onClick={() => onChangeRow(Math.min(height, tracker.row + 1))}
            disabled={tracker.row >= height}
            aria-label={isEn ? 'Next row' : 'Следующий ряд'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#c7dfd0] bg-white text-[#1d5739] hover:bg-[#edf6f1] disabled:opacity-40 cursor-pointer sm:h-8 sm:w-8"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="btn-tracker-side"
            onClick={onToggleStartSide}
            title={
              tracker.lockSide
                ? isEn
                  ? 'Switch locked side (right side or wrong side)'
                  : 'Переключить зафиксированную сторону (лицевая или изнаночная)'
                : isEn
                  ? 'Direction of row 1 (right side or wrong side)'
                  : 'Направление 1-го ряда (лицевой или изнаночный)'
            }
            className="inline-flex h-7 shrink-0 items-center rounded-md border border-[#c7dfd0] bg-white px-1.5 text-[11px] font-semibold text-[#1d5739] whitespace-nowrap hover:bg-[#edf6f1] cursor-pointer sm:ml-0.5 sm:h-8 sm:px-2 sm:text-[11.5px]"
          >
            <span className="hidden sm:inline">
              {isEn
                ? info.direction === 'rs'
                  ? '→ Right side'
                  : '← Wrong side'
                : info.direction === 'rs'
                  ? '→ Лицевой'
                  : '← Изнаночный'}
            </span>
            <span className="sm:hidden">
              {isEn
                ? info.direction === 'rs'
                  ? '→ RS'
                  : '← WS'
                : info.direction === 'rs'
                  ? '→ лиц.'
                  : '← изн.'}
            </span>
          </button>

          <button
            type="button"
            data-testid="btn-tracker-lock-side"
            aria-pressed={tracker.lockSide}
            onClick={onToggleLockSide}
            title={
              tracker.lockSide
                ? isEn
                  ? 'Side is locked (same direction for every row). Click to alternate automatically.'
                  : 'Сторона зафиксирована (одинаковое направление для всех рядов). Нажмите для чередования.'
                : isEn
                  ? 'Lock right or wrong side (do not alternate rows)'
                  : 'Зафиксировать лицевую или изнаночную (не чередовать ряды)'
            }
            aria-label={isEn ? 'Lock side' : 'Фикс стороны'}
            className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer sm:h-8 sm:px-2 sm:text-[11.5px] ${
              tracker.lockSide
                ? 'border-[#266b47] bg-[#266b47] text-white hover:bg-[#1d5739]'
                : 'border-[#c7dfd0] bg-white text-[#1d5739] hover:bg-[#edf6f1]'
            }`}
          >
            {tracker.lockSide ? (
              <Lock className="h-3 w-3 shrink-0" />
            ) : (
              <Unlock className="h-3 w-3 shrink-0 opacity-75" />
            )}
            <span>{isEn ? 'Fix' : 'Фикс'}</span>
          </button>
        </div>

        <div className="hidden flex-1 px-2 md:block">
          <input
            type="range"
            min={1}
            max={height}
            value={tracker.row}
            aria-label={isEn ? 'Select active row' : 'Выбор активного ряда'}
            onChange={(e) => onChangeRow(parseInt(e.target.value, 10))}
            className="h-1.5 w-full cursor-pointer accent-[#266b47]"
          />
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onFocusRow}
            title={isEn ? 'Center view on current row' : 'Центрировать вид на текущем ряду'}
            aria-label={isEn ? 'Center on row' : 'Центрировать на ряду'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#c7dfd0] bg-white text-[#1d5739] hover:bg-[#edf6f1] cursor-pointer sm:h-8 sm:w-8"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onCopyText(info.text)}
            title={isEn ? 'Copy row instructions' : 'Скопировать описание ряда'}
            aria-label={isEn ? 'Copy row instructions' : 'Скопировать описание ряда'}
            className="inline-flex h-7 w-7 items-center justify-center gap-1 rounded-md border border-[#c7dfd0] bg-white text-[12px] font-semibold text-[#1d5739] whitespace-nowrap hover:bg-[#edf6f1] cursor-pointer sm:h-8 sm:w-auto sm:px-2.5"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Copy' : 'Копия'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close row tracker' : 'Закрыть трекер рядов'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d8dfe8] bg-white text-[#475569] hover:bg-[#f1f5f9] cursor-pointer sm:h-8 sm:w-8"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable stitch run breakdown */}
      <div className="no-scrollbar mt-1.5 flex items-center gap-2 overflow-x-auto text-[12px] text-[#1f2937]">
        {info.runs.map((run, idx) => (
          <React.Fragment key={`${run.colorId}-${idx}`}>
            {idx > 0 && <span className="text-[#94a3b8]">→</span>}
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
              <span
                className="inline-block h-2.5 w-2.5 rounded-[2px] border border-black/25"
                style={{ backgroundColor: run.hex }}
              />
              <span className="font-mono-num font-bold">{run.count}</span>
              <span className="text-[#475569]">{run.name}</span>
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
