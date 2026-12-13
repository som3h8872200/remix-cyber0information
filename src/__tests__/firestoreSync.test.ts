import { describe, it, expect } from 'vitest';
import {
  sanitizeFirestoreId,
  buildEntryPayloadForFirestore,
  buildProfilePayloadForFirestore,
  buildCollectionPayloadForFirestore,
  buildPlaybookPayloadForFirestore,
} from '../services/firestoreSync';
import { CyberEntry } from '../types/cyber';

describe('firestoreSync payload validation synchronicity', () => {
  it('sanitizes arbitrary IDs to comply with ^[a-zA-Z0-9_-]+$ and <= 128 chars', () => {
    expect(sanitizeFirestoreId('entry.with/bad chars!@#')).toBe('entry-with-bad-chars-');
    expect(sanitizeFirestoreId('a'.repeat(200)).length).toBe(128);
    expect(sanitizeFirestoreId('')).toMatch(/^item-\d+$/);
  });

  it('clamps CyberEntry strings and arrays to match firebase-blueprint.json limits and strips undefined', () => {
    const oversizedEntry: CyberEntry = {
      id: 'entry.bad/id',
      title: 'T'.repeat(500),
      titleEn: undefined,
      category: 'web',
      phase: 'Initial Access',
      tool: 'F'.repeat(200),
      difficulty: 'Intermediate',
      targetOS: 'Web',
      description: 'D'.repeat(9000),
      commands: Array.from({ length: 60 }, (_, i) => ({
        id: `cmd-${i}`,
        command: 'c'.repeat(5000),
        description: 'd'.repeat(2500),
        explanation: undefined,
        flagsExplanation: 'f'.repeat(5000),
      })),
      tags: Array.from({ length: 40 }, (_, i) => `tag-${i}`),
      sources: Array.from({ length: 25 }, (_, i) => `https://example.com/${i}`),
      notes: 'N'.repeat(11000),
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
      isCustom: true,
      verified: true,
    };

    const { docId, payload } = buildEntryPayloadForFirestore(oversizedEntry, 'user-123');
    expect(docId).toBe('entry-bad-id');
    expect((payload.title as string).length).toBe(300);
    expect((payload.tool as string).length).toBe(120);
    expect((payload.description as string).length).toBe(8000);
    expect((payload.notes as string).length).toBe(10000);
    expect((payload.commands as Array<Record<string, unknown>>).length).toBe(50);
    expect(((payload.commands as Array<Record<string, unknown>>)[0].command as string).length).toBe(4000);
    expect((payload.tags as string[]).length).toBe(30);
    expect((payload.sources as string[]).length).toBe(20);
    expect('titleEn' in payload).toBe(false);
    expect('explanation' in (payload.commands as Array<Record<string, unknown>>)[0]).toBe(false);
  });

  it('clamps LabProfile, UserCollection, and Playbook payloads cleanly', () => {
    const { payload: prof } = buildProfilePayloadForFirestore(
      {
        id: 'p1',
        name: 'N'.repeat(200),
        targetIp: '1.1.1.1',
        targetDomain: 'a'.repeat(300),
        targetPort: '12345678901234',
        attackerIp: '2.2.2.2',
        attackerPort: '4444',
        wordlistPath: '/w'.repeat(400),
      },
      'u1'
    );
    expect(prof.name.length).toBe(120);
    expect(prof.targetDomain.length).toBe(253);
    expect(prof.targetPort.length).toBe(10);
    expect(prof.wordlistPath.length).toBe(500);

    const { payload: col } = buildCollectionPayloadForFirestore(
      {
        id: 'col 1',
        name: 'C'.repeat(200),
        entryIds: Array.from({ length: 600 }, (_, i) => `e-${i}`),
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
      },
      'u1'
    );
    expect((col.name as string).length).toBe(160);
    expect((col.entryIds as string[]).length).toBe(500);

    const { payload: pb } = buildPlaybookPayloadForFirestore(
      {
        id: 'pb-1',
        title: 'P'.repeat(250),
        steps: Array.from({ length: 120 }, (_, i) => ({
          id: `s-${i}`,
          entryId: `e-${i}`,
          note: 'x'.repeat(1200),
          completed: true,
        })),
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
      },
      'u1'
    );
    expect((pb.title as string).length).toBe(200);
    expect((pb.steps as Array<{ note?: string }>).length).toBe(100);
    expect((pb.steps as Array<{ note?: string }>)[0].note?.length).toBe(1000);
  });

  it('defaults cloud sync and labProfiles sync to disabled in syncPrefs and skips disabled cloud sync calls', async () => {
    const {
      DEFAULT_CLOUD_SYNC_PREFS,
      loadCloudSyncPrefs,
      saveCloudSyncPrefs,
    } = await import('../services/syncPrefs');
    const { loadCloudWorkspace, upsertCloudProfile } = await import('../services/firestoreSync');

    localStorage.clear();
    const initial = loadCloudSyncPrefs();
    expect(initial.enabled).toBe(false);
    expect(initial.types.labProfiles).toBe(false);
    expect(initial.types.customEntries).toBe(true);

    // Even if enabled was stored true without consentAcceptedAt, must require explicit consent
    localStorage.setItem(
      'cyber0_cloud_sync_prefs_v1',
      JSON.stringify({ ...DEFAULT_CLOUD_SYNC_PREFS, enabled: true })
    );
    expect(loadCloudSyncPrefs().enabled).toBe(false);

    // With sync disabled, loadCloudWorkspace and upsertCloudProfile are strict no-ops
    const emptyRes = await loadCloudWorkspace('user-1', initial);
    expect(emptyRes).toEqual({
      entries: [],
      profiles: [],
      collections: [],
      playbooks: [],
      workspace: null,
      entriesCountExceededLimit: false,
    });

    // With sync enabled but labProfiles false, upsertCloudProfile does not upload
    const enabledNoLab = {
      enabled: true,
      consentAcceptedAt: '2026-12-12T00:00:00.000Z',
      types: { ...DEFAULT_CLOUD_SYNC_PREFS.types, labProfiles: false },
    };
    saveCloudSyncPrefs(enabledNoLab);
    expect(loadCloudSyncPrefs().enabled).toBe(true);
    await expect(
      upsertCloudProfile(
        'user-1',
        {
          id: 'p1',
          name: 'Local Secret Target',
          targetIp: '10.10.10.10',
          targetDomain: 'internal.corp',
          targetPort: '80',
          attackerIp: '10.10.14.2',
          attackerPort: '4444',
          wordlistPath: '/tmp/w.txt',
        },
        enabledNoLab
      )
    ).resolves.toBeUndefined();
  });
});
