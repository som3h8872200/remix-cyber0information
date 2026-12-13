import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CommandItem,
  CyberEntry,
  LabProfile,
  Playbook,
  PlaybookStep,
  UserCollection,
} from '../types/cyber';

/**
 * Normalizes any identifier to comply with firestore.rules isValidId():
 * 1..128 chars matching ^[a-zA-Z0-9_-]+$
 */
export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(val: string | undefined, maxLen: number): string | undefined {
  if (val === undefined) return undefined;
  return val.slice(0, maxLen);
}

function clampStringList(list: string[] | undefined, maxItems: number, maxItemLen = 500): string[] | undefined {
  if (!list) return undefined;
  return list
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxItemLen));
}

function timestampToIso(ts: unknown, fallback?: string): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) return ts;
  return fallback || new Date().toISOString();
}

function sanitizeCommandsForFirestore(commands: CommandItem[]): CommandItem[] {
  return (commands || []).slice(0, 50).map((cmd, idx) => {
    const clean: CommandItem = {
      id: sanitizeFirestoreId(cmd.id || `cmd-${idx}`, 'cmd'),
      command: (cmd.command || 'echo').slice(0, 4000),
      description: (cmd.description || '').slice(0, 2000),
    };
    if (cmd.explanation !== undefined && cmd.explanation !== '') {
      clean.explanation = cmd.explanation.slice(0, 4000);
    }
    if (cmd.flagsExplanation !== undefined && cmd.flagsExplanation !== '') {
      clean.flagsExplanation = cmd.flagsExplanation.slice(0, 4000);
    }
    return clean;
  });
}

/**
 * Strips undefined keys and clamps all string/array bounds to match firebase-blueprint.json verbatim.
 */
export function buildEntryPayloadForFirestore(entry: CyberEntry, uid: string) {
  const docId = sanitizeFirestoreId(entry.id, 'entry');
  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: docId,
    title: (entry.title || 'Untitled').slice(0, 300),
    category: entry.category,
    phase: entry.phase,
    tool: (entry.tool || 'Custom').slice(0, 120),
    difficulty: entry.difficulty,
    targetOS: entry.targetOS,
    description: (entry.description || '').slice(0, 8000),
    commands: sanitizeCommandsForFirestore(entry.commands),
    tags: clampStringList(entry.tags || [], 30) || [],
    isCustom: Boolean(entry.isCustom ?? true),
    verified: Boolean(entry.verified ?? true),
  };

  const optStrings: Array<[keyof CyberEntry, number]> = [
    ['titleEn', 300],
    ['cveOrRef', 200],
    ['mitreId', 40],
    ['mitigation', 6000],
    ['detection', 6000],
    ['notes', 10000],
    ['lastVerified', 40],
  ];

  for (const [key, maxLen] of optStrings) {
    const val = clampStr(entry[key] as string | undefined, maxLen);
    if (val !== undefined) {
      payload[key] = val;
    }
  }

  const prerequisites = clampStringList(entry.prerequisites, 30);
  if (prerequisites !== undefined) payload.prerequisites = prerequisites;

  const mitreIds = clampStringList(entry.mitreIds, 20);
  if (mitreIds !== undefined) payload.mitreIds = mitreIds;

  const sources = clampStringList(entry.sources, 20);
  if (sources !== undefined) payload.sources = sources;

  if (entry.verificationStatus) {
    payload.verificationStatus = entry.verificationStatus;
  }

  return { docId, payload };
}

export function buildProfilePayloadForFirestore(profile: LabProfile, uid: string) {
  const docId = sanitizeFirestoreId(profile.id, 'profile');
  return {
    docId,
    payload: {
      ownerId: uid,
      id: docId,
      name: (profile.name || 'Lab Profile').slice(0, 120),
      targetIp: (profile.targetIp || '').slice(0, 100),
      targetDomain: (profile.targetDomain || '').slice(0, 253),
      targetPort: (profile.targetPort || '').slice(0, 10),
      attackerIp: (profile.attackerIp || '').slice(0, 100),
      attackerPort: (profile.attackerPort || '').slice(0, 10),
      wordlistPath: (profile.wordlistPath || '').slice(0, 500),
    },
  };
}

export function buildCollectionPayloadForFirestore(col: UserCollection, uid: string) {
  const docId = sanitizeFirestoreId(col.id, 'col');
  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: docId,
    name: (col.name || 'Collection').slice(0, 160),
    entryIds: clampStringList(col.entryIds || [], 500, 128) || [],
  };
  if (col.description !== undefined) {
    payload.description = col.description.slice(0, 1000);
  }
  return { docId, payload };
}

