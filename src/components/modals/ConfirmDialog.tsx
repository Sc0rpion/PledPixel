import React from 'react';
import { ModalShell } from './ModalShell';
import { AppLanguage } from '../../types/plaid';

interface ConfirmDialogProps {
  lang?: AppLanguage;
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  lang = 'ru',
  open,
  title,
  message,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}) => {
  const isEn = lang === 'en';
  return (
    <ModalShell
      open={open}
      title={title}
      onClose={onCancel}
      maxWidthClass="max-w-[400px]"
      closeLabel={isEn ? 'Close dialog' : 'Закрыть окно'}
    >
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-[#334155]">{message}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#d8dfe8] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
          >
            {isEn ? 'Cancel' : 'Отмена'}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className={`rounded-lg px-4 py-2 text-[13px] font-semibold text-white cursor-pointer ${
              danger ? 'bg-[#b42318] hover:bg-[#912018]' : 'bg-[#1f3b5c] hover:bg-[#172e49]'
            }`}
          >
            {confirmLabel ?? (isEn ? 'Continue' : 'Продолжить')}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
