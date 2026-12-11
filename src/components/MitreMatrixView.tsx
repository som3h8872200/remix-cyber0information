import React, { useState } from 'react';
import { CyberEntry, MitrePhase } from '../types/cyber';
import { MITRE_PHASES } from '../data/initialData';
import { Compass, Shield, Terminal, ChevronLeft } from 'lucide-react';

interface MitreMatrixViewProps {
  entries: CyberEntry[];
  onSelectEntry: (entry: CyberEntry) => void;
}

const PHASE_ARABIC_NAMES: Record<MitrePhase, string> = {
  Reconnaissance: 'الاستطلاع',
  'Initial Access': 'الوصول الأولي',
  Execution: 'التنفيذ',
  Persistence: 'تثبيت التواجد',
  'Privilege Escalation': 'تصعيد الصلاحيات',
  'Defense Evasion': 'تخطي الدفاعات',
  'Credential Access': 'سرقة التوثيق والهاشات',
  Discovery: 'الاستكشاف الداخلي',
  'Lateral Movement': 'التحرك الجانبي',
  Collection: 'جمع البيانات',
  Exfiltration: 'تهريب البيانات',
};

export const MitreMatrixView: React.FC<MitreMatrixViewProps> = ({ entries, onSelectEntry }) => {
  const [selectedPhase, setSelectedPhase] = useState<MitrePhase | 'ALL'>('ALL');

  const getEntriesForPhase = (phase: MitrePhase) => {
    return entries.filter((e) => e.phase === phase);
  };

  const activePhases = selectedPhase === 'ALL' ? MITRE_PHASES : [selectedPhase];

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base md:text-lg font-bold text-white">
              مصفوفة التكتيكات الهجومية (MITRE ATT&CK Navigator)
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            المعايير المعتمدة في اختبارات الاختراق الدولية (OSCP, CEH, CRTO)
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          تنظيم المهارات والأدوات وفقاً لمراحل الهجوم السيبراني المتسلسلة من جمع المعلومات وحتى التحرك الجانبي داخل الشبكات.
        </p>

        {/* Phase Filter Bar */}
        <div className="pt-2 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedPhase('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedPhase === 'ALL'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white bg-slate-950/60'
            }`}
          >
            عرض كافة المراحل ({entries.length})
          </button>
          {MITRE_PHASES.map((phase) => {
            const count = getEntriesForPhase(phase as MitrePhase).length;
            return (
              <button
                key={phase}
                onClick={() => setSelectedPhase(phase as MitrePhase)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedPhase === phase
                    ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white bg-slate-950/60'
                }`}
              >
                <span>{PHASE_ARABIC_NAMES[phase as MitrePhase] || phase}</span>
                <span className="mr-1 text-[11px] font-mono opacity-80 tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
        {activePhases.map((phase) => {
          const phaseEntries = getEntriesForPhase(phase as MitrePhase);
          return (
            <div
              key={phase}
              className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
            >
              {/* Column Header */}
              <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{PHASE_ARABIC_NAMES[phase as MitrePhase] || phase}</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">{phase}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                  {phaseEntries.length}
                </span>
              </div>

              {/* Items in Column */}
              <div className="p-2.5 space-y-2 max-h-[600px] overflow-y-auto">
                {phaseEntries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 italic">
                    لا توجد تقنيات مسجلة لهذه المرحلة بعد. استخدم زر &quot;إضافة بالذكاء الاصطناعي&quot; لتدوين تجاربك الجديدة.
                  </div>
                ) : (
                  phaseEntries.map((entry) => (
                    <div
                      key={entry.id}
                      onClick={() => onSelectEntry(entry)}
                      className="p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 hover:border-emerald-500/40 rounded-lg cursor-pointer transition-colors space-y-1.5 group"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-semibold text-emerald-400 font-mono">{entry.tool}</span>
                        {entry.mitreId && (
                          <span className="font-mono text-[10px] text-cyan-400">{entry.mitreId}</span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors line-clamp-2">
                        {entry.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {entry.description}
                      </p>
                      <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                        <span>{entry.targetOS}</span>
                        <span>{entry.commands.length} أمر</span>
                      </div>
                    </div>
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
