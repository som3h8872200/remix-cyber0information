import React, { useState } from 'react';
import { X, Sparkles, AlertCircle, CheckCircle2, Terminal, Plus, Trash2, Key, Info } from 'lucide-react';
import { AiParsedResult, CyberEntry, OpenRouterConfig } from '../types/cyber';
import { parseWithOpenRouter, parseLocallyWithHeuristics, POPULAR_OPENROUTER_MODELS } from '../services/openrouter';
import { CATEGORY_LABELS } from '../data/initialData';

interface AiIngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveEntry: (entry: CyberEntry) => void;
  config: OpenRouterConfig;
  onUpdateConfig: (config: OpenRouterConfig) => void;
}

const SAMPLE_NOTES = [
  {
    label: 'ملاحظة Nmap مع سكربتات',
    text: `اليوم جربت فحص خادم ويب جديد عبر Nmap
nmap -p 80,443,8080 -sV -sC --script http-enum,http-vuln* -T4 10.10.11.50 -oN web_recon.txt
استخرج لي مسارات حساسة وثغرة CVE-2021-41773 في أباتشي.
يجب الانتباه لمسار cgi-bin واستغلاله لتنفيذ أوامر RCE.`
  },
  {
    label: 'هجوم هيدرا SSH Brute Force',
    text: `أمر تخمين كلمات مرور SSH باستخدام Hydra
hydra -l root -P /usr/share/wordlists/rockyou.txt ssh://10.10.11.120 -t 4 -vV
المتطلبات: منفذ SSH مفتوح (22)
ملاحظة: تجنب زيادة عدد الـ threads (-t) عن 4 لتجنب حظر الـ IP عبر fail2ban
طريقة التصدي: تفعيل المفاتيح العامة وتعطيل PasswordAuthentication في sshd_config`
  },
  {
    label: 'تصعيد صلاحيات عبر Sudoers',
    text: `فحص صلاحيات sudo في لينكس
sudo -l
وجدت أمر NOPASSWD لـ /usr/bin/find
طريقة الاستغلال عبر GTFOBins:
sudo find . -exec /bin/sh \\; -quit
حصلت على صلاحيات root فوراً لأن find يعمل كـ root ويفتح قذيفة.`
  }
];

