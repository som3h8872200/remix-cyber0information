import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  Terminal,
  ShieldAlert,
  Cpu,
  Trash2,
  Edit3,
  Save,
  CheckCircle2,
  AlertTriangle,
  Star,
  CopyPlus,
  Plus,
  ExternalLink,
  FolderPlus,
  ListPlus,
  Eye,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  AttackCategory,
  CommandItem,
  CyberEntry,
  DifficultyLevel,
  MitrePhase,
  Playbook,
  TargetOS,
  UserCollection,
  VerificationStatus,
} from '../types/cyber';
import { TargetVariables } from '../services/storage';
import { replaceVars } from '../utils/commandUtils';
import { CATEGORY_LABELS, MITRE_PHASES } from '../data/initialData';
import { normalizeToolName } from '../utils/tools';

interface EntryDetailModalProps {
  entry: CyberEntry | null;
  onClose: () => void;
  targetVars: TargetVariables;
  onUpdateEntry: (updated: CyberEntry) => void;
  onCloneEntry: (cloned: CyberEntry) => void;
  onRequestDelete: (id: string, title: string) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  collections: UserCollection[];
  onAddToCollection: (collectionId: string, entryId: string) => void;
  playbooks: Playbook[];
  onAddToPlaybook: (playbookId: string, entryId: string) => void;
}

