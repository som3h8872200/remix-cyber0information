import {
  CyberEntry,
  LabProfile,
  OpenRouterConfig,
  Playbook,
  UserCollection,
} from '../types/cyber';
import { INITIAL_ENTRIES } from '../data/initialData';
import {
  CURRENT_SCHEMA_VERSION,
  cyberEntrySchema,
  targetVariablesSchema,
  openRouterConfigSchema,
  labProfileSchema,
  userCollectionSchema,
  playbookSchema,
} from '../schemas/cyberSchema';
import { z } from 'zod';

const STORAGE_KEY_ENTRIES_V3 = 'cyber0_entries_v3';
const STORAGE_KEY_ENTRIES_V2 = 'cyber0_entries_v2';
const STORAGE_KEY_ENTRIES_V1 = 'cyber0_entries_v1';
const STORAGE_KEY_QUARANTINE = 'cyber0_quarantine_v1';
const STORAGE_KEY_CONFIG = 'cyber0_openrouter_config_v1';
const STORAGE_KEY_CUSTOM_VARIABLES = 'cyber0_custom_vars_v1';
const STORAGE_KEY_PROFILES = 'cyber0_lab_profiles_v1';
const STORAGE_KEY_ACTIVE_PROFILE = 'cyber0_active_profile_v1';
const STORAGE_KEY_FAVORITES = 'cyber0_favorites_v1';
const STORAGE_KEY_COLLECTIONS = 'cyber0_collections_v1';
const STORAGE_KEY_PLAYBOOKS = 'cyber0_playbooks_v1';
const SESSION_STORAGE_KEY_API_KEY = 'cyber0_session_api_key';

export const BACKUP_PREFIX_RESET = 'cyber0_backup_before_reset_';
export const BACKUP_PREFIX_IMPORT = 'cyber0_backup_before_import_';
export const BACKUP_PREFIX_CORRUPTED = 'cyber0_backup_corrupted_';
export const MAX_BACKUPS_PER_TYPE = 3;

export const STORAGE_QUOTA_ERROR_EVENT = 'cyber0:storage-quota-error';

export type BackupType = 'before_reset' | 'before_import' | 'corrupted';

export interface BackupInfo {
  key: string;
  type: BackupType;
  timestamp: number;
  createdAt: string;
  entriesCount: number | null;
  sizeBytes: number;
}

export interface QuarantineRecord {
  id?: string;
  raw: unknown;
  reason: string;
  sourceVersion: 'v1' | 'v2' | 'v3' | 'backup';
  quarantinedAt: string;
}

export interface TargetVariables {
  targetIp: string;
  targetDomain: string;
  targetPort: string;
  attackerIp: string;
  attackerPort: string;
  wordlistPath: string;
}

export const DEFAULT_VARIABLES: TargetVariables = {
  targetIp: '10.10.11.24',
  targetDomain: 'target.htb',
  targetPort: '80',
  attackerIp: '10.10.14.5',
  attackerPort: '4444',
  wordlistPath: '/usr/share/wordlists/rockyou.txt',
};

export const DEFAULT_PROFILES: LabProfile[] = [
  {
    id: 'profile-default',
    name: 'المعمل الافتراضي (HTB / TryHackMe)',
    ...DEFAULT_VARIABLES,
  },
  {
    id: 'profile-internal-ad',
    name: 'شبكة Active Directory داخلية',
    targetIp: '192.168.10.10',
    targetDomain: 'corp.local',
    targetPort: '445',
    attackerIp: '192.168.10.99',
    attackerPort: '8443',
    wordlistPath: '/usr/share/wordlists/rockyou.txt',
  },
];

