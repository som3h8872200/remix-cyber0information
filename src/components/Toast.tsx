import React from 'react';
import { CheckCircle2, AlertCircle, Info, X, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface ToastItem {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  const { t, i18n } = useTranslation();
  const dir = i18n.language === 'en' ? 'ltr' : 'rtl';

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-16 md:bottom-6 start-4 end-4 md:start-auto md:end-6 z-50 flex flex-col gap-2.5 max-w-md w-auto pointer-events-none"
      dir={dir}
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3.5 shadow-2xl flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2.5">
              {isError ? (
                <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400 shrink-0" />
              ) : isInfo ? (
                <Info className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              )}
              <span className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                {toast.message}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="px-2.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{toast.actionLabel}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label={t('common.close')}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
