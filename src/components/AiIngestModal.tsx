import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Terminal,
  Plus,
  Trash2,
  Key,
  Info,
  ShieldAlert,
  Eye,
  EyeOff,
  Check,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AiParsedResult, CyberEntry, OpenRouterConfig } from '../types/cyber';
import {
  parseWithOpenRouter,
  parseLocallyWithHeuristics,
  POPULAR_OPENROUTER_MODELS,
} from '../services/openrouter';
import { detectSensitiveItems, applyRedaction, RedactionItem } from '../utils/redact';

interface AiIngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveEntry: (entry: CyberEntry) => void;
  config: OpenRouterConfig;
  onUpdateConfig: (config: OpenRouterConfig) => void;
}

const SAMPLE_NOTES = [
  {
    label: 'Nmap + NSE Scripts',
    text: `اليوم جربت فحص خادم ويب جديد عبر Nmap
nmap -p 80,443,8080 -sV -sC --script http-enum,http-vuln* -T4 10.10.11.50 -oN web_recon.txt
استخرج لي مسارات حساسة وثغرة CVE-2021-41773 في أباتشي.
يجب الانتباه لمسار cgi-bin واستغلاله لتنفيذ أوامر RCE.`,
  },
  {
    label: 'Hydra SSH Brute Force',
    text: `أمر تخمين كلمات مرور SSH باستخدام Hydra
hydra -l root -P /usr/share/wordlists/rockyou.txt ssh://10.10.11.120 -t 4 -vV
المتطلبات: منفذ SSH مفتوح (22)
ملاحظة: تجنب زيادة عدد الـ threads (-t) عن 4 لتجنب حظر الـ IP عبر fail2ban
طريقة التصدي: تفعيل المفاتيح العامة وتعطيل PasswordAuthentication في sshd_config`,
  },
  {
    label: 'Sudoers PrivEsc',
    text: `فحص صلاحيات sudo في لينكس
sudo -l
وجدت أمر NOPASSWD لـ /usr/bin/find
طريقة الاستغلال عبر GTFOBins:
sudo find . -exec /bin/sh \\; -quit
حصلت على صلاحيات root فوراً لأن find يعمل كـ root ويفتح قذيفة.`,
  },
];