export const DEFAULT_PLAYBOOKS: Playbook[] = [
  {
    id: 'pb-web-pentest',
    title: 'مسار اختبار تطبيق ويب خارجي (External Web Pentest)',
    description:
      'تسلسل منهجي يبدأ بفحص المنافذ ثم استكشاف المسارات المخفية وفحص حقن قواعد البيانات وصولاً إلى قذيفة عكسية.',
    steps: [
      {
        id: 'step-1',
        entryId: 'entry-nmap-recon',
        note: 'ابدأ بفحص المنافذ الكامل لتحديد خوادم الويب والخدمات المشغلة.',
        completed: false,
      },
      {
        id: 'step-2',
        entryId: 'entry-ffuf-directory-fuzzing',
        note: 'استخدم FFUF لكشف لوحات التحكم والملفات الاحتياطية ونطاقات VHosts.',
        completed: false,
      },
      {
        id: 'step-3',
        entryId: 'entry-sqlmap-sqli',
        note: 'اختبر النماذج والمدخلات باستخدام SQLmap لاستخراج قواعد البيانات أو محاولة os-shell.',
        completed: false,
      },
      {
        id: 'step-4',
        entryId: 'entry-reverse-shells',
        note: 'ثبت اتصال شل تفاعلي كامل Full TTY بعد الحصول على نقطة دخول RCE.',
        completed: false,
      },
      {
        id: 'step-5',
        entryId: 'entry-linpeas-suid',
        note: 'ارفع LinPEAS وابحث عن ملفات SUID أو صلاحيات sudo لرفع الصلاحيات إلى Root.',
        completed: false,
      },
    ],
    createdAt: '2026-03-08T09:00:00.000Z',
    updatedAt: '2026-03-08T09:00:00.000Z',
  },
  {
    id: 'pb-ad-compromise',
    title: 'مسار اختراق بيئة Active Directory من الشبكة المحلية',
    description:
      'خطة هجوم داخلية تبدأ بالتقاط التجزئات ورسم خريطة النطاق ثم استغلال حسابات الخدمة وصولاً إلى Domain Admin.',
    steps: [
      {
        id: 'step-ad-1',
        entryId: 'entry-responder-poisoning',
        note: 'استمع على الشبكة المحلية والتقط تجزئات NetNTLMv2 عبر تسميم LLMNR/NBT-NS.',
        completed: false,
      },
      {
        id: 'step-ad-2',
        entryId: 'entry-bloodhound-ad',
        note: 'اجمع بيانات النطاق عبر SharpHound وحدد أقصر مسار نحو Domain Admins.',
        completed: false,
      },
      {
        id: 'step-ad-3',
        entryId: 'entry-kerberoasting',
        note: 'اطلب تذاكر TGS لحسابات الخدمة ذات SPN واكسرها عبر Hashcat.',
        completed: false,
      },
      {
        id: 'step-ad-4',
        entryId: 'entry-mimikatz-creds',
        note: 'فرّغ ذاكرة LSASS ونفذ هجوم Pass-the-Hash للتحرك الجانبي.',
        completed: false,
      },
    ],
    createdAt: '2026-03-08T10:00:00.000Z',
    updatedAt: '2026-03-08T10:00:00.000Z',
  },
];

// In-memory fallback if sessionStorage is unavailable
let inMemorySessionApiKey: string | null = null;

/**
 * Safely writes to localStorage and notifies the UI if storage quota is exceeded or writing fails.
 */
function safeSetLocalStorageItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.error(`Failed saving key "${key}" to localStorage:`, err);
    try {
      window.dispatchEvent(
        new CustomEvent(STORAGE_QUOTA_ERROR_EVENT, {
          detail: {
            key,
            error: err instanceof Error ? err.message : 'Storage write failed',
          },
        })
      );
    } catch {
      // ignore CustomEvent dispatch errors in non-DOM environments
    }
    return false;
  }
}

function getBackupPrefixForType(type: BackupType): string {
  switch (type) {
    case 'before_reset':
      return BACKUP_PREFIX_RESET;
    case 'before_import':
      return BACKUP_PREFIX_IMPORT;
    case 'corrupted':
      return BACKUP_PREFIX_CORRUPTED;
  }
}

function extractTimestampFromBackupKey(key: string): number {
  const match = key.match(/_(\d+)$/);
  return match ? Number(match[1]) : 0;
}

/**
 * Retains only the most recent `maxCount` backups of a given backup type.
 */
export function pruneBackupsByType(type: BackupType, maxCount = MAX_BACKUPS_PER_TYPE): void {
  if (typeof window === 'undefined') return;
  const prefix = getBackupPrefixForType(type);
  const matchingKeys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(prefix)) {
      matchingKeys.push(k);
    }
  }

  if (matchingKeys.length <= maxCount) return;

  matchingKeys.sort((a, b) => {
    const diff = extractTimestampFromBackupKey(b) - extractTimestampFromBackupKey(a);
    if (diff !== 0) return diff;
    return b.localeCompare(a);
  });

  const keysToDelete = matchingKeys.slice(maxCount);
  for (const oldKey of keysToDelete) {
    localStorage.removeItem(oldKey);
  }
}

