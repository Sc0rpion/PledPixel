import React, { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { PWAInstallSection } from '../PWAInstallSection';
import { AppLanguage, PlaidSettings, ResizeAnchor, TrackerState, YarnSettings } from '../../types/plaid';
import { MAX_CELLS, MAX_GRID_DIM, SIZE_PRESETS } from '../../core/defaults';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  isEditing: boolean;
  width: number;
  height: number;
  settings: PlaidSettings;
  yarn: YarnSettings;
  tracker: TrackerState;
  onUpdateSettings: (patch: Partial<PlaidSettings>) => void;
  onUpdateTracker: (patch: Partial<TrackerState>) => void;
  onRequestResize: (newW: number, newH: number, anchor: ResizeAnchor) => void;
  onToast: (msg: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  isEditing,
  width,
  height,
  settings,
  yarn,
  tracker,
  onUpdateSettings,
  onUpdateTracker,
  onRequestResize,
  onToast,
}) => {
  const isEn = settings.lang === 'en';
  const [wInput, setWInput] = useState(String(width));
  const [hInput, setHInput] = useState(String(height));
  const [anchor, setAnchor] = useState<ResizeAnchor>('bl');

  useEffect(() => {
    if (open) {
      setWInput(String(width));
      setHInput(String(height));
    }
  }, [open, width, height]);

  const setLanguage = (lang: AppLanguage) => {
    if (settings.lang === lang) return;
    onUpdateSettings({ lang });
    onToast(lang === 'en' ? 'Language switched to English (PledPixel)' : 'Язык переключён на русский (ПледПиксель)');
  };

  const applySize = () => {
    const nw = parseInt(wInput, 10);
    const nh = parseInt(hInput, 10);
    if (!(nw >= 1 && nh >= 1 && nw <= MAX_GRID_DIM && nh <= MAX_GRID_DIM)) {
      onToast(isEn ? `Canvas size must be 1 to ${MAX_GRID_DIM}` : `Размер полотна: от 1 до ${MAX_GRID_DIM}`);
      return;
    }
    if (nw * nh > MAX_CELLS) {
      onToast(
        isEn
          ? `Maximum ${MAX_CELLS.toLocaleString('en-US')} cells`
          : `Максимум ${MAX_CELLS.toLocaleString('ru-RU')} клеток`
      );
      return;
    }
    if (nw === width && nh === height) {
      onToast(isEn ? 'Size unchanged' : 'Размер не изменился');
      return;
    }
    onRequestResize(nw, nh, anchor);
  };

  return (
    <ModalShell
      open={open}
      title={isEn ? (isEditing ? 'Settings, size & grid' : 'Settings & grid view') : isEditing ? 'Настройки, размер и сетка' : 'Настройки и вид сетки'}
      onClose={onClose}
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-5">
        {/* Language Switcher — available in BOTH View & Edit modes */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-[#5b687c]">
              <Globe className="h-3.5 w-3.5" />
              {isEn ? 'Interface language' : 'Язык интерфейса'}
            </h3>
            <span className="text-[11px] font-medium text-[#64748b]">
              {isEn ? 'PledPixel' : 'ПледПиксель'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#f1f4f8] p-1">
            <button
              type="button"
              data-testid="btn-lang-ru"
              aria-pressed={settings.lang === 'ru'}
              onClick={() => setLanguage('ru')}
              className={`rounded-lg py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                settings.lang === 'ru'
                  ? 'bg-white text-[#1f3b5c] shadow-sm'
                  : 'text-[#475569] hover:text-[#162032]'
              }`}
            >
              Русский · ПледПиксель
            </button>
            <button
              type="button"
              data-testid="btn-lang-en"
              aria-pressed={settings.lang === 'en'}
              onClick={() => setLanguage('en')}
              className={`rounded-lg py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                settings.lang === 'en'
                  ? 'bg-white text-[#1f3b5c] shadow-sm'
                  : 'text-[#475569] hover:text-[#162032]'
              }`}
            >
              English · PledPixel
            </button>
          </div>
        </section>

        <hr className="border-[#e5eaf0]" />

        {isEditing ? (
          <>
            <section className="flex flex-col gap-3">
              <h3 className="text-[12px] font-bold tracking-wide text-[#5b687c]">
                {isEn ? 'Canvas dimensions' : 'Общий размер полотна'}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
                  {isEn ? 'Width (stitches)' : 'Ширина (столбиков)'}
                  <input
                    type="number"
                    min={1}
                    max={MAX_GRID_DIM}
                    value={wInput}
                    onChange={(e) => setWInput(e.target.value)}
                    className="font-mono-num rounded-lg border border-[#d8dfe8] px-3 py-2 text-[14px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none focus:ring-2 focus:ring-[#1f3b5c]/20"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
                  {isEn ? 'Height (rows)' : 'Высота (рядов)'}
                  <input
                    type="number"
                    min={1}
                    max={MAX_GRID_DIM}
                    value={hInput}
                    onChange={(e) => setHInput(e.target.value)}
                    className="font-mono-num rounded-lg border border-[#d8dfe8] px-3 py-2 text-[14px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none focus:ring-2 focus:ring-[#1f3b5c]/20"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
                {isEn ? 'Resize anchor' : 'Привязка при изменении размера'}
                <select
                  value={anchor}
                  onChange={(e) => setAnchor(e.target.value as ResizeAnchor)}
                  className="rounded-lg border border-[#d8dfe8] bg-white px-3 py-2 text-[13.5px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none"
                >
                  <option value="bl">
                    {isEn ? 'Bottom-left (expands top & right)' : 'Слева-снизу (сверху и справа меняется)'}
                  </option>
                  <option value="bc">
                    {isEn ? 'Bottom-center (width on both sides)' : 'Снизу по центру (ширина с двух сторон)'}
                  </option>
                  <option value="c">
                    {isEn ? 'Center (all four sides)' : 'От центра (со всех сторон)'}
                  </option>
                </select>
              </label>

              <div className="flex flex-wrap gap-1.5">
                {SIZE_PRESETS.map(([pw, ph]) => (
                  <button
                    key={`${pw}x${ph}`}
                    type="button"
                    onClick={() => {
                      setWInput(String(pw));
                      setHInput(String(ph));
                    }}
                    className="font-mono-num rounded-md border border-[#d8dfe8] bg-[#f8fafc] px-2.5 py-1 text-[12px] font-semibold text-[#334155] hover:bg-[#eef2f6] cursor-pointer"
                  >
                    {pw}×{ph}
                  </button>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={applySize}
                  className="rounded-lg bg-[#1f3b5c] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#172e49] cursor-pointer"
                >
                  {isEn ? 'Apply size' : 'Применить размер'}
                </button>
              </div>
            </section>

            <hr className="border-[#e5eaf0]" />
          </>
        ) : (
          <div className="rounded-lg border border-[#e5eaf0] bg-[#f8fafc] px-3 py-2 text-[12px] text-[#475569]">
            {isEn ? (
              <>
                Canvas size: <strong className="font-mono-num text-[#162032]">{width}×{height}</strong>. Turn on <strong>“Edit”</strong> mode to resize.
              </>
            ) : (
              <>
                Размер полотна: <strong className="font-mono-num text-[#162032]">{width}×{height}</strong>. Чтобы изменить размер, включите режим <strong>«Редактировать»</strong>.
              </>
            )}
          </div>
        )}

        <section className="flex flex-col gap-3">
          <h3 className="text-[12px] font-bold tracking-wide text-[#5b687c]">
            {isEn ? 'Cells & guides' : 'Клетки и направляющие'}
          </h3>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-[#334155]">
              <span>{isEn ? 'Cell aspect ratio (height ÷ width)' : 'Форма клетки (высота ÷ ширина)'}</span>
              <span className="font-mono-num text-[#1f3b5c]">{settings.aspect.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={3}
              step={0.05}
              value={settings.aspect}
              onChange={(e) => onUpdateSettings({ aspect: parseFloat(e.target.value) })}
              className="w-full accent-[#1f3b5c]"
            />
            <div className="mt-1 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateSettings({ aspect: 1 })}
                className="rounded-md border border-[#d8dfe8] bg-[#f8fafc] px-2.5 py-1 text-[12px] font-medium text-[#334155] hover:bg-[#eef2f6] cursor-pointer"
              >
                {isEn ? 'Square 1:1' : 'Квадрат 1:1'}
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ aspect: 1.25 })}
                className="rounded-md border border-[#d8dfe8] bg-[#f8fafc] px-2.5 py-1 text-[12px] font-medium text-[#334155] hover:bg-[#eef2f6] cursor-pointer"
              >
                1:1.25
              </button>
              <button
                type="button"
                onClick={() => {
                  const ratio = Math.max(0.4, Math.min(3, yarn.cols10 / Math.max(1, yarn.rows10)));
                  onUpdateSettings({ aspect: Math.round(ratio * 20) / 20 });
                  onToast(
                    isEn
                      ? 'Cell ratio synced with yarn gauge'
                      : 'Пропорция клетки взята из плотности вязания'
                  );
                }}
                className="rounded-md border border-[#d8dfe8] bg-[#f8fafc] px-2.5 py-1 text-[12px] font-medium text-[#334155] hover:bg-[#eef2f6] cursor-pointer"
              >
                {isEn
                  ? `From gauge (${(yarn.cols10 / Math.max(1, yarn.rows10)).toFixed(2)})`
                  : `По плотности ниток (${(yarn.cols10 / Math.max(1, yarn.rows10)).toFixed(2)})`}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between text-[13px] font-semibold text-[#334155]">
            <span>{isEn ? 'Show fine grid' : 'Показывать мелкую сетку'}</span>
            <input
              type="checkbox"
              checked={settings.showGrid}
              onChange={(e) => onUpdateSettings({ showGrid: e.target.checked })}
              className="h-5 w-5 accent-[#1f3b5c]"
            />
          </label>

          <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#334155]">
            {isEn ? 'Major grid every (cells, 0 = hide)' : 'Крупная сетка через (клеток, 0 — скрыть)'}
            <input
              type="number"
              min={0}
              max={100}
              value={settings.major}
              onChange={(e) => onUpdateSettings({ major: Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)) })}
              className="font-mono-num rounded-lg border border-[#d8dfe8] px-3 py-2 text-[14px] text-[#162032] focus:border-[#1f3b5c] focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-[#334155]">
              <span>{isEn ? 'Dim inactive rows in tracker' : 'Затемнение неактивных рядов в трекере'}</span>
              <span className="font-mono-num text-[#1f3b5c]">{Math.round(tracker.dimOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.85}
              step={0.05}
              value={tracker.dimOpacity}
              onChange={(e) => onUpdateTracker({ dimOpacity: parseFloat(e.target.value) })}
              className="w-full accent-[#266b47]"
            />
          </div>

          <details className="rounded-lg border border-[#e5eaf0] bg-[#f8fafc] px-3 py-2 text-[12px] text-[#475569]">
            <summary className="cursor-pointer font-semibold text-[#1f3b5c]">
              {isEn ? 'How do size and cell ratio work?' : 'Как работают размер и пропорции?'}
            </summary>
            <p className="mt-1.5 leading-relaxed">
              {isEn
                ? 'Existing stitches are preserved relative to the selected anchor when resizing. “From gauge” adjusts cell height on screen so the preview matches your real crochet tension.'
                : 'При увеличении или уменьшении полотна существующие клетки сохраняются относительно выбранной привязки. Кнопка «По плотности ниток» меняет высоту клетки на экране так, чтобы готовый узор выглядел как в реальном полотне.'}
            </p>
          </details>
        </section>

        <PWAInstallSection lang={settings.lang} onToast={onToast} />

        <div
          data-testid="settings-app-meta"
          className="pt-1 text-center text-[11.5px] text-[#64748b]"
        >
          {isEn ? 'Developer: ' : 'Разработчик: '}
          <strong className="font-semibold text-[#334155]">Sc0rpion</strong>
          {' · '}
          {isEn ? 'Version ' : 'Версия '}
          <span className="font-mono-num font-medium text-[#475569]">{__APP_VERSION__}</span>
        </div>
      </div>
    </ModalShell>
  );
};