export const AiIngestModal: React.FC<AiIngestModalProps> = ({
  isOpen,
  onClose,
  onSaveEntry,
  config,
  onUpdateConfig,
}) => {
  const { t, i18n } = useTranslation();
  const dir = i18n.dir();

  const [rawText, setRawText] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState(config.apiKey || '');
  const [selectedModel, setSelectedModel] = useState(config.model || 'deepseek/deepseek-chat');
  const [showKeyField, setShowKeyField] = useState(!config.apiKey);
  const [useLocalFallback, setUseLocalFallback] = useState(!config.apiKey);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<AiParsedResult | null>(null);

  const [redactionItems, setRedactionItems] = useState<RedactionItem[]>([]);
  const [showRedactionWarning, setShowRedactionWarning] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setApiKeyInput(config.apiKey || '');
      setSelectedModel(config.model || 'deepseek/deepseek-chat');
      setUseLocalFallback(!config.apiKey);
      setErrorMessage(null);
      setShowRedactionWarning(false);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleStartAnalysis = () => {
    if (!rawText.trim()) {
      setErrorMessage(t('aiIngest.notesRequiredError'));
      return;
    }

    setErrorMessage(null);

    if (!useLocalFallback && apiKeyInput.trim()) {
      const detected = detectSensitiveItems(rawText);
      if (detected.length > 0 && !showRedactionWarning) {
        setRedactionItems(detected);
        setShowRedactionWarning(true);
        return;
      }
    }

    executeAnalysis();
  };

  const executeAnalysis = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setShowRedactionWarning(false);

    try {
      if (useLocalFallback || !apiKeyInput.trim()) {
        const result = parseLocallyWithHeuristics(rawText);
        setParsedResult(result);
      } else {
        const activeConfig: OpenRouterConfig = {
          apiKey: apiKeyInput.trim(),
          model: selectedModel,
          sessionOnly: config.sessionOnly,
        };
        onUpdateConfig(activeConfig);

        const payloadText =
          redactionItems.length > 0 ? applyRedaction(rawText, redactionItems) : rawText;

        const result = await parseWithOpenRouter(payloadText, activeConfig);
        setParsedResult(result);
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : t('aiIngest.processingError');
      setErrorMessage(msg);
      if (!useLocalFallback) {
        const fallback = parseLocallyWithHeuristics(rawText);
        setParsedResult(fallback);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleRedaction = (id: string) => {
    setRedactionItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRedacted: !item.isRedacted } : item))
    );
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
      mitreIds: parsedResult.mitreIds,
      mitigation: parsedResult.mitigation,
      detection: parsedResult.detection,
      sources: parsedResult.sources,
      lastVerified: parsedResult.lastVerified || new Date().toISOString().slice(0, 10),
      verificationStatus: parsedResult.verificationStatus || 'draft',
      notes: parsedResult.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isCustom: true,
      verified: parsedResult.verified !== undefined ? parsedResult.verified : true,
    };

    onSaveEntry(newEntry);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-ingest-title"
      dir={dir}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="ai-ingest-title" className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                {t('nav.aiIngest')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('aiIngest.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs md:text-sm">
          {/* API Key & Engine Config */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-lg border border-slate-200 dark:border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <Key className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-medium">{t('aiIngest.engineLabel')}</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400" dir="ltr">
                  {useLocalFallback ? t('aiIngest.offlineEngine') : selectedModel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyField(!showKeyField)}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                {showKeyField ? t('aiIngest.hideSettings') : t('aiIngest.editKeyModel')}
              </button>
            </div>

            {showKeyField && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60 space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1">
                      OpenRouter API Key:
                    </label>
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => {
                        setApiKeyInput(e.target.value);
                        if (e.target.value.trim()) setUseLocalFallback(false);
                      }}
                      placeholder="sk-or-v1-..."
                      dir="ltr"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-3 py-1.5 text-slate-900 dark:text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1">
                      OpenRouter Model:
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      dir="ltr"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-3 py-1.5 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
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
                    className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-500 focus:ring-emerald-500"
                  />
                  <label htmlFor="localFallbackCheck" className="text-slate-600 dark:text-slate-400 cursor-pointer">
                    {t('aiIngest.useOfflineLabel')}
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Quick Samples */}
          <div>
            <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t('aiIngest.notesLabel')}</span>
              </label>
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <span className="text-slate-500 dark:text-slate-400">
                  {t('aiIngest.quickSamples')}
                </span>
                {SAMPLE_NOTES.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRawText(sample.text);
                      setShowRedactionWarning(false);
                    }}
                    className="text-emerald-600 dark:text-emerald-400 hover:underline text-xs font-mono"
                    dir="ltr"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setShowRedactionWarning(false);
              }}
              dir="ltr"
              placeholder="Enter terminal commands, raw notes, or exploit writeups here..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-slate-200 font-mono text-xs md:text-sm focus:outline-none focus:border-emerald-500 transition-colors leading-relaxed text-start"
            />
          </div>

          {/* Privacy & Redaction Warning Panel */}
          {showRedactionWarning && redactionItems.length > 0 && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 rounded-xl space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-800 dark:text-amber-300 text-xs md:text-sm">
                    {t('aiIngest.privacyTitle')}
                  </h4>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                    {t('aiIngest.privacyDesc')}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {redactionItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800 font-mono"
                    dir="ltr"
                  >
                    <div className="flex items-center gap-2 truncate max-w-[70%]">
                      <span className="text-slate-400 text-xs">[{item.typeLabel}]</span>
                      <span className={item.isRedacted ? 'line-through text-red-400' : 'text-slate-200'}>
                        {item.originalValue}
                      </span>
                      {item.isRedacted && (
                        <span className="text-emerald-400 text-xs font-bold">
                          &rarr; {item.redactedPlaceholder}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleRedaction(item.id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
                        item.isRedacted
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {item.isRedacted ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>{t('aiIngest.redactedStatus')}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('aiIngest.sendRawStatus')}</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-amber-200 dark:border-amber-900/60 flex-wrap gap-2">
                <span className="text-slate-600 dark:text-slate-400 text-xs">
                  {t('aiIngest.neverLeavesBrowser')}
                </span>
                <button
                  type="button"
                  onClick={executeAnalysis}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>{t('aiIngest.continueAnalyze')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Action Button */}
          {!showRedactionWarning && (
            <div className="flex items-center justify-between flex-wrap gap-2">
              <button
                type="button"
                onClick={handleStartAnalysis}
                disabled={isLoading || !rawText.trim()}
                className="px-5 py-2.5 rounded-lg text-xs md:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 transition-all flex items-center gap-2 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isLoading ? t('aiIngest.analyzing') : t('aiIngest.analyzeNow')}
                </span>
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                {useLocalFallback ? 'Mode: Offline Heuristic' : `Mode: OpenRouter (${selectedModel})`}
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 rounded-lg text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* AI Result Card Preview & Edit */}
          {parsedResult && (
            <div className="border border-emerald-500/40 bg-slate-50 dark:bg-slate-950/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm md:text-base font-bold text-slate-900 dark:text-white">
                    {t('aiIngest.previewTitle')}
                  </h3>
                  {parsedResult.verified === false && (
                    <span className="px-2 py-0.5 rounded text-xs bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-medium">
                      {t('card.unreviewed')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-mono" dir="ltr">
                      {parsedResult.tool}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="text-cyan-600 dark:text-cyan-400">
                      {t(`categories.${parsedResult.category}`, { defaultValue: parsedResult.category })}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="text-purple-600 dark:text-purple-400" dir="ltr">
                      {parsedResult.phase}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1">
                    {t('aiIngest.titleArLabel')}
                  </label>
                  <input
                    type="text"
                    value={parsedResult.title}
                    onChange={(e) => setParsedResult({ ...parsedResult, title: e.target.value })}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-slate-900 dark:text-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1">English Title:</label>
                  <input
                    type="text"
                    value={parsedResult.titleEn || ''}
                    onChange={(e) => setParsedResult({ ...parsedResult, titleEn: e.target.value })}
                    dir="ltr"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-slate-900 dark:text-slate-200 text-xs font-mono text-start"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 block mb-1 text-xs">
                  {t('detail.methodology')}
                </label>
                <textarea
                  rows={2}
                  value={parsedResult.description}
                  onChange={(e) => setParsedResult({ ...parsedResult, description: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-slate-900 dark:text-slate-200 text-xs leading-relaxed"
                />
              </div>

              {/* Commands List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t('detail.commands')} ({parsedResult.commands.length}):
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setParsedResult({
                        ...parsedResult,
                        commands: [
                          ...parsedResult.commands,
                          { command: '', description: t('aiIngest.newCmdLabel'), flagsExplanation: '' },
                        ],
                      })
                    }
                    className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('common.add')}</span>
                  </button>
                </div>

                {parsedResult.commands.map((cmd, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white dark:bg-slate-900/90 rounded border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={cmd.command}
                        onChange={(e) => {
                          const updated = [...parsedResult.commands];
                          updated[idx].command = e.target.value;
                          setParsedResult({ ...parsedResult, commands: updated });
                        }}
                        dir="ltr"
                        className="flex-1 bg-slate-950 font-mono text-emerald-300 border border-slate-700 rounded px-2.5 py-1 text-xs text-start"
                        placeholder="Command..."
                      />
                      {parsedResult.commands.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = parsedResult.commands.filter((_, i) => i !== idx);
                            setParsedResult({ ...parsedResult, commands: updated });
                          }}
                          aria-label={t('common.delete')}
                          className="text-red-500 hover:text-red-400 p-1"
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
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-slate-300 text-xs"
                        placeholder={t('aiIngest.cmdDescPlaceholder')}
                      />
                      <input
                        type="text"
                        value={cmd.flagsExplanation || ''}
                        onChange={(e) => {
                          const updated = [...parsedResult.commands];
                          updated[idx].flagsExplanation = e.target.value;
                          setParsedResult({ ...parsedResult, commands: updated });
                        }}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-700 dark:text-slate-400 text-xs"
                        placeholder={t('aiIngest.flagsPlaceholder')}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1">
                    {t('detail.mitigation')}
                  </label>
                  <input
                    type="text"
                    value={parsedResult.mitigation || ''}
                    onChange={(e) => setParsedResult({ ...parsedResult, mitigation: e.target.value })}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-slate-900 dark:text-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1">{t('detail.tags')}</label>
                  <input
                    type="text"
                    value={parsedResult.tags.join(', ')}
                    onChange={(e) =>
                      setParsedResult({
                        ...parsedResult,
                        tags: e.target.value.split(',').map((tag) => tag.trim()).filter(Boolean),
                      })
                    }
                    dir="ltr"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-slate-900 dark:text-slate-200 text-xs font-mono text-start"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Info className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  <span>{t('aiIngest.localSaveHint')}</span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveToDatabase}
                  className="px-5 py-2 rounded-lg text-xs md:text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex items-center gap-2 shadow-lg"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('aiIngest.approveAndSave')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
