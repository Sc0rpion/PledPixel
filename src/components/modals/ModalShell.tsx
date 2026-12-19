import React from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  closeLabel?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-[520px]',
  closeLabel = 'Закрыть окно',
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0f172a]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#d8dfe8] bg-white shadow-2xl sm:rounded-2xl ${maxWidthClass}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e5eaf0] px-4 py-3 sm:px-5">
          <h2 className="text-[15px] font-bold text-[#162032]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5b687c] transition-colors hover:bg-[#f1f4f8] hover:text-[#162032] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
      </div>
    </div>
  );
};