function saveBackupWithRetention(type: BackupType, key: string, rawContent: string): void {
  safeSetLocalStorageItem(key, rawContent);
  pruneBackupsByType(type, MAX_BACKUPS_PER_TYPE);
}

/**
 * Quarantine management for invalid records salvaged during per-record validation.
 */
export function loadQuarantineRecords(): QuarantineRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_QUARANTINE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendQuarantineRecords(newRecords: QuarantineRecord[]): void {
  if (typeof window === 'undefined' || newRecords.length === 0) return;
  const existing = loadQuarantineRecords();
  // Cap total quarantined entries stored to avoid unbounded growth
  const combined = [...existing, ...newRecords].slice(-200);
  safeSetLocalStorageItem(STORAGE_KEY_QUARANTINE, JSON.stringify(combined));
}

export function clearQuarantineRecords(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY_QUARANTINE);
}

export function exportQuarantineToJson(): void {
  if (typeof window === 'undefined') return;
  const records = loadQuarantineRecords();
  const payload = {
    quarantinedAt: new Date().toISOString(),
    count: records.length,
    records,
  };
  const dataStr =
    'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute(
    'download',
    `cyber0information-quarantine-${new Date().toISOString().slice(0, 10)}.json`
  );
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * Normalizes and migrates legacy entries to schemaVersion 3.
 */
function migrateEntryToV3(item: Record<string, unknown>): Record<string, unknown> {
  const mitreId =
    typeof item.mitreId === 'string' && item.mitreId.trim() ? item.mitreId.trim() : undefined;
  const mitreIds = Array.isArray(item.mitreIds)
    ? item.mitreIds
    : mitreId
      ? [mitreId]
      : undefined;

  return {
    ...item,
    verified: item.verified !== undefined ? item.verified : true,
    mitreIds,
    verificationStatus:
      item.verificationStatus ||
      (item.verified === false ? 'draft' : item.isCustom ? 'reviewed' : 'official'),
  };
}

function validateEntriesIndividually(
  rawList: unknown[],
  sourceVersion: 'v1' | 'v2' | 'v3' | 'backup',
  migrate = false
): { valid: CyberEntry[]; quarantined: QuarantineRecord[] } {
  const valid: CyberEntry[] = [];
  const quarantined: QuarantineRecord[] = [];
  const now = new Date().toISOString();

  for (const item of rawList) {
    if (!item || typeof item !== 'object') {
      quarantined.push({
        raw: item,
        reason: 'Record is not an object',
        sourceVersion,
        quarantinedAt: now,
      });
      continue;
    }

    const candidate = migrate ? migrateEntryToV3(item as Record<string, unknown>) : item;
    const res = cyberEntrySchema.safeParse(candidate);
    if (res.success) {
      valid.push(res.data);
    } else {
      const issue = res.error.issues[0];
      const fieldPath = issue?.path?.join('.') || 'root';
      const rawId =
        'id' in (item as Record<string, unknown>) && typeof (item as Record<string, unknown>).id === 'string'
          ? ((item as Record<string, unknown>).id as string)
          : undefined;
      quarantined.push({
        id: rawId,
        raw: item,
        reason: `${fieldPath}: ${issue?.message || 'Invalid record'}`,
        sourceVersion,
        quarantinedAt: now,
      });
    }
  }

  return { valid, quarantined };
}

/**
 * Loads entries from localStorage with schemaVersion verification, per-record validation,
 * quarantine for invalid records, migration (V1/V2 -> V3), and backup retention.
 */
