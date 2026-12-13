import React, { useState } from 'react';
import { Copy, Check, ChevronLeft, AlertTriangle, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CyberEntry } from '../types/cyber';
import { TargetVariables } from '../services/storage';
import { replaceVars } from '../utils/commandUtils';
import { HighlightText } from './HighlightText';

interface EntryCardProps {
  entry: CyberEntry;
  targetVars: TargetVariables;
  onSelect: (entry: CyberEntry) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  highlightTerms?: string[];
}

export const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  targetVars,
  onSelect,
  isFavorite,
  onToggleFavorite,
  highlightTerms = [],
}) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const primaryCommand = entry.commands?.[0]?.command || '';
  const replacedPrimaryCommand = replaceVars(primaryCommand, targetVars);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(replacedPrimaryCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Beginner':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'Intermediate':
        return 'text-cyan-700 dark:text-cyan-400';
      case 'Advanced':
        return 'text-amber-700 dark:text-amber-400';
      case 'Expert':
        return 'text-red-700 dark:text-red-400';
      default:
        return 'text-slate-600 dark:text-slate-400';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700/80 rounded-xl p-5 transition-all duration-150 flex flex-col justify-between group shadow-sm hover:shadow-md">
      <div className="space-y-3">
        {/* Unboxed Metadata Line with typographic separators */}
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 font-mono" dir="ltr">
              <HighlightText text={entry.tool} terms={highlightTerms} />
            </span>
            <span aria-hidden="true">·</span>
            <span>{t(`phases.${entry.phase}`, entry.phase)}</span>
            <span aria-hidden="true">·</span>
            <span className={getDifficultyColor(entry.difficulty)}>{entry.difficulty}</span>

            {(entry.verified === false || entry.verificationStatus === 'draft') && (
              <>
                <span aria-hidden="true">·</span>
                <span className="px-1.5 py-0.5 rounded text-xs bg-amber-100 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 inline-flex items-center gap-1 font-medium">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{t('card.unreviewed')}</span>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-slate-500 dark:text-slate-400 text-xs font-mono" dir="ltr">
              {entry.targetOS}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(entry.id);
              }}
              aria-label={isFavorite ? t('card.favoriteRemove') : t('card.favoriteAdd')}
              title={isFavorite ? t('card.favoriteRemove') : t('card.favoriteAdd')}
              className={`p-1 rounded transition-colors ${
                isFavorite
                  ? 'text-yellow-500 hover:text-yellow-400'
                  : 'text-slate-400 hover:text-yellow-500'
              }`}
            >
              <Star className={`w-4 h-4 ${isFavorite ? 'fill-yellow-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Title as interactive semantic button */}
        <button
          type="button"
          onClick={() => onSelect(entry)}
          className="w-full text-start group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors leading-snug line-clamp-2">
            <HighlightText text={entry.title} terms={highlightTerms} />
          </h3>
          {entry.titleEn && (
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5 line-clamp-1 text-start" dir="ltr">
              <HighlightText text={entry.titleEn} terms={highlightTerms} />
            </p>
          )}
        </button>

        {/* Description */}
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
          <HighlightText text={entry.description} terms={highlightTerms} />
        </p>

        {/* Primary Command Box (Always high-contrast terminal theme) */}
        {primaryCommand && (
          <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800/90 text-xs font-mono text-emerald-300 flex items-center justify-between gap-2 overflow-hidden">
            <div
              className="truncate flex-1 select-all text-start"
              dir="ltr"
              title={replacedPrimaryCommand}
            >
              <span className="text-slate-500 select-none">$ </span>
              <HighlightText text={replacedPrimaryCommand} terms={highlightTerms} />
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`${t('card.copyCmd')}: ${entry.title}`}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors shrink-0"
              title={t('card.copyCmd')}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5 truncate max-w-[70%]" dir="ltr">
          {entry.tags.slice(0, 3).map((tag, idx) => (
            <span key={idx} className="font-mono text-xs text-slate-500 dark:text-slate-400">
              #<HighlightText text={tag} terms={highlightTerms} />
            </span>
          ))}
          {entry.tags.length > 3 && (
            <span className="text-xs text-slate-500 dark:text-slate-400">+{entry.tags.length - 3}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(entry)}
          aria-label={`${t('card.details')}: ${entry.title}`}
          className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
        >
          <span>{t('card.details')}</span>
          <ChevronLeft className="w-3.5 h-3.5 transition-transform ltr:rotate-180 group-hover:-translate-x-0.5" />
        </button>
      </div>
    </div>
  );
};
