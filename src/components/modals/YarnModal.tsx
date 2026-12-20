import React, { useEffect, useMemo, useState } from 'react';
import { ModalShell } from './ModalShell';
import { AppLanguage, PlaidColor, YarnSettings } from '../../types/plaid';
import { calculateYarn } from '../../core/gridOps';
import { getCurrencySymbol, getLocale, getUnitLabels } from '../../core/i18n';

interface YarnModalProps {
  lang: AppLanguage;
  open: boolean;
  onClose: () => void;
  width: number;
  height: number;
  colors: PlaidColor[];
  colorCounts: Record<number, number>;
  yarn: YarnSettings;
  onUpdateYarn: (patch: Partial<YarnSettings>) => void;
}

const YARN_KEYS: Array<keyof YarnSettings> = [
  'cols10',
  'rows10',
  'meters100',
  'skeinMeters',
  'skeinGrams',
  'skeinPrice',
  'reservePct',
];

function toDrafts(yarn: YarnSettings): Record<keyof YarnSettings, string> {
  return {
    cols10: String(yarn.cols10),
    rows10: String(yarn.rows10),
    meters100: String(yarn.meters100),
    skeinMeters: String(yarn.skeinMeters),
    skeinGrams: String(yarn.skeinGrams),
    skeinPrice: String(yarn.skeinPrice),
    reservePct: String(yarn.reservePct),
  };
}

