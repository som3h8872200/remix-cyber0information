/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback, Suspense, lazy } from 'react';
import {
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
  useParams,
  useSearchParams,
  useLocation,
} from 'react-router-dom';
import { Search, Plus, X, Sparkles, Star, AlertTriangle, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  CyberEntry,
  LabProfile,
  OpenRouterConfig,
  Playbook,
  UserCollection,
} from './types/cyber';
import {
  loadEntries,
  saveEntries,
  loadOpenRouterConfig,
  saveOpenRouterConfig,
  loadLabProfiles,
  saveLabProfiles,
  loadActiveProfileId,
  saveActiveProfileId,
  loadFavorites,
  saveFavorites,
  loadCollections,
  saveCollections,
  loadPlaybooks,
  savePlaybooks,
  TargetVariables,
  DEFAULT_VARIABLES,
  exportEntriesToJson,
  exportEntriesToMarkdown,
  restoreDefaultsPreservingCustom,
  validateImportJson,
  applyImport,
  ImportValidationResult,
  loadQuarantineRecords,
  clearQuarantineRecords,
  exportQuarantineToJson,
  restoreBackupByKey,
  STORAGE_QUOTA_ERROR_EVENT,
} from './services/storage';
import { CATEGORY_LABELS, MITRE_PHASES } from './data/initialData';
import { Header } from './components/Header';
import { TargetBar } from './components/TargetBar';
import { EntryCard } from './components/EntryCard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { BottomNav } from './components/BottomNav';
import { ToastContainer, ToastItem } from './components/Toast';
import { ConfirmModal, ConfirmDialogState } from './components/ConfirmModal';
import { normalizeToolName } from './utils/tools';
import { createSearchIndex, searchEntries } from './utils/search';
import { UndoDeleteStack } from './utils/undoStack';
import { useTheme } from './hooks/useTheme';
import { setAppLanguage } from './i18n';
import { useFirebaseAuth } from './contexts/FirebaseAuthContext';
import {
  CloudSyncPreferences,
  loadCloudSyncPrefs,
  saveCloudSyncPrefs,
} from './services/syncPrefs';
import {
  ensurePrivateAccountDoc,
  loadCloudWorkspace,
  subscribeToCloudEntries,
  upsertCloudEntry,
  deleteCloudEntry,
  upsertCloudProfile,
  deleteCloudProfile,
  upsertCloudCollection,
  deleteCloudCollection,
  upsertCloudPlaybook,
  deleteCloudPlaybook,
  saveCloudWorkspaceState,
  downloadUserCloudDataJson,
  deleteAllUserCloudData,
  deleteUserAccountAndCloudData,
} from './services/firestoreSync';
import {
  EntryConflict,
  loadSyncMetadata,
  saveSyncMetadata,
  mergeCustomEntries,
  mergeDeletedIds,
} from './utils/syncMerge';
import type { ConflictResolutionChoice } from './components/SyncConflictModal';

const SyncConflictModal = lazy(() =>
  import('./components/SyncConflictModal').then((m) => ({ default: m.SyncConflictModal }))
);
const EntryDetailModal = lazy(() =>
  import('./components/EntryDetailModal').then((m) => ({ default: m.EntryDetailModal }))
);
const AiIngestModal = lazy(() =>
  import('./components/AiIngestModal').then((m) => ({ default: m.AiIngestModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const CommandPaletteModal = lazy(() =>
  import('./components/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal }))
);
const ImportPreviewModal = lazy(() =>
  import('./components/ImportPreviewModal').then((m) => ({ default: m.ImportPreviewModal }))
);
const MitreMatrixView = lazy(() =>
  import('./components/MitreMatrixView').then((m) => ({ default: m.MitreMatrixView }))
);
const ReverseShellBuilder = lazy(() =>
  import('./components/ReverseShellBuilder').then((m) => ({ default: m.ReverseShellBuilder }))
);
const ToolsDirectory = lazy(() =>
  import('./components/ToolsDirectory').then((m) => ({ default: m.ToolsDirectory }))
);
const CollectionsView = lazy(() =>
  import('./components/CollectionsView').then((m) => ({ default: m.CollectionsView }))
);
const PlaybooksView = lazy(() =>
  import('./components/PlaybooksView').then((m) => ({ default: m.PlaybooksView }))
);
const AboutPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.AboutPage }))
);
const AcceptableUsePage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.AcceptableUsePage }))
);
const PrivacyPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.PrivacyPage }))
);

/**
 * Helper route component for /entry/:id so closing navigates cleanly back.
 */
function EntryRouteModal({
  entries,
  onClose,
  ...rest
}: {
  entries: CyberEntry[];
  onClose: () => void;
  targetVars: TargetVariables;
  onUpdateEntry: (updated: CyberEntry) => void;
  onCloneEntry: (cloned: CyberEntry) => void;
  onRequestDelete: (id: string, title: string) => void;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  collections: UserCollection[];
  onAddToCollection: (collectionId: string, entryId: string) => void;
  playbooks: Playbook[];
  onAddToPlaybook: (playbookId: string, entryId: string) => void;
}) {
  const { id } = useParams<{ id: string }>();
  const entry = entries.find((e) => e.id === id) || null;

  if (!entry) {
    return <Navigate to="/" replace />;
  }

  return (
    <EntryDetailModal
      key={entry.id}
      entry={entry}
      onClose={onClose}
      targetVars={rest.targetVars}
      onUpdateEntry={rest.onUpdateEntry}
      onCloneEntry={rest.onCloneEntry}
      onRequestDelete={rest.onRequestDelete}
      isFavorite={rest.favorites.includes(entry.id)}
      onToggleFavorite={rest.onToggleFavorite}
      collections={rest.collections}
      onAddToCollection={rest.onAddToCollection}
      playbooks={rest.playbooks}
      onAddToPlaybook={rest.onAddToPlaybook}
    />
  );
}

