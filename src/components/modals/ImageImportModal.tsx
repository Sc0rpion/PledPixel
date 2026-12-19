import React, { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { AppLanguage, PlaidColor } from '../../types/plaid';
import { hexToRgb, quantizeRgbaToGrid } from '../../core/gridOps';

interface ImageImportModalProps {
  lang: AppLanguage;
  open: boolean;
  onClose: () => void;
  width: number;
  height: number;
  colors: PlaidColor[];
  onApplyGrid: (grid: Uint16Array) => void;
}

export const ImageImportModal: React.FC<ImageImportModalProps> = ({
  lang,
  open,
  onClose,
  width,
  height,
  colors,
  onApplyGrid,
}) => {
  const isEn = lang === 'en';
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [dither, setDither] = useState(true);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [error, setError] = useState('');
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const quantizedRef = useRef<Uint16Array | null>(null);

  useEffect(() => {
    if (!open || !imgEl || !previewRef.current) return;
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d');
    if (!octx) return;

    octx.fillStyle = colors[0]?.hex ?? '#fafaf8';
    octx.fillRect(0, 0, width, height);

    const iw = imgEl.naturalWidth || 1;
    const ih = imgEl.naturalHeight || 1;
    const scale =
      fitMode === 'cover'
        ? Math.max(width / iw, height / ih)
        : Math.min(width / iw, height / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;
    octx.drawImage(imgEl, dx, dy, dw, dh);

    const rgba = octx.getImageData(0, 0, width, height).data;
    const q = quantizeRgbaToGrid(rgba, width, height, colors, dither);
    quantizedRef.current = q;

    const prev = previewRef.current;
    prev.width = width;
    prev.height = height;
    const pctx = prev.getContext('2d');
    if (!pctx) return;
    const outImg = pctx.createImageData(width, height);
    const u32 = new Uint32Array(outImg.data.buffer);
    const maxId = colors.reduce((m, c) => Math.max(m, c.id), 0);
    const lut = new Uint32Array(maxId + 1).fill(0xfff8fafa);
    for (const c of colors) {
      const { r, g, b } = hexToRgb(c.hex);
      lut[c.id] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
    }
    for (let r = 0; r < height; r++) {
      const destBase = (height - 1 - r) * width;
      const srcBase = r * width;
      for (let c = 0; c < width; c++) {
        const id = q[srcBase + c];
        u32[destBase + c] = id < lut.length ? lut[id] : 0xfff8fafa;
      }
    }
    pctx.putImageData(outImg, 0, 0);
  }, [open, imgEl, width, height, colors, dither, fitMode]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError('');
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setImgEl(img);
      img.onerror = () => setError(isEn ? 'Could not read image' : 'Не удалось прочитать изображение');
      img.src = String(reader.result);
    };
    reader.onerror = () => setError(isEn ? 'File read error' : 'Ошибка чтения файла');
    reader.readAsDataURL(file);
  };

  return (
    <ModalShell
      open={open}
      title={isEn ? 'Import image to chart' : 'Импорт изображения в схему'}
      onClose={onClose}
      maxWidthClass="max-w-[520px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-4">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#94a3b8] bg-[#f8fafc] px-4 py-5 text-center transition-colors hover:border-[#1f3b5c] hover:bg-[#f1f5f9]">
          <Upload className="h-5 w-5 text-[#1f3b5c]" />
          <span className="text-[13px] font-semibold text-[#162032]">
            {fileName || (isEn ? 'Choose photo or graphic (PNG, JPG, WebP)' : 'Выберите фото или рисунок (PNG, JPG, WebP)')}
          </span>
          <span className="text-[11.5px] text-[#5b687c]">
            {isEn
              ? `Quantize into current palette (${colors.length} colors) on ${width}×${height} grid`
              : `Преобразование в текущую палитру (${colors.length} цв.) на сетку ${width}×${height}`}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>

        {error && <p className="text-[12.5px] font-medium text-[#b42318]">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#f1f4f8] p-0.5">
            <button
              type="button"
              onClick={() => setFitMode('cover')}
              className={`rounded-md px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                fitMode === 'cover' ? 'bg-white text-[#1f3b5c] shadow-sm' : 'text-[#5b687c]'
              }`}
            >
              {isEn ? 'Fill' : 'Заполнить'}
            </button>
            <button
              type="button"
              onClick={() => setFitMode('contain')}
              className={`rounded-md px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                fitMode === 'contain' ? 'bg-white text-[#1f3b5c] shadow-sm' : 'text-[#5b687c]'
              }`}
            >
              {isEn ? 'Fit inside' : 'Вписать целиком'}
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-[#334155]">
            <input
              type="checkbox"
              checked={dither}
              onChange={(e) => setDither(e.target.checked)}
              className="h-4 w-4 accent-[#1f3b5c]"
            />
            {isEn ? 'Dithering (smooth transitions)' : 'Дизеринг (плавные переходы)'}
          </label>
        </div>

        {imgEl && (
          <div className="flex max-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-[#d8dfe8] bg-[#e9edf3] p-2">
            <canvas
              ref={previewRef}
              className="max-h-[244px] w-auto max-w-full rounded border border-black/15"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        )}

        <details className="rounded-lg border border-[#e5eaf0] bg-[#f8fafc] px-3 py-2 text-[12px] text-[#475569]">
          <summary className="cursor-pointer font-semibold text-[#1f3b5c]">
            {isEn ? 'Tips for a clean chart from a photo' : 'Как получить аккуратную схему из фото?'}
          </summary>
          <p className="mt-1.5 leading-relaxed">
            {isEn
              ? 'Add your desired yarn colors before importing — every pixel snaps to the nearest palette color. Turn dithering off for sharp graphics and keep it on for photos.'
              : 'Добавьте нужные оттенки пряжи в палитру перед импортом — каждый пиксель подбирается к ближайшему цвету палитры. Для логотипов и графики отключайте дизеринг, для фотографий — оставляйте включённым.'}
          </p>
        </details>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#d8dfe8] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
          >
            {isEn ? 'Cancel' : 'Отмена'}
          </button>
          <button
            type="button"
            disabled={!imgEl || !quantizedRef.current}
            onClick={() => {
              if (quantizedRef.current) {
                onApplyGrid(quantizedRef.current.slice());
                onClose();
              }
            }}
            className="rounded-lg bg-[#1f3b5c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#172e49] disabled:opacity-40 cursor-pointer"
          >
            {isEn ? 'Apply to blanket' : 'Применить к пледу'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