export function loadEntries(): CyberEntry[] {
  if (typeof window === 'undefined') return INITIAL_ENTRIES;

  try {
    // 1. Try loading V3 schema with per-record validation
    const rawV3 = localStorage.getItem(STORAGE_KEY_ENTRIES_V3);
    if (rawV3) {
      try {
        const parsedJson = JSON.parse(rawV3);
        const rawEntries = Array.isArray(parsedJson?.entries)
          ? parsedJson.entries
          : Array.isArray(parsedJson)
            ? parsedJson
            : null;

        if (rawEntries) {
          const { valid, quarantined } = validateEntriesIndividually(rawEntries, 'v3', false);
          if (quarantined.length > 0) {
            appendQuarantineRecords(quarantined);
            saveBackupWithRetention(
              'corrupted',
              `${BACKUP_PREFIX_CORRUPTED}v3_partial_${Date.now()}`,
              rawV3
            );
            if (valid.length > 0) {
              saveEntries(valid);
              return valid;
            }
          } else {
            return valid;
          }
        } else {
          console.warn('V3 payload has no entries array. Preserving backup.');
          saveBackupWithRetention(
            'corrupted',
            `${BACKUP_PREFIX_CORRUPTED}v3_${Date.now()}`,
            rawV3
          );
        }
      } catch (parseErr) {
        console.error('Failed to parse V3 JSON, preserving backup:', parseErr);
        saveBackupWithRetention(
          'corrupted',
          `${BACKUP_PREFIX_CORRUPTED}json_${Date.now()}`,
          rawV3
        );
      }
    }

    // 2. Try migrating from V2 schema
    const rawV2 = localStorage.getItem(STORAGE_KEY_ENTRIES_V2);
    if (rawV2) {
      try {
        const parsedV2 = JSON.parse(rawV2);
        const rawEntries = Array.isArray(parsedV2?.entries) ? parsedV2.entries : [];
        const { valid, quarantined } = validateEntriesIndividually(rawEntries, 'v2', true);
        if (quarantined.length > 0) {
          appendQuarantineRecords(quarantined);
        }
        if (valid.length > 0) {
          saveEntries(valid);
          return valid;
        } else {
          saveBackupWithRetention(
            'corrupted',
            `${BACKUP_PREFIX_CORRUPTED}v2_${Date.now()}`,
            rawV2
          );
        }
      } catch {
        saveBackupWithRetention(
          'corrupted',
          `${BACKUP_PREFIX_CORRUPTED}v2_json_${Date.now()}`,
          rawV2
        );
      }
    }

    // 3. Migration from V1
    const rawV1 = localStorage.getItem(STORAGE_KEY_ENTRIES_V1);
    if (rawV1) {
      try {
        const parsedV1 = JSON.parse(rawV1);
        if (Array.isArray(parsedV1)) {
          const { valid, quarantined } = validateEntriesIndividually(parsedV1, 'v1', true);
          if (quarantined.length > 0) {
            appendQuarantineRecords(quarantined);
          }
          if (valid.length > 0) {
            saveEntries(valid);
            return valid;
          }
        }
      } catch (migErr) {
        console.error('Error during V1 migration:', migErr);
      }
    }

    // 4. Fallback to Initial Entries
    const initialV3 = INITIAL_ENTRIES.map((e) => ({
      ...e,
      mitreIds: e.mitreIds || (e.mitreId ? [e.mitreId] : undefined),
      verificationStatus: e.verificationStatus || ('official' as const),
      verified: e.verified !== undefined ? e.verified : true,
    }));
    saveEntries(initialV3);
    return initialV3;
  } catch (err) {
    console.error('Error in loadEntries:', err);
    return INITIAL_ENTRIES;
  }
}

/**
 * Saves entries wrapping them with schemaVersion.
 */
export function saveEntries(entries: CyberEntry[]): boolean {
  if (typeof window === 'undefined') return false;
  const payload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    entries,
    exportedAt: new Date().toISOString(),
  };
  return safeSetLocalStorageItem(STORAGE_KEY_ENTRIES_V3, JSON.stringify(payload));
}

/**
 * Lists all retained backups (before_reset, before_import, corrupted) sorted newest first.
 */
export function listBackups(): BackupInfo[] {
  if (typeof window === 'undefined') return [];
  const results: BackupInfo[] = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;

    let type: BackupType | null = null;
    if (key.startsWith(BACKUP_PREFIX_RESET)) type = 'before_reset';
    else if (key.startsWith(BACKUP_PREFIX_IMPORT)) type = 'before_import';
    else if (key.startsWith(BACKUP_PREFIX_CORRUPTED)) type = 'corrupted';

    if (!type) continue;

    const raw = localStorage.getItem(key) || '';
    const ts = extractTimestampFromBackupKey(key);
    let entriesCount: number | null = null;
    let createdAt = ts > 0 ? new Date(ts).toISOString() : '';

    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        entriesCount = parsed.length;
      } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.entries)) {
          entriesCount = parsed.entries.length;
        }
        if (typeof parsed.exportedAt === 'string') {
          createdAt = parsed.exportedAt;
        }
      }
    } catch {
      entriesCount = null;
    }

    results.push({
      key,
      type,
      timestamp: ts,
      createdAt,
      entriesCount,
      sizeBytes: new Blob([raw]).size,
    });
  }

  return results.sort((a, b) => {
    const diff = b.timestamp - a.timestamp;
    if (diff !== 0) return diff;
    return b.key.localeCompare(a.key);
  });
}

