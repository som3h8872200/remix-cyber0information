import React, { useState } from 'react';
import {
  ListOrdered,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Circle,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CyberEntry, Playbook, PlaybookStep } from '../types/cyber';

interface PlaybooksViewProps {
  playbooks: Playbook[];
  entries: CyberEntry[];
  onCreatePlaybook: (title: string, description?: string) => void;
  onUpdatePlaybook: (updated: Playbook) => void;
  onDeletePlaybook: (id: string) => void;
  onSelectEntry: (entry: CyberEntry) => void;
}

export const PlaybooksView: React.FC<PlaybooksViewProps> = ({
  playbooks,
  entries,
  onCreatePlaybook,
  onUpdatePlaybook,
  onDeletePlaybook,
  onSelectEntry,
}) => {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string>(playbooks[0]?.id || '');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [entryToAddId, setEntryToAddId] = useState<string>(entries[0]?.id || '');

  const activePlaybook = playbooks.find((p) => p.id === selectedId) || playbooks[0] || null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreatePlaybook(newTitle.trim(), newDesc.trim() || undefined);
    setNewTitle('');
    setNewDesc('');
  };

  const completedCount = activePlaybook
    ? activePlaybook.steps.filter((s) => s.completed).length
    : 0;
  const totalSteps = activePlaybook ? activePlaybook.steps.length : 0;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const updateSteps = (newSteps: PlaybookStep[]) => {
    if (!activePlaybook) return;
    onUpdatePlaybook({
      ...activePlaybook,
      steps: newSteps,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleStep = (stepId: string) => {
    if (!activePlaybook) return;
    updateSteps(
      activePlaybook.steps.map((s) =>
        s.id === stepId ? { ...s, completed: !s.completed } : s
      )
    );
  };

  const handleStepNoteChange = (stepId: string, note: string) => {
    if (!activePlaybook) return;
    updateSteps(
      activePlaybook.steps.map((s) => (s.id === stepId ? { ...s, note } : s))
    );
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    if (!activePlaybook) return;
    const target = index + direction;
    if (target < 0 || target >= activePlaybook.steps.length) return;
    const next = [...activePlaybook.steps];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    updateSteps(next);
  };

  const handleRemoveStep = (stepId: string) => {
    if (!activePlaybook) return;
    updateSteps(activePlaybook.steps.filter((s) => s.id !== stepId));
  };

  const handleAddStep = () => {
    if (!activePlaybook || !entryToAddId) return;
    const newStep: PlaybookStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      entryId: entryToAddId,
      note: '',
      completed: false,
    };
    updateSteps([...activePlaybook.steps, newStep]);
  };

  const handleResetProgress = () => {
    if (!activePlaybook) return;
    updateSteps(activePlaybook.steps.map((s) => ({ ...s, completed: false })));
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
        <div className="flex items-center gap-2.5">
          <ListOrdered className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
          <div>
            <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
              {t('playbooks.title')}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t('playbooks.subtitle')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar: Playbook list + Create form */}
        <div className="lg:col-span-4 space-y-4">
          <form
            onSubmit={handleCreate}
            className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 shadow-sm"
          >
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
              <span>{t('playbooks.create')}</span>
            </h3>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t('playbooks.playbookTitle')}
              aria-label={t('playbooks.playbookTitle')}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={t('playbooks.playbookDesc')}
              aria-label={t('playbooks.playbookDesc')}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="w-full py-2 px-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg transition-colors"
            >
              {t('common.add')}
            </button>
          </form>

          <div className="space-y-2">
            {playbooks.map((pb) => {
              const done = pb.steps.filter((s) => s.completed).length;
              const isSelected = activePlaybook?.id === pb.id;
              return (
                <button
                  type="button"
                  key={pb.id}
                  onClick={() => setSelectedId(pb.id)}
                  className={`w-full text-start p-3.5 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {pb.title}
                    </div>
                    <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                      {done}/{pb.steps.length}
                    </span>
                  </div>
                  {pb.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {pb.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Playbook Workspace */}
        <div className="lg:col-span-8">
          {activePlaybook ? (
            <div className="space-y-4">
              {/* Playbook Header & Progress */}
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 shadow-sm">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {activePlaybook.title}
                    </h3>
                    {activePlaybook.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {activePlaybook.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetProgress}
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('playbooks.resetProgress')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaybook(activePlaybook.id)}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('playbooks.deletePlaybook')}</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400 font-medium">
                      {t('playbooks.progress')} {completedCount} / {totalSteps}
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Steps List */}
              <div className="space-y-3">
                {activePlaybook.steps.map((step, index) => {
                  const linkedEntry = entries.find((e) => e.id === step.entryId);
                  return (
                    <div
                      key={step.id}
                      className={`p-4 rounded-xl border transition-colors ${
                        step.completed
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/60'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleToggleStep(step.id)}
                            aria-label={
                              step.completed
                                ? t('playbooks.markIncomplete')
                                : t('playbooks.markComplete')
                            }
                            className="mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          >
                            {step.completed ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-400 dark:text-slate-600" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                #{index + 1}
                              </span>
                              {linkedEntry ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectEntry(linkedEntry)}
                                  className={`text-xs md:text-sm font-bold text-start hover:underline flex items-center gap-1.5 ${
                                    step.completed
                                      ? 'line-through text-slate-500 dark:text-slate-400'
                                      : 'text-slate-900 dark:text-white'
                                  }`}
                                >
                                  <span>{linkedEntry.title}</span>
                                  <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400" dir="ltr">
                                    ({linkedEntry.tool})
                                  </span>
                                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                                </button>
                              ) : (
                                <span className="text-xs text-red-500 font-mono">
                                  {step.entryId} ({t('playbooks.deletedEntry')})
                                </span>
                              )}
                            </div>

                            <input
                              type="text"
                              value={step.note || ''}
                              onChange={(e) => handleStepNoteChange(step.id, e.target.value)}
                              placeholder={t('playbooks.stepNotePlaceholder')}
                              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveStep(index, -1)}
                            aria-label={t('playbooks.moveUp')}
                            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === activePlaybook.steps.length - 1}
                            onClick={() => handleMoveStep(index, 1)}
                            aria-label={t('playbooks.moveDown')}
                            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveStep(step.id)}
                            aria-label={t('playbooks.removeStep')}
                            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Step Row */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 flex-wrap">
                <select
                  value={entryToAddId}
                  onChange={(e) => setEntryToAddId(e.target.value)}
                  className="flex-1 min-w-[200px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-200"
                >
                  {entries.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.title} ({entry.tool})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('playbooks.addStep')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400">
              {t('playbooks.createFirst')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