export function buildPlaybookPayloadForFirestore(pb: Playbook, uid: string) {
  const docId = sanitizeFirestoreId(pb.id, 'pb');
  const steps: PlaybookStep[] = (pb.steps || []).slice(0, 100).map((s, idx) => {
    const cleanStep: PlaybookStep = {
      id: sanitizeFirestoreId(s.id || `step-${idx}`, 'step'),
      entryId: sanitizeFirestoreId(s.entryId, 'entry'),
    };
    if (s.note !== undefined) cleanStep.note = s.note.slice(0, 1000);
    if (s.completed !== undefined) cleanStep.completed = Boolean(s.completed);
    return cleanStep;
  });

  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: docId,
    title: (pb.title || 'Playbook').slice(0, 200),
    steps,
  };
  if (pb.description !== undefined) {
    payload.description = pb.description.slice(0, 1000);
  }
  return { docId, payload };
}

function docDataToCyberEntry(data: Record<string, unknown>): CyberEntry {
  return {
    id: String(data.id),
    title: String(data.title || ''),
    titleEn: typeof data.titleEn === 'string' ? data.titleEn : undefined,
    category: data.category as CyberEntry['category'],
    phase: data.phase as CyberEntry['phase'],
    tool: String(data.tool || ''),
    difficulty: data.difficulty as CyberEntry['difficulty'],
    targetOS: data.targetOS as CyberEntry['targetOS'],
    description: String(data.description || ''),
    commands: Array.isArray(data.commands) ? (data.commands as CommandItem[]) : [],
    prerequisites: Array.isArray(data.prerequisites) ? (data.prerequisites as string[]) : undefined,
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    cveOrRef: typeof data.cveOrRef === 'string' ? data.cveOrRef : undefined,
    mitreId: typeof data.mitreId === 'string' ? data.mitreId : undefined,
    mitreIds: Array.isArray(data.mitreIds) ? (data.mitreIds as string[]) : undefined,
    mitigation: typeof data.mitigation === 'string' ? data.mitigation : undefined,
    detection: typeof data.detection === 'string' ? data.detection : undefined,
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    sources: Array.isArray(data.sources) ? (data.sources as string[]) : undefined,
    lastVerified: typeof data.lastVerified === 'string' ? data.lastVerified : undefined,
    verificationStatus: data.verificationStatus as CyberEntry['verificationStatus'],
    isCustom: typeof data.isCustom === 'boolean' ? data.isCustom : true,
    verified: typeof data.verified === 'boolean' ? data.verified : true,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export interface WorkspaceStateCloud {
  activeProfileId: string;
  favorites: string[];
  deletedBuiltinIds: string[];
}

export interface LoadedCloudWorkspace {
  entries: CyberEntry[];
  profiles: LabProfile[];
  collections: UserCollection[];
  playbooks: Playbook[];
  workspace: WorkspaceStateCloud | null;
}

export async function ensurePrivateAccountDoc(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) return;
  const path = `users/${user.uid}/private/account`;
  const ref = doc(db, 'users', user.uid, 'private', 'account');

  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email.split('@')[0] || 'Specialist').slice(0, 120);
    const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        email: user.email.slice(0, 256),
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
    } else {
      const existing = snap.data();
      const changed =
        existing.email !== user.email.slice(0, 256) ||
        existing.displayName !== displayName ||
        (photoURL && existing.photoURL !== photoURL);
      if (changed) {
        const updatePayload: Record<string, unknown> = {
          email: user.email.slice(0, 256),
          displayName,
          updatedAt: serverTimestamp(),
        };
        if (photoURL) updatePayload.photoURL = photoURL;
        await updateDoc(ref, updatePayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudWorkspace(uid: string): Promise<LoadedCloudWorkspace> {
  const entriesPath = `users/${uid}/entries`;
  const profilesPath = `users/${uid}/profiles`;
  const collectionsPath = `users/${uid}/collections`;
  const playbooksPath = `users/${uid}/playbooks`;
  const workspacePath = `users/${uid}/workspace/state`;

  const [entriesSnap, profilesSnap, collectionsSnap, playbooksSnap, workspaceSnap] =
    await Promise.all([
      getDocs(query(collection(db, entriesPath), where('ownerId', '==', uid), limit(500))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, entriesPath)
      ),
      getDocs(query(collection(db, profilesPath), where('ownerId', '==', uid), limit(50))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, profilesPath)
      ),
      getDocs(
        query(collection(db, collectionsPath), where('ownerId', '==', uid), limit(100))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, collectionsPath)),
      getDocs(
        query(collection(db, playbooksPath), where('ownerId', '==', uid), limit(100))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, playbooksPath)),
      getDoc(doc(db, 'users', uid, 'workspace', 'state')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, workspacePath)
      ),
    ]);

  const entries = entriesSnap.docs.map((d) => docDataToCyberEntry(d.data()));

  const profiles: LabProfile[] = profilesSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: String(data.id),
      name: String(data.name),
      targetIp: String(data.targetIp || ''),
      targetDomain: String(data.targetDomain || ''),
      targetPort: String(data.targetPort || ''),
      attackerIp: String(data.attackerIp || ''),
      attackerPort: String(data.attackerPort || ''),
      wordlistPath: String(data.wordlistPath || ''),
    };
  });

  const collections: UserCollection[] = collectionsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: String(data.id),
      name: String(data.name),
      description: typeof data.description === 'string' ? data.description : undefined,
      entryIds: Array.isArray(data.entryIds) ? (data.entryIds as string[]) : [],
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
    };
  });

  const playbooks: Playbook[] = playbooksSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: String(data.id),
      title: String(data.title),
      description: typeof data.description === 'string' ? data.description : undefined,
      steps: Array.isArray(data.steps) ? (data.steps as PlaybookStep[]) : [],
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
    };
  });

  let workspace: WorkspaceStateCloud | null = null;
  if (workspaceSnap.exists()) {
    const w = workspaceSnap.data();
    workspace = {
      activeProfileId: String(w.activeProfileId || 'profile-default'),
      favorites: Array.isArray(w.favorites) ? (w.favorites as string[]) : [],
      deletedBuiltinIds: Array.isArray(w.deletedBuiltinIds)
        ? (w.deletedBuiltinIds as string[])
        : [],
    };
  }

  return { entries, profiles, collections, playbooks, workspace };
}

