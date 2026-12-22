<p align="center">
  <img src="./public/logo-icon.png" width="80" alt="ПледПиксель / PledPixel" />
</p>

<h1 align="center">ПледПиксель / PledPixel</h1>

<p align="center">
  Интерактивный конструктор схем для вязания пледов · Interactive crochet blanket chart designer
</p>

<p align="center">
  <a href="https://sc0rpion.github.io/PledPixel/"><strong>🚀 Открыть приложение / Open App → sc0rpion.github.io/PledPixel</strong></a>
</p>

<p align="center">
  <a href="#русский">🇷🇺 Русский</a> · <a href="#english">🇬🇧 English</a>
</p>

---

<a id="русский"></a>

## 🇷🇺 Русский

**ПледПиксель** — полностью клиентское веб-приложение (доступно онлайн: **[sc0rpion.github.io/PledPixel](https://sc0rpion.github.io/PledPixel/)**; работает на **GitHub Pages** без сервера и регистрации) для проектирования пиксельных схем вязаных пледов, пошагового отслеживания рядов, расчёта расхода пряжи и печати аккуратных отчётов в **PDF**.

В разделе **Настройки** доступно переключение языка интерфейса:
- **Русский** — название **`ПледПиксель`**
- **English** — название **`PledPixel`**

### Основные возможности

- **Режим просмотра и редактирования**: по умолчанию открыт безопасный *режим просмотра* (палитра, инструменты рисования, блоки, отмена и оси симметрии скрыты, чтобы случайно не испортить схему во время вязания). Нажмите **«Редактировать»**, чтобы открыть инструменты правки.
- **Инструменты рисования**:
  - Прямоугольник (`R`) с подсветкой классической пропорции `1:2 ✓`
  - Линия (`L`, алгоритм Брезенхема)
  - Кисть (`B`) без пропусков при быстром проведении
  - Заливка замкнутой области (`G`, безопасный scanline flood-fill)
  - Ластик (`E`), пипетка (`I` или `Alt+клик`), рука (`H` или удержание `Space`)
  - **Симметрия (Зеркало)**: выкл / горизонтальная `↔` / вертикальная `↕` / двойная `┼` с **живым предпросмотром** отражённых фигур и блоков во время рисования
- **Библиотека блоков и подтверждаемая вставка**: создание, редактирование, дублирование, **захват любого фрагмента прямо с пледа** (`C`). Перед отпечатком блок можно перетаскивать, сдвигать стрелками, поворачивать на `90°`, отражать по осям и включать режим **«Без фона»**, пока не нажата кнопка **«Вставить ✓»**.
- **Ряды — трекер вязания**: затемнение неактивных рядов, направление лицевых/изнаночных (`→ лиц.` / `← изн.`), текстовая расшифровка текущего ряда с копированием в буфер.
- **Палитра RGB и подсветка цвета**: настройка названий, оттенков (RGB), массовая замена цвета по всему пледу, режим подсветки одного цвета по клику на его счётчик.
- **Импорт фото в схему**: квантизация PNG/JPG/WebP в текущую палитру с выбором режима («Заполнить» / «Вписать целиком») и дизерингом.
- **Расчёт пряжи**: плотность образца (столбиков и рядов в 10 см), расход на 100 ст., вес/метраж мотка, запас `%` и опциональная стоимость (с округлением до целых мотков).
- **Экспорт**:
  - **PDF (A4)** — титульный паспорт с общим видом и таблицей пряжи, листы детальной сетки с координатами на всех 4 краях и переносимые многострочные текстовые инструкции по рядам.
  - **PNG** — схема высокого разрешения с опциональной легендой и расходом метров.
  - **TXT** — пошаговое текстовое описание всех рядов.
  - **JSON (v5)** — компактная полная копия проекта со сжатой сеткой RLE.
- **Гибридное автосохранение**: текущая схема сжимается алгоритмом **base36 RLE** и сохраняется в **cookie** (если размер превышает бюджет ~3.5 КБ — настройки и палитра остаются в cookie, а полная сетка и блоки дублируются в `localStorage`).

### Горячие клавиши и жесты

| Действие | Клавиша / жест |
|---|---|
| Отменить / Повторить | `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z`) |
| Прямоугольник / Линия / Кисть | `R` / `L` / `B` |
| Заливка / Ластик / Пипетка / Рука | `G` / `E` / `I` / `H` |
| Временное перемещение камеры | `Space` + перетаскивание |
| Быстрая пипетка | `Alt` + клик |
| Сдвиг вставляемого блока | `← ↑ ↓ →` (`Shift` = шаг ×5), `Enter` — вставить, `Esc` — отменить |
| Переключение рядов (при активном трекере) | `↑` / `↓` |
| Масштаб | Колесо мыши, `+` / `-`, щипок двумя пальцами |

### Локальный запуск и тесты

```bash
npm install
npm run dev      # запуск сервера разработки
npm run build    # статическая сборка в ./dist
npm run lint     # проверка типов TypeScript (tsc --noEmit)
npx tsx --test src/core/compression.test.ts src/core/gridOps.test.ts
```

### Публикация на GitHub Pages (`github.io`)

Репозиторий уже полностью готов к публикации:
- `vite.config.ts` использует относительный путь `base: './'`.
- `public/.nojekyll` отключает обработку Jekyll.
- `.github/workflows/deploy.yml` автоматически собирает и публикует `./dist` при каждом `git push` в ветку `main`.
- В `.gitignore` исключены все временные, тестовые и служебные файлы (`.playwright-cli/`, `.aistudio/`, `public/assets/aistudio/`, `dist/`, `*.pdf`, `*.log`, `.env*`).

**Как включить GitHub Pages:**
1. Загрузите репозиторий на GitHub (ветка `main`).
2. Откройте **Settings → Pages**.
3. В разделе **Build and deployment → Source** выберите **GitHub Actions**.
4. Дождитесь зелёного статуса workflow **Deploy to GitHub Pages** — сайт откроется по адресу `https://<username>.github.io/<repo>/`.

### Формат сохраняемого JSON-файла (`version: 5`)

Файл экспорта `pled_<W>x<H>_<YYYY-MM-DD>.json` (или `pled_pixel_<W>x<H>_<YYYY-MM-DD>.json` в английском интерфейсе) хранит весь проект в одном JSON-объекте:

```json
{
  "version": 5,
  "name": "Плед 180×200",
  "width": 180,
  "height": 200,
  "settings": {
    "aspect": 1,
    "showGrid": true,
    "major": 10,
    "seam": 0,
    "highlightColorId": null,
    "mirror": "none",
    "pngLegend": true,
    "lang": "ru"
  },
  "yarn": {
    "cols10": 14,
    "rows10": 8,
    "meters100": 22,
    "skeinMeters": 250,
    "skeinGrams": 100,
    "skeinPrice": 0,
    "reservePct": 10
  },
  "tracker": {
    "active": false,
    "row": 1,
    "dimOpacity": 0.52,
    "startSide": "rs",
    "lockSide": false
  },
  "colors": [
    { "id": 0, "name": "Белый", "hex": "#fafaf8" },
    { "id": 1, "name": "Жёлтый", "hex": "#f2ce30" },
    { "id": 2, "name": "Синий", "hex": "#264062" },
    { "id": 3, "name": "Зелёный", "hex": "#2e724e" }
  ],
  "customBlocks": [
    { "id": 1, "name": "Шахматка 2×2", "w": 2, "h": 2, "cells": [2, 0, 0, 2] }
  ],
  "rle": "0x5,3x7,0x3,..."
}
```

#### Поля верхнего уровня

| Поле | Тип | Описание |
|---|---|---|
| `version` | `5` | Версия формата. При импорте также поддерживаются старые файлы **v3 / v4** с плоским массивом `grid: number[]`. |
| `name` | `string` | Пользовательское название проекта. |
| `width` | `number` | Ширина полотна в столбиках (`1..400`). |
| `height` | `number` | Высота полотна в рядах (`1..400`). |
| `settings` | `object` | Параметры отображения и языка (подробнее ниже). |
| `yarn` | `object` | Параметры расчёта пряжи. |
| `tracker` | `object` | Состояние трекера рядов. |
| `colors` | `PlaidColor[]` | Палитра: массив объектов `{ id, name, hex }`. Цвет `id: 0` используется как базовый фон/ластик. |
| `customBlocks` | `CustomBlock[]` | Пользовательские блоки: `{ id, name, w, h, cells }`, где `cells.length === w * h` (порядок строк — снизу вверх). |
| `rle` | `string` | Сжатая сетка длины `width * height` в формате **base36 RLE**. |

#### Объект `settings`

| Поле | Тип | Диапазон / значения | Описание |
|---|---|---|---|
| `aspect` | `number` | `0.4..3` | Отношение высоты клетки к ширине (`1` = квадрат). |
| `showGrid` | `boolean` | `true` / `false` | Показывать ли мелкую сетку. |
| `major` | `number` | `0..100` | Шаг крупной сетки (`0` — скрыть). |
| `seam` | `number` | `0..height` | Устаревшее поле совместимости (хранится как `0`). |
| `highlightColorId` | `number \| null` | `id` цвета или `null` | Подсвеченный в редакторе цвет. |
| `mirror` | `string` | `"none" \| "h" \| "v" \| "hv"` | Режим симметрии при рисовании. |
| `pngLegend` | `boolean` | `true` / `false` | Добавлять ли легенду и расход ниток на PNG. |
| `lang` | `string` | `"ru" \| "en"` | Язык интерфейса (`ru` = **ПледПиксель**, `en` = **PledPixel**). |

#### Объект `yarn`

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `cols10` | `number` | `14` | Столбиков в 10 см образца. |
| `rows10` | `number` | `8` | Рядов в 10 см образца. |
| `meters100` | `number` | `22` | Расход пряжи (м) на 100 столбиков. |
| `skeinMeters` | `number` | `250` | Метраж одного мотка (м). |
| `skeinGrams` | `number` | `100` | Вес одного мотка (г). |
| `skeinPrice` | `number` | `0` | Цена за моток (`0` — скрыть расчёт стоимости). |
| `reservePct` | `number` | `10` | Запас пряжи в процентах (`%`). |

#### Объект `tracker`

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `active` | `boolean` | `false` | Включён ли трекер рядов. |
| `row` | `number` | `1` | Номер активного ряда (1-based снизу вверх). |
| `dimOpacity` | `number` | `0.52` | Степень затемнения неактивных рядов (`0.15..0.85`). |
| `startSide` | `"rs" \| "ws"` | `"rs"` | Направление 1-го ряда (или зафиксированной стороны при `lockSide: true`). |
| `lockSide` | `boolean` | `false` | Зафиксировать лицевую/изнаночную сторону без чередования рядов (в трекере, PDF и TXT). |

#### Как устроено сжатие `rle` и координаты сетки

- **Порядок координат**: одномерный массив длины `width * height`, индекс = `row * width + col`.
  - `row = 0` — **нижний ряд** (начало вязания).
  - `col = 0` — **левый столбик**.
- **Кодирование base36 RLE**: последовательности одинаковых `id` цвета разделяются запятой `,`:
  - одиночная клетка: `<colorId в base36>` (например `2`)
  - серия из `count > 1` клеток: `<colorId в base36>x<count в base36>` (например `0x28` = `40` клеток цвета `0`).
  - Используются только ASCII-символы, безопасные для URL и `document.cookie`.

Пример декодирования на JavaScript:

```js
function decodeRle(rle, expectedLength) {
  const out = new Uint16Array(expectedLength);
  let pos = 0;
  for (const tok of rle.split(',')) {
    if (!tok) continue;
    const xIdx = tok.indexOf('x');
    const val = parseInt(xIdx === -1 ? tok : tok.slice(0, xIdx), 36);
    const count = xIdx === -1 ? 1 : parseInt(tok.slice(xIdx + 1), 36);
    out.fill(val, pos, Math.min(expectedLength, pos + count));
    pos += count;
    if (pos >= expectedLength) break;
  }
  return out;
}
```

### Приватность

Все схемы и настройки хранятся **только локально** в браузере пользователя (`document.cookie` и `localStorage`) и никуда не отправляются. Для базовой статистики посещений без cookie и отслеживания персональных данных используется Cloudflare Web Analytics.

### Структура проекта

```text
├── .github/workflows/deploy.yml  # автодеплой на GitHub Pages
├── public/
│   ├── .nojekyll                 # отключает Jekyll на github.io
│   ├── favicon.png               # иконка вкладки
│   └── logo-icon.png             # логотип ПледПиксель / PledPixel
├── src/
│   ├── components/               # TopBar, BottomDock, RowTrackerBar, CanvasStage, BrandLogo
│   │   └── modals/               # Settings, FileMenu, Help, Blocks, Yarn, ImageImport, Color, Confirm
│   ├── core/                     # compression, gridOps, exportUtils, defaults, i18n + unit-тесты
│   ├── types/plaid.ts            # TypeScript-типы проекта и JSON v5
│   └── App.tsx
├── index.html
└── vite.config.ts                # base: './' для работы на GitHub Pages
```

---

<a id="english"></a>

## 🇬🇧 English

**PledPixel** is a 100% client-side web app (live demo: **[sc0rpion.github.io/PledPixel](https://sc0rpion.github.io/PledPixel/)**; hosted on **GitHub Pages** with zero backend or login) for designing pixel-grid crochet blanket charts, tracking rows as you crochet, calculating yarn requirements, and exporting print-ready **PDF** reports.

Open **Settings (Grid)** at any time to switch the interface language:
- **English** — brand name **`PledPixel`**
- **Русский** — brand name **`ПледПиксель`**

### Key Features

- **View & Edit Modes**: opens in safe *View mode* by default (drawing tools, color swatches, blocks, undo/redo, and symmetry guides are hidden so you can crochet without accidental edits). Click **Edit** to reveal editing tools and palette.
- **Drawing Tools**:
  - Rectangle (`R`) with automatic `1:2 ✓` proportion highlight
  - Line (`L`, Bresenham rasterization)
  - Gap-free Brush (`B`)
  - Flood Fill (`G`, scanline-safe for large grids)
  - Eraser (`E`), Eyedropper (`I` or `Alt+click`), Hand/Pan (`H` or hold `Space`)
  - **Symmetry (Mirror)**: off / horizontal `↔` / vertical `↕` / 4-way `┼` with **live mirrored previews** while drawing rectangles, lines, hover cursors, and block stamps
- **Reusable Blocks & Confirm-to-Place**: create, edit, duplicate, or **grab any region straight off the blanket** (`C`). Pressing **Place** opens a live preview you can drag, tap to reposition, nudge with arrow keys, rotate `90°`, flip H/V, and toggle **No bg** before confirming with **Place ✓**.
- **Row Tracker**: dims inactive rows, toggles right-side/wrong-side row 1 direction (`→ RS` / `← WS`), and shows a copyable stitch-by-stitch breakdown of the active row.
- **RGB Palette & Color Highlight**: custom names, RGB values, bulk replace-all across the entire chart, and click-to-highlight any color in the counter bar.
- **Image to Chart Import**: quantizes PNG/JPG/WebP images onto your current grid and yarn palette with Fill / Fit inside modes and optional Floyd–Steinberg dithering.
- **Yarn Calculator**: stitches & rows per 10 cm gauge, meters per 100 stitches, skein length/weight, reserve `%`, and optional cost rounded up to whole skeins per color.
- **Exports**:
  - **PDF (A4)** — project passport with chart overview and yarn table, tiled high-DPI grid pages with 4-side coordinate rulers, and wrapped row-by-row written instructions.
  - **PNG** — crisp chart image with optional legend and yarn totals.
  - **TXT** — plain-text row instructions.
  - **JSON (v5)** — compact full project backup with base36 RLE compression.
- **Hybrid Cookie + localStorage Autosave**: encodes the chart with URL-safe **base36 RLE** directly inside a **cookie** when it fits within the ~3.5 KB budget; larger grids keep settings and palette in cookie while mirroring the full grid and custom blocks in `localStorage`.

### Shortcuts & Touch Gestures

| Action | Key / Gesture |
|---|---|
| Undo / Redo | `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z`) |
| Rectangle / Line / Brush | `R` / `L` / `B` |
| Flood Fill / Eraser / Eyedropper / Pan | `G` / `E` / `I` / `H` |
| Temporary Pan | Hold `Space` + drag |
| Quick Eyedropper | `Alt` + click |
| Nudge active block preview | `← ↑ ↓ →` (`Shift` = ×5), `Enter` to place, `Esc` to cancel |
| Step active row (tracker on) | `↑` / `↓` |
| Zoom | Mouse wheel, `+` / `-`, two-finger pinch |

### Local Development & Tests

```bash
npm install
npm run dev      # start local dev server
npm run build    # build static bundle into ./dist
npm run lint     # TypeScript type-check (tsc --noEmit)
npx tsx --test src/core/compression.test.ts src/core/gridOps.test.ts
```

### Deploying to GitHub Pages (`github.io`)

This repository is pre-configured for static GitHub Pages deployment:
- `vite.config.ts` sets `base: './'` for relative asset paths.
- `public/.nojekyll` disables Jekyll processing.
- `.github/workflows/deploy.yml` builds and deploys `./dist` on every push to `main`.
- `.gitignore` excludes local test, browser-automation, and temporary files (`.playwright-cli/`, `.aistudio/`, `public/assets/aistudio/`, `dist/`, `*.pdf`, `*.log`, `.env*`).

**To enable Pages:**
1. Push this repository to GitHub (`main` branch).
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, pick **GitHub Actions**.
4. After the **Deploy to GitHub Pages** workflow finishes, your app is live at `https://<username>.github.io/<repo>/`.

### Saved JSON File Specification (`version: 5`)

Exported project files (`pled_pixel_<W>x<H>_<YYYY-MM-DD>.json` or `pled_<W>x<H>_<YYYY-MM-DD>.json`) contain the complete project state in a single JSON object:

```json
{
  "version": 5,
  "name": "Living room blanket",
  "width": 180,
  "height": 200,
  "settings": {
    "aspect": 1,
    "showGrid": true,
    "major": 10,
    "seam": 0,
    "highlightColorId": null,
    "mirror": "none",
    "pngLegend": true,
    "lang": "en"
  },
  "yarn": {
    "cols10": 14,
    "rows10": 8,
    "meters100": 22,
    "skeinMeters": 250,
    "skeinGrams": 100,
    "skeinPrice": 0,
    "reservePct": 10
  },
  "tracker": {
    "active": false,
    "row": 1,
    "dimOpacity": 0.52,
    "startSide": "rs",
    "lockSide": false
  },
  "colors": [
    { "id": 0, "name": "White", "hex": "#fafaf8" },
    { "id": 1, "name": "Yellow", "hex": "#f2ce30" },
    { "id": 2, "name": "Blue", "hex": "#264062" },
    { "id": 3, "name": "Green", "hex": "#2e724e" }
  ],
  "customBlocks": [
    { "id": 1, "name": "Checker 2×2", "w": 2, "h": 2, "cells": [2, 0, 0, 2] }
  ],
  "rle": "0x5,3x7,0x3,..."
}
```

#### Top-Level Fields

| Field | Type | Description |
|---|---|---|
| `version` | `5` | Schema version. Importing also supports legacy **v3 / v4** files with an uncompressed `grid: number[]` array. |
| `name` | `string` | User-editable project title. |
| `width` | `number` | Blanket width in stitches (`1..400`). |
| `height` | `number` | Blanket height in rows (`1..400`). |
| `settings` | `object` | Display, symmetry, and language settings (below). |
| `yarn` | `object` | Yarn gauge and skein calculation settings. |
| `tracker` | `object` | Row tracker state. |
| `colors` | `PlaidColor[]` | Palette entries `{ id, name, hex }`. Color `id: 0` acts as the background / eraser color. |
| `customBlocks` | `CustomBlock[]` | Saved motifs `{ id, name, w, h, cells }` where `cells.length === w * h` (bottom-to-top row order). |
| `rle` | `string` | Compressed chart of length `width * height` encoded with **base36 RLE**. |

#### `settings` Object

| Field | Type | Range / Values | Description |
|---|---|---|---|
| `aspect` | `number` | `0.4..3` | Cell height ÷ width ratio (`1` = square). |
| `showGrid` | `boolean` | `true` / `false` | Toggle fine grid lines. |
| `major` | `number` | `0..100` | Major grid line interval (`0` hides major lines). |
| `seam` | `number` | `0..height` | Legacy compatibility field (kept at `0`). |
| `highlightColorId` | `number \| null` | color `id` or `null` | Highlighted color ID in Edit mode. |
| `mirror` | `string` | `"none" \| "h" \| "v" \| "hv"` | Active drawing symmetry mode. |
| `pngLegend` | `boolean` | `true` / `false` | Include legend and yarn totals in PNG exports. |
| `lang` | `string` | `"ru" \| "en"` | UI language (`ru` = **ПледПиксель**, `en` = **PledPixel**). |

#### `yarn` Object

| Field | Type | Default | Description |
|---|---|---|---|
| `cols10` | `number` | `14` | Stitches per 10 cm swatch. |
| `rows10` | `number` | `8` | Rows per 10 cm swatch. |
| `meters100` | `number` | `22` | Yarn used (m) per 100 stitches. |
| `skeinMeters` | `number` | `250` | Length per skein (m). |
| `skeinGrams` | `number` | `100` | Weight per skein (g). |
| `skeinPrice` | `number` | `0` | Price per skein (`0` hides cost column). |
| `reservePct` | `number` | `10` | Safety reserve percentage (`%`). |

#### `tracker` Object

| Field | Type | Default | Description |
|---|---|---|---|
| `active` | `boolean` | `false` | Whether the row tracker bar is open. |
| `row` | `number` | `1` | Active row number (1-indexed from bottom). |
| `dimOpacity` | `number` | `0.52` | Dim opacity for inactive rows (`0.15..0.85`). |
| `startSide` | `"rs" \| "ws"` | `"rs"` | Direction of row 1 (or the pinned side when `lockSide: true`). |
| `lockSide` | `boolean` | `false` | Lock RS/WS direction for all rows without alternating (tracker, PDF & TXT exports). |

#### RLE Encoding & Coordinate Convention

- **Coordinate order**: flat 1D array of length `width * height`, where `index = row * width + col`:
  - `row = 0` is the **bottom row** (start of crocheting).
  - `col = 0` is the **leftmost stitch**.
- **base36 RLE format**: comma-separated runs of identical color IDs:
  - single cell: `<colorId in base36>` (e.g., `2`)
  - run of `count > 1` cells: `<colorId in base36>x<count in base36>` (e.g., `0x28` = `40` cells of color `0`).
  - Only URL/cookie-safe ASCII characters are emitted.

Reference decoder in JavaScript:

```js
function decodeRle(rle, expectedLength) {
  const out = new Uint16Array(expectedLength);
  let pos = 0;
  for (const tok of rle.split(',')) {
    if (!tok) continue;
    const xIdx = tok.indexOf('x');
    const val = parseInt(xIdx === -1 ? tok : tok.slice(0, xIdx), 36);
    const count = xIdx === -1 ? 1 : parseInt(tok.slice(xIdx + 1), 36);
    out.fill(val, pos, Math.min(expectedLength, pos + count));
    pos += count;
    if (pos >= expectedLength) break;
  }
  return out;
}
```

### Privacy

All projects and settings stay **strictly local** inside the user's browser (`document.cookie` and `localStorage`) and are never uploaded. Privacy-friendly, cookie-free Cloudflare Web Analytics is used solely for aggregate visit counts.

### Project Structure

```text
├── .github/workflows/deploy.yml  # GitHub Pages auto-deploy workflow
├── public/
│   ├── .nojekyll                 # disables Jekyll on github.io
│   ├── favicon.png               # browser tab icon
│   └── logo-icon.png             # PledPixel / ПледПиксель pixel blanket icon
├── src/
│   ├── components/               # TopBar, BottomDock, RowTrackerBar, CanvasStage, BrandLogo
│   │   └── modals/               # Settings, FileMenu, Help, Blocks, Yarn, ImageImport, Color, Confirm
│   ├── core/                     # compression, gridOps, exportUtils, defaults, i18n + unit tests
│   ├── types/plaid.ts            # TypeScript interfaces & JSON v5 schema
│   └── App.tsx
├── index.html
└── vite.config.ts                # base: './' for GitHub Pages compatibility
```
