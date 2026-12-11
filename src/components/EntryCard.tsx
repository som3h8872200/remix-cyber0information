import React, { useState } from 'react';
import { Copy, Check, Terminal, ExternalLink, ChevronLeft } from 'lucide-react';
import { CyberEntry } from '../types/cyber';
import { TargetVariables } from '../services/storage';

interface EntryCardProps {
  entry: CyberEntry;
  targetVars: TargetVariables;
  onSelect: (entry: CyberEntry) => void;
}

export const EntryCard: React.FC<EntryCardProps> = ({ entry, targetVars, onSelect }) => {
  const [copied, setCopied] = useState(false);

  const primaryCommand = entry.commands?.[0]?.command || '';

  const replacedPrimaryCommand = primaryCommand
    .replace(/<TARGET_IP>/g, targetVars.targetIp)
    .replace(/<TARGET_DOMAIN>/g, targetVars.targetDomain)
    .replace(/<TARGET_PORT>/g, targetVars.targetPort)
    .replace(/<ATTACKER_IP>/g, targetVars.attackerIp)
    .replace(/<PORT>/g, targetVars.attackerPort)
    .replace(/<DC_IP>/g, targetVars.targetIp)
    .replace(/<DOMAIN>/g, targetVars.targetDomain);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(replacedPrimaryCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Beginner':
        return 'text-emerald-400';
      case 'Intermediate':
        return 'text-cyan-400';
      case 'Advanced':
        return 'text-amber-400';
      case 'Expert':
        return 'text-red-400';
      default:
        return 'text-slate-400';
    }
  };

  return (
    <div
      onClick={() => onSelect(entry)}
      className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-xl p-5 cursor-pointer transition-all duration-150 flex flex-col justify-between group shadow-sm hover:shadow-md"
    >
      <div className="space-y-3">
        {/* Unboxed Metadata Line with typographic separators */}
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-emerald-400 font-mono">{entry.tool}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.phase}</span>
            <span aria-hidden="true">·</span>
            <span className={getDifficultyColor(entry.difficulty)}>{entry.difficulty}</span>
          </div>

          <div className="text-slate-400 text-[11px] font-mono">
            {entry.targetOS}
          </div>
        </div>

        {/* Title */}
        <div>
          <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug line-clamp-2">
            {entry.title}
          </h3>
          {entry.titleEn && (
            <p className="text-xs text-slate-400 font-mono mt-0.5 line-clamp-1">{entry.titleEn}</p>
          )}
        </div>

        {/* Description */}
        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
          {entry.description}
        </p>

        {/* Primary Command Box */}
        {primaryCommand && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 text-xs font-mono text-emerald-300 flex items-center justify-between gap-2 overflow-hidden"
          >
            <div className="truncate flex-1 select-all" title={replacedPrimaryCommand}>
              <span className="text-slate-400 select-none">$ </span>
              <span>{replacedPrimaryCommand}</span>
            </div>
            <button
              onClick={handleCopy}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors shrink-0"
              title="نسخ الأمر"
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

      {/* Card Footer: Tags & Detail Trigger */}
      <div className="pt-3 mt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-1.5 truncate max-w-[70%]">
          {entry.tags.slice(0, 3).map((tag, idx) => (
            <span key={idx} className="font-mono text-[11px] text-slate-400">
              #{tag}
            </span>
          ))}
          {entry.tags.length > 3 && (
            <span className="text-[11px] text-slate-400">+{entry.tags.length - 3}</span>
          )}
        </div>

        <div className="flex items-center gap-1 text-emerald-400 text-xs font-medium group-hover:translate-x-[-2px] transition-transform">
          <span>التفاصيل</span>
          <ChevronLeft className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
