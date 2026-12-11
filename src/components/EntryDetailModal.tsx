import React, { useState } from 'react';
import { X, Copy, Check, Terminal, ShieldAlert, Cpu, ExternalLink, Trash2, Edit3, Save } from 'lucide-react';
import { CyberEntry } from '../types/cyber';
import { TargetVariables } from '../services/storage';

interface EntryDetailModalProps {
  entry: CyberEntry | null;
  onClose: () => void;
  targetVars: TargetVariables;
  onUpdateEntry: (updated: CyberEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export const EntryDetailModal: React.FC<EntryDetailModalProps> = ({
  entry,
  onClose,
  targetVars,
  onUpdateEntry,
  onDeleteEntry,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [localNotes, setLocalNotes] = useState(entry?.notes || '');

  if (!entry) return null;

  const replaceVars = (cmd: string): string => {
    return cmd
      .replace(/<TARGET_IP>/g, targetVars.targetIp)
      .replace(/<TARGET_DOMAIN>/g, targetVars.targetDomain)
      .replace(/<TARGET_PORT>/g, targetVars.targetPort)
      .replace(/<ATTACKER_IP>/g, targetVars.attackerIp)
      .replace(/<PORT>/g, targetVars.attackerPort)
      .replace(/<DC_IP>/g, targetVars.targetIp)
      .replace(/<DOMAIN>/g, targetVars.targetDomain);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(replaceVars(text));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveNotes = () => {
    onUpdateEntry({
      ...entry,
      notes: localNotes,
      updatedAt: new Date().toISOString(),
    });
    setIsEditingNotes(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-emerald-400">{entry.tool}</span>
              <span>·</span>
              <span>{entry.phase}</span>
              {entry.mitreId && (
                <>
                  <span>·</span>
                  <span className="font-mono text-cyan-400">{entry.mitreId}</span>
                </>
              )}
              <span>·</span>
              <span>المستوى: {entry.difficulty}</span>
              <span>·</span>
              <span>الهدف: {entry.targetOS}</span>
            </div>
            <h2 className="text-lg md:text-xl font-bold text-white leading-snug">{entry.title}</h2>
            {entry.titleEn && <p className="text-xs text-slate-400 font-mono">{entry.titleEn}</p>}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {entry.isCustom && (
              <button
                onClick={() => {
                  if (confirm('هل أنت متأكد من حذف هذا السجل؟')) {
                    onDeleteEntry(entry.id);
                    onClose();
                  }
                }}
                className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 transition-colors"
                title="حذف هذا السجل"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs md:text-sm">
          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-300">الشرح والمنهجية الهجومية:</h3>
            <p className="text-slate-300 leading-relaxed text-xs md:text-sm bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/80">
              {entry.description}
            </p>
          </div>

          {/* Prerequisites */}
          {entry.prerequisites && entry.prerequisites.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-slate-300">المتطلبات المسبقة:</h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-400 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60">
                {entry.prerequisites.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Commands List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>الأوامر التنفيذية ({entry.commands.length}):</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                تم تعويض المتغيرات تلقائياً بـ IP المعمل: <strong className="text-emerald-400 font-mono">{targetVars.targetIp}</strong>
              </span>
            </div>

            <div className="space-y-3">
              {entry.commands.map((cmd) => {
                const replacedCmd = replaceVars(cmd.command);
                const isCopied = copiedId === cmd.id;
                return (
                  <div
                    key={cmd.id}
                    className="bg-slate-950 rounded-lg border border-slate-800 overflow-hidden group hover:border-slate-700 transition-colors"
                  >
                    <div className="px-3.5 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
                      <span className="font-medium text-slate-200">{cmd.description}</span>
                      <button
                        onClick={() => handleCopy(cmd.command, cmd.id)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400 group-hover:text-slate-950" />
                            <span>تم النسخ!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-950" />
                            <span>نسخ الأمر</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="p-3 font-mono text-xs md:text-sm text-emerald-400 bg-slate-950 overflow-x-auto whitespace-pre-wrap select-all">
                      {replacedCmd}
                    </div>

                    {cmd.flagsExplanation && (
                      <div className="px-3.5 py-2 bg-slate-900/30 border-t border-slate-800/60 text-[11px] text-slate-400 flex items-start gap-1.5">
                        <span className="font-semibold text-slate-300 shrink-0">شرح السويتشات:</span>
                        <span>{cmd.flagsExplanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mitigation */}
          {entry.mitigation && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-cyan-400" />
                <span>إجراءات الدفاع والحماية (Blue Team Mitigation):</span>
              </h3>
              <p className="text-slate-300 text-xs md:text-sm bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/80 leading-relaxed">
                {entry.mitigation}
              </p>
            </div>
          )}

          {/* Student Notes */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-400" />
                <span>ملاحظاتك وتجاربك الشخصية في المعمل:</span>
              </h3>
              {!isEditingNotes ? (
                <button
                  type="button"
                  onClick={() => setIsEditingNotes(true)}
                  className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>تعديل الملاحظات</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-bold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>حفظ الملاحظة</span>
                </button>
              )}
            </div>

            {!isEditingNotes ? (
              <p className="text-slate-400 text-xs italic bg-slate-950/40 p-3 rounded-lg border border-slate-800/60 min-h-12">
                {entry.notes || 'لا توجد ملاحظات إضافية بعد. اضغط تعديل لتدوين نتائج تجربتك مع هذه الأداة.'}
              </p>
            ) : (
              <textarea
                rows={3}
                value={localNotes}
                onChange={(e) => setLocalNotes(e.target.value)}
                placeholder="اكتب هنا أي ملاحظات شخصية أو استنتاجات من حل أجهزة TryHackMe / HackTheBox..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
              />
            )}
          </div>

          {/* Tags */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">الوسوم:</span>
            {entry.tags.map((tag, idx) => (
              <span
                key={idx}
                className="text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <span>آخر تحديث: {new Date(entry.updatedAt).toLocaleDateString('ar-EG')}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
