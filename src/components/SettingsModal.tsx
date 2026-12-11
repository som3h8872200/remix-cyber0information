import React, { useState } from 'react';
import { X, Key, Download, Upload, RefreshCw, CheckCircle2, AlertCircle, Database, Server, ExternalLink } from 'lucide-react';
import { OpenRouterConfig } from '../types/cyber';
import { POPULAR_OPENROUTER_MODELS, testOpenRouterConnection } from '../services/openrouter';
import { TargetVariables } from '../services/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: OpenRouterConfig;
  onSaveConfig: (config: OpenRouterConfig) => void;
  targetVars: TargetVariables;
  onSaveTargetVars: (vars: TargetVariables) => void;
  onExportJson: () => void;
  onExportMarkdown: () => void;
  onImportJson: (jsonStr: string) => void;
  onResetDefaults: () => void;
  totalEntriesCount: number;
  customEntriesCount: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  targetVars,
  onSaveTargetVars,
  onExportJson,
  onExportMarkdown,
  onImportJson,
  onResetDefaults,
  totalEntriesCount,
  customEntriesCount,
}) => {
  const [apiKey, setApiKey] = useState(config.apiKey || '');
  const [model, setModel] = useState(config.model || 'deepseek/deepseek-chat');
  const [testingStatus, setTestingStatus] = useState<{ loading: boolean; success?: boolean; message?: string } | null>(null);
  
  // Local variables state
  const [vars, setVars] = useState<TargetVariables>(targetVars);

  if (!isOpen) return null;

  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      setTestingStatus({ loading: false, success: false, message: 'يرجى كتابة المفتاح أولاً لاختباره.' });
      return;
    }
    setTestingStatus({ loading: true });
    const res = await testOpenRouterConnection(apiKey, model);
    setTestingStatus({ loading: false, success: res.success, message: res.message });
  };

  const handleSaveAll = () => {
    onSaveConfig({ apiKey: apiKey.trim(), model });
    onSaveTargetVars(vars);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        onImportJson(content);
        alert('تم استيراد قاعدة البيانات بنجاح!');
        onClose();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'فشل قراءة الملف.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Key className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">إعدادات المنصة وربط OpenRouter API</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs md:text-sm">
          {/* Section 1: OpenRouter API */}
          <div className="space-y-3 p-4 bg-slate-950/70 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>إعدادات OpenRouter AI</span>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-normal"
                >
                  <span>الحصول على مفتاح API مجاني أو شحن رصيد</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              يقوم نموذج الذكاء الاصطناعي بتحليل الأوامر اليومية وتصنيفها واستخراج السويتشات ومطابقتها مع مصفوفة MITRE ATT&CK. يتم تخزين المفتاح محلياً وبأمان داخل متصفحك.
            </p>

            <div>
              <label className="block text-slate-300 font-medium mb-1 text-xs">
                مفتاح API الخاص بك (OpenRouter Key):
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-or-v1-..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1 text-xs">
                النموذج المفضل للمعالجة (Model):
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
              >
                {POPULAR_OPENROUTER_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleTestKey}
                disabled={testingStatus?.loading}
                className="px-3.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
              >
                {testingStatus?.loading ? 'جاري فحص الاتصال...' : 'فحص صحة المفتاح والاتصال'}
              </button>

              {testingStatus && !testingStatus.loading && (
                <div
                  className={`text-xs flex items-center gap-1.5 ${
                    testingStatus.success ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {testingStatus.success ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  <span>{testingStatus.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Lab Variables (IP / Ports) */}
          <div className="space-y-3 p-4 bg-slate-950/70 rounded-lg border border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              <span>متغيرات معمل الاختراق الخاص بك (Lab Targets)</span>
            </h3>
            <p className="text-xs text-slate-400">
              حدد عنوان الـ IP والمنفذ للهدف ولجهازك، وسيتم استبدال علامات <code className="text-emerald-400">&lt;TARGET_IP&gt;</code> و <code className="text-emerald-400">&lt;ATTACKER_IP&gt;</code> تلقائياً في جميع أوامر المنصة لتسهيل النسخ المباشر للتيرمنال!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">IP الهدف (Target IP):</label>
                <input
                  type="text"
                  value={vars.targetIp}
                  onChange={(e) => setVars({ ...vars, targetIp: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-emerald-300 text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">نطاق الهدف (Target Domain):</label>
                <input
                  type="text"
                  value={vars.targetDomain}
                  onChange={(e) => setVars({ ...vars, targetDomain: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-emerald-300 text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">IP جهاز المهاجم (Kali / LHOST):</label>
                <input
                  type="text"
                  value={vars.attackerIp}
                  onChange={(e) => setVars({ ...vars, attackerIp: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-amber-300 text-xs"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">منفذ الاستماع (LPORT):</label>
                <input
                  type="text"
                  value={vars.attackerPort}
                  onChange={(e) => setVars({ ...vars, attackerPort: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 font-mono text-amber-300 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Backup & Database */}
          <div className="space-y-3 p-4 bg-slate-950/70 rounded-lg border border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-400" />
              <span>إدارة وتصدير قاعدة البيانات والنسخ الاحتياطي</span>
            </h3>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>إجمالي السجلات: <strong className="text-slate-200">{totalEntriesCount}</strong></span>
              <span>·</span>
              <span>ملاحظاتك المضافة: <strong className="text-emerald-400">{customEntriesCount}</strong></span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={onExportJson}
                className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-200 text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>تصدير نسخة احتياطية (JSON)</span>
              </button>

              <button
                type="button"
                onClick={onExportMarkdown}
                className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-200 text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                <span>تصدير ككتاب ملاحظات (Markdown)</span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-slate-800/80">
              <label className="cursor-pointer text-xs text-slate-400 hover:text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-purple-400" />
                <span>استيراد ملف بيانات JSON</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (confirm('هل أنت متأكد من رغبتك في إعادة ضبط قاعدة البيانات إلى البيانات الافتراضية؟')) {
                    onResetDefaults();
                    onClose();
                  }
                }}
                className="text-xs text-slate-500 hover:text-red-400 flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>استعادة البيانات الافتراضية</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="px-5 py-2 text-xs md:text-sm font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg transition-colors shadow-md"
          >
            حفظ التغييرات
          </button>
        </div>
      </div>
    </div>
  );
};
