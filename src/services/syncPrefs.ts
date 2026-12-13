export interface CloudSyncTypePrefs {
  customEntries: boolean;
  favorites: boolean;
  collections: boolean;
  playbooks: boolean;
  labProfiles: boolean;
}

export interface CloudSyncPreferences {
  enabled: boolean;
  consentAcceptedAt?: string;
  types: CloudSyncTypePrefs;
}

const STORAGE_KEY_CLOUD_SYNC_PREFS = 'cyber0_cloud_sync_prefs_v1';

export const DEFAULT_CLOUD_SYNC_PREFS: CloudSyncPreferences = {
  enabled: false,
  types: {
    customEntries: true,
    favorites: true,
    collections: true,
    playbooks: true,
    // Lab profiles contain target IPs/domains and stay strictly local unless explicitly enabled
    labProfiles: false,
  },
};

export function loadCloudSyncPrefs(): CloudSyncPreferences {
  if (typeof window === 'undefined') {
    return {
      ...DEFAULT_CLOUD_SYNC_PREFS,
      types: { ...DEFAULT_CLOUD_SYNC_PREFS.types },
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_CLOUD_SYNC_PREFS);
    if (!raw) {
      return {
        ...DEFAULT_CLOUD_SYNC_PREFS,
        types: { ...DEFAULT_CLOUD_SYNC_PREFS.types },
      };
    }

    const parsed = JSON.parse(raw) as Partial<CloudSyncPreferences>;
    const rawTypes = (parsed.types || {}) as Partial<CloudSyncTypePrefs>;

    return {
      enabled: Boolean(parsed.enabled === true && parsed.consentAcceptedAt),
      consentAcceptedAt:
        typeof parsed.consentAcceptedAt === 'string' ? parsed.consentAcceptedAt : undefined,
      types: {
        customEntries:
          typeof rawTypes.customEntries === 'boolean'
            ? rawTypes.customEntries
            : DEFAULT_CLOUD_SYNC_PREFS.types.customEntries,
        favorites:
          typeof rawTypes.favorites === 'boolean'
            ? rawTypes.favorites
            : DEFAULT_CLOUD_SYNC_PREFS.types.favorites,
        collections:
          typeof rawTypes.collections === 'boolean'
            ? rawTypes.collections
            : DEFAULT_CLOUD_SYNC_PREFS.types.collections,
        playbooks:
          typeof rawTypes.playbooks === 'boolean'
            ? rawTypes.playbooks
            : DEFAULT_CLOUD_SYNC_PREFS.types.playbooks,
        labProfiles:
          typeof rawTypes.labProfiles === 'boolean'
            ? rawTypes.labProfiles
            : DEFAULT_CLOUD_SYNC_PREFS.types.labProfiles,
      },
    };
  } catch {
    return {
      ...DEFAULT_CLOUD_SYNC_PREFS,
      types: { ...DEFAULT_CLOUD_SYNC_PREFS.types },
    };
  }
}

export function saveCloudSyncPrefs(prefs: CloudSyncPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CLOUD_SYNC_PREFS, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed saving cloud sync prefs:', err);
  }
}