export function restoreBackupByKey(key: string): {
  success: boolean;
  entries?: CyberEntry[];
  quarantinedCount?: number;
  error?: string;
} {
  if (typeof window === 'undefined') return { success: false, error: 'No window context' };
  const raw = localStorage.getItem(key);
  if (!raw) {
    return { success: false, error: 'Backup not found' };
  }

  try {
    const parsed = JSON.parse(raw);
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.entries)
        ? parsed.entries
        : null;

    if (!rawList) {
      return { success: false, error: 'Invalid backup format' };
    }

    const { valid, quarantined } = validateEntriesIndividually(rawList, 'backup', true);
    if (quarantined.length > 0) {
      appendQuarantineRecords(quarantined);
    }

    if (valid.length === 0 && rawList.length > 0) {
      return { success: false, error: 'No valid records in backup' };
    }

    saveEntries(valid);
    return { success: true, entries: valid, quarantinedCount: quarantined.length };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to parse backup JSON',
    };
  }
}

export function downloadBackupByKey(key: string): boolean {
  if (typeof window === 'undefined') return false;
  const raw = localStorage.getItem(key);
  if (!raw) return false;
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(raw);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `${key}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  return true;
}

/**
 * Restores default entries while strictly preserving all user-created records (isCustom).
 * Automatically saves a full backup before modifying the database and retains at most 3 reset backups.
 */
export function restoreDefaultsPreservingCustom(currentEntries: CyberEntry[]): {
  updatedEntries: CyberEntry[];
  customPreservedCount: number;
  backupKey: string;
} {
  const backupKey = `${BACKUP_PREFIX_RESET}${Date.now()}`;
  saveBackupWithRetention(
    'before_reset',
    backupKey,
    JSON.stringify({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      entries: currentEntries,
      exportedAt: new Date().toISOString(),
    })
  );

  const userCustomEntries = currentEntries.filter((e) => e.isCustom);
  const userIds = new Set(userCustomEntries.map((e) => e.id));

  const defaultsV3 = INITIAL_ENTRIES.map((e) => ({
    ...e,
    mitreIds: e.mitreIds || (e.mitreId ? [e.mitreId] : undefined),
    verificationStatus: e.verificationStatus || ('official' as const),
    verified: e.verified !== undefined ? e.verified : true,
  }));

  const merged: CyberEntry[] = [
    ...userCustomEntries,
    ...defaultsV3.filter((init) => !userIds.has(init.id)),
  ];

  saveEntries(merged);

  return {
    updatedEntries: merged,
    customPreservedCount: userCustomEntries.length,
    backupKey,
  };
}

/**
 * Loads OpenRouter config honoring sessionOnly settings.
 */
export function loadOpenRouterConfig(): OpenRouterConfig {
  const defaultConf: OpenRouterConfig = {
    apiKey: '',
    model: 'deepseek/deepseek-chat',
    sessionOnly: false,
  };

  if (typeof window === 'undefined') return defaultConf;

  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    let parsed: OpenRouterConfig = defaultConf;

    if (raw) {
      const res = openRouterConfigSchema.safeParse(JSON.parse(raw));
      if (res.success) {
        parsed = res.data;
      }
    }

    if (parsed.sessionOnly) {
      const sessionKey =
        sessionStorage.getItem(SESSION_STORAGE_KEY_API_KEY) || inMemorySessionApiKey || '';
      return {
        ...parsed,
        apiKey: sessionKey,
      };
    }

    return parsed;
  } catch {
    return defaultConf;
  }
}

export function saveOpenRouterConfig(config: OpenRouterConfig): void {
  if (typeof window === 'undefined') return;

  try {
    if (config.sessionOnly) {
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY_API_KEY, config.apiKey || '');
      } catch {
        inMemorySessionApiKey = config.apiKey || '';
      }

      const safeConfig = {
        apiKey: '',
        model: config.model,
        sessionOnly: true,
      };
      safeSetLocalStorageItem(STORAGE_KEY_CONFIG, JSON.stringify(safeConfig));
    } else {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY_API_KEY);
      } catch {
        inMemorySessionApiKey = null;
      }
      safeSetLocalStorageItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    }
  } catch (err) {
    console.error('Error saving config to localStorage:', err);
  }
}

// --- Lab Profiles & Target Variables ---

export function loadLabProfiles(): LabProfile[] {
  if (typeof window === 'undefined') return DEFAULT_PROFILES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
    if (raw) {
      const parsed = z.array(labProfileSchema).safeParse(JSON.parse(raw));
      if (parsed.success && parsed.data.length > 0) {
        return parsed.data;
      }
    }

    // Migrate legacy single variables if present
    const legacyRaw = localStorage.getItem(STORAGE_KEY_CUSTOM_VARIABLES);
    if (legacyRaw) {
      const legacy = targetVariablesSchema.safeParse(JSON.parse(legacyRaw));
      if (legacy.success) {
        const migratedProfiles: LabProfile[] = [
          { id: 'profile-default', name: DEFAULT_PROFILES[0].name, ...legacy.data },
          ...DEFAULT_PROFILES.slice(1),
        ];
        saveLabProfiles(migratedProfiles);
        return migratedProfiles;
      }
    }

    saveLabProfiles(DEFAULT_PROFILES);
    return DEFAULT_PROFILES;
  } catch {
    return DEFAULT_PROFILES;
  }
}

export function saveLabProfiles(profiles: LabProfile[]): void {
  if (typeof window === 'undefined') return;
  safeSetLocalStorageItem(STORAGE_KEY_PROFILES, JSON.stringify(profiles));
}

export function loadActiveProfileId(): string {
  if (typeof window === 'undefined') return DEFAULT_PROFILES[0].id;
  try {
    return localStorage.getItem(STORAGE_KEY_ACTIVE_PROFILE) || DEFAULT_PROFILES[0].id;
  } catch {
    return DEFAULT_PROFILES[0].id;
  }
}

export function saveActiveProfileId(id: string): void {
  if (typeof window === 'undefined') return;
  safeSetLocalStorageItem(STORAGE_KEY_ACTIVE_PROFILE, id);
}

export function loadTargetVariables(): TargetVariables {
  if (typeof window === 'undefined') return DEFAULT_VARIABLES;
  try {
    const profiles = loadLabProfiles();
    const activeId = loadActiveProfileId();
    const found = profiles.find((p) => p.id === activeId) || profiles[0];
    if (found) {
      const { targetIp, targetDomain, targetPort, attackerIp, attackerPort, wordlistPath } = found;
      return { targetIp, targetDomain, targetPort, attackerIp, attackerPort, wordlistPath };
    }
    return DEFAULT_VARIABLES;
  } catch {
    return DEFAULT_VARIABLES;
  }
}

export function saveTargetVariables(vars: TargetVariables): void {
  if (typeof window === 'undefined') return;
  try {
    safeSetLocalStorageItem(STORAGE_KEY_CUSTOM_VARIABLES, JSON.stringify(vars));
    const profiles = loadLabProfiles();
    const activeId = loadActiveProfileId();
    const updated = profiles.map((p) => (p.id === activeId ? { ...p, ...vars } : p));
    saveLabProfiles(updated);
  } catch (err) {
    console.error('Error saving target variables:', err);
  }
}

// --- Favorites & Collections ---

export function loadFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FAVORITES);
    if (!raw) return [];
    const res = z.array(z.string()).safeParse(JSON.parse(raw));
    return res.success ? res.data : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  if (typeof window === 'undefined') return;
  safeSetLocalStorageItem(STORAGE_KEY_FAVORITES, JSON.stringify(ids));
}

export function loadCollections(): UserCollection[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_COLLECTIONS);
    if (!raw) return [];
    const res = z.array(userCollectionSchema).safeParse(JSON.parse(raw));
    return res.success ? res.data : [];
  } catch {
    return [];
  }
}

export function saveCollections(collections: UserCollection[]): void {
  if (typeof window === 'undefined') return;
  safeSetLocalStorageItem(STORAGE_KEY_COLLECTIONS, JSON.stringify(collections));
}

// --- Playbooks ---

export function loadPlaybooks(): Playbook[] {
  if (typeof window === 'undefined') return DEFAULT_PLAYBOOKS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PLAYBOOKS);
    if (!raw) {
      savePlaybooks(DEFAULT_PLAYBOOKS);
      return DEFAULT_PLAYBOOKS;
    }
    const res = z.array(playbookSchema).safeParse(JSON.parse(raw));
    return res.success ? res.data : DEFAULT_PLAYBOOKS;
  } catch {
    return DEFAULT_PLAYBOOKS;
  }
}

export function savePlaybooks(playbooks: Playbook[]): void {
  if (typeof window === 'undefined') return;
  safeSetLocalStorageItem(STORAGE_KEY_PLAYBOOKS, JSON.stringify(playbooks));
}

// --- Export & Import ---

export function entriesToMarkdownString(entries: CyberEntry[], headingTitle?: string): string {
  let md = `# ${headingTitle || 'Cyber0information — قاعدة معارف الأمن السيبراني الهجومي'}\n`;
  md += `تاريخ التصدير: ${new Date().toLocaleDateString('ar-EG')} - ${new Date().toLocaleTimeString('ar-EG')}\n\n`;
  md += `إجمالي السجلات: ${entries.length} تقنية وأداة\n\n---\n\n`;

  entries.forEach((entry, idx) => {
    md += `## ${idx + 1}. ${entry.title} (${entry.tool})\n\n`;
    if (entry.titleEn) md += `**English:** ${entry.titleEn}\n\n`;
    md += `- **التصنيف:** ${entry.category}\n`;
    md += `- **مرحلة الهجوم (MITRE ATT&CK):** ${entry.phase} (${entry.mitreIds?.join(', ') || entry.mitreId || 'N/A'})\n`;
    md += `- **المستوى:** ${entry.difficulty} | **الهدف:** ${entry.targetOS}\n`;
    if (entry.cveOrRef) md += `- **المرجع/CVE:** ${entry.cveOrRef}\n`;
    if (entry.verificationStatus) md += `- **حالة المراجعة:** ${entry.verificationStatus}\n`;
    md += `- **الوسوم:** ${entry.tags.join(', ')}\n\n`;
    md += `### الشرح والمنهجية:\n${entry.description}\n\n`;

    if (entry.commands && entry.commands.length > 0) {
      md += `### الأوامر التشغيلية:\n\n`;
      entry.commands.forEach((c) => {
        md += `#### ${c.description}\n`;
        md += `\`\`\`bash\n${c.command}\n\`\`\`\n`;
        if (c.flagsExplanation) {
          md += `> **توضيح الخيارات:** ${c.flagsExplanation}\n\n`;
        }
      });
    }

    if (entry.detection) {
      md += `### الكشف والمراقبة (Detection):\n${entry.detection}\n\n`;
    }

    if (entry.mitigation) {
      md += `### الدفاع والتصدي (Mitigation):\n${entry.mitigation}\n\n`;
    }

    if (entry.sources && entry.sources.length > 0) {
      md += `### المصادر:\n${entry.sources.map((s) => `- ${s}`).join('\n')}\n\n`;
    }

    if (entry.notes) {
      md += `### ملاحظات المختبر:\n> ${entry.notes}\n\n`;
    }

    md += `---\n\n`;
  });

  return md;
}

