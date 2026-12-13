import { describe, it, expect, beforeEach } from 'vitest';
import {
  mergeCustomEntries,
  mergeDeletedIds,
  loadSyncMetadata,
  saveSyncMetadata,
} from '../utils/syncMerge';
import { CyberEntry } from '../types/cyber';

function makeEntry(overrides: Partial<CyberEntry> = {}): CyberEntry {
  return {
    id: 'custom-1',
    title: 'Nmap Enum',
    category: 'recon',
    phase: 'Reconnaissance',
    tool: 'nmap',
    difficulty: 'Beginner',
    targetOS: 'Linux',
    description: 'Scan open ports',
    commands: [{ id: 'cmd-1', command: 'nmap -sV {{TARGET_IP}}', description: 'Service scan' }],
    tags: ['nmap'],
    isCustom: true,
    verified: true,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('syncMerge conflict resolution and tombstones', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('prevents resurrecting an entry deleted on one device via deletedCustomIds tombstones', () => {
    // Device A deleted custom-1 (tombstone present in cloud workspace/state), Device B still had it locally
    const deviceBLocal = [makeEntry({ id: 'custom-1', updatedAt: '2026-12-05T12:00:00.000Z' })];
    const cloudEntries: CyberEntry[] = [];
    const deletedCustomIds = mergeDeletedIds([], ['custom-1']);

    const res = mergeCustomEntries({
      localEntries: deviceBLocal,
      cloudEntries,
      deletedCustomIds,
      lastSyncedAt: '2026-12-01T10:00:00.000Z',
    });

    expect(res.mergedCustomEntries).toHaveLength(0);
    expect(res.toUploadToCloud).toHaveLength(0);
    expect(res.conflicts).toHaveLength(0);

    // Conversely, if deleted locally offline while still present on server, mark cloud doc for deletion
    const resOfflineDelete = mergeCustomEntries({
      localEntries: [],
      cloudEntries: [makeEntry({ id: 'custom-2' })],
      deletedCustomIds: ['custom-2'],
      lastSyncedAt: '2026-12-01T10:00:00.000Z',
    });

    expect(resOfflineDelete.mergedCustomEntries).toHaveLength(0);
    expect(resOfflineDelete.cloudIdsToDelete).toEqual(['custom-2']);
  });

  it('auto-resolves by newer updatedAt when only one device edited since lastSyncedAt', () => {
    const lastSync = '2026-12-02T10:00:00.000Z';

    // Case A: Cloud was updated after lastSync, local stayed at lastSync -> Cloud wins
    const resCloudNewer = mergeCustomEntries({
      localEntries: [makeEntry({ id: 'e1', title: 'Old Local', updatedAt: '2026-12-02T09:00:00.000Z' })],
      cloudEntries: [makeEntry({ id: 'e1', title: 'Newer Cloud', updatedAt: '2026-12-03T10:00:00.000Z' })],
      deletedCustomIds: [],
      lastSyncedAt: lastSync,
    });
    expect(resCloudNewer.conflicts).toHaveLength(0);
    expect(resCloudNewer.toUploadToCloud).toHaveLength(0);
    expect(resCloudNewer.mergedCustomEntries[0].title).toBe('Newer Cloud');

    // Case B: Local was edited after lastSync while cloud stayed at pre-sync time -> Local wins & uploads
    const resLocalNewer = mergeCustomEntries({
      localEntries: [makeEntry({ id: 'e2', title: 'Newer Local', updatedAt: '2026-12-04T10:00:00.000Z' })],
      cloudEntries: [makeEntry({ id: 'e2', title: 'Old Cloud', updatedAt: '2026-12-02T08:00:00.000Z' })],
      deletedCustomIds: [],
      lastSyncedAt: lastSync,
    });
    expect(resLocalNewer.conflicts).toHaveLength(0);
    expect(resLocalNewer.toUploadToCloud).toHaveLength(1);
    expect(resLocalNewer.mergedCustomEntries[0].title).toBe('Newer Local');
  });

  it('emits a conflict when the same entry is edited both locally and in cloud since lastSyncedAt', () => {
    const lastSync = '2026-12-02T10:00:00.000Z';
    const localEdited = makeEntry({
      id: 'e-conflict',
      title: 'Local Edit',
      notes: 'Local note',
      updatedAt: '2026-12-03T11:00:00.000Z',
    });
    const cloudEdited = makeEntry({
      id: 'e-conflict',
      title: 'Cloud Edit',
      notes: 'Cloud note',
      updatedAt: '2026-12-03T12:00:00.000Z',
    });

    const res = mergeCustomEntries({
      localEntries: [localEdited],
      cloudEntries: [cloudEdited],
      deletedCustomIds: [],
      lastSyncedAt: lastSync,
    });

    expect(res.conflicts).toHaveLength(1);
    expect(res.conflicts[0].id).toBe('e-conflict');
    expect(res.conflicts[0].localEntry.title).toBe('Local Edit');
    expect(res.conflicts[0].cloudEntry.title).toBe('Cloud Edit');
  });

  it('does NOT emit conflict if both timestamps are newer than lastSyncedAt but content is identical', () => {
    const res = mergeCustomEntries({
      localEntries: [makeEntry({ id: 'e-same', updatedAt: '2026-12-03T10:00:00.000Z' })],
      cloudEntries: [makeEntry({ id: 'e-same', updatedAt: '2026-12-03T11:00:00.000Z' })],
      deletedCustomIds: [],
      lastSyncedAt: '2026-12-02T10:00:00.000Z',
    });
    expect(res.conflicts).toHaveLength(0);
    expect(res.mergedCustomEntries).toHaveLength(1);
  });

  it('merges newly created entries from a new device without conflict', () => {
    const newFromDeviceA = makeEntry({ id: 'from-a', title: 'Created on Device A' });
    const newFromDeviceB = makeEntry({ id: 'from-b', title: 'Created on Device B' });

    const res = mergeCustomEntries({
      localEntries: [newFromDeviceB],
      cloudEntries: [newFromDeviceA],
      deletedCustomIds: [],
      lastSyncedAt: '2026-12-02T10:00:00.000Z',
    });

    expect(res.conflicts).toHaveLength(0);
    expect(res.mergedCustomEntries.map((e) => e.id).sort()).toEqual(['from-a', 'from-b']);
    expect(res.toUploadToCloud.map((e) => e.id)).toEqual(['from-b']);
  });

  it('persists deletedCustomIds and lastSyncedAtByUid cleanly in localStorage', () => {
    saveSyncMetadata({
      lastSyncedAtByUid: { 'uid-1': '2026-12-12T10:00:00.000Z' },
      deletedCustomIds: ['c1', 'c2', 'c1'],
      deletedBuiltinIds: ['b1'],
    });

    const loaded = loadSyncMetadata();
    expect(loaded.lastSyncedAtByUid['uid-1']).toBe('2026-12-12T10:00:00.000Z');
    expect(loaded.deletedCustomIds).toEqual(['c1', 'c2']);
    expect(loaded.deletedBuiltinIds).toEqual(['b1']);
  });
});
