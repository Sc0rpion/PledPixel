import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Image,
  FileText,
  FileDown,
  Trash2,
  Cookie,
  HelpCircle,
} from 'lucide-react';
import { Lock, Unlock } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { BrandLogo } from '../BrandLogo';
import { PlaidSettings, StorageStatus, TrackerState } from '../../types/plaid';
import { PdfExportOptions } from '../../core/exportUtils';
import { getUnitLabels } from '../../core/i18n';

interface FileMenuModalProps {
  open: boolean;
  onClose: () => void;
  isEditing: boolean;
  projectName: string;
  onChangeName: (name: string) => void;
  storageStatus: StorageStatus;
  settings: PlaidSettings;
  tracker: TrackerState;
  onUpdateSettings: (patch: Partial<PlaidSettings>) => void;
  onUpdateTracker: (patch: Partial<TrackerState>) => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onExportPng: () => void;
  onExportPdf: (opts: PdfExportOptions) => void;
  onExportTxt: () => void;
  onOpenImageImport: () => void;
  onOpenHelp: () => void;
  onClearAll: () => void;
  onClearCookies: () => void;
}

export const FileMenuModal: React.FC<FileMenuModalProps> = ({
  open,
  onClose,
  isEditing,
  projectName,
  onChangeName,
  storageStatus,
  settings,
  tracker,
  onUpdateSettings,
  onUpdateTracker,
  onExportJson,
  onImportJsonFile,
  onExportPng,
  onExportPdf,
  onExportTxt,
  onOpenImageImport,
  onOpenHelp,
  onClearAll,
  onClearCookies,
}) => {
  const isEn = settings.lang === 'en';
  const units = getUnitLabels(settings.lang);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pdfTiles, setPdfTiles] = useState(true);
  const [pdfInstructions, setPdfInstructions] = useState(true);

  const ratio =
    storageStatus.rawJsonBytes > 0
      ? (storageStatus.rawJsonBytes / Math.max(1, storageStatus.rleBytes)).toFixed(1)
      : '1.0';
  const cookiePct = Math.min(100, Math.round((storageStatus.cookieTotalBytes / storageStatus.cookieLimitBytes) * 100));

  return (
    <ModalShell
      open={open}
      title={isEn ? 'Project file, export & PDF' : 'Файл проекта, экспорт и PDF'}
      onClose={onClose}
      maxWidthClass="max-w-[500px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e5dfd7] bg-[#faf7f4] px-3.5 py-2.5">
          <BrandLogo variant="lockup" lang={settings.lang} />
          <span className="text-[11px] font-medium text-[#6b6259]">
            {isEn ? (isEditing ? 'Edit mode' : 'View mode') : isEditing ? 'Режим правки' : 'Режим просмотра'}
          </span>
        </div>

        <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
          {isEn ? 'Project name' : 'Название проекта'}
          <input
            type="text"
            value={projectName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder={isEn ? 'e.g., Living room blanket' : 'Например: Плед для гостиной'}
            className="rounded-lg border border-[#d8dfe8] px-3 py-2 text-[14px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none"
          />
        </label>

        {/* Project Save / Load (.json) */}
        <section className="flex flex-col gap-2.5 rounded-xl border border-[#1f3b5c]/20 bg-[#f4f7fb] p-3.5">
          <div className="flex flex-col gap-1">
            <div className="text-[12.5px] font-bold text-[#162032]">
              {isEn ? 'Project file (.json)' : 'Файл проекта (.json)'}
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#475569]">
              {isEn
                ? 'Full backup of your chart, palette, custom blocks, and settings. Useful for keeping copies or moving to another device.'
                : 'Полная копия схемы, палитры, блоков и настроек. Поможет сохранить работу на устройство или перенести её в другой браузер.'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="btn-save-project"
              onClick={() => {
                onExportJson();
                onClose();
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#1f3b5c] px-3 text-[12.5px] font-semibold text-white shadow-sm hover:bg-[#172e49] cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              {isEn ? 'Save project' : 'Сохранить проект'}
            </button>
            <button
              type="button"
              data-testid="btn-load-project"
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-3 text-[12.5px] font-semibold text-[#162032] hover:bg-[#f8fafc] cursor-pointer"
            >
              <Upload className="h-4 w-4 shrink-0" />
              {isEn ? 'Load project' : 'Загрузить проект'}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onImportJsonFile(f);
                  onClose();
                }
                e.target.value = '';
              }}
            />
          </div>
        </section>

        {/* Honest Cookie + RLE storage status */}
        <section className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#162032]">
              <Cookie className="h-4 w-4 text-[#1f3b5c]" />
              {isEn ? 'Cookie autosave' : 'Автосохранение в cookie'}
            </span>
            <span className="font-mono-num text-[11.5px] font-semibold text-[#475569]">
              {storageStatus.cookieTotalBytes} / {storageStatus.cookieLimitBytes} {units.byteShort}
            </span>
          </div>

          <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
            <div
              className={`h-full rounded-full transition-all ${
                storageStatus.cookieGridStored ? 'bg-[#266b47]' : 'bg-[#1f3b5c]'
              }`}
              style={{ width: `${Math.max(4, cookiePct)}%` }}
            />
          </div>

          <p className="text-[11.5px] leading-relaxed text-[#475569]">
            {storageStatus.cookieGridStored ? (
              isEn ? (
                <>The entire chart and settings are RLE-compressed directly inside a <strong>cookie</strong>.</>
              ) : (
                <>Вся схема и настройки сжаты (RLE) и помещаются напрямую в <strong>cookie</strong>.</>
              )
            ) : isEn ? (
              <>Settings and palette live in a <strong>cookie</strong>; larger grids are mirrored in <strong>localStorage</strong> (4 KB cookie cap).</>
            ) : (
              <>Настройки и палитра хранятся в <strong>cookie</strong>, а крупная сетка дублируется в <strong>localStorage</strong> (лимит cookie — 4 КБ).</>
            )}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#5b687c]">
            <span className="font-mono-num">RLE: {storageStatus.rleBytes} {units.byteShort}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">JSON: {(storageStatus.rawJsonBytes / 1024).toFixed(1)} {units.kbShort}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{isEn ? `ratio ${ratio}×` : `сжатие ${ratio}×`}</span>
          </div>
        </section>

        {/* PDF Export (Primary print document) */}
        <section className="flex flex-col gap-2.5 rounded-xl border border-[#1f3b5c]/20 bg-[#f4f7fb] p-3.5">
          <div className="text-[12.5px] font-bold text-[#162032]">
            {isEn ? 'Printable PDF report (A4)' : 'PDF для печати и хранения (A4)'}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[#334155]">
            <input
              type="checkbox"
              checked={pdfTiles}
              onChange={(e) => setPdfTiles(e.target.checked)}
              className="h-4 w-4 accent-[#1f3b5c]"
            />
            {isEn
              ? 'Large tiled chart pages with edge coordinates'
              : 'Крупные листы детальной сетки с нумерацией краёв'}
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[#334155]">
            <input
              type="checkbox"
              checked={pdfInstructions}
              onChange={(e) => setPdfInstructions(e.target.checked)}
              className="h-4 w-4 accent-[#1f3b5c]"
            />
            {isEn
              ? tracker.lockSide
                ? `Row-by-row written instructions (all: ${tracker.startSide === 'rs' ? '→ RS' : '← WS'})`
                : 'Row-by-row written instructions (→ RS / ← WS)'
              : tracker.lockSide
                ? `Пошаговое описание рядов (все: ${tracker.startSide === 'rs' ? '→ лиц.' : '← изн.'})`
                : 'Пошаговое текстовое описание рядов (→ лиц. / ← изн.)'}
          </label>

          {/* Row direction mode synced with tracker for PDF & TXT */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#dbe4ee] bg-white/80 px-2.5 py-2">
            <span className="text-[11.5px] font-semibold text-[#334155]">
              {isEn ? 'Rows (PDF & TXT):' : 'Ряды (PDF и TXT):'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="btn-export-side"
                onClick={() =>
                  onUpdateTracker({ startSide: tracker.startSide === 'rs' ? 'ws' : 'rs' })
                }
                className="inline-flex h-7 items-center rounded-md border border-[#d8dfe8] bg-white px-2 text-[11.5px] font-semibold text-[#162032] hover:bg-[#f1f4f8] cursor-pointer"
              >
                {tracker.lockSide
                  ? isEn
                    ? tracker.startSide === 'rs'
                      ? '→ All RS'
                      : '← All WS'
                    : tracker.startSide === 'rs'
                      ? '→ Все лиц.'
                      : '← Все изн.'
                  : isEn
                    ? tracker.startSide === 'rs'
                      ? 'Row 1: → RS'
                      : 'Row 1: ← WS'
                    : tracker.startSide === 'rs'
                      ? '1-й: → лиц.'
                      : '1-й: ← изн.'}
              </button>
              <button
                type="button"
                data-testid="btn-export-lock-side"
                aria-pressed={tracker.lockSide}
                onClick={() => onUpdateTracker({ lockSide: !tracker.lockSide })}
                title={
                  isEn
                    ? 'Lock direction so PDF and TXT do not alternate rows'
                    : 'Зафиксировать сторону, чтобы PDF и TXT не чередовали ряды'
                }
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  tracker.lockSide
                    ? 'border-[#266b47] bg-[#266b47] text-white hover:bg-[#1d5739]'
                    : 'border-[#d8dfe8] bg-white text-[#334155] hover:bg-[#f1f4f8]'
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
          </div>
          <button
            type="button"
            data-testid="btn-export-pdf"
            onClick={() => {
              onExportPdf({ includeTiles: pdfTiles, includeInstructions: pdfInstructions });
              onClose();
            }}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1f3b5c] px-4 text-[13px] font-bold text-white shadow-sm hover:bg-[#172e49] cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            {isEn ? 'Save PDF' : 'Сохранить PDF'}
          </button>
        </section>

        {/* Other exports */}
        <div className="flex flex-col gap-2">
          <label className="flex cursor-pointer items-center justify-between text-[12px] font-semibold text-[#334155]">
            <span>{isEn ? 'Include legend & yarn totals on PNG' : 'Добавлять легенду и расход ниток на PNG'}</span>
            <input
              type="checkbox"
              checked={settings.pngLegend}
              onChange={(e) => onUpdateSettings({ pngLegend: e.target.checked })}
              className="h-4 w-4 accent-[#266b47]"
            />
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                onExportPng();
                onClose();
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#266b47] px-3 text-[12.5px] font-semibold text-white hover:bg-[#1d5739] cursor-pointer"
            >
              <Image className="h-4 w-4" />
              {isEn ? 'Download PNG' : 'Скачать PNG'}
            </button>
            <button
              type="button"
              onClick={() => {
                onExportTxt();
                onClose();
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-3 text-[12.5px] font-semibold text-[#162032] hover:bg-[#f8fafc] cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              {isEn ? 'Instructions (.txt)' : 'Описание (.txt)'}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImageImport();
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-3 text-[12.5px] font-semibold text-[#162032] hover:bg-[#f8fafc] cursor-pointer sm:hidden"
              >
                <Upload className="h-3.5 w-3.5" />
                {isEn ? 'Import image to chart' : 'Импорт фото в схему'}
              </button>
            )}
          </div>
        </div>

        <hr className="border-[#e5eaf0]" />

        {/* Help & Reset */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHelp();
            }}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-[#f8fafc] px-3 text-[12.5px] font-semibold text-[#1f3b5c] hover:bg-[#eef2f6] cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
            {isEn ? 'Full feature guide & help' : 'Подробная справка по функциям'}
          </button>
          <div className={isEditing ? 'grid grid-cols-2 gap-2' : 'flex'}>
            <button
              type="button"
              onClick={() => {
                onClearCookies();
                onClose();
              }}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-3 text-[12px] font-semibold text-[#5b687c] hover:bg-[#f8fafc] cursor-pointer ${
                isEditing ? '' : 'w-full'
              }`}
            >
              {isEn ? 'Reset cookie' : 'Сбросить cookie'}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  onClose();
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 text-[12.5px] font-semibold text-[#b42318] hover:bg-[#fee2e2] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isEn ? 'Clear blanket' : 'Очистить плед'}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
