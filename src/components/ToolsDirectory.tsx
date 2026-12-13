import React, { useState } from 'react';
import { CyberEntry } from '../types/cyber';
import { Cpu, ChevronRight, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { normalizeToolName } from '../utils/tools';

interface ToolsDirectoryProps {
  entries: CyberEntry[];
  onSelectToolFilter: (toolName: string) => void;
  onSelectEntry: (entry: CyberEntry) => void;
}

interface ToolSummary {
  name: string;
  categories: string[];
  phases: string[];
  description: string;
  totalCommands: number;
  entries: CyberEntry[];
}

export const ToolsDirectory: React.FC<ToolsDirectoryProps> = ({
  entries,
  onSelectToolFilter,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  // Group entries by canonical tool name (kept untranslated)
  const toolMap = new Map<string, CyberEntry[]>();
  entries.forEach((e) => {
    const canonical = normalizeToolName(e.tool);
    if (!toolMap.has(canonical)) {
      toolMap.set(canonical, []);
    }
    toolMap.get(canonical)!.push(e);
  });

  const tools: ToolSummary[] = Array.from(toolMap.entries()).map(([canonicalName, toolEntries]) => {
    const totalCmds = toolEntries.reduce((acc, curr) => acc + (curr.commands?.length || 0), 0);
    const first = toolEntries[0];

    const uniqueCategories = Array.from(
      new Set(toolEntries.map((e) => t(`categories.${e.category}`, { defaultValue: e.category })))
    );
    const uniquePhases = Array.from(new Set(toolEntries.map((e) => e.phase)));

    return {
      name: canonicalName,
      categories: uniqueCategories,
      phases: uniquePhases,
      description: first.description.slice(0, 110) + '...',
      totalCommands: totalCmds,
      entries: toolEntries,
    };
  });

  const filteredTools = tools.filter(
    (tItem) =>
      tItem.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tItem.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tItem.categories.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase())) ||
      tItem.phases.some((p) => p.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Banner & Search */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
              {t('tools.title')}
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {t('tools.totalTools')}{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">{tools.length}</strong>
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {t('tools.subtitle')}
        </p>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute end-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('tools.searchPlaceholder')}
            aria-label={t('nav.tools')}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg pe-10 ps-4 py-2 text-xs md:text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500 font-mono text-start"
          />
        </div>
      </div>

      {/* Grid of Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTools.map((tool) => (
          <div
            key={tool.name}
            className="p-5 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl space-y-3.5 flex flex-col justify-between group transition-colors shadow-sm"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-mono font-bold text-sm">
                    {tool.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3
                      className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors"
                      dir="ltr"
                    >
                      {tool.name}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span>{tool.categories.slice(0, 2).join(' / ')}</span>
                    </div>
                  </div>
                </div>

                <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 px-2 py-0.5 rounded">
                  {tool.totalCommands} {t('tools.cmdsUnit')}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                {tool.description}
              </p>

              <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span>{t('tools.phasesLabel')}</span>
                {tool.phases.map((p, idx) => (
                  <span key={idx} className="font-mono text-xs text-cyan-600 dark:text-cyan-300" dir="ltr">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onSelectToolFilter(tool.name)}
                aria-label={`${tool.name}`}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium"
              >
                <span>{t('tools.viewCommands', { tool: tool.name })}</span>
                <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>

              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {tool.entries.length} {t('tools.entriesUnit')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
