import { CyberEntry } from '../types/cyber';

const SYNC_META_STORAGE_KEY = 'cyber0_sync_meta_v1';

export interface SyncMetadata {
  lastSyncedAtByUid: Record<string, string>;
  deletedCustomIds: string[];
  deletedBuiltinIds: string[];
}

export interface EntryConflict {
  id: string;
  localEntry: CyberEntry;
  cloudEntry: CyberEntry;
}

export interface MergeCustomEntriesParams {
  localEntries: CyberEntry[];
  cloudEntries: CyberEntry[];
  deletedCustomIds: string[];
  lastSyncedAt: string | null;
}

export interface MergeCustomEntriesResult {
  mergedCustomEntries: CyberEntry[];
  toUploadToCloud: CyberEntry[];
  cloudIdsToDelete: string[];
  conflicts: EntryConflict[];
  effectiveDeletedCustomIds: string[];
}

export function loadSyncMetadata(): SyncMetadata {
  if (typeof window === 'undefined') {
    return { lastSyncedAtByUid: {}, deletedCustomIds: [], deletedBuiltinIds: [] };
  }
  try {
    const raw = window.localStorage.getItem(SYNC_META_STORAGE_KEY);
    if (!raw) {
      return { lastSyncedAtByUid: {}, deletedCustomIds: [], deletedBuiltinIds: [] };
    }
    const parsed = JSON.parse(raw) as Partial<SyncMetadata>;
    return {
      lastSyncedAtByUid:
        parsed.lastSyncedAtByUid && typeof parsed.lastSyncedAtByUid === 'object'
          ? parsed.lastSyncedAtByUid
          : {},
      deletedCustomIds: Array.isArray(parsed.deletedCustomIds)
        ? parsed.deletedCustomIds.filter((id): id is string => typeof id === 'string').slice(-500)
        : [],
      deletedBuiltinIds: Array.isArray(parsed.deletedBuiltinIds)
        ? parsed.deletedBuiltinIds.filter((id): id is string => typeof id === 'string').slice(-200)
        : [],
    };
  } catch {
    return { lastSyncedAtByUid: {}, deletedCustomIds: [], deletedBuiltinIds: [] };
  }
}

export function saveSyncMetadata(meta: SyncMetadata): void {
  if (typeof window === 'undefined') return;
  try {
    const bounded: SyncMetadata = {
      lastSyncedAtByUid: meta.lastSyncedAtByUid || {},
      deletedCustomIds: Array.from(new Set(meta.deletedCustomIds || [])).slice(-500),
      deletedBuiltinIds: Array.from(new Set(meta.deletedBuiltinIds || [])).slice(-200),
    };
    window.localStorage.setItem(SYNC_META_STORAGE_KEY, JSON.stringify(bounded));
  } catch {
    // Ignore storage failures for sync metadata
  }
}

export function parseTimestampMs(iso?: string | null): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function areEntriesContentEqual(a: CyberEntry, b: CyberEntry): boolean {
  const pickComparable = (e: CyberEntry) => ({
    id: e.id,
    title: e.title || '',
    titleEn: e.titleEn || '',
    category: e.category,
    phase: e.phase,
    tool: e.tool || '',
    difficulty: e.difficulty,
    targetOS: e.targetOS,
    description: e.description || '',
    commands: (e.commands || []).map((c) => ({
      id: c.id,
      command: c.command,
      description: c.description || '',
      explanation: c.explanation || '',
      flagsExplanation: c.flagsExplanation || '',
    })),
    prerequisites: e.prerequisites || [],
    tags: e.tags || [],
    cveOrRef: e.cveOrRef || '',
    mitreId: e.mitreId || '',
    mitreIds: e.mitreIds || [],
    mitigation: e.mitigation || '',
    detection: e.detection || '',
    notes: e.notes || '',
    sources: e.sources || [],
    lastVerified: e.lastVerified || '',
    verificationStatus: e.verificationStatus || '',
    isCustom: Boolean(e.isCustom),
    verified: Boolean(e.verified),
  });

  return JSON.stringify(pickComparable(a)) === JSON.stringify(pickComparable(b));
}

export function mergeDeletedIds(localIds: string[], cloudIds: string[], max = 500): string[] {
  const combined = Array.from(new Set([...(cloudIds || []), ...(localIds || [])]));
  return combined.slice(-max);
}

/**
 * Merges local custom entries with cloud entries using:
 * 1) Tombstone authority: any ID in deletedCustomIds is excluded and never resurrected.
 * 2) Dual-edit conflict detection: if both local and cloud were modified after lastSyncedAt and differ, emit conflict.
 * 3) Timestamp comparison otherwise: newer updatedAt wins.
 */
export function mergeCustomEntries({
  localEntries,
  cloudEntries,
  deletedCustomIds,
  lastSyncedAt,
}: MergeCustomEntriesParams): MergeCustomEntriesResult {
  const effectiveDeletedCustomIds = Array.from(new Set(deletedCustomIds)).slice(-500);
  const deletedSet = new Set(effectiveDeletedCustomIds);

  const localCustomMap = new Map<string, CyberEntry>();
  for (const entry of localEntries) {
    if (entry.isCustom) {
      localCustomMap.set(entry.id, entry);
    }
  }

  const cloudMap = new Map<string, CyberEntry>();
  for (const entry of cloudEntries) {
    cloudMap.set(entry.id, entry);
  }

  const allIds = new Set<string>([...cloudMap.keys(), ...localCustomMap.keys()]);
  const mergedCustomEntries: CyberEntry[] = [];
  const toUploadToCloud: CyberEntry[] = [];
  const cloudIdsToDelete: string[] = [];
  const conflicts: EntryConflict[] = [];

  const syncMs = parseTimestampMs(lastSyncedAt);

  for (const id of allIds) {
    if (deletedSet.has(id)) {
      if (cloudMap.has(id)) {
        cloudIdsToDelete.push(id);
      }
      continue;
    }

    const local = localCustomMap.get(id);
    const cloud = cloudMap.get(id);

    if (cloud && !local) {
      mergedCustomEntries.push(cloud);
      continue;
    }

    if (local && !cloud) {
      mergedCustomEntries.push(local);
      toUploadToCloud.push(local);
      continue;
    }

    if (local && cloud) {
      if (areEntriesContentEqual(local, cloud)) {
        const localMs = parseTimestampMs(local.updatedAt) ?? 0;
        const cloudMs = parseTimestampMs(cloud.updatedAt) ?? 0;
        mergedCustomEntries.push(cloudMs >= localMs ? cloud : local);
        continue;
      }

      const localMs = parseTimestampMs(local.updatedAt) ?? 0;
      const cloudMs = parseTimestampMs(cloud.updatedAt) ?? 0;

      const bothChangedSinceSync =
        syncMs !== null && localMs > syncMs && cloudMs > syncMs;

      if (bothChangedSinceSync) {
        conflicts.push({ id, localEntry: local, cloudEntry: cloud });
        // Temporarily hold cloud copy in list until conflict resolution modal commits choice
        mergedCustomEntries.push(cloud);
      } else if (localMs > cloudMs) {
        mergedCustomEntries.push(local);
        toUploadToCloud.push(local);
      } else {
        mergedCustomEntries.push(cloud);
      }
    }
  }

  return {
    mergedCustomEntries,
    toUploadToCloud,
    cloudIdsToDelete,
    conflicts,
    effectiveDeletedCustomIds,
  };
}
