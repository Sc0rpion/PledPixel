import React from 'react';
import {
  Rows3,
  LayoutGrid,
  Calculator,
  ImagePlus,
  FolderOpen,
  Palette,
  Keyboard,
  PencilRuler,
  Pencil,
  ChevronDown,
} from 'lucide-react';
import { ModalShell } from './ModalShell';
import { BrandLogo } from '../BrandLogo';
import { AppLanguage } from '../../types/plaid';

interface HelpModalProps {
  lang: AppLanguage;
  open: boolean;
  onClose: () => void;
}

interface HelpSectionProps {
  Icon: React.FC<{ className?: string }>;
  title: string;
  subtitle: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const HelpSection: React.FC<HelpSectionProps> = ({
  Icon,
  title,
  subtitle,
  defaultOpen = false,
  children,
}) => (
  <details
    open={defaultOpen}
    className="group rounded-xl border border-[#e2e8f0] bg-[#fafbfc] open:bg-white"
  >
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 select-none [&::-webkit-details-marker]:hidden">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eef2f6] text-[#1f3b5c]">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[13.5px] font-bold text-[#162032]">{title}</div>
          <div className="truncate text-[11.5px] text-[#5b687c]">{subtitle}</div>
        </div>
      </div>
      <ChevronDown className="h-4 w-4 shrink-0 text-[#64748b] transition-transform group-open:rotate-180" />
    </summary>
    <div className="border-t border-[#eef2f6] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#334155]">
      {children}
    </div>
  </details>
);

export const HelpModal: React.FC<HelpModalProps> = ({ lang, open, onClose }) => {
  const isEn = lang === 'en';

  return (
    <ModalShell
      open={open}
      title={isEn ? 'Help: how PledPixel works' : 'Справка: как работает ПледПиксель'}
      onClose={onClose}
      maxWidthClass="max-w-[560px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-2.5">
        <div className="mb-1 flex items-center justify-between gap-3 rounded-xl border border-[#e5dfd7] bg-[#faf7f4] px-3.5 py-2.5">
          <BrandLogo variant="lockup" lang={lang} />
          <span className="hidden text-right text-[11px] leading-snug text-[#6b6259] sm:block">
            {isEn ? (
              <>
                Crochet blanket<br />chart designer
              </>
            ) : (
              <>
                Конструктор схем<br />для вязания пледов
              </>
            )}
          </span>
        </div>

        {isEn ? (
          <>
            <HelpSection
              Icon={Pencil}
              title="View & edit modes"
              subtitle="Safe knitting without accidental taps"
              defaultOpen
            >
              <ul className="list-disc space-y-1 pl-4">
                <li><strong>View mode</strong> opens by default: drawing tools, color swatches, blocks, undo/redo, and symmetry guides are hidden so you can knit without accidental edits.</li>
                <li>In View mode you still have zoom, pan, <strong>Rows</strong> tracker, <strong>Yarn</strong> calculator, grid/language settings, help, and <strong>File</strong> exports.</li>
                <li>Tap <strong>Edit</strong> to reveal the palette, drawing tools, blocks, photo import, resize, symmetry, and clear actions.</li>
                <li>Tap <strong>Done</strong> to return cleanly to View mode.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Rows3}
              title="Rows — knitting tracker"
              subtitle="Three-line icon in the top bar"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Dims every row above and below your active row so you never lose your place.</li>
                <li>Use <strong>&lt; / &gt;</strong> (or <strong>↑ / ↓</strong> keys) to step from bottom to top.</li>
                <li>Toggle <strong>→ RS / ← WS</strong> to set row 1 direction and auto-alternate subsequent rows.</li>
                <li>Tap <strong>Fix</strong> to lock right side or wrong side for every row (no automatic alternating) — this also applies to PDF and TXT exports.</li>
                <li>Shows the ready-to-read stitch breakdown (e.g., 3 White → 5 Yellow) with one-click copy.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={LayoutGrid}
              title="Blocks & confirm-to-place"
              subtitle="Move, rotate, flip, then press Place ✓"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Create, edit, duplicate, or delete multi-color motifs inside <strong>Blocks</strong>.</li>
                <li>Use the <strong>Grab</strong> tool (scissors) to capture any region directly from the blanket.</li>
                <li>Pressing <strong>Place</strong> shows a live preview first — drag it, tap to reposition, nudge with arrows, rotate 90°, flip H/V, or enable <strong>No bg</strong> before confirming with <strong>Place ✓</strong>.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={PencilRuler}
              title="Drawing tools & live symmetry"
              subtitle="Rectangle, line, brush, fill, mirror preview"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li><strong>Rectangle (R)</strong> — drag diagonally; a green outline and <span className="font-mono-num">1:2 ✓</span> badge mark classic blanket proportions.</li>
                <li><strong>Line (L)</strong> — crisp Bresenham line across cells.</li>
                <li><strong>Brush (B)</strong> — gap-free freehand painting.</li>
                <li><strong>Flood Fill (G)</strong> — fills any closed single-color region.</li>
                <li><strong>Eraser (E)</strong> — resets cells back to the base background color.</li>
                <li><strong>Eyedropper (I or Alt+click)</strong> — picks a color from the canvas.</li>
                <li><strong>Hand (H or hold Space)</strong> — pans without drawing.</li>
                <li><strong>Mirror</strong> — cycles off → ↔ horizontal → ↕ vertical → ┼ 4-way, with live mirrored previews while drawing.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Palette}
              title="Palette & color highlight"
              subtitle="RGB editing, replace all, stitch spotting"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Tap a swatch to select it; <strong>tap the selected swatch again</strong> to rename, adjust RGB, or bulk-replace it across the blanket.</li>
                <li>Tap a color name in the inline count strip above the swatches to highlight only that color on the chart.</li>
                <li>Use <strong>+</strong> to add custom yarn shades.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={ImagePlus}
              title="Import image to chart"
              subtitle="Map PNG/JPG/WebP to your yarn palette"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Upload any image to quantize it into your current grid dimensions and palette.</li>
                <li>Choose <strong>Fill</strong> to crop edge-to-edge or <strong>Fit inside</strong> to keep the entire frame.</li>
                <li>Enable <strong>dithering</strong> for smooth gradients on photos; turn it off for crisp logos.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Calculator}
              title="Yarn consumption calculator"
              subtitle="Gauge, reserve %, weight & cost"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Enter stitches/rows per 10 cm, meters per 100 stitches, skein length/weight, and reserve % (10–15% recommended).</li>
                <li>Add skein price to calculate total cost rounded up to whole skeins per color.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={FolderOpen}
              title="PDF, PNG, TXT, JSON & Cookie"
              subtitle="How saving and printing work"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li><strong>PDF report</strong> builds an A4 printable pack: project passport with overview & yarn table, tiled grid sheets with 4-side rulers, and wrapped row instructions.</li>
                <li><strong>PNG</strong> exports a crisp high-res chart with optional legend.</li>
                <li><strong>TXT</strong> exports row-by-row written steps.</li>
                <li><strong>JSON (v5)</strong> saves the full project (including blocks, palette, language, and RLE grid) for backup and sharing.</li>
                <li><strong>Cookie + localStorage</strong> auto-saves your chart using compact base36 RLE compression.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Keyboard}
              title="Shortcuts & touch gestures"
              subtitle="Desktop keys and mobile pinch-zoom"
            >
              <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                <div><span className="font-mono-num font-bold">Ctrl + Z</span> — undo</div>
                <div><span className="font-mono-num font-bold">Ctrl + Y / ⇧Z</span> — redo</div>
                <div><span className="font-mono-num font-bold">R / L / B</span> — rect, line, brush</div>
                <div><span className="font-mono-num font-bold">G / E / I / H</span> — fill, erase, pick, pan</div>
                <div><span className="font-mono-num font-bold">Space + drag</span> — temporary pan</div>
                <div><span className="font-mono-num font-bold">Alt + click</span> — quick eyedropper</div>
                <div><span className="font-mono-num font-bold">Arrows</span> — nudge block (Shift = ×5) or row</div>
                <div><span className="font-mono-num font-bold">2 fingers</span> — pinch-zoom & pan</div>
              </div>
            </HelpSection>
          </>
        ) : (
          <>
            <HelpSection
              Icon={Pencil}
              title="Режим просмотра и редактирования"
              subtitle="Безопасное вязание без случайных кликов"
              defaultOpen
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>По умолчанию открыт <strong>режим просмотра</strong>: панель инструментов, выбор цветов, блоки, отмена и оси симметрии скрыты, чтобы освободить экран и не закрасить клетки случайно во время вязания.</li>
                <li>В режиме просмотра доступны масштаб, перемещение, трекер <strong>«Ряды»</strong>, расчёт <strong>«Нитки»</strong>, отображение сетки, смена языка, справка и экспорт в меню <strong>«Файл»</strong>.</li>
                <li>Нажмите <strong>«Редактировать»</strong> (<strong>«Ред.»</strong> на телефоне), чтобы открыть палитру, инструменты рисования, блоки, импорт фото, изменение размера и очистку полотна.</li>
                <li>Нажмите <strong>«Готово»</strong>, чтобы сохранить обзор и вернуться в режим просмотра.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Rows3}
              title="Ряды — трекер вязания"
              subtitle="Иконка трёх полосок в верхней панели"
            >
              <p className="mb-2">
                Включает <strong>режим пошагового вязания</strong> прямо по схеме:
              </p>
              <ul className="list-disc space-y-1 pl-4">
                <li>Все ряды выше и ниже активного <strong>затемняются</strong>, чтобы не сбиваться при взгляде на экран.</li>
                <li>Стрелки <strong>&lt; / &gt;</strong> (или клавиши <strong>↑ / ↓</strong>) переключают ряд снизу вверх.</li>
                <li>Кнопка <strong>→ лиц. / ← изн.</strong> задаёт направление 1-го ряда и автоматически чередует лицевые и изнаночные ряды.</li>
                <li>Кнопка <strong>«Фикс»</strong> рядом фиксирует лицевую или изнаночную сторону для всех рядов без чередования — это же учитывается при экспорте в PDF и TXT.</li>
                <li>Внизу выводится <strong>готовая текстовая расшифровка</strong> ряда (например: 3 Белый → 5 Жёлтый → 10 Зелёный). Кнопка копирования помещает её в буфер.</li>
                <li>Кнопка с прицелом возвращает камеру ровно к текущему ряду.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={LayoutGrid}
              title="Блоки и подтверждаемая вставка"
              subtitle="Перемещение, поворот и подтверждение кнопкой"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>В окне <strong>«Блоки»</strong> можно создать свой многоцветный узор, отредактировать, дублировать или удалить готовый.</li>
                <li>Инструмент <strong>«Захват»</strong> (ножницы) позволяет обвести любой кусок прямо на пледе и сохранить его как повторно используемый блок.</li>
                <li>При нажатии <strong>«Вставить»</strong> блок <strong>не отпечатывается сразу</strong> — появляется предпросмотр.</li>
                <li>Пока вы не нажали зелёную кнопку <strong>«Вставить ✓»</strong>, блок можно свободно <strong>перетаскивать</strong> (или тапать в новое место), <strong>сдвигать стрелками</strong>, <strong>поворачивать на 90°</strong>, <strong>отражать по горизонтали и вертикали</strong>.</li>
                <li>Переключатель <strong>«Без фона»</strong> позволяет накладывать только цветные клетки блока, не затирая фон (белый цвет).</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={PencilRuler}
              title="Инструменты рисования"
              subtitle="Прямоугольник, линия, кисть, заливка, симметрия"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li><strong>Прямоугольник (R)</strong> — тяните по диагонали; зелёная рамка и метка <span className="font-mono-num">1:2 ✓</span> подсказывают классическую пропорцию блоков.</li>
                <li><strong>Линия (L)</strong> — ровная диагональная или прямая линия по клеткам.</li>
                <li><strong>Кисть (B)</strong> — свободное рисование по одной клетке без пропусков при быстром проведении.</li>
                <li><strong>Заливка (G)</strong> — заполняет всю замкнутую одноцветную область одним нажатием.</li>
                <li><strong>Ластик (E)</strong> — сбрасывает клетки обратно на базовый (фоновый) цвет.</li>
                <li><strong>Пипетка (I или Alt+клик)</strong> — берёт цвет прямо с полотна.</li>
                <li><strong>Рука (H или зажать Space)</strong> — перемещение камеры без риска случайно закрасить клетку.</li>
                <li><strong>Зеркало</strong> — цикличное переключение симметрии: выкл → ↔ горизонтальная → ↕ вертикальная → ┼ двойная (с живым предпросмотром копий во время рисования).</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Palette}
              title="Палитра и подсветка цвета"
              subtitle="RGB, замена цвета и поиск петель"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Нажмите на кружок цвета, чтобы выбрать его. <strong>Повторное нажатие</strong> на уже выбранный цвет открывает настройку названия, оттенка (RGB) и <strong>массовую замену</strong> этого цвета на другой по всему пледу.</li>
                <li>Нажмите на <strong>название цвета в строке счётчика</strong> над палитрой — на схеме останутся яркими только клетки этого цвета, а остальные приглушатся.</li>
                <li>Кнопка <strong>«+»</strong> добавляет новый оттенок. Базовые цвета защищены от случайного удаления.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={ImagePlus}
              title="Импорт фото в схему"
              subtitle="Преобразование картинки в сетку выбранной палитры"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Загрузите любое изображение (PNG, JPG, WebP) — оно автоматически подстроится под размер текущего пледа и цвета вашей палитры.</li>
                <li>Режим <strong>«Заполнить»</strong> обрезает края без полей; <strong>«Вписать целиком»</strong> сохраняет весь кадр.</li>
                <li><strong>Дизеринг</strong> создаёт плавные цветовые переходы за счёт чередования пикселей.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Calculator}
              title="Расчёт расхода пряжи"
              subtitle="Плотность, запас %, вес и стоимость"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Укажите плотность образца (столбиков и рядов в 10 см), расход на 100 столбиков, метраж/вес мотка и процент <strong>запаса</strong> (рекомендуется 10–15% на хвостики).</li>
                <li>Если указать цену за моток, появится итоговая сумма (с округлением каждого цвета вверх до целого мотка).</li>
                <li>В окне <strong>«Настройки»</strong> можно выставить форму клетки точно по вашей плотности вязания, чтобы схема на экране не была сплющенной.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={FolderOpen}
              title="Экспорт PDF, PNG, TXT и Cookie"
              subtitle="Как сохраняется схема и как её распечатать"
            >
              <ul className="list-disc space-y-1 pl-4">
                <li><strong>PDF-отчёт</strong> формирует красивый файл A4: паспорт проекта с общим видом и таблицей ниток, разбитую на крупные листы схему (с номерами столбиков и рядов на всех 4 краях) и текстовое описание рядов.</li>
                <li><strong>PNG</strong> — картинка высокого разрешения с опциональной легендой и расходом метров.</li>
                <li><strong>TXT</strong> — простая пошаговая инструкция по рядам для заметок или телефона.</li>
                <li><strong>JSON</strong> — полная резервная копия проекта (включая блоки и настройки) для переноса между устройствами.</li>
                <li><strong>Cookie</strong> — текущая схема автоматически сжимается (RLE) и хранится в cookie браузера; если рисунок становится слишком плотным и превышает лимит 4 КБ, настройки остаются в cookie, а сетка безопасно дублируется в localStorage.</li>
              </ul>
            </HelpSection>

            <HelpSection
              Icon={Keyboard}
              title="Горячие клавиши и жесты"
              subtitle="Быстрое управление на ПК и телефоне"
            >
              <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                <div><span className="font-mono-num font-bold">Ctrl + Z</span> — отмена действия</div>
                <div><span className="font-mono-num font-bold">Ctrl + Y / ⇧Z</span> — повтор</div>
                <div><span className="font-mono-num font-bold">R / L / B</span> — прямоуг., линия, кисть</div>
                <div><span className="font-mono-num font-bold">G / E / I / H</span> — заливка, ластик, пипетка, рука</div>
                <div><span className="font-mono-num font-bold">Space + драг</span> — временно двигать камеру</div>
                <div><span className="font-mono-num font-bold">Alt + клик</span> — быстрая пипетка</div>
                <div><span className="font-mono-num font-bold">Стрелки</span> — сдвиг блока (Shift = ×5) или рядов</div>
                <div><span className="font-mono-num font-bold">2 пальца</span> — масштаб и перемещение</div>
              </div>
            </HelpSection>
          </>
        )}
      </div>
    </ModalShell>
  );
};
