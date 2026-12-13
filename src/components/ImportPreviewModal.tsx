import React, { useEffect, useRef, useState } from 'react';
import { Upload, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ImportValidationResult } from '../services/storage';

interface ImportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: ImportValidationResult | null;
  onConfirmImport: (mode: 'merge' | 'replace') => void;
}

export const ImportPreviewModal: React.FC<ImportPreviewModalProps> = ({
  isOpen,
  onClose,
  result,
  onConfirmImport,
}) => {
  const { t, i18n } = useTranslation();
  const dir = i18n.dir();
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setMode('merge');
      setTimeout(() => {
        const btn = modalRef.current?.querySelector<HTMLButtonElement>('button[data-autofocus]');
        btn?.focus();
      }, 50);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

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
  }, [isOpen, onClose]);

  if (!isOpen || !result) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-preview-title"
      dir={dir}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 id="import-preview-title" className="text-base font-bold text-slate-900 dark:text-white">
                {t('importPreview.title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('importPreview.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status / Breakdown */}
        {!result.isValid ? (
          <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 rounded-xl space-y-2 text-xs text-red-700 dark:text-red-300">
            <div className="flex items-center gap-2 font-bold text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4" />
              <span>{t('importPreview.validationFailed')}</span>
            </div>
            <p className="leading-relaxed">{result.errorMessage}</p>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Stats Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
                <div className="text-base font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {result.totalRecords}
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  {t('importPreview.totalRecords')}
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
                <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  {result.newCount}
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  {t('importPreview.newRecords')}
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
                <div className="text-base font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                  {result.duplicateCount}
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  {t('importPreview.duplicates')}
                </div>
              </div>
            </div>

            {/* Import Mode Selection */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                {t('importPreview.importMode')}
              </span>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900/60 cursor-pointer transition-colors">
                <input
                  type="radio"
                  name="importMode"
                  value="merge"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="mt-0.5 text-emerald-500 focus:ring-emerald-500 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {t('importPreview.mergeTitle')}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 block mt-0.5">
                    {t('importPreview.mergeDesc', { count: result.newCount })}
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900/60 cursor-pointer transition-colors">
                <input
                  type="radio"
                  name="importMode"
                  value="replace"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="mt-0.5 text-red-500 focus:ring-red-500 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {t('importPreview.replaceTitle')}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 block mt-0.5">
                    {t('importPreview.replaceDesc', { count: result.totalRecords })}
                  </span>
                </div>
              </label>
            </div>

            <p className="text-slate-500 dark:text-slate-400 text-xs flex items-center gap-1.5 leading-relaxed">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span>{t('importPreview.autoBackupNote')}</span>
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {t('common.cancel')}
          </button>
          {result.isValid && (
            <button
              type="button"
              data-autofocus
              onClick={() => onConfirmImport(mode)}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {mode === 'merge' ? t('importPreview.confirmMerge') : t('importPreview.confirmReplace')}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
