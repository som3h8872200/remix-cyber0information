import { describe, it, expect, vi, beforeEach } from 'vitest';

const batchMockCalls: Array<{ ops: number; refs: unknown[] }> = [];
let mockDeleteUserFailFirst = false;

const mockReauthenticateWithPopup = vi.fn().mockResolvedValue({});
const mockDeleteUser = vi.fn().mockImplementation(async () => {
  if (mockDeleteUserFailFirst) {
    mockDeleteUserFailFirst = false;
    const err = new Error('auth/requires-recent-login') as Error & { code: string };
    err.code = 'auth/requires-recent-login';
    throw err;
  }
});

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({ currentUser: null })),
  GoogleAuthProvider: vi.fn().mockImplementation(function GoogleProviderMock() {
    return { setCustomParameters: vi.fn() };
  }),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  deleteUser: (...args: unknown[]) => mockDeleteUser(...args),
  reauthenticateWithPopup: (...args: unknown[]) => mockReauthenticateWithPopup(...args),
}));

let mockEntriesTotal = 450;

vi.mock('firebase/firestore', () => {
  const makeSnapDocs = (collectionPath: string, total: number, startIdx: number, pageSize: number) => {
    const end = Math.min(total, startIdx + pageSize);
    const docs = [];
    for (let i = startIdx; i < end; i++) {
      docs.push({
        id: `${collectionPath}-${i}`,
        ref: { path: `${collectionPath}/${collectionPath}-${i}` },
        data: () => ({ id: `${collectionPath}-${i}`, ownerId: 'uid-test', title: `Entry ${i}` }),
      });
    }
    return docs;
  };

  return {
    getFirestore: vi.fn(() => ({})),
    collection: vi.fn((_db: unknown, path: string) => ({ path })),
    doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join('/') })),
    documentId: vi.fn(() => '__name__'),
    where: vi.fn((field: string, op: string, val: unknown) => ({ type: 'where', field, op, val })),
    orderBy: vi.fn((field: string) => ({ type: 'orderBy', field })),
    limit: vi.fn((n: number) => ({ type: 'limit', n })),
    startAfter: vi.fn((cursor: { id: string }) => ({ type: 'startAfter', cursor })),
    query: vi.fn((colRef: { path: string }, ...constraints: Array<{ type: string; n?: number; cursor?: { id: string } }>) => ({
      colRef,
      constraints,
    })),
    getDocs: vi.fn(async (q: { colRef: { path: string }; constraints: Array<{ type: string; n?: number; cursor?: { id: string } }> }) => {
      const colPath = q.colRef.path;
      const limitObj = q.constraints.find((c) => c.type === 'limit');
      const startAfterObj = q.constraints.find((c) => c.type === 'startAfter');
      const pageSize = limitObj?.n || 200;

      let total = 0;
      if (colPath.endsWith('/entries')) total = mockEntriesTotal;
      else if (colPath.endsWith('/profiles')) total = 2;
      else if (colPath.endsWith('/collections')) total = 3;
      else if (colPath.endsWith('/playbooks')) total = 1;

      let startIdx = 0;
      if (startAfterObj?.cursor?.id) {
        const lastNum = Number(startAfterObj.cursor.id.split('-').pop());
        startIdx = Number.isFinite(lastNum) ? lastNum + 1 : total;
      }

      const docs = makeSnapDocs(colPath, total, startIdx, pageSize);
      return { docs };
    }),
    getDoc: vi.fn(async (docRef: { path: string }) => ({
      exists: () =>
        docRef.path.endsWith('/workspace/state') || docRef.path.endsWith('/private/account'),
      ref: docRef,
      data: () => ({}),
    })),
    getDocFromServer: vi.fn(async () => ({ exists: () => false })),
    writeBatch: vi.fn(() => {
      const refs: unknown[] = [];
      return {
        delete: vi.fn((ref: unknown) => {
          refs.push(ref);
        }),
        commit: vi.fn(async () => {
          batchMockCalls.push({ ops: refs.length, refs: [...refs] });
        }),
      };
    }),
    onSnapshot: vi.fn(() => () => {}),
    serverTimestamp: vi.fn(() => ({ _ts: true })),
    setDoc: vi.fn(),
    updateDoc: vi.fn(),
    deleteDoc: vi.fn(),
    Timestamp: class {},
  };
});

describe('deleteAllUserCloudData and deleteUserAccountAndCloudData', () => {
  beforeEach(() => {
    batchMockCalls.length = 0;
    mockDeleteUserFailFirst = false;
    mockEntriesTotal = 450;
    mockDeleteUser.mockClear();
    mockReauthenticateWithPopup.mockClear();
  });

  it('deletes all user documents across paginated subcollections and singletons in writeBatches <= 400', async () => {
    const { deleteAllUserCloudData, FIRESTORE_DELETE_BATCH_SIZE } = await import(
      '../services/firestoreSync'
    );
    expect(FIRESTORE_DELETE_BATCH_SIZE).toBe(400);

    const result = await deleteAllUserCloudData('uid-test');
    // 450 entries + 2 profiles + 3 collections + 1 playbook + 2 singletons = 458 docs
    expect(result.deletedCount).toBe(458);
    expect(result.batchesCount).toBe(2);
    expect(batchMockCalls.length).toBe(2);
    expect(batchMockCalls[0].ops).toBe(400);
    expect(batchMockCalls[1].ops).toBe(58);
    // Ensure private/account singleton is deleted last
    const lastRef = batchMockCalls[1].refs[batchMockCalls[1].refs.length - 1] as { path: string };
    expect(lastRef.path).toBe('users/uid-test/private/account');
  });

  it('deletes cloud data then deletes user account, reauthenticating via Google popup on auth/requires-recent-login', async () => {
    const { deleteUserAccountAndCloudData } = await import('../services/firestoreSync');
    mockDeleteUserFailFirst = true;

    const fakeUser = { uid: 'uid-test', email: 'sec@example.com' } as never;
    const res = await deleteUserAccountAndCloudData(fakeUser);

    expect(res.deletedCount).toBe(458);
    expect(mockReauthenticateWithPopup).toHaveBeenCalledTimes(1);
    expect(mockDeleteUser).toHaveBeenCalledTimes(2);
  });

  it('paginates loadCloudWorkspace beyond 500 entries and flags > 2000 entries cleanly', async () => {
    const { loadCloudWorkspace } = await import('../services/firestoreSync');
    const allEnabledPrefs = {
      enabled: true,
      consentAcceptedAt: '2026-12-12T00:00:00.000Z',
      types: {
        customEntries: true,
        favorites: true,
        collections: true,
        playbooks: true,
        labProfiles: true,
      },
    };

    mockEntriesTotal = 650;
    const res650 = await loadCloudWorkspace('uid-test', allEnabledPrefs);
    expect(res650.entries.length).toBe(650);
    expect(res650.profiles.length).toBe(2);
    expect(res650.collections.length).toBe(3);
    expect(res650.playbooks.length).toBe(1);
    expect(res650.entriesCountExceededLimit).toBe(false);

    mockEntriesTotal = 2050;
    const res2050 = await loadCloudWorkspace('uid-test', allEnabledPrefs);
    expect(res2050.entries.length).toBe(2050);
    expect(res2050.entriesCountExceededLimit).toBe(true);
  });
});