export default function App() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme, cycleTheme } = useTheme();
  const { user, authReady } = useFirebaseAuth();

  // Main data states
  const [entries, setEntries] = useState<CyberEntry[]>(() => loadEntries());
  const [quarantineCount, setQuarantineCount] = useState<number>(() => loadQuarantineRecords().length);
  const [config, setConfig] = useState<OpenRouterConfig>(() => loadOpenRouterConfig());
  const [labProfiles, setLabProfiles] = useState<LabProfile[]>(() => loadLabProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => loadActiveProfileId());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [collections, setCollections] = useState<UserCollection[]>(() => loadCollections());
  const [playbooks, setPlaybooks] = useState<Playbook[]>(() => loadPlaybooks());
  const [syncPrefs, setSyncPrefs] = useState<CloudSyncPreferences>(() => loadCloudSyncPrefs());
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [isCloudActionLoading, setIsCloudActionLoading] = useState(false);
  const [cloudEntriesWarningCount, setCloudEntriesWarningCount] = useState<number | null>(null);
  const [syncConflicts, setSyncConflicts] = useState<EntryConflict[]>([]);

  const initialSyncMeta = useMemo(() => loadSyncMetadata(), []);
  const cloudEntryIdsRef = useRef<Set<string>>(new Set());
  const syncedUidRef = useRef<string | null>(null);
  const deletedBuiltinIdsRef = useRef<string[]>(initialSyncMeta.deletedBuiltinIds);
  const deletedCustomIdsRef = useRef<string[]>(initialSyncMeta.deletedCustomIds);

  const persistSyncMeta = useCallback(
    (uidToStamp?: string) => {
      const current = loadSyncMetadata();
      if (uidToStamp) {
        current.lastSyncedAtByUid[uidToStamp] = new Date().toISOString();
      }
      current.deletedCustomIds = deletedCustomIdsRef.current;
      current.deletedBuiltinIds = deletedBuiltinIdsRef.current;
      saveSyncMetadata(current);
    },
    []
  );

  // Derive active target variables from active lab profile
  const activeProfile = useMemo(
    () => labProfiles.find((p) => p.id === activeProfileId) || labProfiles[0],
    [labProfiles, activeProfileId]
  );

  const targetVars: TargetVariables = useMemo(() => {
    if (!activeProfile) return DEFAULT_VARIABLES;
    return {
      targetIp: activeProfile.targetIp,
      targetDomain: activeProfile.targetDomain,
      targetPort: activeProfile.targetPort,
      attackerIp: activeProfile.attackerIp,
      attackerPort: activeProfile.attackerPort,
      wordlistPath: activeProfile.wordlistPath,
    };
  }, [activeProfile]);

  // Modals & Command Palette
  const [isAiIngestOpen, setIsAiIngestOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [importPreviewResult, setImportPreviewResult] = useState<ImportValidationResult | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // URL-synced filters (on '/')
  const urlQuery = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('cat') || 'all';
  const selectedPhase = searchParams.get('phase') || 'all';
  const selectedOS = searchParams.get('os') || 'all';
  const selectedTool = searchParams.get('tool') || 'all';
  const filterCustomOnly = searchParams.get('custom') === '1';
  const filterFavoritesOnly = searchParams.get('fav') === '1';

  // Local immediate input state + 150ms debounced search query
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);

  // Keep searchInput synced when URL params change externally (e.g. reset filters, back button)
  useEffect(() => {
    setSearchInput(urlQuery);
    setDebouncedQuery(urlQuery);
  }, [urlQuery]);

  const updateFilterParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value || value === 'all' || value === '0') {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // 150ms debounce for search query & URL sync
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      if (location.pathname === '/' && searchInput !== urlQuery) {
        updateFilterParam('q', searchInput.trim() ? searchInput : null);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [searchInput, location.pathname, urlQuery, updateFilterParam]);

  // Undo delete stack & return navigation
  const undoStackRef = useRef<UndoDeleteStack>(new UndoDeleteStack());
  const returnPathRef = useRef<string>('/');

  // Persistence effects
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveOpenRouterConfig(config);
  }, [config]);

  useEffect(() => {
    saveLabProfiles(labProfiles);
  }, [labProfiles]);

  useEffect(() => {
    saveActiveProfileId(activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    saveCollections(collections);
  }, [collections]);

  useEffect(() => {
    savePlaybooks(playbooks);
  }, [playbooks]);

  useEffect(() => {
    saveCloudSyncPrefs(syncPrefs);
  }, [syncPrefs]);

  // Toast Helpers
  const addToast = useCallback(
    (
      message: string,
      type: 'success' | 'error' | 'info' = 'success',
      actionLabel?: string,
      onAction?: () => void
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newToast: ToastItem = { id, message, type, actionLabel, onAction };
      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, actionLabel ? 6500 : 3500);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Listen for localStorage quota exceeded errors and warn user clearly
  useEffect(() => {
    const handleQuotaError = () => {
      addToast(t('toast.storageQuotaError'), 'error');
    };
    window.addEventListener(STORAGE_QUOTA_ERROR_EVENT, handleQuotaError);
    return () => window.removeEventListener(STORAGE_QUOTA_ERROR_EVENT, handleQuotaError);
  }, [addToast, t]);

  const runCloudOp = useCallback(
    async (op: () => Promise<void>) => {
      try {
        await op();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Quota exceeded') || msg.includes('resource-exhausted')) {
          addToast(t('firebase.quotaError'), 'error');
        }
      }
    },
    [addToast, t]
  );

  const syncWorkspaceWithCloud = useCallback(
    async (showSuccessToast = false, overridePrefs?: CloudSyncPreferences) => {
      const effectivePrefs = overridePrefs || syncPrefs;
      if (!authReady || !user || !user.emailVerified || !effectivePrefs.enabled) {
        if (showSuccessToast && !effectivePrefs.enabled) {
          addToast(t('firebase.syncDisabledToast'), 'info');
        }
        return;
      }
      setIsCloudSyncing(true);
      try {
        await ensurePrivateAccountDoc(user, effectivePrefs);
        const cloud = await loadCloudWorkspace(user.uid, effectivePrefs);
        const syncMeta = loadSyncMetadata();
        const lastSyncedAt = syncMeta.lastSyncedAtByUid[user.uid] || null;

        const deletedBuiltinIds = mergeDeletedIds(
          deletedBuiltinIdsRef.current,
          cloud.workspace?.deletedBuiltinIds || [],
          200
        );
        deletedBuiltinIdsRef.current = deletedBuiltinIds;
        const deletedBuiltinSet = new Set(deletedBuiltinIds);

        const mergedDeletedCustomIds = mergeDeletedIds(
          deletedCustomIdsRef.current,
          cloud.workspace?.deletedCustomIds || [],
          500
        );
        deletedCustomIdsRef.current = mergedDeletedCustomIds;

        if (effectivePrefs.types.customEntries) {
          const mergeRes = mergeCustomEntries({
            localEntries: entries,
            cloudEntries: cloud.entries,
            deletedCustomIds: mergedDeletedCustomIds,
            lastSyncedAt,
          });

          // Remove any tombstoned custom entries lingering in cloud
          for (const idToDelete of mergeRes.cloudIdsToDelete) {
            await deleteCloudEntry(user.uid, idToDelete, effectivePrefs);
          }

          // Upload local-only or newer-local entries
          for (const itemToUpload of mergeRes.toUploadToCloud) {
            const knownExists = cloud.entries.some((ce) => ce.id === itemToUpload.id);
            await upsertCloudEntry(user.uid, itemToUpload, knownExists, effectivePrefs);
          }

          cloudEntryIdsRef.current = new Set(
            mergeRes.mergedCustomEntries.map((e) => e.id)
          );

          if (mergeRes.conflicts.length > 0) {
            setSyncConflicts(mergeRes.conflicts);
          }

          if (cloud.entriesCountExceededLimit || mergeRes.mergedCustomEntries.length > 2000) {
            const totalCount = mergeRes.mergedCustomEntries.length;
            setCloudEntriesWarningCount(totalCount);
            addToast(t('firebase.tooManyEntriesTitle', { count: totalCount }), 'info');
          } else {
            setCloudEntriesWarningCount(null);
          }

          setEntries((prev) => {
            const customIds = new Set(mergeRes.mergedCustomEntries.map((e) => e.id));
            const deletedCustomSet = new Set(mergedDeletedCustomIds);
            const builtins = prev.filter(
              (e) =>
                !e.isCustom &&
                !customIds.has(e.id) &&
                !deletedBuiltinSet.has(e.id) &&
                !deletedCustomSet.has(e.id)
            );
            return [...mergeRes.mergedCustomEntries, ...builtins];
          });
        }

        // Merge favorites & activeProfileId only when enabled
        const mergedFavorites = effectivePrefs.types.favorites
          ? Array.from(new Set([...(cloud.workspace?.favorites || []), ...favorites])).slice(0, 500)
          : favorites;
        if (effectivePrefs.types.favorites) {
          setFavorites(mergedFavorites);
        }

        const nextActiveProfileId =
          effectivePrefs.types.labProfiles && cloud.workspace?.activeProfileId
            ? cloud.workspace.activeProfileId
            : activeProfileId;
        if (effectivePrefs.types.labProfiles && cloud.workspace?.activeProfileId) {
          setActiveProfileId(cloud.workspace.activeProfileId);
        }

        const cloudDeletedCustomCount = cloud.workspace?.deletedCustomIds?.length || 0;
        const cloudDeletedBuiltinCount = cloud.workspace?.deletedBuiltinIds?.length || 0;
        if (
          !cloud.workspace ||
          (effectivePrefs.types.favorites &&
            mergedFavorites.length !== (cloud.workspace.favorites || []).length) ||
          mergedDeletedCustomIds.length !== cloudDeletedCustomCount ||
          deletedBuiltinIds.length !== cloudDeletedBuiltinCount
        ) {
          await saveCloudWorkspaceState(
            user.uid,
            {
              activeProfileId: nextActiveProfileId,
              favorites: mergedFavorites,
              deletedBuiltinIds,
              deletedCustomIds: mergedDeletedCustomIds,
            },
            effectivePrefs
          );
        }

        // Merge Lab Profiles only when explicitly enabled
        if (effectivePrefs.types.labProfiles) {
          const cloudProfileMap = new Map(cloud.profiles.map((p) => [p.id, p]));
          const localOnlyProfiles = labProfiles.filter((p) => !cloudProfileMap.has(p.id));
          for (const p of localOnlyProfiles) {
            await upsertCloudProfile(user.uid, p, effectivePrefs);
          }
          if (cloud.profiles.length > 0 || localOnlyProfiles.length > 0) {
            setLabProfiles([...cloud.profiles, ...localOnlyProfiles]);
          }
        }

        // Merge Collections
        if (effectivePrefs.types.collections) {
          const cloudColMap = new Map(cloud.collections.map((c) => [c.id, c]));
          const localOnlyCols = collections.filter((c) => !cloudColMap.has(c.id));
          for (const c of localOnlyCols) {
            await upsertCloudCollection(user.uid, c, effectivePrefs);
          }
          if (cloud.collections.length > 0 || localOnlyCols.length > 0) {
            setCollections([...cloud.collections, ...localOnlyCols]);
          }
        }

        // Merge Playbooks
        if (effectivePrefs.types.playbooks) {
          const cloudPbMap = new Map(cloud.playbooks.map((p) => [p.id, p]));
          const localOnlyPbs = playbooks.filter((p) => !cloudPbMap.has(p.id));
          for (const p of localOnlyPbs) {
            await upsertCloudPlaybook(user.uid, p, effectivePrefs);
          }
          if (cloud.playbooks.length > 0 || localOnlyPbs.length > 0) {
            setPlaybooks([...cloud.playbooks, ...localOnlyPbs]);
          }
        }

        persistSyncMeta(user.uid);

        if (showSuccessToast) {
          addToast(t('firebase.syncSuccess'), 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Quota exceeded') || msg.includes('resource-exhausted')) {
          addToast(t('firebase.quotaError'), 'error');
        }
      } finally {
        setIsCloudSyncing(false);
      }
    },
    [
      authReady,
      user,
      syncPrefs,
      entries,
      favorites,
      activeProfileId,
      labProfiles,
      collections,
      playbooks,
      addToast,
      t,
    ]
  );

  const handleExportMyCloudData = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setIsCloudActionLoading(true);
    try {
      await downloadUserCloudDataJson(user.uid);
      addToast(t('firebase.exportCloudSuccess'), 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Quota exceeded') || msg.includes('resource-exhausted')) {
        addToast(t('firebase.quotaError'), 'error');
      } else {
        addToast(t('toast.fileReadError'), 'error');
      }
    } finally {
      setIsCloudActionLoading(false);
    }
  }, [user, addToast, t]);

  const handleRequestDeleteCloudData = useCallback(() => {
    if (!user || !user.emailVerified) return;
    setConfirmDialog({
      isOpen: true,
      title: t('firebase.deleteCloudDataTitle'),
      message: t('firebase.deleteCloudDataMsg'),
      detail: t('firebase.deleteCloudDataDetail'),
      confirmLabel: t('firebase.deleteCloudDataBtn'),
      isDestructive: true,
      requireTypedText: 'DELETE',
      onConfirm: () => {
        setIsCloudActionLoading(true);
        void deleteAllUserCloudData(user.uid)
          .then(({ deletedCount }) => {
            cloudEntryIdsRef.current.clear();
            syncedUidRef.current = null;
            const meta = loadSyncMetadata();
            delete meta.lastSyncedAtByUid[user.uid];
            saveSyncMetadata(meta);
            setSyncPrefs((prev) => ({ ...prev, enabled: false }));
            addToast(t('firebase.deleteCloudDataSuccess', { count: deletedCount }), 'success');
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : String(err);
            if (msg.includes('Quota exceeded') || msg.includes('resource-exhausted')) {
              addToast(t('firebase.quotaError'), 'error');
            } else {
              addToast(t('firebase.deleteAccountError'), 'error');
            }
          })
          .finally(() => {
            setIsCloudActionLoading(false);
          });
      },
    });
  }, [user, addToast, t]);

  const handleRequestDeleteAccount = useCallback(() => {
    if (!user) return;
    setConfirmDialog({
      isOpen: true,
      title: t('firebase.deleteAccountTitle'),
      message: t('firebase.deleteAccountMsg'),
      detail: t('firebase.deleteAccountDetail'),
      confirmLabel: t('firebase.deleteAccountBtn'),
      isDestructive: true,
      requireTypedText: 'DELETE',
      onConfirm: () => {
        setIsCloudActionLoading(true);
        void deleteUserAccountAndCloudData(user)
          .then(() => {
            cloudEntryIdsRef.current.clear();
            syncedUidRef.current = null;
            const meta = loadSyncMetadata();
            delete meta.lastSyncedAtByUid[user.uid];
            saveSyncMetadata(meta);
            setSyncPrefs((prev) => ({ ...prev, enabled: false }));
            setIsSettingsOpen(false);
            addToast(t('firebase.deleteAccountSuccess'), 'success');
          })
          .catch(() => {
            addToast(t('firebase.deleteAccountError'), 'error');
          })
          .finally(() => {
            setIsCloudActionLoading(false);
          });
      },
    });
  }, [user, addToast, t]);

  // Initial one-time cloud hydration per sign-in ONLY when cloud sync is explicitly enabled
  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified || !syncPrefs.enabled) {
      syncedUidRef.current = null;
      cloudEntryIdsRef.current.clear();
      return;
    }
    if (syncedUidRef.current !== user.uid) {
      syncedUidRef.current = user.uid;
      void syncWorkspaceWithCloud(false);
    }
  }, [authReady, user, syncPrefs.enabled, syncWorkspaceWithCloud]);

  // Live Firestore entries subscription (gated on authReady + verified user + opt-in customEntries sync)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !syncPrefs.enabled || !syncPrefs.types.customEntries) {
      return;
    }
    const unsubscribe = subscribeToCloudEntries(
      user.uid,
      (cloudCustomEntries, exceededLimit) => {
        const nextCloudIds = new Set(cloudCustomEntries.map((e) => e.id));
        const removedFromCloudIds: string[] = [];
        cloudEntryIdsRef.current.forEach((prevId) => {
          if (!nextCloudIds.has(prevId)) {
            removedFromCloudIds.push(prevId);
          }
        });
        if (removedFromCloudIds.length > 0) {
          deletedCustomIdsRef.current = mergeDeletedIds(
            deletedCustomIdsRef.current,
            removedFromCloudIds,
            500
          );
          persistSyncMeta();
        }
        cloudEntryIdsRef.current = nextCloudIds;

        if (exceededLimit) {
          setCloudEntriesWarningCount(cloudCustomEntries.length);
        }

        const lastSyncedAt = loadSyncMetadata().lastSyncedAtByUid[user.uid] || null;
        setEntries((prev) => {
          const mergeRes = mergeCustomEntries({
            localEntries: prev,
            cloudEntries: cloudCustomEntries,
            deletedCustomIds: deletedCustomIdsRef.current,
            lastSyncedAt,
          });
          if (mergeRes.conflicts.length > 0) {
            setSyncConflicts((existingConflicts) => {
              const seen = new Set(existingConflicts.map((c) => c.id));
              const added = mergeRes.conflicts.filter((c) => !seen.has(c.id));
              return added.length > 0 ? [...existingConflicts, ...added] : existingConflicts;
            });
          }
          const customIds = new Set(mergeRes.mergedCustomEntries.map((e) => e.id));
          const deletedBuiltinSet = new Set(deletedBuiltinIdsRef.current);
          const builtins = prev.filter(
            (e) => !e.isCustom && !customIds.has(e.id) && !deletedBuiltinSet.has(e.id)
          );
          return [...mergeRes.mergedCustomEntries, ...builtins];
        });
      },
      syncPrefs
    );
    return unsubscribe;
  }, [authReady, user, syncPrefs]);

  const handleUpdateTargetVars = useCallback(
    (nextVars: TargetVariables) => {
      const targetId = activeProfile?.id || activeProfileId;
      let updatedProfile: LabProfile | null = null;
      setLabProfiles((prev) =>
        prev.map((p) => {
          if (p.id === targetId) {
            updatedProfile = { ...p, ...nextVars };
            return updatedProfile;
          }
          return p;
        })
      );
      if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.labProfiles && updatedProfile) {
        const profileToSync = updatedProfile;
        void runCloudOp(() => upsertCloudProfile(user.uid, profileToSync, syncPrefs));
      }
    },
    [activeProfile, activeProfileId, user, syncPrefs, runCloudOp]
  );

  // Global keyboard shortcuts: Ctrl+K / Cmd+K (Command Palette) & '/' (Search focus)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        const searchInputEl = document.getElementById('main-search-input');
        if (searchInputEl) {
          e.preventDefault();
          (searchInputEl as HTMLInputElement).focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Language switcher
  const handleToggleLanguage = useCallback(() => {
    const nextLang = i18n.language === 'en' ? 'ar' : 'en';
    setAppLanguage(nextLang);
  }, [i18n.language]);

  // Stats
  const totalCommandsCount = useMemo(
    () => entries.reduce((acc, curr) => acc + (curr.commands?.length || 0), 0),
    [entries]
  );

  const uniqueToolsCount = useMemo(
    () => new Set(entries.map((e) => normalizeToolName(e.tool))).size,
    [entries]
  );

  const customNotesCount = useMemo(
    () => entries.filter((e) => e.isCustom).length,
    [entries]
  );

  const allToolsList = useMemo(
    () => Array.from(new Set(entries.map((e) => normalizeToolName(e.tool)))).sort(),
    [entries]
  );

  // MiniSearch Index
  const searchIndex = useMemo(() => createSearchIndex(entries), [entries]);

  // Filtered + Ranked Entries
  const { filteredEntries, matchedTerms } = useMemo(() => {
    let candidateEntries = entries;
    let terms: string[] = [];

    if (debouncedQuery.trim() !== '') {
      const searchResult = searchEntries(searchIndex, entries, debouncedQuery);
      candidateEntries = searchResult.entries;
      terms = searchResult.matchedTerms;
    }

    const filtered = candidateEntries.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedPhase !== 'all' && item.phase !== selectedPhase) return false;
      if (selectedOS !== 'all') {
        if (selectedOS === 'Cloud') {
          if (item.targetOS !== 'Cloud') return false;
        } else if (item.targetOS !== selectedOS && item.targetOS !== 'Cross-Platform') {
          return false;
        }
      }
      if (selectedTool !== 'all' && normalizeToolName(item.tool) !== selectedTool) return false;
      if (filterCustomOnly && !item.isCustom) return false;
      if (filterFavoritesOnly && !favorites.includes(item.id)) return false;
      return true;
    });

    return { filteredEntries: filtered, matchedTerms: terms };
  }, [
    entries,
    searchIndex,
    debouncedQuery,
    selectedCategory,
    selectedPhase,
    selectedOS,
    selectedTool,
    filterCustomOnly,
    filterFavoritesOnly,
    favorites,
  ]);

  // Open entry detail via React Router
  const openEntryDetail = useCallback(
    (entry: CyberEntry) => {
      if (!location.pathname.startsWith('/entry/')) {
        returnPathRef.current = `${location.pathname}${location.search}`;
      }
      navigate(`/entry/${encodeURIComponent(entry.id)}`);
    },
    [location.pathname, location.search, navigate]
  );

  const closeEntryDetail = useCallback(() => {
    navigate(returnPathRef.current || '/');
  }, [navigate]);

  // CRUD Handlers
  const handleSaveEntry = (newEntry: CyberEntry) => {
    deletedCustomIdsRef.current = deletedCustomIdsRef.current.filter((id) => id !== newEntry.id);
    persistSyncMeta();
    setEntries((prev) => [newEntry, ...prev]);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
      void runCloudOp(async () => {
        await upsertCloudEntry(user.uid, newEntry, false, syncPrefs);
        cloudEntryIdsRef.current.add(newEntry.id);
        persistSyncMeta(user.uid);
      });
    }
    addToast(t('toast.entrySaved', { title: newEntry.title }));
    navigate(`/entry/${encodeURIComponent(newEntry.id)}`);
  };

  const handleUpdateEntry = (updated: CyberEntry) => {
    const withFreshTs: CyberEntry = { ...updated, updatedAt: new Date().toISOString() };
    setEntries((prev) => prev.map((e) => (e.id === withFreshTs.id ? withFreshTs : e)));
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
      const knownExists = cloudEntryIdsRef.current.has(withFreshTs.id);
      void runCloudOp(async () => {
        await upsertCloudEntry(user.uid, withFreshTs, knownExists, syncPrefs);
        cloudEntryIdsRef.current.add(withFreshTs.id);
        persistSyncMeta(user.uid);
      });
    }
    addToast(t('toast.entryUpdated'));
  };

  const handleCloneEntry = (cloned: CyberEntry) => {
    deletedCustomIdsRef.current = deletedCustomIdsRef.current.filter((id) => id !== cloned.id);
    persistSyncMeta();
    setEntries((prev) => [cloned, ...prev]);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
      void runCloudOp(async () => {
        await upsertCloudEntry(user.uid, cloned, false, syncPrefs);
        cloudEntryIdsRef.current.add(cloned.id);
        persistSyncMeta(user.uid);
      });
    }
    addToast(t('toast.entryCloned', { title: cloned.title }));
    navigate(`/entry/${encodeURIComponent(cloned.id)}`);
  };

  const handleRequestDelete = (id: string, title: string) => {
    const entryToDelete = entries.find((e) => e.id === id);
    if (!entryToDelete) return;

    setConfirmDialog({
      isOpen: true,
      title: t('toast.confirmDeleteTitle'),
      message: t('toast.confirmDeleteMsg', { title }),
      detail: t('toast.confirmDeleteDetail'),
      confirmLabel: t('toast.confirmDeleteBtn'),
      isDestructive: true,
      onConfirm: () => {
        const undoToken = undoStackRef.current.push(entryToDelete);
        setEntries((prev) => prev.filter((e) => e.id !== id));
        if (location.pathname === `/entry/${encodeURIComponent(id)}`) {
          navigate(returnPathRef.current || '/');
        }

        const isCustomTarget = cloudEntryIdsRef.current.has(id) || Boolean(entryToDelete.isCustom);
        if (isCustomTarget) {
          deletedCustomIdsRef.current = mergeDeletedIds(deletedCustomIdsRef.current, [id], 500);
        } else {
          deletedBuiltinIdsRef.current = mergeDeletedIds(deletedBuiltinIdsRef.current, [id], 200);
        }
        persistSyncMeta();

        if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
          if (isCustomTarget) {
            void runCloudOp(async () => {
              await deleteCloudEntry(user.uid, id, syncPrefs);
              cloudEntryIdsRef.current.delete(id);
              await saveCloudWorkspaceState(
                user.uid,
                {
                  activeProfileId,
                  favorites,
                  deletedBuiltinIds: deletedBuiltinIdsRef.current,
                  deletedCustomIds: deletedCustomIdsRef.current,
                },
                syncPrefs
              );
              persistSyncMeta(user.uid);
            });
          } else {
            void runCloudOp(async () => {
              await saveCloudWorkspaceState(
                user.uid,
                {
                  activeProfileId,
                  favorites,
                  deletedBuiltinIds: deletedBuiltinIdsRef.current,
                  deletedCustomIds: deletedCustomIdsRef.current,
                },
                syncPrefs
              );
              persistSyncMeta(user.uid);
            });
          }
        }

        addToast(
          t('toast.entryDeleted', { title }),
          'info',
          t('toast.undoBtn'),
          () => {
            const restored = undoStackRef.current.restoreByToken(undoToken);
            if (restored) {
              setEntries((prev) => [restored, ...prev]);
              if (restored.isCustom) {
                deletedCustomIdsRef.current = deletedCustomIdsRef.current.filter(
                  (dId) => dId !== restored.id
                );
              } else {
                deletedBuiltinIdsRef.current = deletedBuiltinIdsRef.current.filter(
                  (dId) => dId !== restored.id
                );
              }
              persistSyncMeta();

              if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
                if (restored.isCustom) {
                  void runCloudOp(async () => {
                    await upsertCloudEntry(user.uid, restored, false, syncPrefs);
                    cloudEntryIdsRef.current.add(restored.id);
                    await saveCloudWorkspaceState(
                      user.uid,
                      {
                        activeProfileId,
                        favorites,
                        deletedBuiltinIds: deletedBuiltinIdsRef.current,
                        deletedCustomIds: deletedCustomIdsRef.current,
                      },
                      syncPrefs
                    );
                    persistSyncMeta(user.uid);
                  });
                } else {
                  void runCloudOp(async () => {
                    await saveCloudWorkspaceState(
                      user.uid,
                      {
                        activeProfileId,
                        favorites,
                        deletedBuiltinIds: deletedBuiltinIdsRef.current,
                        deletedCustomIds: deletedCustomIdsRef.current,
                      },
                      syncPrefs
                    );
                    persistSyncMeta(user.uid);
                  });
                }
              }
              addToast(t('toast.entryRestored', { title: restored.title }), 'success');
            }
          }
        );
      },
    });
  };

  const handleResolveSyncConflict = useCallback(
    async (entryId: string, choice: ConflictResolutionChoice) => {
      const conflict = syncConflicts.find((c) => c.id === entryId);
      if (!conflict) return;

      const nowIso = new Date().toISOString();

      if (choice === 'keep-local') {
        const winningLocal: CyberEntry = { ...conflict.localEntry, updatedAt: nowIso };
        setEntries((prev) => prev.map((e) => (e.id === entryId ? winningLocal : e)));
        if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
          await runCloudOp(async () => {
            await upsertCloudEntry(user.uid, winningLocal, true, syncPrefs);
            cloudEntryIdsRef.current.add(winningLocal.id);
            persistSyncMeta(user.uid);
          });
        }
      } else if (choice === 'keep-cloud') {
        setEntries((prev) => prev.map((e) => (e.id === entryId ? conflict.cloudEntry : e)));
        if (user && user.emailVerified) {
          persistSyncMeta(user.uid);
        }
      } else if (choice === 'save-both') {
        const clonedLocal: CyberEntry = {
          ...conflict.localEntry,
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `${conflict.localEntry.title} (Local Copy)`,
          isCustom: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setEntries((prev) => [
          clonedLocal,
          ...prev.map((e) => (e.id === entryId ? conflict.cloudEntry : e)),
        ]);
        if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
          await runCloudOp(async () => {
            await upsertCloudEntry(user.uid, clonedLocal, false, syncPrefs);
            cloudEntryIdsRef.current.add(clonedLocal.id);
            persistSyncMeta(user.uid);
          });
        }
      }

      setSyncConflicts((prev) => prev.filter((c) => c.id !== entryId));
      addToast(t('firebase.conflictResolvedToast'), 'success');
    },
    [syncConflicts, user, syncPrefs, runCloudOp, persistSyncMeta, addToast, t]
  );

  const handleRequestResetDefaults = () => {
    setConfirmDialog({
      isOpen: true,
      title: t('toast.restoreDefaultsTitle'),
      message: t('toast.restoreDefaultsMsg'),
      detail: t('toast.restoreDefaultsDetail', { count: customNotesCount }),
      confirmLabel: t('toast.restoreDefaultsBtn'),
      isDestructive: false,
      onConfirm: () => {
        const { updatedEntries, customPreservedCount } = restoreDefaultsPreservingCustom(entries);
        setEntries(updatedEntries);
        deletedBuiltinIdsRef.current = [];
        if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
          void runCloudOp(() =>
            saveCloudWorkspaceState(
              user.uid,
              {
                activeProfileId,
                favorites,
                deletedBuiltinIds: [],
              },
              syncPrefs
            )
          );
        }
        setIsSettingsOpen(false);
        addToast(t('toast.restoreDefaultsSuccess', { count: customPreservedCount }));
      },
    });
  };

  const handleRestoreBackup = (backupKey: string) => {
    const res = restoreBackupByKey(backupKey);
    if (res.success && res.entries) {
      setEntries(res.entries);
      setQuarantineCount(loadQuarantineRecords().length);
      if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
        const customToSync = res.entries.filter((e) => e.isCustom).slice(0, 50);
        void runCloudOp(async () => {
          for (const item of customToSync) {
            await upsertCloudEntry(user.uid, item, cloudEntryIdsRef.current.has(item.id), syncPrefs);
            cloudEntryIdsRef.current.add(item.id);
          }
        });
      }
      setIsSettingsOpen(false);
      addToast(t('settings.restoreBackupSuccess', { count: res.entries.length }), 'success');
    } else {
      addToast(t('settings.restoreBackupError'), 'error');
    }
  };

  const handleSelectImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const validationResult = validateImportJson(content, entries);
      setImportPreviewResult(validationResult);
      setIsImportModalOpen(true);
    };
    reader.onerror = () => {
      addToast(t('toast.fileReadError'), 'error');
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = (mode: 'merge' | 'replace') => {
    if (!importPreviewResult || !importPreviewResult.isValid) return;

    const { updatedEntries } = applyImport(
      importPreviewResult.allParsedEntries,
      entries,
      mode
    );

    setEntries(updatedEntries);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.customEntries) {
      const itemsToUpload = (
        mode === 'merge' ? importPreviewResult.newEntries : updatedEntries.filter((e) => e.isCustom)
      ).slice(0, 100);
      void runCloudOp(async () => {
        for (const item of itemsToUpload) {
          await upsertCloudEntry(user.uid, item, cloudEntryIdsRef.current.has(item.id), syncPrefs);
          cloudEntryIdsRef.current.add(item.id);
        }
      });
    }
    setIsImportModalOpen(false);
    setIsSettingsOpen(false);
    addToast(
      mode === 'merge'
        ? t('toast.importMerged', { count: importPreviewResult.newCount })
        : t('toast.importReplaced', { count: importPreviewResult.totalRecords })
    );
  };

  // Lab Profile Handlers
  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.labProfiles) {
      void runCloudOp(() =>
        saveCloudWorkspaceState(
          user.uid,
          {
            activeProfileId: id,
            favorites,
            deletedBuiltinIds: deletedBuiltinIdsRef.current,
          },
          syncPrefs
        )
      );
    }
  };

  const handleCreateProfile = (name: string) => {
    const newProfile: LabProfile = {
      id: `profile-${Date.now()}`,
      name,
      ...targetVars,
    };
    setLabProfiles((prev) => [...prev, newProfile]);
    setActiveProfileId(newProfile.id);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.labProfiles) {
      void runCloudOp(async () => {
        await upsertCloudProfile(user.uid, newProfile, syncPrefs);
        await saveCloudWorkspaceState(
          user.uid,
          {
            activeProfileId: newProfile.id,
            favorites,
            deletedBuiltinIds: deletedBuiltinIdsRef.current,
          },
          syncPrefs
        );
      });
    }
    addToast(t('toast.profileCreated', { name }));
  };

  const handleDeleteProfile = (id: string) => {
    if (labProfiles.length <= 1) return;
    const remaining = labProfiles.filter((p) => p.id !== id);
    setLabProfiles(remaining);
    const nextActiveId = activeProfileId === id && remaining[0] ? remaining[0].id : activeProfileId;
    if (nextActiveId !== activeProfileId) {
      setActiveProfileId(nextActiveId);
    }
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.labProfiles) {
      void runCloudOp(async () => {
        await deleteCloudProfile(user.uid, id, syncPrefs);
        if (nextActiveId !== activeProfileId) {
          await saveCloudWorkspaceState(
            user.uid,
            {
              activeProfileId: nextActiveId,
              favorites,
              deletedBuiltinIds: deletedBuiltinIdsRef.current,
            },
            syncPrefs
          );
        }
      });
    }
    addToast(t('toast.profileDeleted'), 'info');
  };

  // Favorites & Collections Handlers
  const handleToggleFavorite = (id: string) => {
    const nextFavs = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [id, ...favorites];
    setFavorites(nextFavs);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.favorites) {
      void runCloudOp(() =>
        saveCloudWorkspaceState(
          user.uid,
          {
            activeProfileId,
            favorites: nextFavs,
            deletedBuiltinIds: deletedBuiltinIdsRef.current,
          },
          syncPrefs
        )
      );
    }
  };

  const handleCreateCollection = (name: string, description?: string) => {
    const now = new Date().toISOString();
    const newCol: UserCollection = {
      id: `col-${Date.now()}`,
      name,
      description,
      entryIds: [],
      createdAt: now,
      updatedAt: now,
    };
    setCollections((prev) => [newCol, ...prev]);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.collections) {
      void runCloudOp(() => upsertCloudCollection(user.uid, newCol, syncPrefs));
    }
    addToast(t('toast.collectionCreated', { name }));
  };

  const handleRenameCollection = (id: string, name: string) => {
    let updatedCol: UserCollection | null = null;
    setCollections((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          updatedCol = { ...c, name, updatedAt: new Date().toISOString() };
          return updatedCol;
        }
        return c;
      })
    );
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.collections && updatedCol) {
      const colToSync = updatedCol;
      void runCloudOp(() => upsertCloudCollection(user.uid, colToSync, syncPrefs));
    }
  };

  const handleDeleteCollection = (id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.collections) {
      void runCloudOp(() => deleteCloudCollection(user.uid, id, syncPrefs));
    }
    addToast(t('toast.collectionDeleted'), 'info');
  };

  const handleAddToCollection = (collectionId: string, entryId: string) => {
    let updatedCol: UserCollection | null = null;
    setCollections((prev) =>
      prev.map((c) => {
        if (c.id !== collectionId) return c;
        if (c.entryIds.includes(entryId)) return c;
        updatedCol = {
          ...c,
          entryIds: [...c.entryIds, entryId],
          updatedAt: new Date().toISOString(),
        };
        return updatedCol;
      })
    );
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.collections && updatedCol) {
      const colToSync = updatedCol;
      void runCloudOp(() => upsertCloudCollection(user.uid, colToSync, syncPrefs));
    }
    addToast(t('toast.addedToCollection'));
  };

  const handleRemoveFromCollection = (collectionId: string, entryId: string) => {
    let updatedCol: UserCollection | null = null;
    setCollections((prev) =>
      prev.map((c) => {
        if (c.id !== collectionId) return c;
        updatedCol = {
          ...c,
          entryIds: c.entryIds.filter((id) => id !== entryId),
          updatedAt: new Date().toISOString(),
        };
        return updatedCol;
      })
    );
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.collections && updatedCol) {
      const colToSync = updatedCol;
      void runCloudOp(() => upsertCloudCollection(user.uid, colToSync, syncPrefs));
    }
  };

  // Playbook Handlers
  const handleCreatePlaybook = (title: string, description?: string) => {
    const now = new Date().toISOString();
    const newPb: Playbook = {
      id: `pb-${Date.now()}`,
      title,
      description,
      steps: [],
      createdAt: now,
      updatedAt: now,
    };
    setPlaybooks((prev) => [newPb, ...prev]);
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.playbooks) {
      void runCloudOp(() => upsertCloudPlaybook(user.uid, newPb, syncPrefs));
    }
    addToast(t('toast.playbookCreated', { title }));
  };

  const handleUpdatePlaybook = (updated: Playbook) => {
    setPlaybooks((prev) => prev.map((pb) => (pb.id === updated.id ? updated : pb)));
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.playbooks) {
      void runCloudOp(() => upsertCloudPlaybook(user.uid, updated, syncPrefs));
    }
  };

  const handleDeletePlaybook = (id: string) => {
    setPlaybooks((prev) => prev.filter((pb) => pb.id !== id));
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.playbooks) {
      void runCloudOp(() => deleteCloudPlaybook(user.uid, id, syncPrefs));
    }
    addToast(t('toast.playbookDeleted'), 'info');
  };

  const handleAddToPlaybook = (playbookId: string, entryId: string) => {
    let updatedPb: Playbook | null = null;
    setPlaybooks((prev) =>
      prev.map((pb) => {
        if (pb.id !== playbookId) return pb;
        updatedPb = {
          ...pb,
          steps: [
            ...pb.steps,
            {
              id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              entryId,
              note: '',
              completed: false,
            },
          ],
          updatedAt: new Date().toISOString(),
        };
        return updatedPb;
      })
    );
    if (user && user.emailVerified && syncPrefs.enabled && syncPrefs.types.playbooks && updatedPb) {
      const pbToSync = updatedPb;
      void runCloudOp(() => upsertCloudPlaybook(user.uid, pbToSync, syncPrefs));
    }
    addToast(t('toast.addedToPlaybook'));
  };

  // Render Entries Database Home View (shared by `/` and `/entry/:id`)
  const renderEntriesView = () => (
    <div className="space-y-6">
      {/* Hero / Mission Banner */}
      <div className="p-5 md:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm transition-colors">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
            <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold" dir="ltr">
              {t('app.version')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('app.tagline')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('app.poweredBy')}</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t('app.heroTitle')}
          </h1>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('app.heroDesc')}
          </p>
        </div>

        {/* Stats Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-3 shrink-0">
          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              {entries.length}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t('stats.entries')}</div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400 font-mono tabular-nums">
              {totalCommandsCount}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t('stats.commands')}</div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xl font-bold text-purple-600 dark:text-purple-400 font-mono tabular-nums">
              {uniqueToolsCount}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t('stats.tools')}</div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
              {customNotesCount}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t('stats.custom')}</div>
          </div>
        </div>
      </div>

      {/* Interactive Search & Filter Controls */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute end-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="main-search-input"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('search.placeholder')}
              aria-label={t('common.search')}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 focus:border-emerald-500 rounded-xl pe-10 ps-10 py-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-colors shadow-sm text-start"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedQuery('');
                  updateFilterParam('q', null);
                }}
                aria-label={t('search.clear')}
                className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsAiIngestOpen(true)}
            aria-label={t('nav.aiIngest')}
            className="hidden sm:flex items-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-bold text-xs md:text-sm transition-colors shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t('nav.aiIngestShort')}</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {Object.keys(CATEGORY_LABELS).map((catKey) => {
            const isActive = selectedCategory === catKey;
            const count =
              catKey === 'all'
                ? entries.length
                : entries.filter((e) => e.category === catKey).length;
            return (
              <button
                type="button"
                key={catKey}
                onClick={() => updateFilterParam('cat', catKey)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800/80'
                }`}
              >
                <span>{t(`categories.${catKey}`)}</span>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-slate-900/80' : 'text-slate-500 dark:text-slate-400'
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
            <select
              value={selectedTool}
              onChange={(e) => updateFilterParam('tool', e.target.value)}
              aria-label={t('search.allTools')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500 text-xs"
            >
              <option value="all">
                {t('search.allTools')} ({allToolsList.length})
              </option>
              {allToolsList.map((tool) => (
                <option key={tool} value={tool}>
                  {tool}
                </option>
              ))}
            </select>

            <select
              value={selectedPhase}
              onChange={(e) => updateFilterParam('phase', e.target.value)}
              aria-label={t('search.allPhases')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500 text-xs"
            >
              <option value="all">
                {t('search.allPhases')} ({MITRE_PHASES.length})
              </option>
              {MITRE_PHASES.map((phase) => (
                <option key={phase} value={phase}>
                  {t(`phases.${phase}`, { defaultValue: phase })} ({phase})
                </option>
              ))}
            </select>

            <select
              value={selectedOS}
              onChange={(e) => updateFilterParam('os', e.target.value)}
              aria-label={t('search.allOS')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500 text-xs"
            >
              <option value="all">{t('search.allOS')}</option>
              <option value="Linux">Linux</option>
              <option value="Windows">Windows</option>
              <option value="Web">Web</option>
              <option value="Network">Network</option>
              <option value="Cloud">Cloud</option>
              <option value="Cross-Platform">Cross-Platform</option>
            </select>

            <button
              type="button"
              onClick={() => updateFilterParam('custom', filterCustomOnly ? null : '1')}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                filterCustomOnly
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('search.customOnly')} ({customNotesCount})
            </button>

            <button
              type="button"
              onClick={() => updateFilterParam('fav', filterFavoritesOnly ? null : '1')}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1 ${
                filterFavoritesOnly
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>
                {t('search.favoritesOnly')} ({favorites.length})
              </span>
            </button>
          </div>

          {(selectedCategory !== 'all' ||
            selectedPhase !== 'all' ||
            selectedOS !== 'all' ||
            selectedTool !== 'all' ||
            filterCustomOnly ||
            filterFavoritesOnly ||
            searchInput) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedQuery('');
                setSearchParams({}, { replace: true });
              }}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline"
            >
              {t('search.resetFilters')}
            </button>
          )}
        </div>
      </div>

      {/* Entries Grid */}
      {filteredEntries.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {t('search.noResultsTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              {t('search.noResultsDesc')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAiIngestOpen(true)}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('search.addWithAi')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEntries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              targetVars={targetVars}
              onSelect={openEntryDetail}
              isFavorite={favorites.includes(entry.id)}
              onToggleFavorite={handleToggleFavorite}
              highlightTerms={matchedTerms}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-700 dark:selection:text-emerald-300 transition-colors">
      <Header
        onOpenAiIngest={() => setIsAiIngestOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        entriesCount={entries.length}
        hasApiKey={Boolean(config.apiKey)}
        isCloudSyncEnabled={syncPrefs.enabled}
        theme={theme}
        onCycleTheme={cycleTheme}
        onToggleLanguage={handleToggleLanguage}
      />

      <OfflineIndicator />

      {/* Main Container - pb-20 on mobile to clear bottom nav */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 pb-20 md:pb-8 space-y-6">
        <TargetBar
          profiles={labProfiles}
          activeProfileId={activeProfile?.id || activeProfileId}
          onSelectProfile={handleSelectProfile}
          onCreateProfile={handleCreateProfile}
          onDeleteProfile={handleDeleteProfile}
          vars={targetVars}
          onUpdateVars={handleUpdateTargetVars}
        />

        {cloudEntriesWarningCount !== null && (
          <div
            role="alert"
            className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  {t('firebase.tooManyEntriesTitle', { count: cloudEntriesWarningCount })}
                </p>
                <p className="text-amber-800/90 dark:text-amber-200/80 leading-relaxed">
                  {t('firebase.tooManyEntriesWarning')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCloudEntriesWarningCount(null)}
              className="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors shrink-0"
            >
              {t('common.close')}
            </button>
          </div>
        )}

        {quarantineCount > 0 && (
          <div
            role="alert"
            className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  {t('quarantine.bannerTitle', { count: quarantineCount })}
                </p>
                <p className="text-amber-800/90 dark:text-amber-200/80 leading-relaxed">
                  {t('quarantine.bannerDesc')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  exportQuarantineToJson();
                  addToast(t('quarantine.exportedToast'), 'success');
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('quarantine.exportBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  clearQuarantineRecords();
                  setQuarantineCount(0);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
              >
                {t('quarantine.dismissBtn')}
              </button>
            </div>
          </div>
        )}

        <Suspense
          fallback={
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-900 border border-slate-300 dark:border-slate-800" />
              <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-900 border border-slate-300 dark:border-slate-800" />
              <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-900 border border-slate-300 dark:border-slate-800" />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={renderEntriesView()} />
            <Route
              path="/entry/:id"
              element={
                <>
                  {renderEntriesView()}
                  <EntryRouteModal
                    entries={entries}
                    onClose={closeEntryDetail}
                    targetVars={targetVars}
                    onUpdateEntry={handleUpdateEntry}
                    onCloneEntry={handleCloneEntry}
                    onRequestDelete={handleRequestDelete}
                    favorites={favorites}
                    onToggleFavorite={handleToggleFavorite}
                    collections={collections}
                    onAddToCollection={handleAddToCollection}
                    playbooks={playbooks}
                    onAddToPlaybook={handleAddToPlaybook}
                  />
                </>
              }
            />
            <Route
              path="/matrix"
              element={<MitreMatrixView entries={entries} onSelectEntry={openEntryDetail} />}
            />
            <Route
              path="/shells"
              element={
                <ReverseShellBuilder
                  targetVars={targetVars}
                  onUpdateVars={handleUpdateTargetVars}
                />
              }
            />
            <Route
              path="/tools"
              element={
                <ToolsDirectory
                  entries={entries}
                  onSelectToolFilter={(toolName) => {
                    navigate(`/?tool=${encodeURIComponent(toolName)}`);
                  }}
                  onSelectEntry={openEntryDetail}
                />
              }
            />
            <Route
              path="/collections"
              element={
                <CollectionsView
                  entries={entries}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  collections={collections}
                  onCreateCollection={handleCreateCollection}
                  onRenameCollection={handleRenameCollection}
                  onDeleteCollection={handleDeleteCollection}
                  onRemoveFromCollection={handleRemoveFromCollection}
                  onSelectEntry={openEntryDetail}
                  targetVars={targetVars}
                  onNotify={(msg) => addToast(msg)}
                />
              }
            />
            <Route
              path="/playbooks"
              element={
                <PlaybooksView
                  playbooks={playbooks}
                  entries={entries}
                  onCreatePlaybook={handleCreatePlaybook}
                  onUpdatePlaybook={handleUpdatePlaybook}
                  onDeletePlaybook={handleDeletePlaybook}
                  onSelectEntry={openEntryDetail}
                />
              }
            />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/acceptable-use" element={<AcceptableUsePage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <BottomNav entriesCount={entries.length} />

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-900 bg-white dark:bg-slate-950 py-6 px-4 lg:px-8 mt-12 text-xs text-slate-600 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono font-bold text-slate-900 dark:text-slate-300" dir="ltr">
              Cyber0information
            </span>
            <span>·</span>
            <span>{t('footer.desc')}</span>
          </div>
          <div className="flex items-center gap-4 text-xs flex-wrap">
            <Link to="/about" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              {t('footer.about')}
            </Link>
            <Link
              to="/acceptable-use"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              {t('footer.acceptableUse')}
            </Link>
            <Link to="/privacy" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              {t('footer.privacy')}
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              type="button"
              onClick={() => {
                exportEntriesToJson(entries);
                addToast(t('toast.exportedJson'));
              }}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              {t('footer.exportJson')}
            </button>
            <button
              type="button"
              onClick={() => {
                exportEntriesToMarkdown(entries);
                addToast(t('toast.exportedMd'));
              }}
              className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
            >
              {t('footer.exportMd')}
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              {t('footer.settings')}
            </button>
          </div>
        </div>
      </footer>

      {/* Lazy Modals */}
      <Suspense fallback={null}>
        {isCommandPaletteOpen && (
          <CommandPaletteModal
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            entries={entries}
            playbooks={playbooks}
            collections={collections}
            onNavigate={(path) => navigate(path)}
            onOpenAiIngest={() => setIsAiIngestOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onCycleTheme={cycleTheme}
            onToggleLanguage={handleToggleLanguage}
            theme={theme}
          />
        )}

        {isAiIngestOpen && (
          <AiIngestModal
            isOpen={isAiIngestOpen}
            onClose={() => setIsAiIngestOpen(false)}
            onSaveEntry={handleSaveEntry}
            config={config}
            onUpdateConfig={setConfig}
          />
        )}

        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            config={config}
            onSaveConfig={setConfig}
            targetVars={targetVars}
            onSaveTargetVars={handleUpdateTargetVars}
            onExportJson={() => {
              exportEntriesToJson(entries);
              addToast(t('toast.exportedJson'));
            }}
            onExportMarkdown={() => {
              exportEntriesToMarkdown(entries);
              addToast(t('toast.exportedMd'));
            }}
            onSelectImportFile={handleSelectImportFile}
            onRequestResetDefaults={handleRequestResetDefaults}
            onRestoreBackup={handleRestoreBackup}
            syncPrefs={syncPrefs}
            onUpdateSyncPrefs={setSyncPrefs}
            onCloudSyncNow={() => syncWorkspaceWithCloud(true)}
            onExportCloudData={handleExportMyCloudData}
            onRequestDeleteCloudData={handleRequestDeleteCloudData}
            onRequestDeleteAccount={handleRequestDeleteAccount}
            isCloudSyncing={isCloudSyncing}
            isCloudActionLoading={isCloudActionLoading}
            totalEntriesCount={entries.length}
            customEntriesCount={customNotesCount}
          />
        )}

        {isImportModalOpen && (
          <ImportPreviewModal
            isOpen={isImportModalOpen}
            onClose={() => setIsImportModalOpen(false)}
            result={importPreviewResult}
            onConfirmImport={handleConfirmImport}
          />
        )}

        {syncConflicts.length > 0 && (
          <SyncConflictModal
            conflicts={syncConflicts}
            onResolve={(entryId, choice) => void handleResolveSyncConflict(entryId, choice)}
            onClose={() => setSyncConflicts([])}
          />
        )}
      </Suspense>

      <ConfirmModal state={confirmDialog} onClose={() => setConfirmDialog(null)} />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
