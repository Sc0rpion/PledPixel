import React from 'react';
import {
  Undo2,
  Redo2,
  Rows3,
  LayoutGrid,
  Calculator,
  SlidersHorizontal,
  FolderOpen,
  ImagePlus,
  HelpCircle,
  Pencil,
  Check,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { AppLanguage } from '../types/plaid';

interface TopBarProps {
  lang: AppLanguage;
  width: number;
  height: number;
  isEditing: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  trackerActive: boolean;
  onToggleEditing: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleTracker: () => void;
  onOpenBlocks: () => void;
  onOpenYarn: () => void;
  onOpenImageImport: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  width,
  height,
  isEditing,
  canUndo,
  canRedo,
  undoCount,
  redoCount,
  trackerActive,
  onToggleEditing,
  onUndo,
  onRedo,
  onToggleTracker,
  onOpenBlocks,
  onOpenYarn,
  onOpenImageImport,
  onOpenSettings,
  onOpenHelp,
  onOpenMenu,
}) => {
  const isEn = lang === 'en';

  return (
    <header className="z-20 flex h-12 shrink-0 items-center justify-between gap-1 border-b border-[#d8dfe8] bg-white/95 px-1.5 backdrop-blur-md sm:gap-2 sm:px-4">
      {/* Zone 1: Brand lockup + Dimensions */}
      <div className="flex min-w-0 shrink-0 items-center gap-2 pl-0.5">
        <BrandLogo variant={isEditing ? 'compact' : 'header'} lang={lang} />
        <span className="font-mono-num hidden whitespace-nowrap text-[11.5px] font-medium text-[#5b687c] lg:inline">
          {width}×{height}
        </span>
      </div>

      {/* Zone 2: Mode-aware tools (fits cleanly at 360px mobile width in BOTH modes) */}
      <nav
        aria-label={isEn ? 'Project tools' : 'Инструменты проекта'}
        className="flex min-w-0 items-center gap-0.5 sm:gap-1"
      >
        {isEditing && (
          <div className="mr-0 flex items-center gap-0 border-r border-[#e5eaf0] pr-0.5 sm:mr-1 sm:gap-0.5 sm:pr-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title={
                isEn
                  ? `Undo (Ctrl+Z)${undoCount ? ` · steps: ${undoCount}` : ''}`
                  : `Отменить (Ctrl+Z)${undoCount ? ` · шагов: ${undoCount}` : ''}`
              }
              aria-label={isEn ? 'Undo' : 'Отменить'}
              className="inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-lg text-[#162032] transition-colors hover:bg-[#f1f4f8] disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer sm:h-9 sm:w-9"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title={
                isEn
                  ? `Redo (Ctrl+Y)${redoCount ? ` · steps: ${redoCount}` : ''}`
                  : `Повторить (Ctrl+Y)${redoCount ? ` · шагов: ${redoCount}` : ''}`
              }
              aria-label={isEn ? 'Redo' : 'Повторить'}
              className="inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-lg text-[#162032] transition-colors hover:bg-[#f1f4f8] disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer sm:h-9 sm:w-9"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleTracker}
          aria-pressed={trackerActive}
          title={
            isEn
              ? 'Rows — knitting tracker (row highlight & written steps)'
              : 'Ряды — трекер вязания (пошаговая подсветка и описание)'
          }
          aria-label={isEn ? 'Rows' : 'Ряды'}
          className={`inline-flex h-8 w-6 shrink-0 items-center justify-center gap-1.5 rounded-lg border text-[12.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer sm:h-9 sm:w-9 lg:w-auto lg:px-2.5 ${
            trackerActive
              ? 'border-[#266b47] bg-[#edf6f1] text-[#1d5739]'
              : 'border-transparent text-[#334155] hover:bg-[#f1f4f8]'
          }`}
        >
          <Rows3 className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">{isEn ? 'Rows' : 'Ряды'}</span>
        </button>

        {isEditing && (
          <>
            <button
              type="button"
              onClick={onOpenBlocks}
              title={isEn ? 'Block library & editor' : 'Библиотека и редактор блоков'}
              aria-label={isEn ? 'Blocks' : 'Блоки'}
              className="inline-flex h-8 w-6 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent text-[12.5px] font-semibold text-[#334155] whitespace-nowrap transition-colors hover:bg-[#f1f4f8] cursor-pointer sm:h-9 sm:w-9 lg:w-auto lg:px-2.5"
            >
              <LayoutGrid className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">{isEn ? 'Blocks' : 'Блоки'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenImageImport}
              title={isEn ? 'Import image to chart' : 'Импорт картинки в схему'}
              aria-label={isEn ? 'Import image' : 'Импорт фото'}
              className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg border border-transparent px-2 text-[12.5px] font-semibold text-[#334155] whitespace-nowrap transition-colors hover:bg-[#f1f4f8] cursor-pointer md:inline-flex md:w-9 md:justify-center md:px-0 xl:w-auto xl:px-2.5"
            >
              <ImagePlus className="h-4 w-4 shrink-0" />
              <span className="hidden xl:inline">{isEn ? 'Photo' : 'Фото'}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onOpenYarn}
          title={isEn ? 'Yarn consumption calculator' : 'Расчёт расхода пряжи'}
          aria-label={isEn ? 'Yarn' : 'Нитки'}
          className="inline-flex h-8 w-6 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent text-[12.5px] font-semibold text-[#334155] whitespace-nowrap transition-colors hover:bg-[#f1f4f8] cursor-pointer sm:h-9 sm:w-9 lg:w-auto lg:px-2.5"
        >
          <Calculator className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">{isEn ? 'Yarn' : 'Нитки'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          data-testid="btn-open-settings"
          title={
            isEn
              ? isEditing
                ? 'Settings: language, canvas size & grid'
                : 'Settings: language, grid & aspect ratio'
              : isEditing
                ? 'Настройки: язык, размер полотна и сетка'
                : 'Настройки: язык, вид сетки и пропорции'
          }
          aria-label={isEn ? 'Settings' : 'Настройки'}
          className="inline-flex h-8 w-6 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent text-[12.5px] font-semibold text-[#334155] whitespace-nowrap transition-colors hover:bg-[#f1f4f8] cursor-pointer sm:h-9 sm:w-9 lg:w-auto lg:px-2.5"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">{isEn ? 'Settings' : 'Настройки'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          data-testid="btn-open-help"
          title={isEn ? 'Help & feature guide' : 'Справка по всем функциям'}
          aria-label={isEn ? 'Help' : 'Справка'}
          className="inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#5b687c] transition-colors hover:bg-[#f1f4f8] hover:text-[#162032] cursor-pointer sm:h-9 sm:w-9"
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
        </button>
      </nav>

      {/* Zone 3: Edit mode toggle + File menu */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          data-testid="btn-toggle-edit"
          aria-pressed={isEditing}
          onClick={onToggleEditing}
          title={
            isEn
              ? isEditing
                ? 'Finish editing and return to view mode'
                : 'Enable edit mode (reveals tools and color palette)'
              : isEditing
                ? 'Завершить редактирование и перейти в режим просмотра'
                : 'Включить режим редактирования (откроет инструменты и выбор цветов)'
          }
          className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-1.5 text-[12px] font-bold whitespace-nowrap transition-colors cursor-pointer sm:h-9 sm:gap-1.5 sm:px-3 sm:text-[12.5px] ${
            isEditing
              ? 'bg-[#266b47] text-white hover:bg-[#1d5739]'
              : 'bg-[#c8643c] text-white hover:bg-[#b25531]'
          }`}
        >
          {isEditing ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>{isEn ? 'Done' : 'Готово'}</span>
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="sm:hidden">{isEn ? 'Edit' : 'Ред.'}</span>
              <span className="hidden sm:inline">{isEn ? 'Edit' : 'Редактировать'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          data-testid="btn-open-menu"
          aria-label={isEn ? 'File & export' : 'Файл и сохранение'}
          title={
            isEn
              ? 'Export PDF / PNG / JSON and cookie storage'
              : 'Экспорт PDF / PNG / JSON и сохранение в cookie'
          }
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-2 text-[12.5px] font-semibold text-[#1f3b5c] whitespace-nowrap transition-colors hover:bg-[#f1f4f8] cursor-pointer sm:h-9 sm:px-3"
        >
          <FolderOpen className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">{isEn ? 'File' : 'Файл'}</span>
        </button>
      </div>
    </header>
  );
};
