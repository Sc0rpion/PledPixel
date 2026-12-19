import React, { useEffect, useState } from 'react';
import { Trash2, ArrowRightLeft } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { AppLanguage, PlaidColor } from '../../types/plaid';
import { hexToRgb, rgbToHex } from '../../core/gridOps';

interface ColorModalProps {
  lang: AppLanguage;
  open: boolean;
  onClose: () => void;
  editingColor: PlaidColor | null;
  allColors: PlaidColor[];
  colorCounts: Record<number, number>;
  onSave: (name: string, hex: string, existingId: number | null) => void;
  onDelete: (id: number) => void;
  onReplaceAll: (fromId: number, toId: number) => void;
}

export const ColorModal: React.FC<ColorModalProps> = ({
  lang,
  open,
  onClose,
  editingColor,
  allColors,
  colorCounts,
  onSave,
  onDelete,
  onReplaceAll,
}) => {
  const isEn = lang === 'en';
  const [name, setName] = useState('');
  const [r, setR] = useState(225);
  const [g, setG] = useState(29);
  const [b, setB] = useState(72);
  const [replaceTarget, setReplaceTarget] = useState<number>(0);

  useEffect(() => {
    if (!open) return;
    if (editingColor) {
      setName(editingColor.name);
      const rgb = hexToRgb(editingColor.hex);
      setR(rgb.r);
      setG(rgb.g);
      setB(rgb.b);
      const alt = allColors.find((c) => c.id !== editingColor.id);
      setReplaceTarget(alt ? alt.id : 0);
    } else {
      setName(isEn ? `Color ${allColors.length}` : `Цвет ${allColors.length}`);
      setR(225);
      setG(29);
      setB(72);
    }
  }, [open, editingColor, allColors, isEn]);

  const hex = rgbToHex(r, g, b);
  const count = editingColor ? colorCounts[editingColor.id] || 0 : 0;

  return (
    <ModalShell
      open={open}
      title={
        editingColor
          ? isEn
            ? `Edit color “${editingColor.name}”`
            : `Настройка цвета «${editingColor.name}»`
          : isEn
            ? 'New yarn color'
            : 'Новый цвет пряжи'
      }
      onClose={onClose}
      maxWidthClass="max-w-[460px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
          {isEn ? 'Color name (for yarn calculator)' : 'Название цвета (для расчёта пряжи)'}
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isEn ? 'e.g., Terracotta, Cream, Ochre' : 'Например: Терракота, Молочный, Охра'}
            className="rounded-lg border border-[#d8dfe8] px-3 py-2 text-[14px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none focus:ring-2 focus:ring-[#1f3b5c]/20"
          />
        </label>

        <div className="grid grid-cols-2 items-center gap-3">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
            {isEn ? 'Shade' : 'Оттенок'}
            <input
              type="color"
              value={hex}
              onChange={(e) => {
                const rgb = hexToRgb(e.target.value);
                setR(rgb.r);
                setG(rgb.g);
                setB(rgb.b);
              }}
              className="h-11 w-full cursor-pointer rounded-lg border border-[#d8dfe8] p-1"
            />
          </label>
          <div className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
            <span>
              {isEn ? 'Preview' : 'Предпросмотр'} · <span className="font-mono-num uppercase text-[#5b687c]">{hex}</span>
            </span>
            <div
              className="h-11 rounded-lg border border-black/20"
              style={{ backgroundColor: hex }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
            R (0–255)
            <input
              type="number"
              min={0}
              max={255}
              value={r}
              onChange={(e) => setR(Math.max(0, Math.min(255, Number(e.target.value) || 0)))}
              className="font-mono-num rounded-lg border border-[#d8dfe8] px-2.5 py-2 text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
            G (0–255)
            <input
              type="number"
              min={0}
              max={255}
              value={g}
              onChange={(e) => setG(Math.max(0, Math.min(255, Number(e.target.value) || 0)))}
              className="font-mono-num rounded-lg border border-[#d8dfe8] px-2.5 py-2 text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
            B (0–255)
            <input
              type="number"
              min={0}
              max={255}
              value={b}
              onChange={(e) => setB(Math.max(0, Math.min(255, Number(e.target.value) || 0)))}
              className="font-mono-num rounded-lg border border-[#d8dfe8] px-2.5 py-2 text-[14px]"
            />
          </label>
        </div>

        {editingColor && count > 0 && allColors.length > 1 && (
          <div className="rounded-lg border border-[#e5eaf0] bg-[#f8fafc] p-3">
            <div className="mb-2 text-[12px] font-semibold text-[#334155]">
              {isEn ? (
                <>
                  Replace all <span className="font-mono-num">{count}</span> cells of this color with:
                </>
              ) : (
                <>
                  Заменить все <span className="font-mono-num">{count}</span> кл. этого цвета на:
                </>
              )}
            </div>
            <div className="flex gap-2">
              <select
                value={replaceTarget}
                onChange={(e) => setReplaceTarget(Number(e.target.value))}
                className="flex-1 rounded-lg border border-[#d8dfe8] bg-white px-2.5 py-1.5 text-[13px]"
              >
                {allColors
                  .filter((c) => c.id !== editingColor.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  onReplaceAll(editingColor.id, replaceTarget);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d8dfe8] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#162032] hover:bg-[#f1f5f9] cursor-pointer"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                {isEn ? 'Replace' : 'Заменить'}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          {editingColor && editingColor.id > 3 ? (
            <button
              type="button"
              onClick={() => {
                onDelete(editingColor.id);
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[12.5px] font-semibold text-[#b42318] hover:bg-[#fee2e2] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {isEn ? 'Delete' : 'Удалить'}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#d8dfe8] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Отмена'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(name.trim() || (isEn ? 'New color' : 'Новый цвет'), hex, editingColor?.id ?? null);
                onClose();
              }}
              className="rounded-lg bg-[#1f3b5c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#172e49] cursor-pointer"
            >
              {isEn ? 'Save' : 'Сохранить'}
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
