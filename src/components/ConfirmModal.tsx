import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  requireTypedText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface ConfirmModalProps {
  state: ConfirmDialogState | null;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ state, onClose }) => {
  const { t, i18n } = useTranslation();
  const dir = i18n.language === 'en' ? 'ltr' : 'rtl';
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [typedConfirm, setTypedConfirm] = useState('');

  useEffect(() => {
    if (state?.isOpen) {
      setTypedConfirm('');
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => {
        if (state.requireTypedText) {
          const input = modalRef.current?.querySelector<HTMLInputElement>('input[data-confirm-input]');
          input?.focus();
        } else {
          const btn = modalRef.current?.querySelector<HTMLButtonElement>('button[data-autofocus]');
          btn?.focus();
        }
      }, 50);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [state?.isOpen, state?.requireTypedText, state?.title]);

  useEffect(() => {
    if (!state?.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        state.onCancel?.();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, onClose]);

  if (!state || !state.isOpen) return null;

  const isConfirmLocked =
    Boolean(state.requireTypedText) && typedConfirm.trim() !== state.requireTypedText;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          state.onCancel?.();
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      dir={dir}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-lg border ${
                state.isDestructive
                  ? 'bg-red-500/10 border-red-500/20 text-red-500 dark:text-red-400'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
              }`}
            >
              <AlertTriangle className="w-5 h-5 shrink-0" />
            </div>
            <div className="space-y-1">
              <h3 id="confirm-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                {state.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{state.message}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              state.onCancel?.();
              onClose();
            }}
            aria-label={t('common.close')}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {state.detail && (
          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {state.detail}
          </div>
        )}

        {state.requireTypedText && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-red-700 dark:text-red-300">
              {t('firebase.typeWordToConfirm', { word: state.requireTypedText })}
            </label>
            <input
              type="text"
              data-confirm-input
              value={typedConfirm}
              onChange={(e) => setTypedConfirm(e.target.value)}
              placeholder={state.requireTypedText}
              dir="ltr"
              className="w-full bg-white dark:bg-slate-950 border border-red-300 dark:border-red-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              state.onCancel?.();
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {state.cancelLabel || t('common.cancel')}
          </button>
          <button
            type="button"
            data-autofocus
            disabled={isConfirmLocked}
            onClick={() => {
              if (isConfirmLocked) return;
              state.onConfirm();
              onClose();
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed ${
              state.isDestructive
                ? 'bg-red-500 hover:bg-red-400 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {state.confirmLabel || t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};