export const AiIngestModal: React.FC<AiIngestModalProps> = ({
  isOpen,
  onClose,
  onSaveEntry,
  config,
  onUpdateConfig,
}) => {
  const [rawText, setRawText] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState(config.apiKey || '');
  const [selectedModel, setSelectedModel] = useState(config.model || 'deepseek/deepseek-chat');
  const [showKeyField, setShowKeyField] = useState(!config.apiKey);
  const [useLocalFallback, setUseLocalFallback] = useState(!config.apiKey);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<AiParsedResult | null>(null);

  if (!isOpen) return null;

  const handleAnalyze = async () => {
    if (!rawText.trim()) {
      setErrorMessage('يرجى إدخال ملاحظات أو أوامر أو نص أمني للتحليل.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (useLocalFallback || !apiKeyInput.trim()) {
        // Run heuristic parser
        const result = parseLocallyWithHeuristics(rawText);
        setParsedResult(result);
      } else {
        // Run OpenRouter API
        const activeConfig: OpenRouterConfig = {
          apiKey: apiKeyInput.trim(),
          model: selectedModel,
        };
        onUpdateConfig(activeConfig);
        const result = await parseWithOpenRouter(rawText, activeConfig);
        setParsedResult(result);
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء معالجة البيانات';
      setErrorMessage(msg);
      // Offer local fallback if remote failed
      if (!useLocalFallback) {
        const fallback = parseLocallyWithHeuristics(rawText);
        setParsedResult(fallback);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToDatabase = () => {
    if (!parsedResult) return;

    const newEntry: CyberEntry = {
      id: `entry-${Date.now()}`,
      title: parsedResult.title,
      titleEn: parsedResult.titleEn,
      category: parsedResult.category,
      phase: parsedResult.phase,
      tool: parsedResult.tool,
      difficulty: parsedResult.difficulty,
      targetOS: parsedResult.targetOS,
      description: parsedResult.description,
      commands: parsedResult.commands.map((c, i) => ({
        id: `cmd-${Date.now()}-${i}`,
        command: c.command,
        description: c.description,
        flagsExplanation: c.flagsExplanation,
      })),
      prerequisites: parsedResult.prerequisites,
      tags: parsedResult.tags,
      cveOrRef: parsedResult.cveOrRef,
      mitreId: parsedResult.mitreId,
      mitigation: parsedResult.mitigation,
      notes: parsedResult.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isCustom: true,
    };

    onSaveEntry(newEntry);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">إدخال وتحليل البيانات اليومية بالذكاء الاصطناعي</h2>
              <p className="text-xs text-slate-400">
                الصق ملاحظاتك الخام أو أوامر اليوم، وسيقوم محرك OpenRouter بتصنيفها وهيكلتها ووضعها في مكانها المناسب
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* API Key & Engine Config Accordion */}
          <div className="p-3.5 bg-slate-950/60 rounded-lg border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Key className="w-4 h-4 text-emerald-400" />
                <span className="font-medium">محرك الذكاء الاصطناعي:</span>
                <span className="font-mono text-emerald-400">
                  {useLocalFallback ? 'المصنف الذكي المدمج (Offline)' : selectedModel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyField(!showKeyField)}
                className="text-xs text-emerald-400 hover:underline"
              >
                {showKeyField ? 'إخفاء الإعدادات' : 'تعديل مفتاح OpenRouter / النموذج'}
              </button>
            </div>

            {showKeyField && (
              <div className="pt-2 border-t border-slate-800/60 space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1">
                      مفتاح OpenRouter API Key:
                    </label>
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => {
                        setApiKeyInput(e.target.value);
                        if (e.target.value.trim()) setUseLocalFallback(false);
                      }}
                      placeholder="sk-or-v1-..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-1.5 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">
                      النموذج (OpenRouter Model):
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-1.5 text-slate-200 focus:outline-none focus:border-emerald-500"
                    >
                      {POPULAR_OPENROUTER_MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="localFallbackCheck"
                    checked={useLocalFallback}
                    onChange={(e) => setUseLocalFallback(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-500"
                  />
                  <label htmlFor="localFallbackCheck" className="text-slate-400 cursor-pointer">
                    استخدام المصنف الذكي المدمج بدون مفتاح OpenRouter (سريع ولا يتطلب إنترنت أو رصيد)
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Quick Samples */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>ملاحظاتك وأوامر اليوم:</span>
              </label>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">أمثلة سريعة للتجربة:</span>
                {SAMPLE_NOTES.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRawText(sample.text)}
                    className="text-emerald-400 hover:text-emerald-300 underline text-xs"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="اكتب أو الصق هنا أي أوامر قمت بتجربتها، أو مخرجات من التيرمنال، أو مقالات وشروحات، وسيقوم الذكاء الاصطناعي باستخراج: اسم الأداة، والتصنيف الأمني، والأوامر، وشرح السويتشات، ومرحلة الهجوم، وطرق الحماية..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-slate-200 font-mono text-xs md:text-sm focus:outline-none focus:border-emerald-500 transition-colors leading-relaxed"
            />
          </div>

          {/* Action Button */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleAnalyze}
              disabled={isLoading || !rawText.trim()}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 transition-all flex items-center gap-2 shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isLoading ? 'جاري التحليل والتصنيف بواسطة الذكاء الاصطناعي...' : 'تحليل وتصنيف وهيكلة البيانات الآن'}</span>
            </button>
            <span className="text-xs text-slate-400">
              {useLocalFallback ? 'الوضع: تصنيف خبير محلي' : `الوضع: OpenRouter API (${selectedModel})`}
            </span>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-red-950/40 border border-red-800/80 rounded-lg text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* AI Result Card Preview & Edit */}
          {parsedResult && (
            <div className="border border-emerald-500/40 bg-slate-950/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-bold text-white">معاينة التوثيق المهيكل جاهزاً للحفظ</h3>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>الأداة: <strong className="text-emerald-400">{parsedResult.tool}</strong></span>
                  <span>·</span>
                  <span>التصنيف: <strong className="text-cyan-400">{CATEGORY_LABELS[parsedResult.category]?.ar || parsedResult.category}</strong></span>
                  <span>·</span>
                  <span>المرحلة: <strong className="text-purple-400">{parsedResult.phase}</strong></span>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">العنوان بالعربية:</label>
                  <input
                    type="text"
                    value={parsedResult.title}
                    onChange={(e) => setParsedResult({ ...parsedResult, title: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">العنوان بالإنجليزية (English Title):</label>
                  <input
                    type="text"
                    value={parsedResult.titleEn || ''}
                    onChange={(e) => setParsedResult({ ...parsedResult, titleEn: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 text-xs">الشرح والمنهجية:</label>
                <textarea
                  rows={2}
                  value={parsedResult.description}
                  onChange={(e) => setParsedResult({ ...parsedResult, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 text-xs"
                />
              </div>

              {/* Commands List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">
                    الأوامر المستخرجة ({parsedResult.commands.length}):
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setParsedResult({
                        ...parsedResult,
                        commands: [
                          ...parsedResult.commands,
                          { command: '', description: 'أمر جديد', flagsExplanation: '' },
                        ],
                      })
                    }
                    className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة أمر</span>
                  </button>
                </div>

                {parsedResult.commands.map((cmd, idx) => (
                  <div key={idx} className="p-3 bg-slate-900/90 rounded border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={cmd.command}
                        onChange={(e) => {
                          const updated = [...parsedResult.commands];
                          updated[idx].command = e.target.value;
                          setParsedResult({ ...parsedResult, commands: updated });
                        }}
                        className="flex-1 bg-slate-950 font-mono text-emerald-300 border border-slate-700 rounded px-2.5 py-1 text-xs"
                        placeholder="الأمر هنا..."
                      />
                      {parsedResult.commands.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = parsedResult.commands.filter((_, i) => i !== idx);
                            setParsedResult({ ...parsedResult, commands: updated });
                          }}
                          className="text-red-400 hover:text-red-300 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={cmd.description}
                        onChange={(e) => {
                          const updated = [...parsedResult.commands];
                          updated[idx].description = e.target.value;
                          setParsedResult({ ...parsedResult, commands: updated });
                        }}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-300 text-xs"
                        placeholder="وصف الأمر..."
                      />
                      <input
                        type="text"
                        value={cmd.flagsExplanation || ''}
                        onChange={(e) => {
                          const updated = [...parsedResult.commands];
                          updated[idx].flagsExplanation = e.target.value;
                          setParsedResult({ ...parsedResult, commands: updated });
                        }}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-400 text-xs"
                        placeholder="شرح الخيارات (Flags)..."
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Tags and Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">طريقة الحماية والتصدي (Mitigation):</label>
                  <input
                    type="text"
                    value={parsedResult.mitigation || ''}
                    onChange={(e) => setParsedResult({ ...parsedResult, mitigation: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 text-xs"
                    placeholder="إجراءات الحماية لكشف أو منع الهجوم..."
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">الوسوم (مفصولة بفاصلة):</label>
                  <input
                    type="text"
                    value={parsedResult.tags.join(', ')}
                    onChange={(e) =>
                      setParsedResult({
                        ...parsedResult,
                        tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Final Confirm Button */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Info className="w-3.5 h-3.5 text-emerald-400" />
                  <span>سيتم حفظ هذا السجل في قاعدة بيانات منصتك وإتاحته فوراً في البحث والتصنيفات.</span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveToDatabase}
                  className="px-5 py-2 rounded-lg text-xs md:text-sm font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 transition-colors flex items-center gap-2 shadow-lg"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>اعتماد وحفظ في قاعدة البيانات</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