export function subscribeToCloudEntries(
  uid: string,
  onEntries: (entries: CyberEntry[]) => void
): () => void {
  const entriesPath = `users/${uid}/entries`;
  const liveQuery = query(collection(db, entriesPath), where('ownerId', '==', uid), limit(500));

  return onSnapshot(
    liveQuery,
    (snapshot) => {
      const mapped = snapshot.docs.map((d) => docDataToCyberEntry(d.data()));
      onEntries(mapped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, entriesPath);
    }
  );
}

export async function upsertCloudEntry(
  uid: string,
  entry: CyberEntry,
  knownExists: boolean
): Promise<void> {
  const { docId, payload } = buildEntryPayloadForFirestore(entry, uid);
  const path = `users/${uid}/entries/${docId}`;
  const ref = doc(db, 'users', uid, 'entries', docId);

  try {
    if (knownExists) {
      const { ownerId: _o, id: _i, ...updatable } = payload;
      await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const { ownerId: _o, id: _i, ...updatable } = payload;
        await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, knownExists ? OperationType.UPDATE : OperationType.WRITE, path);
  }
}

export async function deleteCloudEntry(uid: string, entryId: string): Promise<void> {
  const docId = sanitizeFirestoreId(entryId, 'entry');
  const path = `users/${uid}/entries/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudProfile(uid: string, profile: LabProfile): Promise<void> {
  const { docId, payload } = buildProfilePayloadForFirestore(profile, uid);
  const path = `users/${uid}/profiles/${docId}`;
  const ref = doc(db, 'users', uid, 'profiles', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { ownerId: _o, id: _i, ...updatable } = payload;
      await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudProfile(uid: string, profileId: string): Promise<void> {
  const docId = sanitizeFirestoreId(profileId, 'profile');
  const path = `users/${uid}/profiles/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'profiles', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudCollection(uid: string, col: UserCollection): Promise<void> {
  const { docId, payload } = buildCollectionPayloadForFirestore(col, uid);
  const path = `users/${uid}/collections/${docId}`;
  const ref = doc(db, 'users', uid, 'collections', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { ownerId: _o, id: _i, ...updatable } = payload;
      await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudCollection(uid: string, collectionId: string): Promise<void> {
  const docId = sanitizeFirestoreId(collectionId, 'col');
  const path = `users/${uid}/collections/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'collections', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudPlaybook(uid: string, pb: Playbook): Promise<void> {
  const { docId, payload } = buildPlaybookPayloadForFirestore(pb, uid);
  const path = `users/${uid}/playbooks/${docId}`;
  const ref = doc(db, 'users', uid, 'playbooks', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { ownerId: _o, id: _i, ...updatable } = payload;
      await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudPlaybook(uid: string, playbookId: string): Promise<void> {
  const docId = sanitizeFirestoreId(playbookId, 'pb');
  const path = `users/${uid}/playbooks/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playbooks', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudWorkspaceState(
  uid: string,
  state: WorkspaceStateCloud
): Promise<void> {
  const path = `users/${uid}/workspace/state`;
  const ref = doc(db, 'users', uid, 'workspace', 'state');
  const cleanPayload = {
    activeProfileId: sanitizeFirestoreId(state.activeProfileId || 'profile-default', 'profile'),
    favorites: clampStringList(state.favorites || [], 500, 128) || [],
    deletedBuiltinIds: clampStringList(state.deletedBuiltinIds || [], 200, 128) || [],
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
