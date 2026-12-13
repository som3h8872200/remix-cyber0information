import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import {
  initializeTestEnvironment,
  RulesTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

let testEnv: RulesTestEnvironment;

function makeValidEntryPayload(uid: string, entryId: string, overrides: Record<string, unknown> = {}) {
  return {
    ownerId: uid,
    id: entryId,
    title: 'Nmap Service Enumeration',
    category: 'recon',
    phase: 'Reconnaissance',
    tool: 'nmap',
    difficulty: 'Beginner',
    targetOS: 'Linux',
    description: 'Enumerate open ports and service banners.',
    commands: [
      {
        id: 'cmd-1',
        command: 'nmap -sV -sC {{TARGET_IP}}',
        description: 'Run default NSE scripts and version detection',
      },
    ],
    tags: ['nmap', 'recon'],
    isCustom: true,
    verified: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

describe('Firestore Security Rules (Real Emulator Tests)', () => {
  beforeAll(async () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: 'cyber0info-rules-test',
      firestore: {
        rules,
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  it('allows verified owner to create, read, list, and update a valid entry', async () => {
    const aliceCtx = testEnv.authenticatedContext('alice', {
      email: 'alice@example.com',
      email_verified: true,
    });
    const db = aliceCtx.firestore();

    await assertSucceeds(
      setDoc(doc(db, 'users', 'alice', 'entries', 'e1'), makeValidEntryPayload('alice', 'e1'))
    );
    await assertSucceeds(getDoc(doc(db, 'users', 'alice', 'entries', 'e1')));
    await assertSucceeds(
      getDocs(query(collection(db, 'users', 'alice', 'entries'), where('ownerId', '==', 'alice')))
    );
    await assertSucceeds(
      updateDoc(doc(db, 'users', 'alice', 'entries', 'e1'), {
        notes: 'Updated pentest note',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('1. denies unauthenticated read and write', async () => {
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauthDb, 'users', 'alice', 'entries', 'e1')));
    await assertFails(
      setDoc(doc(unauthDb, 'users', 'alice', 'entries', 'e1'), makeValidEntryPayload('alice', 'e1'))
    );
  });

  it('2. denies authenticated user with unverified email', async () => {
    const unverifiedDb = testEnv
      .authenticatedContext('bob', { email: 'bob@example.com', email_verified: false })
      .firestore();

    await assertFails(
      setDoc(doc(unverifiedDb, 'users', 'bob', 'entries', 'e1'), makeValidEntryPayload('bob', 'e1'))
    );
    await assertFails(getDoc(doc(unverifiedDb, 'users', 'bob', 'workspace', 'state')));
  });

  it('3. denies cross-user read and list on another user namespace', async () => {
    await testEnv.withSecurityRulesDisabled(async (adminCtx) => {
      const adminDb = adminCtx.firestore();
      await setDoc(
        doc(adminDb, 'users', 'alice', 'entries', 'secret-1'),
        makeValidEntryPayload('alice', 'secret-1', {
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        })
      );
    });

    const bobDb = testEnv
      .authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
      .firestore();

    await assertFails(getDoc(doc(bobDb, 'users', 'alice', 'entries', 'secret-1')));
    await assertFails(
      getDocs(query(collection(bobDb, 'users', 'alice', 'entries'), where('ownerId', '==', 'alice')))
    );
  });

  it('4. denies spoofed ownerId on create', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice', 'entries', 'spoof-1'),
        makeValidEntryPayload('bob', 'spoof-1')
      )
    );
  });

  it('5. denies extra shadow fields not in schema', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice', 'entries', 'extra-1'),
        makeValidEntryPayload('alice', 'extra-1', { isAdmin: true })
      )
    );
  });

  it('6. denies forged client timestamps instead of request.time', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice', 'entries', 'forged-ts'),
        makeValidEntryPayload('alice', 'forged-ts', {
          createdAt: Timestamp.fromMillis(1700000000000),
          updatedAt: serverTimestamp(),
        })
      )
    );
  });

  it('7. denies mutating immutable createdAt on update', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice', 'entries', 'immut-1'), makeValidEntryPayload('alice', 'immut-1'))
    );

    await assertFails(
      updateDoc(doc(aliceDb, 'users', 'alice', 'entries', 'immut-1'), {
        notes: 'Valid note',
        createdAt: Timestamp.fromMillis(1600000000000),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('8. denies oversized string exceeding blueprint maxLength', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice', 'entries', 'big-str'),
        makeValidEntryPayload('alice', 'big-str', {
          title: 'X'.repeat(301),
        })
      )
    );
  });

  it('9. denies oversized list exceeding maxItems and invalid non-zero index elements', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice', 'entries', 'big-tags'),
        makeValidEntryPayload('alice', 'big-tags', {
          tags: Array.from({ length: 31 }, (_, i) => `t-${i}`),
        })
      )
    );

    await assertFails(
      setDoc(
        doc(aliceDb, 'users', 'alice', 'entries', 'bad-idx-tag'),
        makeValidEntryPayload('alice', 'bad-idx-tag', {
          tags: ['ok', 'A'.repeat(501)],
        })
      )
    );
  });

  it('10. denies reads and writes on undefined paths', async () => {
    const aliceDb = testEnv
      .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
      .firestore();

    await assertFails(getDoc(doc(aliceDb, 'admins', 'alice')));
    await assertFails(setDoc(doc(aliceDb, 'publicEntries', 'p1'), { foo: 'bar' }));
  });
});
