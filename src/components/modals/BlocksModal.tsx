import React, { useEffect, useRef, useState } from 'react';
import { Copy, Edit3, FlipHorizontal2, RotateCw, Scissors, Trash2 } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { AppLanguage, CustomBlock, PlaidColor } from '../../types/plaid';
import { flipBlockH, rotateBlock90 } from '../../core/gridOps';
import { getUnitLabels } from '../../core/i18n';

interface BlocksModalProps {
  lang: AppLanguage;
  open: boolean;
  onClose: () => void;
  blocks: CustomBlock[];
  colors: PlaidColor[];
  onInsertBlock: (block: CustomBlock) => void;
  onSaveBlock: (block: CustomBlock) => void;
  onDeleteBlock: (id: number) => void;
  onStartCapture: () => void;
}

const BlockPreview: React.FC<{ block: CustomBlock; colors: PlaidColor[] }> = ({ block, colors }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ps = Math.max(3, Math.min(8, Math.floor(52 / Math.max(block.w, block.h))));
    cv.width = block.w * ps;
    cv.height = block.h * ps;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const map = new Map(colors.map((c) => [c.id, c.hex]));
    for (let r = 0; r < block.h; r++) {
      for (let c = 0; c < block.w; c++) {
        ctx.fillStyle = map.get(block.cells[r * block.w + c]) ?? '#fafaf8';
        ctx.fillRect(c * ps, (block.h - 1 - r) * ps, ps, ps);
      }
    }
  }, [block, colors]);

  return (
    <canvas
      ref={ref}
      className="shrink-0 rounded border border-[#cbd5e1] bg-white"
    />
  );
};