export const EntryDetailModal: React.FC<EntryDetailModalProps> = ({
  entry,
  onClose,
  targetVars,
  onUpdateEntry,
  onCloneEntry,
  onRequestDelete,
  isFavorite,
  onToggleFavorite,
  collections,
  onAddToCollection,
  playbooks,
  onAddToPlaybook,
}) => {
  const { t } = useTranslation();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [localNotes, setLocalNotes] = useState('');

  // Full editing mode state (Requirement 5 & 6)
  const [isFullEditing, setIsFullEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<CyberEntry | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [mitreIdsInput, setMitreIdsInput] = useState('');
  const [sourcesInput, setSourcesInput] = useState('');
  const [prereqInput, setPrereqInput] = useState('');

  // Quick menus
  const [selectedCollectionId, setSelectedCollectionId] = useState('');
  const [selectedPlaybookId, setSelectedPlaybookId] = useState('');

  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (entry) {
      setLocalNotes(entry.notes || '');
      setIsEditingNotes(false);
      setIsFullEditing(false);
      setEditDraft(entry);
      setTagsInput((entry.tags || []).join(', '));
      setMitreIdsInput((entry.mitreIds || (entry.mitreId ? [entry.mitreId] : [])).join(', '));
      setSourcesInput((entry.sources || []).join('\n'));
      setPrereqInput((entry.prerequisites || []).join('\n'));
      setCopiedId(null);
      setSelectedCollectionId('');
      setSelectedPlaybookId('');
    }
  }, [entry?.id, entry]);

  useEffect(() => {
    if (entry) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => {
        const closeBtn = modalRef.current?.querySelector<HTMLButtonElement>('button[data-close-btn]');
        closeBtn?.focus();
      }, 50);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }
  }, [entry?.id]);

  useEffect(() => {
    if (!entry) return;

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
  }, [entry, onClose]);

  if (!entry || !editDraft) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(replaceVars(text, targetVars));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveNotes = () => {
    if (!entry.isCustom) {
      // Editing built-in entry creates a custom copy
      const cloned: CyberEntry = {
        ...entry,
        id: `entry-custom-${Date.now()}`,
        title: `${entry.title} ${t('detail.customCopySuffix')}`,
        notes: localNotes,
        isCustom: true,
        verificationStatus:
          entry.verificationStatus === 'official'
            ? 'reviewed'
            : entry.verificationStatus || 'reviewed',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onCloneEntry(cloned);
    } else {
      onUpdateEntry({
        ...entry,
        notes: localNotes,
        updatedAt: new Date().toISOString(),
      });
    }
    setIsEditingNotes(false);
  };

  const handleMarkAsVerified = () => {
    onUpdateEntry({
      ...entry,
      verified: true,
      verificationStatus: 'reviewed',
      lastVerified: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCloneNow = () => {
    const nextVerificationStatus: VerificationStatus =
      entry.verificationStatus === 'official'
        ? 'reviewed'
        : entry.verificationStatus || 'reviewed';

    const cloned: CyberEntry = {
      ...entry,
      id: `entry-clone-${Date.now()}`,
      title: `${entry.title} ${t('detail.cloneSuffix')}`,
      isCustom: true,
      verificationStatus: nextVerificationStatus,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onCloneEntry(cloned);
  };

  const handleSaveFullEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft) return;

    const parsedTags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedMitreIds = mitreIdsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedSources = sourcesInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedPrereq = prereqInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanCommands = editDraft.commands.filter((c) => c.command.trim().length > 0);
    if (cleanCommands.length === 0) {
      cleanCommands.push({
        id: `cmd-${Date.now()}`,
        command: `${editDraft.tool.toLowerCase()} -h`,
        description: t('detail.basicCommandDesc'),
      });
    }

    const updatedPayload: CyberEntry = {
      ...editDraft,
      tool: normalizeToolName(editDraft.tool),
      commands: cleanCommands,
      tags: parsedTags.length > 0 ? parsedTags : ['cybersecurity'],
      mitreIds: parsedMitreIds.length > 0 ? parsedMitreIds : undefined,
      mitreId: parsedMitreIds[0] || editDraft.mitreId,
      sources: parsedSources.length > 0 ? parsedSources : undefined,
      prerequisites: parsedPrereq.length > 0 ? parsedPrereq : undefined,
      updatedAt: new Date().toISOString(),
    };

    if (!entry.isCustom) {
      // Requirement 5: Editing a default entry creates a custom copy with isCustom: true
      const customCopy: CyberEntry = {
        ...updatedPayload,
        id: `entry-custom-${Date.now()}`,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      onCloneEntry(customCopy);
    } else {
      onUpdateEntry(updatedPayload);
    }
    setIsFullEditing(false);
  };

  const addDraftCommand = () => {
    const newCmd: CommandItem = {
      id: `cmd-${Date.now()}`,
      command: '',
      description: '',
      flagsExplanation: '',
    };
    setEditDraft({ ...editDraft, commands: [...editDraft.commands, newCmd] });
  };

  const updateDraftCommand = (idx: number, field: keyof CommandItem, val: string) => {
    const updated = [...editDraft.commands];
    updated[idx] = { ...updated[idx], [field]: val };
    setEditDraft({ ...editDraft, commands: updated });
  };

  const removeDraftCommand = (idx: number) => {
    const updated = editDraft.commands.filter((_, i) => i !== idx);
    setEditDraft({ ...editDraft, commands: updated });
  };

  const displayMitreIds =
    entry.mitreIds && entry.mitreIds.length > 0
      ? entry.mitreIds
      : entry.mitreId
        ? [entry.mitreId]
        : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 font-mono" dir="ltr">
                {entry.tool}
              </span>
              <span>·</span>
              <span>{t(`phases.${entry.phase}`, entry.phase)}</span>
              {displayMitreIds.length > 0 && (
                <>
                  <span>·</span>
                  <span className="font-mono text-cyan-700 dark:text-cyan-400" dir="ltr">
                    {displayMitreIds.join(', ')}
                  </span>
                </>
              )}
              <span>·</span>
              <span>{t('card.level')}: {entry.difficulty}</span>
              <span>·</span>
              <span>{t('card.target')}: {entry.targetOS}</span>

              {entry.verificationStatus && (
                <>
                  <span>·</span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      entry.verificationStatus === 'official'
                        ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                        : entry.verificationStatus === 'reviewed'
                          ? 'bg-cyan-100 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-300'
                          : 'bg-amber-100 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {t(`detail.status_${entry.verificationStatus}`)}
                  </span>
                </>
              )}

              {entry.verified === false && (
                <span className="px-2 py-0.5 rounded text-xs bg-amber-100 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 font-medium inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{t('card.unreviewed')}</span>
                </span>
              )}
            </div>

            <h2 id="detail-modal-title" className="text-lg md:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {entry.title}
            </h2>
            {entry.titleEn && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono text-start" dir="ltr">
                {entry.titleEn}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => onToggleFavorite(entry.id)}
              aria-label={isFavorite ? t('card.favoriteRemove') : t('card.favoriteAdd')}
              title={isFavorite ? t('card.favoriteRemove') : t('card.favoriteAdd')}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Star className={`w-4 h-4 ${isFavorite ? 'text-yellow-500 fill-yellow-500' : 'text-slate-400'}`} />
            </button>

            <button
              type="button"
              onClick={() => setIsFullEditing(!isFullEditing)}
              aria-label={t('detail.editFull')}
              title={t('detail.editFull')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors border ${
                isFullEditing
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-bold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('detail.editFull')}</span>
            </button>

            <button
              type="button"
              onClick={handleCloneNow}
              aria-label={t('detail.cloneEntry')}
              title={t('detail.cloneEntry')}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <CopyPlus className="w-4 h-4" />
            </button>

            {entry.verified === false && (
              <button
                type="button"
                onClick={handleMarkAsVerified}
                className="px-2.5 py-1 text-xs bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1 font-medium"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('detail.approveDoc')}</span>
              </button>
            )}

            {entry.isCustom && (
              <button
                type="button"
                onClick={() => onRequestDelete(entry.id, entry.title)}
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={t('detail.deleteRecord')}
                title={t('detail.deleteRecord')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              data-close-btn
              onClick={onClose}
              aria-label={t('common.close')}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body: Either Full Edit Form or Detail Read View */}
        {isFullEditing ? (
          <form onSubmit={handleSaveFullEdit} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
            {!entry.isCustom && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-lg text-amber-900 dark:text-amber-300 font-medium">
                {t('detail.editingDefaultNotice')}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldTitle')}</label>
                <input
                  type="text"
                  required
                  value={editDraft.title}
                  onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldTitleEn')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editDraft.titleEn || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, titleEn: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-start"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldTool')}</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editDraft.tool}
                  onChange={(e) => setEditDraft({ ...editDraft, tool: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-start"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldCategory')}</label>
                <select
                  value={editDraft.category}
                  onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value as AttackCategory })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
                >
                  {Object.entries(CATEGORY_LABELS)
                    .filter(([k]) => k !== 'all')
                    .map(([k]) => (
                      <option key={k} value={k}>
                        {t(`categories.${k}`)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldPhase')}</label>
                <select
                  value={editDraft.phase}
                  onChange={(e) => setEditDraft({ ...editDraft, phase: e.target.value as MitrePhase })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
                >
                  {MITRE_PHASES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldTargetOS')}</label>
                <select
                  value={editDraft.targetOS}
                  onChange={(e) => setEditDraft({ ...editDraft, targetOS: e.target.value as TargetOS })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
                >
                  <option value="Linux">Linux</option>
                  <option value="Windows">Windows</option>
                  <option value="Cross-Platform">Cross-Platform</option>
                  <option value="Web">Web</option>
                  <option value="Network">Network</option>
                  <option value="Cloud">Cloud</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldDifficulty')}</label>
                <select
                  value={editDraft.difficulty}
                  onChange={(e) => setEditDraft({ ...editDraft, difficulty: e.target.value as DifficultyLevel })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Expert">Expert</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.verificationStatus')}</label>
                <select
                  value={editDraft.verificationStatus || 'reviewed'}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      verificationStatus: e.target.value as VerificationStatus,
                      verified: e.target.value !== 'draft',
                    })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
                >
                  <option value="draft">{t('detail.status_draft')}</option>
                  <option value="reviewed">{t('detail.status_reviewed')}</option>
                  <option value="official">{t('detail.status_official')}</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.lastVerified')}</label>
                <input
                  type="date"
                  dir="ltr"
                  value={editDraft.lastVerified || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, lastVerified: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.fieldCve')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editDraft.cveOrRef || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, cveOrRef: e.target.value })}
                  placeholder="CVE-2024-XXXX"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white font-mono text-start"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.methodology')}</label>
              <textarea
                rows={3}
                value={editDraft.description}
                onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>

            {/* Editable Commands */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 dark:text-slate-200">{t('detail.commands')} ({editDraft.commands.length})</label>
                <button
                  type="button"
                  onClick={addDraftCommand}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('common.add')}</span>
                </button>
              </div>
              {editDraft.commands.map((cmd, idx) => (
                <div key={cmd.id || idx} className="p-3 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={cmd.command}
                      onChange={(e) => updateDraftCommand(idx, 'command', e.target.value)}
                      placeholder={t('detail.commandPlaceholder')}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 font-mono text-emerald-700 dark:text-emerald-300 text-start"
                    />
                    {editDraft.commands.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDraftCommand(idx)}
                        aria-label={t('common.delete')}
                        className="p-1.5 text-red-500 hover:bg-red-500/10 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cmd.description}
                      onChange={(e) => updateDraftCommand(idx, 'description', e.target.value)}
                      placeholder={t('detail.commandDescPlaceholder')}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-900 dark:text-slate-200"
                    />
                    <input
                      type="text"
                      value={cmd.flagsExplanation || ''}
                      onChange={(e) => updateDraftCommand(idx, 'flagsExplanation', e.target.value)}
                      placeholder={t('detail.flagsPlaceholder')}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-slate-700 dark:text-slate-300"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Detection, Mitigation, Sources, MITRE IDs, Tags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.detection')}</label>
                <textarea
                  rows={2}
                  value={editDraft.detection || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, detection: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.mitigation')}</label>
                <textarea
                  rows={2}
                  value={editDraft.mitigation || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, mitigation: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.sources')} {t('detail.sourcesHint')}</label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={sourcesInput}
                  onChange={(e) => setSourcesInput(e.target.value)}
                  placeholder="https://attack.mitre.org/techniques/T1046/"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-start"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.prerequisites')} {t('detail.prerequisitesHint')}</label>
                <textarea
                  rows={2}
                  value={prereqInput}
                  onChange={(e) => setPrereqInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.mitreIds')} {t('detail.commaSeparatedHint')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={mitreIdsInput}
                  onChange={(e) => setMitreIdsInput(e.target.value)}
                  placeholder="T1046, T1595"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-start"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.tags')} {t('detail.commaSeparatedHint')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-start"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('detail.notes')}</label>
              <textarea
                rows={2}
                value={editDraft.notes || ''}
                onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsFullEditing(false)}
                className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
              >
                {t('detail.cancelEdit')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{t('detail.saveChanges')}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs md:text-sm">
            {/* Quick Add to Collection / Playbook Strip */}
            {(collections.length > 0 || playbooks.length > 0) && (
              <div className="flex flex-wrap items-center gap-3 p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                {collections.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <FolderPlus className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                    <select
                      value={selectedCollectionId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedCollectionId(val);
                        if (val) {
                          onAddToCollection(val, entry.id);
                          setSelectedCollectionId('');
                        }
                      }}
                      aria-label={t('detail.addToCollection')}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <option value="">{t('detail.addToCollection')}...</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {playbooks.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <ListPlus className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <select
                      value={selectedPlaybookId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedPlaybookId(val);
                        if (val) {
                          onAddToPlaybook(val, entry.id);
                          setSelectedPlaybookId('');
                        }
                      }}
                      aria-label={t('detail.addToPlaybook')}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <option value="">{t('detail.addToPlaybook')}...</option>
                      {playbooks.map((pb) => (
                        <option key={pb.id} value={pb.id}>
                          {pb.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t('detail.methodology')}</h3>
              <p className="text-slate-800 dark:text-slate-300 leading-relaxed text-xs md:text-sm bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800/80">
                {entry.description}
              </p>
            </div>

            {/* Prerequisites */}
            {entry.prerequisites && entry.prerequisites.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t('detail.prerequisites')}</h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800/60">
                  {entry.prerequisites.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Commands List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('detail.commands')} ({entry.commands.length}):</span>
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t('detail.varsReplaced')} <strong className="text-emerald-700 dark:text-emerald-400 font-mono" dir="ltr">{targetVars.targetIp}</strong>
                </span>
              </div>

              <div className="space-y-3">
                {entry.commands.map((cmd) => {
                  const replacedCmd = replaceVars(cmd.command, targetVars);
                  const isCopied = copiedId === cmd.id;

                  return (
                    <div
                      key={cmd.id}
                      className="bg-slate-950 rounded-lg border border-slate-800 overflow-hidden group hover:border-slate-700 transition-colors"
                    >
                      <div className="px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
                        <span className="font-medium text-slate-200">{cmd.description}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(cmd.command, cmd.id)}
                          aria-label={`${t('detail.copyCommand')}: ${cmd.description}`}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400 group-hover:text-slate-950" />
                              <span>{t('detail.copied')}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-950" />
                              <span>{t('detail.copyCommand')}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div
                        className="p-3 font-mono text-xs md:text-sm text-emerald-400 bg-slate-950 overflow-x-auto whitespace-pre-wrap select-all text-start"
                        dir="ltr"
                      >
                        {replacedCmd}
                      </div>

                      {cmd.flagsExplanation && (
                        <div className="px-3.5 py-2 bg-slate-900/50 border-t border-slate-800/80 text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                          <span className="font-semibold text-slate-200 shrink-0">{t('detail.flagsExplanation')}</span>
                          <span>{cmd.flagsExplanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Blue Team Detection (Requirement 6) */}
            {entry.detection && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>{t('detail.detection')}</span>
                </h3>
                <p className="text-slate-800 dark:text-slate-300 text-xs md:text-sm bg-blue-50/70 dark:bg-slate-950/60 p-3.5 rounded-lg border border-blue-200 dark:border-slate-800/80 leading-relaxed">
                  {entry.detection}
                </p>
              </div>
            )}

            {/* Mitigation */}
            {entry.mitigation && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>{t('detail.mitigation')}</span>
                </h3>
                <p className="text-slate-800 dark:text-slate-300 text-xs md:text-sm bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800/80 leading-relaxed">
                  {entry.mitigation}
                </p>
              </div>
            )}

            {/* Sources (Requirement 6) */}
            {entry.sources && entry.sources.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t('detail.sources')}</h3>
                <ul className="space-y-1 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800/60 text-xs" dir="ltr">
                  {entry.sources.map((src, i) => (
                    <li key={i} className="truncate">
                      {src.startsWith('http://') || src.startsWith('https://') ? (
                        <a
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 font-mono"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>{src}</span>
                        </a>
                      ) : (
                        <span className="font-mono text-slate-600 dark:text-slate-400">{src}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Student Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>{t('detail.notes')}</span>
                </h3>
                {!isEditingNotes ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingNotes(true)}
                    className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t('detail.editNotes')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 font-bold"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('detail.saveNotes')}</span>
                  </button>
                )}
              </div>

              {!isEditingNotes ? (
                <p className="text-slate-600 dark:text-slate-400 text-xs italic bg-slate-50 dark:bg-slate-950/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800/60 min-h-12 leading-relaxed">
                  {localNotes || t('detail.noNotes')}
                </p>
              ) : (
                <div className="space-y-2">
                  {!entry.isCustom && (
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-lg text-xs text-amber-900 dark:text-amber-300 font-medium">
                      {t('detail.notesDefaultNotice')}
                    </div>
                  )}
                  <textarea
                    rows={3}
                    value={localNotes}
                    onChange={(e) => setLocalNotes(e.target.value)}
                    placeholder={t('detail.noNotes')}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500 font-mono leading-relaxed text-start"
                  />
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">{t('detail.tags')}</span>
              {entry.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="text-xs font-mono text-slate-600 dark:text-slate-400"
                  dir="ltr"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <span>{t('detail.lastUpdated')} {new Date(entry.updatedAt).toLocaleDateString()}</span>
            {entry.lastVerified && (
              <>
                <span>·</span>
                <span>{t('detail.lastVerified')} <strong className="font-mono" dir="ltr">{entry.lastVerified}</strong></span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs transition-colors font-medium"
          >
            {t('detail.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
