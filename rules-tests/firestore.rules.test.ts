/**
 * Firestore security rules tests (SPEC.md §14), run against the local emulator only:
 *   npm run test:rules
 */
import fs from 'node:fs';
import path from 'node:path';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  addDoc,
  where,
} from 'firebase/firestore';

let env: RulesTestEnvironment;
const DAY = 24 * 3600 * 1000;

beforeAll(async () => {
  // Expected denials would otherwise print as warnings.
  setLogLevel('error');
  env = await initializeTestEnvironment({
    projectId: 'demo-sourced-rules',
    firestore: {
      rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  // Seed with rules disabled (like the admin upload script).
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'topics/1'), {
      day: 1,
      publishAt: Timestamp.fromMillis(Date.now() - DAY),
    });
    await setDoc(doc(db, 'topics/2'), {
      day: 2,
      publishAt: Timestamp.fromMillis(Date.now() + DAY),
    });
  });
});

const anon = () => env.unauthenticatedContext().firestore();
const signedIn = () => env.authenticatedContext('anon-user').firestore();
const pastBound = () => Timestamp.fromMillis(Date.now() - 60 * 1000);

describe('topics', () => {
  it('a published topic can be read', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'topics/1')));
  });

  it('an unpublished topic cannot be read, even by its id', async () => {
    await assertFails(getDoc(doc(anon(), 'topics/2')));
  });

  it('a list query with the date filter and a limit is allowed', async () => {
    const q = query(collection(anon(), 'topics'), where('publishAt', '<=', pastBound()), limit(63));
    const snap = await assertSucceeds(getDocs(q));
    expect(snap.docs.map((d) => d.id)).toEqual(['1']);
  });

  it('a list query without the date filter is rejected', async () => {
    await assertFails(getDocs(query(collection(anon(), 'topics'), limit(63))));
  });

  it('a list query without a limit, or with a limit above 70, is rejected', async () => {
    await assertFails(
      getDocs(query(collection(anon(), 'topics'), where('publishAt', '<=', pastBound()))),
    );
    await assertFails(
      getDocs(
        query(collection(anon(), 'topics'), where('publishAt', '<=', pastBound()), limit(71)),
      ),
    );
  });

  it('a list query that reaches into the future is rejected', async () => {
    const future = Timestamp.fromMillis(Date.now() + 2 * DAY);
    await assertFails(
      getDocs(query(collection(anon(), 'topics'), where('publishAt', '<=', future), limit(63))),
    );
  });

  it('clients can never write topics', async () => {
    await assertFails(setDoc(doc(signedIn(), 'topics/3'), { day: 3, publishAt: pastBound() }));
  });
});

describe('reports', () => {
  const valid = () => ({
    day: 4,
    path: 'summary[2]',
    message: 'The date looks wrong.',
    createdAt: serverTimestamp(),
    appVersion: '1.0.0',
  });

  it('a signed-in (anonymous) user can create a valid report', async () => {
    await assertSucceeds(addDoc(collection(signedIn(), 'reports'), valid()));
  });

  it('a report about the app itself uses day 0; negative days are rejected', async () => {
    await assertSucceeds(
      addDoc(collection(signedIn(), 'reports'), { ...valid(), day: 0, path: 'app/bug' }),
    );
    await assertFails(addDoc(collection(signedIn(), 'reports'), { ...valid(), day: -1 }));
  });

  it('a signed-out user cannot create a report', async () => {
    await assertFails(addDoc(collection(anon(), 'reports'), valid()));
  });

  it('extra fields, long messages and fake dates are rejected', async () => {
    await assertFails(addDoc(collection(signedIn(), 'reports'), { ...valid(), email: 'x@y.z' }));
    await assertFails(
      addDoc(collection(signedIn(), 'reports'), { ...valid(), message: 'x'.repeat(501) }),
    );
    await assertFails(addDoc(collection(signedIn(), 'reports'), { ...valid(), message: '' }));
    await assertFails(
      addDoc(collection(signedIn(), 'reports'), { ...valid(), createdAt: Timestamp.fromMillis(0) }),
    );
  });

  it('reports cannot be read, updated or deleted by clients', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'reports/r1'), { day: 1, message: 'm' });
    });
    await assertFails(getDoc(doc(signedIn(), 'reports/r1')));
    await assertFails(getDocs(query(collection(signedIn(), 'reports'), limit(1))));
    await assertFails(setDoc(doc(signedIn(), 'reports/r1'), { day: 2 }));
  });

  it('any other collection is closed', async () => {
    await assertFails(getDoc(doc(signedIn(), 'users/u1')));
    await assertFails(setDoc(doc(signedIn(), 'progress/u1'), { xp: 1 }));
  });
});