export const BlocksModal: React.FC<BlocksModalProps> = ({
  lang,
  open,
  onClose,
  blocks,
  colors,
  onInsertBlock,
  onSaveBlock,
  onDeleteBlock,
  onStartCapture,
}) => {
  const isEn = lang === 'en';
  const units = getUnitLabels(lang);
  const [tab, setTab] = useState<'list' | 'edit'>('list');
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState(isEn ? 'Block 1:2' : 'Блок 1:2');
  const [bw, setBw] = useState(8);
  const [bh, setBh] = useState(16);
  const [wInput, setWInput] = useState('8');
  const [hInput, setHInput] = useState('16');
  const [cells, setCells] = useState<number[]>(() => new Array(8 * 16).fill(1));
  const [paintColor, setPaintColor] = useState<number>(colors[1]?.id ?? colors[0]?.id ?? 0);

  const editorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const cellSizeRef = useRef(16);

  const isRatio1to2 = bw === bh * 2 || bh === bw * 2;

  useEffect(() => {
    if (!open || tab !== 'edit') return;
    const cv = editorCanvasRef.current;
    if (!cv) return;
    const bs = Math.max(10, Math.min(24, Math.floor(260 / Math.max(bw, bh))));
    cellSizeRef.current = bs;
    cv.width = bw * bs;
    cv.height = bh * bs;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const map = new Map(colors.map((c) => [c.id, c.hex]));
    for (let r = 0; r < bh; r++) {
      const y = (bh - 1 - r) * bs;
      for (let c = 0; c < bw; c++) {
        ctx.fillStyle = map.get(cells[r * bw + c]) ?? '#fafaf8';
        ctx.fillRect(c * bs, y, bs, bs);
      }
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= bw; c++) {
      ctx.moveTo(c * bs + 0.5, 0);
      ctx.lineTo(c * bs + 0.5, bh * bs);
    }
    for (let r = 0; r <= bh; r++) {
      ctx.moveTo(0, r * bs + 0.5);
      ctx.lineTo(bw * bs, r * bs + 0.5);
    }
    ctx.stroke();
  }, [open, tab, bw, bh, cells, colors]);

  const paintAt = (clientX: number, clientY: number) => {
    const cv = editorCanvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const bs = cellSizeRef.current;
    const c = Math.floor((clientX - rect.left) / bs);
    const r = bh - 1 - Math.floor((clientY - rect.top) / bs);
    if (c >= 0 && c < bw && r >= 0 && r < bh) {
      const idx = r * bw + c;
      setCells((prev) => {
        if (prev[idx] === paintColor) return prev;
        const next = prev.slice();
        next[idx] = paintColor;
        return next;
      });
    }
  };

  const openNewEditor = () => {
    setEditId(null);
    setName(isEn ? 'New block' : 'Новый блок');
    setBw(8);
    setBh(16);
    setWInput('8');
    setHInput('16');
    setCells(new Array(8 * 16).fill(colors[1]?.id ?? 0));
    setTab('edit');
  };

  const openEditBlock = (b: CustomBlock) => {
    setEditId(b.id);
    setName(b.name);
    setBw(b.w);
    setBh(b.h);
    setWInput(String(b.w));
    setHInput(String(b.h));
    setCells([...b.cells]);
    setTab('edit');
  };

  const resizeEditor = () => {
    const nw = Math.max(1, Math.min(60, parseInt(wInput, 10) || 8));
    const nh = Math.max(1, Math.min(60, parseInt(hInput, 10) || 16));
    setBw(nw);
    setBh(nh);
    setWInput(String(nw));
    setHInput(String(nh));
    setCells(new Array(nw * nh).fill(paintColor === 0 ? colors[1]?.id ?? 0 : paintColor));
  };

  return (
    <ModalShell
      open={open}
      title={isEn ? 'Block library & editor' : 'Библиотека и редактор блоков'}
      onClose={onClose}
      maxWidthClass="max-w-[540px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-1 gap-1 rounded-lg bg-[#f1f4f8] p-1">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`flex-1 rounded-md py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
              tab === 'list' ? 'bg-white text-[#1f3b5c] shadow-sm' : 'text-[#5b687c]'
            }`}
          >
            {isEn ? `My blocks (${blocks.length})` : `Мои блоки (${blocks.length})`}
          </button>
          <button
            type="button"
            onClick={openNewEditor}
            className={`flex-1 rounded-md py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
              tab === 'edit' ? 'bg-white text-[#1f3b5c] shadow-sm' : 'text-[#5b687c]'
            }`}
          >
            {isEn ? (editId ? 'Editing' : '+ New block') : editId ? 'Редактирование' : '+ Создать блок'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onStartCapture();
            onClose();
          }}
          title={isEn ? 'Capture a region directly from the blanket' : 'Выделить участок прямо на пледе и сохранить как блок'}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-2.5 text-[12px] font-semibold text-[#162032] hover:bg-[#f8fafc] cursor-pointer"
        >
          <Scissors className="h-3.5 w-3.5 text-[#266b47]" />
          <span className="hidden sm:inline">{isEn ? 'From chart' : 'С пледа'}</span>
        </button>
      </div>

      <details className="mb-3 rounded-lg border border-[#e5eaf0] bg-[#f8fafc] px-3 py-2 text-[12px] text-[#475569]">
        <summary className="cursor-pointer font-semibold text-[#1f3b5c]">
          {isEn ? 'How does block placement work?' : 'Как работает вставка блока?'}
        </summary>
        <p className="mt-1.5 leading-relaxed">
          {isEn ? (
            <>
              Click “Place” to show a movable preview. Until you confirm with the green <strong>“Place ✓”</strong> button,
              you can drag the block, nudge with arrow keys, rotate 90°, flip H/V, and toggle “No bg”.
            </>
          ) : (
            <>
              Нажмите «Вставить» — на пледе появится предпросмотр блока. Пока вы не подтвердите вставку зелёной кнопкой
              <strong> «Вставить ✓»</strong>, блок можно свободно перетаскивать, сдвигать стрелками, поворачивать на 90°,
              отражать по горизонтали/вертикали и включить режим «Без фона».
            </>
          )}
        </p>
      </details>

      {tab === 'list' ? (
        <div className="flex flex-col gap-2">
          {blocks.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[#5b687c]">
              {isEn
                ? 'No saved blocks yet. Create a new one or grab a region from the chart.'
                : 'Пока нет сохранённых блоков. Создайте новый или захватите фрагмент с пледа.'}
            </p>
          ) : (
            blocks.map((blk) => (
              <div
                key={blk.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#fafbfc] p-2.5"
              >
                <BlockPreview block={blk} colors={colors} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-bold text-[#162032]">{blk.name}</div>
                  <div className="font-mono-num text-[11.5px] text-[#5b687c]">
                    {blk.w} × {blk.h} {units.cellShort}
                    {blk.w === blk.h * 2 || blk.h === blk.w * 2 ? ' · 1:2' : ''}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onInsertBlock({ ...blk, cells: [...blk.cells] });
                      onClose();
                    }}
                    className="rounded-lg bg-[#266b47] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1d5739] cursor-pointer"
                  >
                    {isEn ? 'Place' : 'Вставить'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditBlock(blk)}
                    title={isEn ? 'Edit block' : 'Изменить блок'}
                    aria-label={isEn ? `Edit ${blk.name}` : `Изменить ${blk.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveBlock({
                        ...blk,
                        id: Date.now(),
                        name: `${blk.name} ${isEn ? '(copy)' : '(копия)'}`,
                        cells: [...blk.cells],
                      })
                    }
                    title={isEn ? 'Duplicate' : 'Дублировать'}
                    aria-label={isEn ? `Duplicate ${blk.name}` : `Дублировать ${blk.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBlock(blk.id)}
                    title={isEn ? 'Delete block' : 'Удалить блок'}
                    aria-label={isEn ? `Delete ${blk.name}` : `Удалить ${blk.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#fecaca] bg-white text-[#b42318] hover:bg-[#fef2f2] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-3 flex flex-col gap-1 text-[12px] font-semibold text-[#334155] sm:col-span-1">
              {isEn ? 'Name' : 'Название'}
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-[#d8dfe8] px-2.5 py-1.5 text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
              {isEn ? 'Width' : 'Ширина'}
              <input
                type="number"
                min={1}
                max={60}
                value={wInput}
                onChange={(e) => setWInput(e.target.value)}
                className="font-mono-num rounded-lg border border-[#d8dfe8] px-2.5 py-1.5 text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
              {isEn ? 'Height' : 'Высота'}
              <input
                type="number"
                min={1}
                max={60}
                value={hInput}
                onChange={(e) => setHInput(e.target.value)}
                className="font-mono-num rounded-lg border border-[#d8dfe8] px-2.5 py-1.5 text-[13px]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resizeEditor}
                className="rounded-lg border border-[#d8dfe8] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
              >
                {isEn ? 'Resize' : 'Новый размер'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const rot = rotateBlock90(bw, bh, cells);
                  setBw(rot.w);
                  setBh(rot.h);
                  setWInput(String(rot.w));
                  setHInput(String(rot.h));
                  setCells(rot.cells);
                }}
                title={isEn ? 'Rotate 90°' : 'Повернуть 90°'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCells(flipBlockH(bw, bh, cells))}
                title={isEn ? 'Flip horizontally' : 'Отразить по горизонтали'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#d8dfe8] bg-white text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <span
              className={`font-mono-num text-[11.5px] font-semibold ${
                isRatio1to2 ? 'text-[#15803d]' : 'text-[#5b687c]'
              }`}
            >
              {bw}×{bh}{isRatio1to2 ? (isEn ? ' · 1:2 ratio ✓' : ' · пропорция 1:2 ✓') : ''}
            </span>
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
            {colors.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPaintColor(c.id)}
                title={c.name}
                className={`h-7 w-7 min-w-[28px] rounded-full border-2 cursor-pointer ${
                  paintColor === c.id ? 'scale-110 border-[#162032] ring-2 ring-[#162032]/25' : 'border-black/25'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <div className="flex max-h-[280px] items-center justify-center overflow-auto rounded-xl border border-[#d8dfe8] bg-[#eef2f6] p-3">
            <canvas
              ref={editorCanvasRef}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                drawingRef.current = true;
                paintAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (drawingRef.current) paintAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => { drawingRef.current = false; }}
              onPointerCancel={() => { drawingRef.current = false; }}
              className="cursor-crosshair touch-none bg-white shadow-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCells(new Array(bw * bh).fill(0))}
              className="rounded-lg border border-[#d8dfe8] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
            >
              {isEn ? 'Clear' : 'Очистить'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveBlock({
                  id: editId ?? Date.now(),
                  name: name.trim() || `${units.blockWord} ${bw}×${bh}`,
                  w: bw,
                  h: bh,
                  cells: [...cells],
                });
                setTab('list');
              }}
              className="rounded-lg bg-[#266b47] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#1d5739] cursor-pointer"
            >
              {isEn ? 'Save block' : 'Сохранить блок'}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