export function exportEntriesToJson(entries: CyberEntry[]): void {
  const payload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    entries,
    exportedAt: new Date().toISOString(),
  };
  const dataStr =
    'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute(
    'download',
    `cyber0information-backup-${new Date().toISOString().slice(0, 10)}.json`
  );
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function exportEntriesToMarkdown(
  entries: CyberEntry[],
  filename?: string,
  headingTitle?: string
): void {
  const md = entriesToMarkdownString(entries, headingTitle);
  const dataStr = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(md);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute(
    'download',
    filename || `cyber0information-notes-${new Date().toISOString().slice(0, 10)}.md`
  );
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export interface ImportValidationResult {
  isValid: boolean;
  errorMessage?: string;
  totalRecords: number;
  newCount: number;
  duplicateCount: number;
  newEntries: CyberEntry[];
  duplicateEntries: CyberEntry[];
  allParsedEntries: CyberEntry[];
}

export function validateImportJson(
  jsonString: string,
  currentEntries: CyberEntry[]
): ImportValidationResult {
  const byteLength = new Blob([jsonString]).size;
  if (byteLength > 5 * 1024 * 1024) {
    return {
      isValid: false,
      errorMessage: 'حجم الملف يتجاوز الحد الأقصى المسموح به (5 ميجابايت).',
      totalRecords: 0,
      newCount: 0,
      duplicateCount: 0,
      newEntries: [],
      duplicateEntries: [],
      allParsedEntries: [],
    };
  }

  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(jsonString);
  } catch {
    return {
      isValid: false,
      errorMessage: 'صيغة الملف غير صالحة. يرجى التأكد من اختيار ملف JSON صالح.',
      totalRecords: 0,
      newCount: 0,
      duplicateCount: 0,
      newEntries: [],
      duplicateEntries: [],
      allParsedEntries: [],
    };
  }

  let rawList: unknown[] = [];
  if (Array.isArray(rawParsed)) {
    rawList = rawParsed;
  } else if (
    rawParsed &&
    typeof rawParsed === 'object' &&
    'entries' in rawParsed &&
    Array.isArray((rawParsed as { entries: unknown[] }).entries)
  ) {
    rawList = (rawParsed as { entries: unknown[] }).entries;
  } else {
    return {
      isValid: false,
      errorMessage: 'الملف لا يحتوي على قائمة سجلات صالحة أو حقل entries.',
      totalRecords: 0,
      newCount: 0,
      duplicateCount: 0,
      newEntries: [],
      duplicateEntries: [],
      allParsedEntries: [],
    };
  }

  if (rawList.length > 5000) {
    return {
      isValid: false,
      errorMessage: `عدد السجلات (${rawList.length}) يتجاوز الحد الأقصى المسموح به (5000 سجل).`,
      totalRecords: rawList.length,
      newCount: 0,
      duplicateCount: 0,
      newEntries: [],
      duplicateEntries: [],
      allParsedEntries: [],
    };
  }

  const validEntries: CyberEntry[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    const validation = cyberEntrySchema.safeParse(item);
    if (!validation.success) {
      const issue = validation.error.issues[0];
      const fieldPath = issue.path.join('.') || 'root';
      return {
        isValid: false,
        errorMessage: `السجل رقم ${i + 1} يحتوي على خطأ أو حقل غير مسموح به (${fieldPath}: ${issue.message}).`,
        totalRecords: rawList.length,
        newCount: 0,
        duplicateCount: 0,
        newEntries: [],
        duplicateEntries: [],
        allParsedEntries: [],
      };
    }
    validEntries.push(validation.data);
  }

  const currentIdSet = new Set(currentEntries.map((e) => e.id));
  const newEntries: CyberEntry[] = [];
  const duplicateEntries: CyberEntry[] = [];

  for (const entry of validEntries) {
    if (currentIdSet.has(entry.id)) {
      duplicateEntries.push(entry);
    } else {
      newEntries.push(entry);
    }
  }

  return {
    isValid: true,
    totalRecords: validEntries.length,
    newCount: newEntries.length,
    duplicateCount: duplicateEntries.length,
    newEntries,
    duplicateEntries,
    allParsedEntries: validEntries,
  };
}

export function applyImport(
  parsedEntries: CyberEntry[],
  currentEntries: CyberEntry[],
  mode: 'merge' | 'replace'
): {
  updatedEntries: CyberEntry[];
  backupKey: string;
} {
  const backupKey = `${BACKUP_PREFIX_IMPORT}${Date.now()}`;
  saveBackupWithRetention(
    'before_import',
    backupKey,
    JSON.stringify({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      entries: currentEntries,
      exportedAt: new Date().toISOString(),
    })
  );

  let finalEntries: CyberEntry[];

  if (mode === 'replace') {
    finalEntries = parsedEntries;
  } else {
    const currentIdSet = new Set(currentEntries.map((e) => e.id));
    const newItems = parsedEntries.filter((e) => !currentIdSet.has(e.id));
    finalEntries = [...currentEntries, ...newItems];
  }

  saveEntries(finalEntries);
  return { updatedEntries: finalEntries, backupKey };
}
