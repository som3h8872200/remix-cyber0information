import React, { useState } from 'react';
import { CyberEntry, MitrePhase } from '../types/cyber';
import { MITRE_PHASES } from '../data/initialData';
import { Compass, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface MitreMatrixViewProps {
  entries: CyberEntry[];
  onSelectEntry: (entry: CyberEntry) => void;
}

export const MitreMatrixView: React.FC<MitreMatrixViewProps> = ({ entries, onSelectEntry }) => {
  const { t, i18n } = useTranslation();
  const [selectedPhase, setSelectedPhase] = useState<MitrePhase | 'ALL'>('ALL');

  const getEntriesForPhase = (phase: MitrePhase) => {
    return entries.filter((e) => e.phase === phase);
  };

  const activePhases = selectedPhase === 'ALL' ? MITRE_PHASES : [selectedPhase];

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
              {t('matrix.title')}
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {t('matrix.standardsBadge')}
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {t('matrix.subtitle')}
        </p>

        {/* Phase Filter Bar */}
        <div className="pt-2 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedPhase('ALL')}
            aria-label={t('search.allPhases')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedPhase === 'ALL'
                ? 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-950/60'
            }`}
          >
            {t('search.allPhases')} ({entries.length})
          </button>
          {MITRE_PHASES.map((phase) => {
            const count = getEntriesForPhase(phase).length;
            const label = t(`phases.${phase}`, { defaultValue: phase });
            return (
              <button
                type="button"
                key={phase}
                onClick={() => setSelectedPhase(phase)}
                aria-label={`${label}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedPhase === phase
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-950/60'
                }`}
              >
                <span>{label}</span>
                <span className="ms-1 text-xs font-mono opacity-80 tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
        {activePhases.map((phase) => {
          const phaseEntries = getEntriesForPhase(phase);
          const phaseLabel = t(`phases.${phase}`, { defaultValue: phase });
          return (
            <div
              key={phase}
              className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col shadow-sm"
            >
              {/* Column Header */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{phaseLabel}</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5" dir="ltr">
                    {phase}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                  {phaseEntries.length}
                </span>
              </div>

              {/* Items in Column */}
              <div className="p-2.5 space-y-2 max-h-[600px] overflow-y-auto">
                {phaseEntries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 italic leading-relaxed">
                    {t('matrix.emptyPhase')}
                  </div>
                ) : (
                  phaseEntries.map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      onClick={() => onSelectEntry(entry)}
                      aria-label={entry.title}
                      className="w-full text-start p-3 bg-slate-50 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-950 border border-slate-200 dark:border-slate-800/80 hover:border-emerald-500/40 rounded-lg cursor-pointer transition-colors space-y-1.5 group focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono" dir="ltr">
                          {entry.tool}
                        </span>
                        {(entry.mitreIds?.[0] || entry.mitreId) && (
                          <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400" dir="ltr">
                            {entry.mitreIds?.join(', ') || entry.mitreId}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors line-clamp-2">
                        {i18n.language === 'en' && entry.titleEn ? entry.titleEn : entry.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {entry.description}
                      </p>
                      <div className="pt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <span dir="ltr">{entry.targetOS}</span>
                        <span>
                          {entry.commands.length} {t('matrix.cmdsUnit')}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
