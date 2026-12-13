import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Sparkles,
  Settings,
  Terminal,
  ShieldAlert,
  Cpu,
  Compass,
  Sun,
  Moon,
  Monitor,
  Languages,
  Command,
  Star,
  ListChecks,
  Cloud,
  CloudOff,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ThemeMode } from '../types/cyber';
import { PWAInstallButton } from './PWAInstallButton';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';

interface HeaderProps {
  onOpenAiIngest: () => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
  entriesCount: number;
  hasApiKey: boolean;
  isCloudSyncEnabled: boolean;
  theme: ThemeMode;
  onCycleTheme: () => void;
  onToggleLanguage: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAiIngest,
  onOpenSettings,
  onOpenCommandPalette,
  entriesCount,
  hasApiKey,
  isCloudSyncEnabled,
  theme,
  onCycleTheme,
  onToggleLanguage,
}) => {
  const { t, i18n } = useTranslation();
  const { user, authReady, isSigningIn, signIn } = useFirebaseAuth();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 text-xs md:text-sm ${
      isActive
        ? 'bg-slate-200 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-semibold'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
    }`;

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 lg:px-8 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Zone 1: Brand title, one line wordmark */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Terminal className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap font-mono flex items-center" dir="ltr">
            <span>Cyber0</span>
            <span className="text-emerald-600 dark:text-emerald-400">information</span>
          </span>
        </Link>

        {/* Zone 2: Navigation Links */}
        <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-1 font-medium overflow-x-auto">
          <NavLink to="/" end className={navLinkClass}>
            <ShieldAlert className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t('nav.entries')}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">({entriesCount})</span>
          </NavLink>

          <NavLink to="/matrix" className={navLinkClass}>
            <Compass className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{t('nav.matrix')}</span>
          </NavLink>

          <NavLink to="/shells" className={navLinkClass}>
            <Terminal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{t('nav.shells')}</span>
          </NavLink>

          <NavLink to="/tools" className={navLinkClass}>
            <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>{t('nav.tools')}</span>
          </NavLink>

          <NavLink to="/collections" className={navLinkClass}>
            <Star className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
            <span>{t('nav.collections')}</span>
          </NavLink>

          <NavLink to="/playbooks" className={navLinkClass}>
            <ListChecks className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>{t('nav.playbooks')}</span>
          </NavLink>
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label={t('nav.commandPalette')}
            title={t('nav.commandPalette')}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors text-xs font-mono"
            dir="ltr"
          >
            <Command className="w-3.5 h-3.5" />
            <span>K</span>
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            aria-label={`${t('theme.toggle')}: ${t(`theme.${theme}`)}`}
            title={`${t('theme.toggle')}: ${t(`theme.${theme}`)}`}
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <ThemeIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t('lang.switch')}
            title={t('lang.switch')}
            className="px-2.5 py-1.5 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors text-xs font-semibold flex items-center gap-1"
          >
            <Languages className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden xl:inline">{i18n.language === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (user) {
                onOpenSettings();
              } else if (authReady && !isSigningIn) {
                void signIn().catch(() => {
                  onOpenSettings();
                });
              }
            }}
            aria-label={
              user
                ? isCloudSyncEnabled
                  ? `${t('firebase.syncedBadge')} (${user.email || ''})`
                  : `${t('firebase.signedInLocalBadge')} (${user.email || ''})`
                : t('firebase.signInGoogle')
            }
            title={
              user
                ? isCloudSyncEnabled
                  ? `${t('firebase.syncedBadge')} (${user.email || ''})`
                  : `${t('firebase.signedInLocalBadge')} (${user.email || ''})`
                : t('firebase.signInGoogle')
            }
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              user && isCloudSyncEnabled
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800'
            }`}
          >
            {user && isCloudSyncEnabled ? (
              <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span className="hidden lg:inline">
              {user ? (user.displayName?.split(' ')[0] || t('firebase.signedInShort')) : t('firebase.signInShort')}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t('nav.settings')}
            title={t('nav.settings')}
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenAiIngest}
            aria-label={t('nav.aiIngest')}
            className="px-3 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span className="hidden sm:inline">{t('nav.aiIngestShort')}</span>
            {!hasApiKey && (
              <span className="hidden xl:inline text-xs bg-slate-900/10 px-1.5 py-0.5 rounded text-slate-900 font-mono">
                OpenRouter
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
