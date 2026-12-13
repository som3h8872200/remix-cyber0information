import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  loadEntries,
  saveEntries,
  restoreDefaultsPreservingCustom,
  validateImportJson,
  applyImport,
  loadLabProfiles,
  saveLabProfiles,
  loadFavorites,
  saveFavorites,
  loadCollections,
  saveCollections,
  loadPlaybooks,
  savePlaybooks,
  loadQuarantineRecords,
  clearQuarantineRecords,
  pruneBackupsByType,
  listBackups,
  restoreBackupByKey,
  entriesToMarkdownString,
  BACKUP_PREFIX_RESET,
  BACKUP_PREFIX_IMPORT,
  BACKUP_PREFIX_CORRUPTED,
  STORAGE_QUOTA_ERROR_EVENT,
} from '../services/storage';
import { CyberEntry } from '../types/cyber';
import { INITIAL_ENTRIES } from '../data/initialData';

const makeCustomEntry = (id: string, title = 'Custom Technique'): CyberEntry => ({
  id,
  title,
  category: 'web',
  phase: 'Initial Access',
  tool: 'FFUF',
  difficulty: 'Intermediate',
  targetOS: 'Web',
  description: 'Custom test description',
  commands: [
    {
      id: `cmd-${id}`,
      command: 'ffuf -u http://target/FUZZ -w wordlist.txt',
      description: 'Directory fuzzing',
    },
  ],
  tags: ['ffuf', 'web'],
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  isCustom: true,
  verified: true,
});

