/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Filter,
  Sparkles,
  Terminal,
  ShieldAlert,
  Database,
  Cpu,
  Compass,
  FileCode,
  Layers,
  X,
  BookOpen,
} from 'lucide-react';
import { CyberEntry, OpenRouterConfig, TargetOS } from './types/cyber';
import {
  loadEntries,
  saveEntries,
  loadOpenRouterConfig,
  saveOpenRouterConfig,
  loadTargetVariables,
  saveTargetVariables,
  TargetVariables,
  exportEntriesToJson,
  exportEntriesToMarkdown,
  importEntriesFromJson,
} from './services/storage';
import { CATEGORY_LABELS, MITRE_PHASES, INITIAL_ENTRIES } from './data/initialData';
import { Header } from './components/Header';
import { TargetBar } from './components/TargetBar';
import { EntryCard } from './components/EntryCard';
import { EntryDetailModal } from './components/EntryDetailModal';
import { AiIngestModal } from './components/AiIngestModal';
import { SettingsModal } from './components/SettingsModal';
import { MitreMatrixView } from './components/MitreMatrixView';
import { ReverseShellBuilder } from './components/ReverseShellBuilder';
import { ToolsDirectory } from './components/ToolsDirectory';

export default function App() {
  // Main data states
  const [entries, setEntries] = useState<CyberEntry[]>(() => loadEntries());
  const [config, setConfig] = useState<OpenRouterConfig>(() => loadOpenRouterConfig());
  const [targetVars, setTargetVars] = useState<TargetVariables>(() => loadTargetVariables());

  // UI Navigation states
  const [activeTab, setActiveTab] = useState<'entries' | 'matrix' | 'shells' | 'tools'>('entries');
  const [isAiIngestOpen, setIsAiIngestOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeDetailEntry, setActiveDetailEntry] = useState<CyberEntry | null>(null);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPhase, setSelectedPhase] = useState<string>('all');
  const [selectedOS, setSelectedOS] = useState<string>('all');
  const [selectedTool, setSelectedTool] = useState<string>('all');
  const [filterCustomOnly, setFilterCustomOnly] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveOpenRouterConfig(config);
  }, [config]);

  useEffect(() => {
    saveTargetVariables(targetVars);
  }, [targetVars]);

  // Keyboard shortcut to focus search with '/'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        const searchInput = document.getElementById('main-search-input');
        if (searchInput) (searchInput as HTMLInputElement).focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Compute stats
  const totalCommandsCount = useMemo(() => {
    return entries.reduce((acc, curr) => acc + (curr.commands?.length || 0), 0);
  }, [entries]);

  const uniqueToolsCount = useMemo(() => {
    return new Set(entries.map((e) => e.tool)).size;
  }, [entries]);

  const customNotesCount = useMemo(() => {
    return entries.filter((e) => e.isCustom).length;
  }, [entries]);

  // Extract all tools for dropdown filter
  const allToolsList = useMemo(() => {
    return Array.from(new Set(entries.map((e) => e.tool))).sort();
  }, [entries]);

  // Filtered entries
  const filteredEntries = useMemo(() => {
    return entries.filter((item) => {
      // Category filter
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      // Phase filter
      if (selectedPhase !== 'all' && item.phase !== selectedPhase) {
        return false;
      }
      // OS filter
      if (selectedOS !== 'all' && item.targetOS !== selectedOS && item.targetOS !== 'Cross-Platform') {
        return false;
      }
      // Tool filter
      if (selectedTool !== 'all' && item.tool !== selectedTool) {
        return false;
      }
      // Custom only filter
      if (filterCustomOnly && !item.isCustom) {
        return false;
      }

      // Search Query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchTitleEn = item.titleEn?.toLowerCase().includes(q);
        const matchTool = item.tool?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        const matchMitre = item.mitreId?.toLowerCase().includes(q);
        const matchCve = item.cveOrRef?.toLowerCase().includes(q);
        const matchTags = item.tags?.some((t) => t.toLowerCase().includes(q));
        const matchCommands = item.commands?.some(
          (c) =>
            c.command?.toLowerCase().includes(q) ||
            c.description?.toLowerCase().includes(q) ||
            c.flagsExplanation?.toLowerCase().includes(q)
        );

        return (
          matchTitle ||
          matchTitleEn ||
          matchTool ||
          matchDesc ||
          matchMitre ||
          matchCve ||
          matchTags ||
          matchCommands
        );
      }

      return true;
    });
  }, [entries, selectedCategory, selectedPhase, selectedOS, selectedTool, filterCustomOnly, searchQuery]);

  // Handlers
  const handleSaveEntry = (newEntry: CyberEntry) => {
    setEntries((prev) => [newEntry, ...prev]);
    setActiveTab('entries');
    setActiveDetailEntry(newEntry);
  };

  const handleUpdateEntry = (updated: CyberEntry) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setActiveDetailEntry(updated);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (activeDetailEntry?.id === id) {
      setActiveDetailEntry(null);
    }
  };

  const handleResetDefaults = () => {
    setEntries(INITIAL_ENTRIES);
  };

  const handleImportJson = (jsonStr: string) => {
    const imported = importEntriesFromJson(jsonStr);
    setEntries(imported);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* 3-Zone Top Navigation Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAiIngest={() => setIsAiIngestOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        entriesCount={entries.length}
        hasApiKey={Boolean(config.apiKey)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 space-y-6">
        {/* Active Lab Context Strip */}
        <TargetBar vars={targetVars} onUpdateVars={setTargetVars} />

        {/* Tab 1: Knowledge Base & Cheatsheets */}
        {activeTab === 'entries' && (
          <div className="space-y-6">
            {/* Hero / Mission Banner */}
            <div className="p-5 md:p-6 bg-slate-900 border border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="text-emerald-400 font-mono font-bold">Cyber0information v1.0</span>
                  <span aria-hidden="true">·</span>
                  <span>منصة التوثيق للأمن السيبراني الهجومي</span>
                  <span aria-hidden="true">·</span>
                  <span>مدعومة بـ OpenRouter AI</span>
                </div>
                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                  قاعدة البيانات الشاملة لأدوات وتقنيات وأوامر الاختراق الأخلاقي
                </h1>
                <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                  اجمع ملاحظاتك اليومية في اختبار الاختراق؛ يقوم الذكاء الاصطناعي بتحليل الأوامر وتصنيفها فوراً
                  وربطها مع معايير MITRE ATT&CK لتجد كل ما تحتاجه في ثوانٍ أثناء العمل في المعامل واختبارات الاختراق.
                </p>
              </div>

              {/* Stats Numbers */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-3 shrink-0">
                <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-center">
                  <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums">
                    {entries.length}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">تقنية موثقة</div>
                </div>

                <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-center">
                  <div className="text-xl font-bold text-cyan-400 font-mono tabular-nums">
                    {totalCommandsCount}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">أمر تشغيلي</div>
                </div>

                <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-center">
                  <div className="text-xl font-bold text-purple-400 font-mono tabular-nums">
                    {uniqueToolsCount}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">أداة هجومية</div>
                </div>

                <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-center">
                  <div className="text-xl font-bold text-amber-400 font-mono tabular-nums">
                    {customNotesCount}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">ملاحظة شخصية</div>
                </div>
              </div>
            </div>

            {/* Interactive Search & Filter Controls */}
            <div className="space-y-3">
              {/* Search Bar */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="main-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن أمر، أداة (Nmap, SQLmap, Mimikatz)، ثغرة CVE، سويتش، وسم، أو وصف... (اضغط / للتركيز السريع)"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl pr-10 pl-10 py-3 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none transition-colors shadow-inner"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setIsAiIngestOpen(true)}
                  className="hidden sm:flex items-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-bold text-xs md:text-sm transition-colors shrink-0 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة بالذكاء الاصطناعي</span>
                </button>
              </div>

              {/* Category Segmented Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => {
                  const isActive = selectedCategory === catKey;
                  const count =
                    catKey === 'all'
                      ? entries.length
                      : entries.filter((e) => e.category === catKey).length;
                  return (
                    <button
                      key={catKey}
                      onClick={() => setSelectedCategory(catKey)}
                      className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-emerald-400 text-slate-950 font-bold shadow-sm'
                          : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-800/80'
                      }`}
                    >
                      <span>{label.ar}</span>
                      <span
                        className={`text-[10px] font-mono tabular-nums ${
                          isActive ? 'text-slate-900/80' : 'text-slate-400'
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Secondary Filters Bar */}
              <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Tool Dropdown */}
                  <select
                    value={selectedTool}
                    onChange={(e) => setSelectedTool(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none focus:border-emerald-500 text-xs"
                  >
                    <option value="all">كافة الأدوات ({allToolsList.length})</option>
                    {allToolsList.map((tool) => (
                      <option key={tool} value={tool}>
                        {tool}
                      </option>
                    ))}
                  </select>

                  {/* Phase Dropdown */}
                  <select
                    value={selectedPhase}
                    onChange={(e) => setSelectedPhase(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none focus:border-emerald-500 text-xs"
                  >
                    <option value="all">كافة مراحل MITRE ({MITRE_PHASES.length})</option>
                    {MITRE_PHASES.map((phase) => (
                      <option key={phase} value={phase}>
                        {phase}
                      </option>
                    ))}
                  </select>

                  {/* OS Dropdown */}
                  <select
                    value={selectedOS}
                    onChange={(e) => setSelectedOS(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none focus:border-emerald-500 text-xs"
                  >
                    <option value="all">كافة البيئات (OS)</option>
                    <option value="Linux">Linux</option>
                    <option value="Windows">Windows</option>
                    <option value="Web">Web</option>
                    <option value="Network">Network</option>
                  </select>

                  {/* Custom Entries Toggle */}
                  <button
                    onClick={() => setFilterCustomOnly(!filterCustomOnly)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      filterCustomOnly
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    ملاحظاتي الشخصية فقط ({customNotesCount})
                  </button>
                </div>

                {/* Reset Filters */}
                {(selectedCategory !== 'all' ||
                  selectedPhase !== 'all' ||
                  selectedOS !== 'all' ||
                  selectedTool !== 'all' ||
                  filterCustomOnly ||
                  searchQuery) && (
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedPhase('all');
                      setSelectedOS('all');
                      setSelectedTool('all');
                      setFilterCustomOnly(false);
                      setSearchQuery('');
                    }}
                    className="text-xs text-slate-400 hover:text-emerald-400 underline"
                  >
                    إعادة ضبط الفلاتر
                  </button>
                )}
              </div>
            </div>

            {/* Entries Grid */}
            {filteredEntries.length === 0 ? (
              <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-xl space-y-4">
                <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">لم يتم العثور على تقنيات أو أوامر مطابقة</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    لا يوجد توثيق يطابق بحثك الحالي. يمكنك إدخال هذا الموضوع الآن وسيقوم الذكاء الاصطناعي بتحليله وتوثيقه تلقائياً!
                  </p>
                </div>
                <button
                  onClick={() => setIsAiIngestOpen(true)}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>إدخال وتوثيق هذا الموضوع بالذكاء الاصطناعي</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    targetVars={targetVars}
                    onSelect={setActiveDetailEntry}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: MITRE ATT&CK Matrix View */}
        {activeTab === 'matrix' && (
          <MitreMatrixView
            entries={entries}
            onSelectEntry={(entry) => {
              setActiveDetailEntry(entry);
            }}
          />
        )}

        {/* Tab 3: Interactive Reverse Shell Generator */}
        {activeTab === 'shells' && (
          <ReverseShellBuilder
            targetVars={targetVars}
            onUpdateVars={setTargetVars}
          />
        )}

        {/* Tab 4: Tools Directory */}
        {activeTab === 'tools' && (
          <ToolsDirectory
            entries={entries}
            onSelectToolFilter={(toolName) => {
              setSelectedTool(toolName);
              setActiveTab('entries');
            }}
            onSelectEntry={setActiveDetailEntry}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 px-4 lg:px-8 mt-12 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-slate-300">Cyber0information</span>
            <span>·</span>
            <span>منصة طالب الأمن السيبراني الهجومي للتوثيق والتحليل الذكي</span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <button
              onClick={() => exportEntriesToJson(entries)}
              className="hover:text-emerald-400 transition-colors"
            >
              نسخة JSON
            </button>
            <button
              onClick={() => exportEntriesToMarkdown(entries)}
              className="hover:text-cyan-400 transition-colors"
            >
              ملاحظات Markdown
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-white transition-colors"
            >
              إعدادات API
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AiIngestModal
        isOpen={isAiIngestOpen}
        onClose={() => setIsAiIngestOpen(false)}
        onSaveEntry={handleSaveEntry}
        config={config}
        onUpdateConfig={setConfig}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={config}
        onSaveConfig={setConfig}
        targetVars={targetVars}
        onSaveTargetVars={setTargetVars}
        onExportJson={() => exportEntriesToJson(entries)}
        onExportMarkdown={() => exportEntriesToMarkdown(entries)}
        onImportJson={handleImportJson}
        onResetDefaults={handleResetDefaults}
        totalEntriesCount={entries.length}
        customEntriesCount={customNotesCount}
      />

      <EntryDetailModal
        entry={activeDetailEntry}
        onClose={() => setActiveDetailEntry(null)}
        targetVars={targetVars}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
      />
    </div>
  );
}
