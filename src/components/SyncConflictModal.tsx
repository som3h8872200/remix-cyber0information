import React from 'react';
import { AlertTriangle, Cloud, HardDrive, CopyPlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EntryConflict } from '../utils/syncMerge';

export type ConflictResolutionChoice = 'keep-local' | 'keep-cloud' | 'save-both';

interface SyncConflictModalProps {
  conflicts: EntryConflict[];
  onResolve: (entryId: string, choice: ConflictResolutionChoice) => void;
  onClose: () => void;
}

export const SyncConflictModal: React.FC<SyncConflictModalProps> = ({
  conflicts,
  onResolve,
  onClose,
}) => {
  const { t, i18n } = useTranslation();

  if (conflicts.length === 0) return null;

  const current = conflicts[0];

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(i18n.language === 'ar' ? 'ar-EG' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-conflict-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-amber-500/40 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-amber-500/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="sync-conflict-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                {t('firebase.conflictTitle')}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t('firebase.conflictSubtitle', { remaining: conflicts.length })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Comparison Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('firebase.conflictDesc')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local Version */}
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <HardDrive className="w-4 h-4" />
                  {t('firebase.conflictLocalLabel')}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {formatDate(current.localEntry.updatedAt)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                {current.localEntry.title}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="font-mono">{current.localEntry.tool}</span>
                <span>·</span>
                <span>
                  {current.localEntry.commands?.length || 0} {t('stats.commands')}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-4 whitespace-pre-wrap bg-white/70 dark:bg-slate-950/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                {current.localEntry.description || '—'}
              </p>
              {current.localEntry.notes && (
                <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                  <span className="font-semibold">{t('entry.notes')}:</span>{' '}
                  {current.localEntry.notes}
                </div>
              )}
            </div>

            {/* Cloud Version */}
            <div className="p-4 rounded-xl border border-cyan-500/40 bg-cyan-500/5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  <Cloud className="w-4 h-4" />
                  {t('firebase.conflictCloudLabel')}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {formatDate(current.cloudEntry.updatedAt)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                {current.cloudEntry.title}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="font-mono">{current.cloudEntry.tool}</span>
                <span>·</span>
                <span>
                  {current.cloudEntry.commands?.length || 0} {t('stats.commands')}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-4 whitespace-pre-wrap bg-white/70 dark:bg-slate-950/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                {current.cloudEntry.description || '—'}
              </p>
              {current.cloudEntry.notes && (
                <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                  <span className="font-semibold">{t('entry.notes')}:</span>{' '}
                  {current.cloudEntry.notes}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onResolve(current.id, 'keep-local')}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>{t('firebase.conflictKeepLocal')}</span>
          </button>
          <button
            type="button"
            onClick={() => onResolve(current.id, 'keep-cloud')}
            className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{t('firebase.conflictKeepCloud')}</span>
          </button>
          <button
            type="button"
            onClick={() => onResolve(current.id, 'save-both')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            <span>{t('firebase.conflictSaveNew')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