describe('storage service', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads default entries cleanly on empty storage and writes v3 payload', () => {
    const loaded = loadEntries();
    expect(loaded.length).toBeGreaterThanOrEqual(INITIAL_ENTRIES.length);
    const rawV3 = localStorage.getItem('cyber0_entries_v3');
    expect(rawV3).not.toBeNull();
    const parsed = JSON.parse(rawV3!);
    expect(parsed.schemaVersion).toBe(3);
  });

  it('migrates legacy v1 array storage to v3 schema', () => {
    const legacyEntry = makeCustomEntry('legacy-v1-entry', 'Legacy V1 Entry');
    localStorage.setItem('cyber0_entries_v1', JSON.stringify([legacyEntry]));

    const loaded = loadEntries();
    expect(loaded.some((e) => e.id === 'legacy-v1-entry')).toBe(true);
    const v3Raw = localStorage.getItem('cyber0_entries_v3');
    expect(v3Raw).not.toBeNull();
  });

  it('migrates v2 schema entries to v3 with mitreIds and verificationStatus', () => {
    const v2Entry = {
      ...makeCustomEntry('legacy-v2-entry', 'Legacy V2 Entry'),
      mitreId: 'T1190',
    };
    localStorage.setItem(
      'cyber0_entries_v2',
      JSON.stringify({ schemaVersion: 2, entries: [v2Entry] })
    );

    const loaded = loadEntries();
    const migrated = loaded.find((e) => e.id === 'legacy-v2-entry');
    expect(migrated).toBeDefined();
    expect(migrated?.mitreIds).toEqual(['T1190']);
    expect(migrated?.verificationStatus).toBe('reviewed');
  });

  it('preserves valid records and quarantines only invalid records without wiping the database', () => {
    const validEntry = makeCustomEntry('valid-survived-1', 'Valid Entry');
    const brokenEntry = { id: 'broken-1', title: 'Missing required fields' };

    localStorage.setItem(
      'cyber0_entries_v3',
      JSON.stringify({
        schemaVersion: 3,
        entries: [validEntry, brokenEntry],
      })
    );

    const loaded = loadEntries();
    expect(loaded.map((e) => e.id)).toEqual(['valid-survived-1']);

    const quarantined = loadQuarantineRecords();
    expect(quarantined.length).toBe(1);
    expect(quarantined[0].id).toBe('broken-1');
    expect(quarantined[0].sourceVersion).toBe('v3');

    clearQuarantineRecords();
    expect(loadQuarantineRecords()).toEqual([]);
  });

  it('preserves backup if v3 localStorage JSON is corrupted', () => {
    localStorage.setItem('cyber0_entries_v3', '{broken-json');
    const loaded = loadEntries();
    expect(loaded.length).toBe(INITIAL_ENTRIES.length);

    const backupKeys = Object.keys(localStorage).filter((k) =>
      k.startsWith(BACKUP_PREFIX_CORRUPTED)
    );
    expect(backupKeys.length).toBe(1);
    expect(localStorage.getItem(backupKeys[0])).toBe('{broken-json');
  });

  it('retains at most 3 newest backups per type and supports listBackups & restoreBackupByKey', () => {
    [1000, 2000, 3000, 4000, 5000].forEach((ts) => {
      localStorage.setItem(
        `${BACKUP_PREFIX_RESET}${ts}`,
        JSON.stringify({ schemaVersion: 3, entries: [makeCustomEntry(`reset-${ts}`)] })
      );
      localStorage.setItem(
        `${BACKUP_PREFIX_IMPORT}${ts}`,
        JSON.stringify({ schemaVersion: 3, entries: [makeCustomEntry(`import-${ts}`)] })
      );
      localStorage.setItem(`${BACKUP_PREFIX_CORRUPTED}${ts}`, `{broken-${ts}`);
    });

    pruneBackupsByType('before_reset', 3);
    pruneBackupsByType('before_import', 3);
    pruneBackupsByType('corrupted', 3);

    const backups = listBackups();
    const resetBackups = backups.filter((b) => b.type === 'before_reset');
    const importBackups = backups.filter((b) => b.type === 'before_import');
    const corruptedBackups = backups.filter((b) => b.type === 'corrupted');

    expect(resetBackups.map((b) => b.timestamp)).toEqual([5000, 4000, 3000]);
    expect(importBackups.map((b) => b.timestamp)).toEqual([5000, 4000, 3000]);
    expect(corruptedBackups.map((b) => b.timestamp)).toEqual([5000, 4000, 3000]);

    const restored = restoreBackupByKey(`${BACKUP_PREFIX_RESET}4000`);
    expect(restored.success).toBe(true);
    expect(restored.entries?.map((e) => e.id)).toEqual(['reset-4000']);
  });

  it('dispatches storage quota error event when localStorage.setItem throws', () => {
    const quotaListener = vi.fn();
    window.addEventListener(STORAGE_QUOTA_ERROR_EVENT, quotaListener);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const ok = saveEntries([makeCustomEntry('quota-entry')]);
    expect(ok).toBe(false);
    expect(quotaListener).toHaveBeenCalledTimes(1);

    window.removeEventListener(STORAGE_QUOTA_ERROR_EVENT, quotaListener);
  });

  it('restoreDefaultsPreservingCustom keeps custom entries and saves automatic backup', () => {
    const custom = makeCustomEntry('custom-keep-1', 'My Custom Note');
    const current = [custom, INITIAL_ENTRIES[0]];
    saveEntries(current);

    const result = restoreDefaultsPreservingCustom(current);
    expect(result.customPreservedCount).toBe(1);
    expect(result.updatedEntries.some((e) => e.id === 'custom-keep-1')).toBe(true);
    expect(result.updatedEntries.length).toBe(INITIAL_ENTRIES.length + 1);
    expect(localStorage.getItem(result.backupKey)).not.toBeNull();
  });

  it('validateImportJson rejects payloads over 5MB, over 5000 records, and unknown fields', () => {
    const current = [INITIAL_ENTRIES[0]];

    // Unknown field check (strict schema)
    const unknownFieldPayload = JSON.stringify({
      entries: [{ ...makeCustomEntry('imp-bad'), maliciousExtra: 'nope' }],
    });
    const unknownRes = validateImportJson(unknownFieldPayload, current);
    expect(unknownRes.isValid).toBe(false);

    // > 5000 records check
    const tooMany = Array.from({ length: 5001 }, (_, i) => ({
      id: `id-${i}`,
    }));
    const countRes = validateImportJson(JSON.stringify(tooMany), current);
    expect(countRes.isValid).toBe(false);

    // > 5MB check
    const bigString = JSON.stringify({ entries: [], padding: 'x'.repeat(5 * 1024 * 1024 + 50) });
    const sizeRes = validateImportJson(bigString, current);
    expect(sizeRes.isValid).toBe(false);
  });

  it('validateImportJson and applyImport handle merge (default) and replace accurately', () => {
    const current = [INITIAL_ENTRIES[0], makeCustomEntry('existing-1', 'Existing')];
    const incomingNew = makeCustomEntry('new-entry-1', 'New Entry');
    const incomingDup = makeCustomEntry('existing-1', 'Duplicate Override');

    const payload = JSON.stringify({
      schemaVersion: 3,
      entries: [incomingNew, incomingDup],
    });

    const preview = validateImportJson(payload, current);
    expect(preview.isValid).toBe(true);
    expect(preview.totalRecords).toBe(2);
    expect(preview.newCount).toBe(1);
    expect(preview.duplicateCount).toBe(1);

    // Merge mode: ignores duplicate by id, appends new
    const merged = applyImport(preview.allParsedEntries, current, 'merge');
    expect(merged.updatedEntries.length).toBe(3);
    expect(
      merged.updatedEntries.find((e) => e.id === 'existing-1')?.title
    ).toBe('Existing');
    expect(merged.updatedEntries.some((e) => e.id === 'new-entry-1')).toBe(true);

    // Replace mode: replaces entire database and creates backup
    const replaced = applyImport(preview.allParsedEntries, current, 'replace');
    expect(replaced.updatedEntries.length).toBe(2);
    expect(localStorage.getItem(replaced.backupKey)).not.toBeNull();
  });

  it('exports entries to formatted Markdown string', () => {
    const entry = {
      ...makeCustomEntry('md-1', 'SQL Injection Test'),
      detection: 'Monitor WAF logs',
      sources: ['https://owasp.org'],
      notes: 'Worked on lab',
    };
    const md = entriesToMarkdownString([entry], 'Custom Export');
    expect(md).toContain('# Custom Export');
    expect(md).toContain('SQL Injection Test (FFUF)');
    expect(md).toContain('Monitor WAF logs');
    expect(md).toContain('https://owasp.org');
    expect(md).toContain('Worked on lab');
  });

  it('persists lab profiles, favorites, collections, and playbooks', () => {
    const profiles = loadLabProfiles();
    expect(profiles.length).toBeGreaterThanOrEqual(2);
    saveLabProfiles([
      ...profiles,
      {
        id: 'lab-test',
        name: 'Test Lab',
        targetIp: '10.0.0.5',
        targetDomain: 'lab.local',
        targetPort: '8080',
        attackerIp: '10.0.0.1',
        attackerPort: '9001',
        wordlistPath: '/tmp/words.txt',
      },
    ]);
    expect(loadLabProfiles().some((p) => p.id === 'lab-test')).toBe(true);

    saveFavorites(['entry-nmap-recon']);
    expect(loadFavorites()).toEqual(['entry-nmap-recon']);

    saveCollections([
      {
        id: 'col-1',
        name: 'Engagement X',
        entryIds: ['entry-nmap-recon'],
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
      },
    ]);
    expect(loadCollections()[0].name).toBe('Engagement X');

    const defaultPlaybooks = loadPlaybooks();
    expect(defaultPlaybooks.length).toBeGreaterThanOrEqual(2);
    savePlaybooks([
      ...defaultPlaybooks,
      {
        id: 'pb-custom',
        title: 'Custom PB',
        steps: [{ id: 's1', entryId: 'entry-nmap-recon', completed: true }],
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
      },
    ]);
    expect(loadPlaybooks().some((p) => p.id === 'pb-custom')).toBe(true);
  });
});
