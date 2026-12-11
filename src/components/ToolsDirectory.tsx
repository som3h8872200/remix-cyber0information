import React, { useState } from 'react';
import { CyberEntry } from '../types/cyber';
import { Cpu, Terminal, ExternalLink, ChevronLeft, Search } from 'lucide-react';

interface ToolsDirectoryProps {
  entries: CyberEntry[];
  onSelectToolFilter: (toolName: string) => void;
  onSelectEntry: (entry: CyberEntry) => void;
}

interface ToolSummary {
  name: string;
  category: string;
  categoryAr: string;
  description: string;
  officialSite?: string;
  totalCommands: number;
  entries: CyberEntry[];
}

export const ToolsDirectory: React.FC<ToolsDirectoryProps> = ({
  entries,
  onSelectToolFilter,
  onSelectEntry,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Group entries by tool
  const toolMap = new Map<string, CyberEntry[]>();
  entries.forEach((e) => {
    const key = e.tool;
    if (!toolMap.has(key)) {
      toolMap.set(key, []);
    }
    toolMap.get(key)!.push(e);
  });

  const tools: ToolSummary[] = Array.from(toolMap.entries()).map(([name, toolEntries]) => {
    const totalCmds = toolEntries.reduce((acc, curr) => acc + (curr.commands?.length || 0), 0);
    const first = toolEntries[0];
    return {
      name,
      category: first.category,
      categoryAr: first.phase,
      description: first.description.slice(0, 110) + '...',
      totalCommands: totalCmds,
      entries: toolEntries,
    };
  });

  const filteredTools = tools.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Banner & Search */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-purple-400" />
            <h2 className="text-base md:text-lg font-bold text-white">
              فهرس الأدوات الهجومية ودلائل الاستخدام (Offensive Tools Directory)
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            إجمالي الأدوات الموثقة: <strong className="text-emerald-400">{tools.length}</strong> أداة
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          دليل شامل يجمع كافة الأدوات المشهورة في اختبار الاختراق الأخلاقي، مع أوامرها الميدانية المشروحة لتسهيل استرجاعها أثناء اختبارات الاختراق اليومية.
        </p>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن اسم أداة معينة (Nmap, SQLmap, Mimikatz, LinPEAS, Hashcat...)..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-10 pl-4 py-2 text-xs md:text-sm text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
          />
        </div>
      </div>

      {/* Grid of Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTools.map((tool) => (
          <div
            key={tool.name}
            className="p-5 bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-xl space-y-3.5 flex flex-col justify-between group transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-mono font-bold text-sm">
                    {tool.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                      {tool.name}
                    </h3>
                    <div className="text-[11px] text-slate-400">
                      <span>{tool.categoryAr}</span>
                    </div>
                  </div>
                </div>

                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded">
                  {tool.totalCommands} أوامر
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                {tool.description}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
              <button
                onClick={() => onSelectToolFilter(tool.name)}
                className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-medium"
              >
                <span>استعراض كافة أوامر {tool.name}</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <span className="text-[11px] text-slate-400 font-mono">
                {tool.entries.length} شرح
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
