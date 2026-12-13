import React, { useEffect, useRef } from 'react';
import { Cloud, ShieldAlert, X, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CloudSyncTypePrefs } from '../services/syncPrefs';

interface CloudSyncConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  selectedTypes: CloudSyncTypePrefs;
}

export const CloudSyncConsentModal: React.FC<CloudSyncConsentModalProps> = ({
  isOpen,
  onClose,
  onAccept,
  selectedTypes,
}) => {
  const { t, i18n } = useTranslation();
  const dir = i18n.dir();
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const enabledLabels: string[] = [];
  if (selectedTypes.customEntries) enabledLabels.push(t('firebase.typeCustomEntries'));
  if (selectedTypes.favorites) enabledLabels.push(t('firebase.typeFavorites'));
  if (selectedTypes.collections) enabledLabels.push(t('firebase.typeCollections'));
  if (selectedTypes.playbooks) enabledLabels.push(t('firebase.typePlaybooks'));
  if (selectedTypes.labProfiles) enabledLabels.push(t('firebase.typeLabProfiles'));

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-consent-title"
      dir={dir}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 id="cloud-consent-title" className="text-base font-bold text-slate-900 dark:text-white">
                {t('firebase.consentTitle')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('firebase.consentSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
            <div className="font-bold text-slate-900 dark:text-white">
              {t('firebase.consentWhatTitle')}
            </div>
            <p>{t('firebase.consentWhatDesc')}</p>
            {enabledLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {enabledLabels.map((lbl) => (
                  <span
                    key={lbl}
                    className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 font-medium"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            )}
            <p className="text-emerald-700 dark:text-emerald-400 font-medium pt-1">
              {t('firebase.consentNeverUploaded')}
            </p>
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 rounded-lg space-y-1 text-amber-900 dark:text-amber-200">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{t('firebase.consentStorageTitle')}</span>
            </div>
            <p>{t('firebase.consentStorageDesc')}</p>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
            <div className="font-bold text-slate-900 dark:text-white">
              {t('firebase.consentAccessTitle')}
            </div>
            <p>{t('firebase.consentAccessDesc')}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onAccept();
              onClose();
            }}
            className="px-4 py-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('firebase.consentConfirmBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
