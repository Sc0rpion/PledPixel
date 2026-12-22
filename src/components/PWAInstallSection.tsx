import React, { useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AppLanguage } from '../types/plaid';

interface PWAInstallSectionProps {
  lang: AppLanguage;
  onToast?: (msg: string) => void;
}

export const PWAInstallSection: React.FC<PWAInstallSectionProps> = ({ lang, onToast }) => {
  const { isInstallable, isInstalled, isIOS, isFirefoxAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const isEn = lang === 'en';

  // Hide completely when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const ok = await install();
    if (ok && onToast) {
      onToast(isEn ? 'PledPixel installed' : 'Приложение PledPixel установлено');
    }
  };

  return (
    <>
      <hr className="border-[#e5eaf0]" />
      <section
        data-testid="pwa-install-section"
        className="flex flex-col gap-2.5 rounded-xl border border-[#1f3b5c]/20 bg-[#f4f7fb] p-3.5"
      >
        <div className="flex flex-col gap-1">
          <h3 className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#162032]">
            <Smartphone className="h-4 w-4 text-[#1f3b5c]" />
            {isEn ? 'Install app (PledPixel)' : 'Установка приложения (PledPixel)'}
          </h3>
          <p className="text-[11.5px] leading-relaxed text-[#475569]">
            {isEn
              ? 'Add PledPixel to your home screen or desktop to launch in its own window and use it offline.'
              : 'Добавьте PledPixel на рабочий стол или экран телефона — оно будет открываться как отдельное приложение и работать без интернета.'}
          </p>
        </div>

        {isInstallable ? (
          <button
            type="button"
            data-testid="btn-pwa-install"
            onClick={handleInstallClick}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1f3b5c] px-3 text-[12.5px] font-semibold text-white shadow-sm hover:bg-[#172e49] cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" />
            {isEn ? 'Install PledPixel' : 'Установить PledPixel'}
          </button>
        ) : isIOS ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              data-testid="btn-pwa-ios-guide"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#d8dfe8] bg-white px-3 text-[12.5px] font-semibold text-[#162032] hover:bg-[#f8fafc] cursor-pointer"
            >
              <Share className="h-4 w-4 shrink-0 text-[#1f3b5c]" />
              {isEn ? 'How to install on iPhone / iPad' : 'Как установить на iPhone / iPad'}
            </button>
            {showGuide && (
              <ol className="list-decimal space-y-1 rounded-lg border border-[#dbe4ee] bg-white px-6 py-2.5 text-[11.5px] leading-relaxed text-[#334155]">
                {isEn ? (
                  <>
                    <li>
                      Open this site in <strong>Safari</strong> and tap the <strong>Share</strong> button.
                    </li>
                    <li>
                      Scroll down and select <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> — the PledPixel icon will appear on your screen.
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      Откройте сайт в <strong>Safari</strong> и нажмите кнопку <strong>«Поделиться»</strong>.
                    </li>
                    <li>
                      Прокрутите вниз и выберите <strong>«На экран Домой»</strong>.
                    </li>
                    <li>
                      Нажмите <strong>«Добавить»</strong> — иконка PledPixel появится на экране.
                    </li>
                  </>
                )}
              </ol>
            )}
          </div>
        ) : isFirefoxAndroid ? (
          <div className="rounded-lg border border-[#dbe4ee] bg-white px-3 py-2 text-[11.5px] leading-relaxed text-[#475569]">
            {isEn ? (
              <>
                In <strong>Firefox for Android</strong>, open menu (⋮) → <strong>Install</strong> (or <strong>Add app to Home screen</strong>). If missing, reload the page and allow Firefox to create home screen shortcuts in Android settings.
              </>
            ) : (
              <>
                В <strong>Firefox для Android</strong> откройте меню (⋮) → <strong>«Установить»</strong> (или <strong>«Добавить приложение на главный экран»</strong>). Если пункта нет — обновите страницу и проверьте в настройках Android разрешение на ярлыки рабочего стола для Firefox.
              </>
            )}
          </div>
        ) : (
          <p className="rounded-lg border border-[#dbe4ee] bg-white px-3 py-2 text-[11.5px] leading-relaxed text-[#475569]">
            {isEn ? (
              <>
                Click the <strong>Install</strong> icon in your browser&apos;s address bar or open browser menu (⋮) → <strong>Install PledPixel</strong> / <strong>Add to Home screen</strong>.
              </>
            ) : (
              <>
                Нажмите иконку <strong>установки</strong> в адресной строке браузера или откройте меню браузера (⋮) → <strong>«Установить PledPixel»</strong> / <strong>«На экран Домой»</strong>.
              </>
            )}
          </p>
        )}
      </section>
    </>
  );
};
