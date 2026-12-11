import React from 'react';
import { Sparkles, Settings, Terminal, ShieldAlert, Cpu, Compass } from 'lucide-react';

interface HeaderProps {
  activeTab: 'entries' | 'matrix' | 'shells' | 'tools';
  setActiveTab: (tab: 'entries' | 'matrix' | 'shells' | 'tools') => void;
  onOpenAiIngest: () => void;
  onOpenSettings: () => void;
  entriesCount: number;
  hasApiKey: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenAiIngest,
  onOpenSettings,
  entriesCount,
  hasApiKey,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
        {/* Zone 1: Brand title, one line wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Terminal className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap font-mono flex items-center gap-1.5">
              <span>Cyber0</span>
              <span className="text-emerald-400">information</span>
            </span>
          </div>
        </div>

        {/* Zone 2: 4 nav links, single-line labels */}
        <nav className="hidden md:flex items-center gap-2 text-sm font-medium">
          <button
            onClick={() => setActiveTab('entries')}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'entries'
                ? 'bg-slate-800 text-emerald-400 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            <span>قاعدة التقنيات والأدوات</span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">({entriesCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'matrix'
                ? 'bg-slate-800 text-emerald-400 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span>مصفوفة الهجوم MITRE</span>
          </button>

          <button
            onClick={() => setActiveTab('shells')}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'shells'
                ? 'bg-slate-800 text-emerald-400 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Terminal className="w-4 h-4 text-amber-400" />
            <span>مولد الـ Reverse Shells</span>
          </button>

          <button
            onClick={() => setActiveTab('tools')}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'tools'
                ? 'bg-slate-800 text-emerald-400 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Cpu className="w-4 h-4 text-purple-400" />
            <span>فهرس الأدوات الهجومية</span>
          </button>
        </nav>

        {/* Zone 3: 1 primary action (+ settings) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onOpenSettings}
            title="إعدادات OpenRouter API والنسخ الاحتياطي"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg border border-slate-800 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenAiIngest}
            className="px-3.5 py-2 text-xs md:text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span>تحليل وتوثيق بالذكاء الاصطناعي</span>
            {!hasApiKey && (
              <span className="hidden lg:inline text-[10px] bg-slate-900/10 px-1 rounded text-slate-900 font-mono">
                OpenRouter
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