export const YarnModal: React.FC<YarnModalProps> = ({
  lang,
  open,
  onClose,
  width,
  height,
  colors,
  colorCounts,
  yarn,
  onUpdateYarn,
}) => {
  const isEn = lang === 'en';
  const units = getUnitLabels(lang);
  const currency = getCurrencySymbol(lang);
  const locale = getLocale(lang);

  const [drafts, setDrafts] = useState<Record<keyof YarnSettings, string>>(() => toDrafts(yarn));

  useEffect(() => {
    if (open) {
      setDrafts(toDrafts(yarn));
    }
    // Reset drafts whenever modal opens so external updates (e.g. JSON import) reflect immediately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep draft in sync if yarn changes externally while input isn't empty/transient
  useEffect(() => {
    if (!open) return;
    setDrafts((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const k of YARN_KEYS) {
        const parsed = parseFloat(prev[k]);
        if (prev[k] !== '' && Number.isFinite(parsed) && parsed !== yarn[k]) {
          // Only overwrite if user isn't typing a decimal suffix like "14."
          if (!prev[k].endsWith('.')) {
            next[k] = String(yarn[k]);
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [open, yarn]);

  const summary = useMemo(
    () => calculateYarn(width, height, colors, colorCounts, yarn),
    [width, height, colors, colorCounts, yarn]
  );

  const numField = (label: string, key: keyof YarnSettings, step = 1, min = 0) => (
    <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
      {label}
      <input
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        data-testid={`yarn-input-${key}`}
        value={drafts[key]}
        onChange={(e) => {
          const raw = e.target.value;
          setDrafts((prev) => ({ ...prev, [key]: raw }));
          if (raw === '') return;
          const parsed = parseFloat(raw);
          if (Number.isFinite(parsed) && parsed >= min) {
            onUpdateYarn({ [key]: parsed });
          }
        }}
        onBlur={() => {
          const raw = drafts[key].trim();
          const parsed = parseFloat(raw);
          const valid = raw !== '' && Number.isFinite(parsed) ? Math.max(min, parsed) : Math.max(min, yarn[key]);
          setDrafts((prev) => ({ ...prev, [key]: String(valid) }));
          if (valid !== yarn[key]) {
            onUpdateYarn({ [key]: valid });
          }
        }}
        className="font-mono-num rounded-lg border border-[#d8dfe8] px-2.5 py-1.5 text-[13.5px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none"
      />
    </label>
  );

  return (
    <ModalShell
      open={open}
      title={isEn ? 'Yarn consumption calculator' : 'Расчёт расхода пряжи'}
      onClose={onClose}
      maxWidthClass="max-w-[580px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {numField(isEn ? 'Stitches per 10 cm' : 'Столбиков в 10 см', 'cols10', 0.5, 1)}
          {numField(isEn ? 'Rows per 10 cm' : 'Рядов в 10 см', 'rows10', 0.5, 1)}
          {numField(isEn ? 'Meters per 100 st.' : 'Метров на 100 ст.', 'meters100', 1, 1)}
          {numField(isEn ? 'Meters per skein' : 'Метров в мотке', 'skeinMeters', 10, 10)}
          {numField(isEn ? 'Grams per skein' : 'Грамм в мотке', 'skeinGrams', 10, 10)}
          {numField(isEn ? 'Reserve (%)' : 'Запас (%)', 'reservePct', 5, 0)}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {numField(isEn ? `Price per skein (${currency}, opt.)` : `Цена за моток (${currency}, опц.)`, 'skeinPrice', 10, 0)}
          <div className="flex flex-col justify-end rounded-lg bg-[#f3f6fa] px-3 py-2 text-[12.5px]">
            <span className="text-[#5b687c]">{isEn ? 'Finished size' : 'Готовый размер'}</span>
            <span className="font-mono-num text-[14px] font-bold text-[#162032]">
              ~{summary.widthCm} × {summary.heightCm} {units.cmShort}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11.5px] font-semibold text-[#5b687c]">
              <tr>
                <th className="px-3 py-2">{isEn ? 'Color' : 'Цвет'}</th>
                <th className="px-2 py-2 text-right">{isEn ? 'Cells' : 'Клетки'}</th>
                <th className="px-2 py-2 text-right">%</th>
                <th className="px-2 py-2 text-right">{isEn ? 'Meters' : 'Метры'}</th>
                <th className="px-2 py-2 text-right">{isEn ? 'Skeins' : 'Мотки'}</th>
                <th className="px-3 py-2 text-right">{isEn ? 'Weight' : 'Вес'}</th>
                {yarn.skeinPrice > 0 && <th className="px-3 py-2 text-right">{isEn ? 'Cost' : 'Сумма'}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f6]">
              {summary.rows.map((r) => (
                <tr key={r.color.id} className="hover:bg-[#fafbfc]">
                  <td className="px-3 py-2 font-medium text-[#162032]">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span
                        className="inline-block h-3 w-3 rounded-[3px] border border-black/25"
                        style={{ backgroundColor: r.color.hex }}
                      />
                      {r.color.name}
                    </span>
                  </td>
                  <td className="font-mono-num px-2 py-2 text-right">{r.cells}</td>
                  <td className="font-mono-num px-2 py-2 text-right text-[#5b687c]">
                    {r.percent.toFixed(1)}
                  </td>
                  <td className="font-mono-num px-2 py-2 text-right font-semibold">
                    {r.metersWithReserve} {units.meterShort}
                  </td>
                  <td className="font-mono-num px-2 py-2 text-right">
                    {r.skeins.toFixed(1)}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right text-[#475569]">
                    {r.grams} {units.gramShort}
                  </td>
                  {yarn.skeinPrice > 0 && (
                    <td className="font-mono-num px-3 py-2 text-right font-semibold">
                      {r.cost.toLocaleString(locale)} {currency}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-[#d8dfe8] bg-[#f3f6fa] font-bold text-[#162032]">
              <tr>
                <td className="px-3 py-2">{isEn ? `Total (+${yarn.reservePct}%)` : `Итого (+${yarn.reservePct}%)`}</td>
                <td className="font-mono-num px-2 py-2 text-right">{summary.totalCells}</td>
                <td className="font-mono-num px-2 py-2 text-right">100</td>
                <td className="font-mono-num px-2 py-2 text-right">
                  {summary.totalMeters} {units.meterShort}
                </td>
                <td className="font-mono-num px-2 py-2 text-right">
                  {summary.totalSkeins.toFixed(1)}
                </td>
                <td className="font-mono-num px-3 py-2 text-right">
                  {summary.totalGrams} {units.gramShort}
                </td>
                {yarn.skeinPrice > 0 && (
                  <td className="font-mono-num px-3 py-2 text-right">
                    {summary.totalCost.toLocaleString(locale)} {currency}
                  </td>
                )}
              </tr>
            </tfoot>
          </table>
        </div>

        <details className="rounded-lg border border-[#e5eaf0] bg-[#f8fafc] px-3 py-2 text-[12px] text-[#475569]">
          <summary className="cursor-pointer font-semibold text-[#1f3b5c]">
            {isEn ? 'How are yarn and cost calculated?' : 'Как считается расход и стоимость?'}
          </summary>
          <p className="mt-1.5 leading-relaxed">
            {isEn
              ? 'All gauge, skein, and reserve settings save automatically. Formula: (cells ÷ 100 × meters per 100 st.) rounded up, plus reserve %. In Cost, each color rounds up to whole skeins.'
              : 'Все параметры плотности, метража, веса и запаса сохраняются автоматически. Формула: (клетки ÷ 100 × метров на 100 ст.) с округлением вверх и прибавкой запаса (%). В столбце «Сумма» каждый цвет округляется вверх до целого мотка.'}
          </p>
        </details>
      </div>
    </ModalShell>
  );
};
