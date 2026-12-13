import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Key,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Database,
  Server,
  ExternalLink,
  ShieldAlert,
  RotateCcw,
  History,
  Cloud,
  LogIn,
  LogOut,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OpenRouterConfig } from '../types/cyber';
import { POPULAR_OPENROUTER_MODELS, testOpenRouterConnection } from '../services/openrouter';
import {
  TargetVariables,
  BackupInfo,
  listBackups,
  downloadBackupByKey,
} from '../services/storage';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';
import { CloudSyncPreferences, CloudSyncTypePrefs } from '../services/syncPrefs';
import { CloudSyncConsentModal } from './CloudSyncConsentModal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: OpenRouterConfig;
  onSaveConfig: (config: OpenRouterConfig) => void;
  targetVars: TargetVariables;
  onSaveTargetVars: (vars: TargetVariables) => void;
  onExportJson: () => void;
  onExportMarkdown: () => void;
  onSelectImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRequestResetDefaults: () => void;
  onRestoreBackup: (backupKey: string) => void;
  syncPrefs: CloudSyncPreferences;
  onUpdateSyncPrefs: (prefs: CloudSyncPreferences) => void;
  onCloudSyncNow?: () => Promise<void>;
  onExportCloudData?: () => Promise<void>;
  onRequestDeleteCloudData?: () => void;
  onRequestDeleteAccount?: () => void;
  isCloudSyncing?: boolean;
  isCloudActionLoading?: boolean;
  totalEntriesCount: number;
  customEntriesCount: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  targetVars,
  onSaveTargetVars,
  onExportJson,
  onExportMarkdown,
  onSelectImportFile,
  onRequestResetDefaults,
  onRestoreBackup,
  syncPrefs,
  onUpdateSyncPrefs,
  onCloudSyncNow,
  onExportCloudData,
  onRequestDeleteCloudData,
  onRequestDeleteAccount,
  isCloudSyncing,
  isCloudActionLoading,
  totalEntriesCount,
  customEntriesCount,
}) => {
  const { t, i18n } = useTranslation();
  const dir = i18n.dir();
  const { user, isSigningIn, signIn, signOut } = useFirebaseAuth();
  const [authErrorMsg, setAuthErrorMsg] = useState<string | null>(null);
  const [isConsentOpen, setIsConsentOpen] = useState(false);

  const [apiKey, setApiKey] = useState(config.apiKey || '');
  const [model, setModel] = useState(config.model || 'deepseek/deepseek-chat');
  const [sessionOnly, setSessionOnly] = useState(Boolean(config.sessionOnly));
  const [vars, setVars] = useState<TargetVariables>(targetVars);
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [testingStatus, setTestingStatus] = useState<{
    loading: boolean;
    success?: boolean;
    message?: string;
  } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setApiKey(config.apiKey || '');
      setModel(config.model || 'deepseek/deepseek-chat');
      setSessionOnly(Boolean(config.sessionOnly));
      setVars(targetVars);
      setBackups(listBackups());
      setTestingStatus(null);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [isOpen, config, targetVars]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isConsentOpen) return;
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
  }, [isOpen, onClose, isConsentOpen]);

  if (!isOpen) return null;

  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      setTestingStatus({
        loading: false,
        success: false,
        message: t('settings.enterKeyFirst'),
      });
      return;
    }
    setTestingStatus({ loading: true });
    const res = await testOpenRouterConnection(apiKey, model);
    setTestingStatus({ loading: false, success: res.success, message: res.message });
  };

  const handleSaveAll = () => {
    onSaveConfig({ apiKey: apiKey.trim(), model, sessionOnly });
    onSaveTargetVars(vars);
    onClose();
  };

  return (
    <>
      <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      dir={dir}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Key className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 id="settings-modal-title" className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
              {t('nav.settings')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs md:text-sm">
          {/* Section 0: Firebase Cloud Sync & Google Account */}
          <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-950/70 rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t('firebase.sectionTitle')}</span>
              </h3>
              <span
                className={`text-xs px-2 py-0.5 rounded font-medium ${
                  user && syncPrefs.enabled
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {user
                  ? syncPrefs.enabled
                    ? t('firebase.syncedBadge')
                    : t('firebase.signedInLocalBadge')
                  : t('firebase.localOnlyBadge')}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {t('firebase.sectionDesc')}
            </p>

            {authErrorMsg && (
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authErrorMsg}</span>
              </div>
            )}

            {user ? (
              <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('firebase.signedInAs')}
                  </div>
                  <div className="text-xs md:text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {user.displayName || user.email}
                  </div>
                  {user.email && (
                    <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 truncate" dir="ltr">
                      {user.email}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {onCloudSyncNow && syncPrefs.enabled && (
                    <button
                      type="button"
                      disabled={isCloudSyncing}
                      onClick={() => {
                        setAuthErrorMsg(null);
                        void onCloudSyncNow();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                      <span>{isCloudSyncing ? t('firebase.syncing') : t('firebase.syncNow')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthErrorMsg(null);
                      void signOut();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('firebase.signOut')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={async () => {
                  setAuthErrorMsg(null);
                  try {
                    await signIn();
                  } catch {
                    setAuthErrorMsg(t('firebase.authError'));
                  }
                }}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                <span>{t('firebase.signInGoogle')}</span>
              </button>
            )}

            {/* Explicit Opt-In Sync Toggle + Per-Type Checkboxes */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={syncPrefs.enabled}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setIsConsentOpen(true);
                    } else {
                      onUpdateSyncPrefs({
                        ...syncPrefs,
                        enabled: false,
                      });
                    }
                  }}
                  className="mt-0.5 rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-500 focus:ring-emerald-500"
                />
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {t('firebase.enableSyncLabel')}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('firebase.enableSyncHint')}
                  </div>
                </div>
              </label>

              <div className="space-y-1.5 ps-2 border-s-2 border-slate-200 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('firebase.syncTypesTitle')}
                </div>
                {(
                  [
                    ['customEntries', t('firebase.typeCustomEntries')],
                    ['favorites', t('firebase.typeFavorites')],
                    ['collections', t('firebase.typeCollections')],
                    ['playbooks', t('firebase.typePlaybooks')],
                    ['labProfiles', t('firebase.typeLabProfiles')],
                  ] as Array<[keyof CloudSyncTypePrefs, string]>
                ).map(([typeKey, label]) => (
                  <label key={typeKey} className="flex items-start gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={syncPrefs.types[typeKey]}
                      onChange={(e) => {
                        onUpdateSyncPrefs({
                          ...syncPrefs,
                          types: {
                            ...syncPrefs.types,
                            [typeKey]: e.target.checked,
                          },
                        });
                      }}
                      className="mt-0.5 rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-500 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-slate-700 dark:text-slate-300">{label}</span>
                      {typeKey === 'labProfiles' && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400">
                          {t('firebase.typeLabProfilesHint')}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              {user && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                  {onExportCloudData && (
                    <button
                      type="button"
                      disabled={isCloudActionLoading}
                      onClick={() => void onExportCloudData()}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {isCloudActionLoading
                          ? t('firebase.exportingCloudData')
                          : t('firebase.exportMyCloudData')}
                      </span>
                    </button>
                  )}

                  {onRequestDeleteCloudData && (
                    <button
                      type="button"
                      disabled={isCloudActionLoading}
                      onClick={onRequestDeleteCloudData}
                      className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-500/30 text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('firebase.deleteCloudDataBtn')}</span>
                    </button>
                  )}

                  {onRequestDeleteAccount && (
                    <button
                      type="button"
                      disabled={isCloudActionLoading}
                      onClick={onRequestDeleteAccount}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('firebase.deleteAccountBtn')}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 1: OpenRouter API */}
          <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-950/70 rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>OpenRouter AI</span>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-normal"
                >
                  <span>{t('settings.getApiKey')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </h3>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 rounded-lg text-xs text-amber-800 dark:text-amber-300/90 space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{t('settings.securityNoticeTitle')}</span>
              </div>
              <p>{t('settings.securityNoticeDesc')}</p>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1 text-xs">
                OpenRouter API Key:
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-or-v1-..."
                dir="ltr"
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500 text-start"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="sessionOnlyCheck"
                checked={sessionOnly}
                onChange={(e) => setSessionOnly(e.target.checked)}
                className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-500 focus:ring-emerald-500"
              />
              <label htmlFor="sessionOnlyCheck" className="text-slate-700 dark:text-slate-300 text-xs cursor-pointer font-medium">
                {t('settings.sessionOnlyLabel')}
              </label>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1 text-xs">
                Model:
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                dir="ltr"
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-200 text-xs focus:outline-none focus:border-emerald-500 text-start"
              >
                {POPULAR_OPENROUTER_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
              <button
                type="button"
                onClick={handleTestKey}
                disabled={testingStatus?.loading}
                className="px-3.5 py-1.5 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 text-xs font-medium transition-colors"
              >
                {testingStatus?.loading ? t('settings.testing') : t('settings.testConnection')}
              </button>

              {testingStatus && !testingStatus.loading && (
                <div
                  className={`text-xs flex items-center gap-1.5 ${
                    testingStatus.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {testingStatus.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{testingStatus.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Lab Variables */}
          <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-950/70 rounded-lg border border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>{t('targetBar.activeContext')}</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {t('settings.labVarsDesc')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1">Target IP:</label>
                <input
                  type="text"
                  value={vars.targetIp}
                  onChange={(e) => setVars({ ...vars, targetIp: e.target.value })}
                  dir="ltr"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-emerald-700 dark:text-emerald-300 text-xs text-start"
                />
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1">Target Domain:</label>
                <input
                  type="text"
                  value={vars.targetDomain}
                  onChange={(e) => setVars({ ...vars, targetDomain: e.target.value })}
                  dir="ltr"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-emerald-700 dark:text-emerald-300 text-xs text-start"
                />
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1">Target Port:</label>
                <input
                  type="text"
                  value={vars.targetPort}
                  onChange={(e) => setVars({ ...vars, targetPort: e.target.value })}
                  dir="ltr"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-emerald-700 dark:text-emerald-300 text-xs text-start"
                />
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1">Attacker IP (LHOST):</label>
                <input
                  type="text"
                  value={vars.attackerIp}
                  onChange={(e) => setVars({ ...vars, attackerIp: e.target.value })}
                  dir="ltr"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-amber-700 dark:text-amber-300 text-xs text-start"
                />
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1">Attacker Port (LPORT):</label>
                <input
                  type="text"
                  value={vars.attackerPort}
                  onChange={(e) => setVars({ ...vars, attackerPort: e.target.value })}
                  dir="ltr"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-amber-700 dark:text-amber-300 text-xs text-start"
                />
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1">Wordlist Path:</label>
                <input
                  type="text"
                  value={vars.wordlistPath}
                  onChange={(e) => setVars({ ...vars, wordlistPath: e.target.value })}
                  dir="ltr"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-cyan-700 dark:text-cyan-300 text-xs text-start"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Backup & Database */}
          <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-950/70 rounded-lg border border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>{t('settings.dbSectionTitle')}</span>
            </h3>

            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                {t('stats.entries')}:{' '}
                <strong className="text-slate-900 dark:text-slate-200">{totalEntriesCount}</strong>
              </span>
              <span>·</span>
              <span>
                {t('stats.custom')}:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">{customEntriesCount}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={onExportJson}
                className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t('footer.exportJson')}</span>
              </button>

              <button
                type="button"
                onClick={onExportMarkdown}
                className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{t('footer.exportMd')}</span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-slate-200 dark:border-slate-800/80 flex-wrap gap-2">
              <label className="cursor-pointer text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>{t('settings.importBackupPreview')}</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={onSelectImportFile}
                  data-testid="import-json-input"
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={onRequestResetDefaults}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('settings.restoreDefaultsLabel')}</span>
              </button>
            </div>

            {/* Retained Backups List (last 3 per type) */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{t('settings.backupsTitle')}</span>
              </div>

              {backups.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                  {t('settings.backupsEmpty')}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {backups.map((b) => (
                    <div
                      key={b.key}
                      className="flex items-center justify-between gap-2 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {t(`settings.backupType_${b.type}`)}
                          </span>
                          {b.entriesCount !== null && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-mono">
                              {t('settings.backupRecordsCount', { count: b.entriesCount })}
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]" dir="ltr">
                          {b.createdAt ? new Date(b.createdAt).toLocaleString() : b.key}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRestoreBackup(b.key)}
                          className="px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium flex items-center gap-1 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t('settings.restoreBackupBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadBackupByKey(b.key)}
                          className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium flex items-center gap-1 transition-colors"
                        >
                          <Download className="w-3 h-3" />
                          <span>{t('settings.downloadBackupBtn')}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="px-5 py-2 text-xs md:text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors shadow-md"
          >
            {t('detail.saveChanges')}
          </button>
        </div>
      </div>
      </div>

      <CloudSyncConsentModal
        isOpen={isConsentOpen}
        onClose={() => setIsConsentOpen(false)}
        selectedTypes={syncPrefs.types}
        onAccept={() => {
          onUpdateSyncPrefs({
            ...syncPrefs,
            enabled: true,
            consentAcceptedAt: new Date().toISOString(),
          });
        }}
      />
    </>
  );
};
