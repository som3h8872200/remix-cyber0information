import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Terminal,
  Compass,
  Cpu,
  Star,
  ListChecks,
  Sparkles,
  Sun,
  Moon,
  Languages,
  X,
  ArrowRight,
  Settings,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CyberEntry, Playbook, ThemeMode, UserCollection } from '../types/cyber';
import { createSearchIndex, searchEntries } from '../utils/search';
import { HighlightText } from './HighlightText';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: CyberEntry[];
  playbooks: Playbook[];
  collections: UserCollection[];
  onNavigate: (path: string) => void;
  onOpenAiIngest: () => void;
  onOpenSettings: () => void;
  onCycleTheme: () => void;
  onToggleLanguage: () => void;
  theme: ThemeMode;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  entries,
  playbooks,
  collections,
  onNavigate,
  onOpenAiIngest,
  onOpenSettings,
  onCycleTheme,
  onToggleLanguage,
  theme,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const searchIndex = useMemo(() => createSearchIndex(entries), [entries]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 100);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setDebouncedQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [isOpen]);

  const { entries: matchedEntries, matchedTerms } = useMemo(() => {
    if (!debouncedQuery.trim()) {
      return { entries: entries.slice(0, 6), matchedTerms: [] };
    }
    const res = searchEntries(searchIndex, entries, debouncedQuery);
    return { entries: res.entries.slice(0, 8), matchedTerms: res.matchedTerms };
  }, [debouncedQuery, searchIndex, entries]);

  const quickActions = useMemo(() => {
    const actions = [
      {
        id: 'act-ai',
        label: t('nav.aiIngest'),
        icon: Sparkles,
        run: () => {
          onClose();
          onOpenAiIngest();
        },
      },
      {
        id: 'act-matrix',
        label: t('nav.matrix'),
        icon: Compass,
        run: () => {
          onClose();
          onNavigate('/matrix');
        },
      },
      {
        id: 'act-shells',
        label: t('nav.shells'),
        icon: Terminal,
        run: () => {
          onClose();
          onNavigate('/shells');
        },
      },
      {
        id: 'act-tools',
        label: t('nav.tools'),
        icon: Cpu,
        run: () => {
          onClose();
          onNavigate('/tools');
        },
      },
      {
        id: 'act-collections',
        label: `${t('nav.collections')} (${collections.length})`,
        icon: Star,
        run: () => {
          onClose();
          onNavigate('/collections');
        },
      },
      {
        id: 'act-playbooks',
        label: `${t('nav.playbooks')} (${playbooks.length})`,
        icon: ListChecks,
        run: () => {
          onClose();
          onNavigate('/playbooks');
        },
      },
      {
        id: 'act-theme',
        label: `${t('theme.toggle')} (${t(`theme.${theme}`)})`,
        icon: theme === 'light' ? Sun : Moon,
        run: () => {
          onCycleTheme();
          onClose();
        },
      },
      {
        id: 'act-lang',
        label: `${t('lang.switch')}`,
        icon: Languages,
        run: () => {
          onToggleLanguage();
          onClose();
        },
      },
      {
        id: 'act-settings',
        label: t('nav.settings'),
        icon: Settings,
        run: () => {
          onClose();
          onOpenSettings();
        },
      },
    ];

    if (!debouncedQuery.trim()) return actions;
    const q = debouncedQuery.toLowerCase();
    return actions.filter((a) => a.label.toLowerCase().includes(q));
  }, [
    debouncedQuery,
    t,
    collections.length,
    playbooks.length,
    theme,
    onClose,
    onOpenAiIngest,
    onNavigate,
    onCycleTheme,
    onToggleLanguage,
    onOpenSettings,
  ]);

  const totalItems = matchedEntries.length + quickActions.length;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (totalItems > 0 ? (prev + 1) % totalItems : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (totalItems > 0 ? (prev - 1 + totalItems) % totalItems : 0));
      } else if (e.key === 'Enter' && totalItems > 0) {
        e.preventDefault();
        if (activeIndex < matchedEntries.length) {
          const entry = matchedEntries[activeIndex];
          onClose();
          onNavigate(`/entry/${entry.id}`);
        } else {
          const act = quickActions[activeIndex - matchedEntries.length];
          act?.run();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, totalItems, activeIndex, matchedEntries, quickActions, onClose, onNavigate]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t('nav.commandPalette')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={t('palette.placeholder')}
            aria-label={t('nav.commandPalette')}
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none text-start"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="overflow-y-auto p-2 space-y-3">
          {matchedEntries.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t('palette.techniquesGroup')}
              </div>
              {matchedEntries.map((entry, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/entry/${entry.id}`);
                    }}
                    className={`w-full text-start px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-950 dark:text-emerald-200'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {entry.tool}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="truncate font-semibold">
                          <HighlightText text={entry.title} terms={matchedTerms} />
                        </span>
                      </div>
                      {entry.commands?.[0]?.command && (
                        <div
                          className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate text-start"
                          dir="ltr"
                        >
                          $ {entry.commands[0].command}
                        </div>
                      )}
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 rtl:rotate-180" />
                  </button>
                );
              })}
            </div>
          )}

          {quickActions.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t('palette.actionsGroup')}
              </div>
              {quickActions.map((act, idx) => {
                const globalIdx = matchedEntries.length + idx;
                const isSelected = globalIdx === activeIndex;
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={act.run}
                    className={`w-full text-start px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-xs transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-950 dark:text-emerald-200 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>{act.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {totalItems === 0 && (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('search.noResultsTitle')}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
          <span>↑↓ {t('palette.navHint')}</span>
          <span>Esc {t('palette.closeHint')}</span>
        </div>
      </div>
    </div>
  );
};
