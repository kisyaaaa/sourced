/**
 * Lists the error reports sent from the app (Firestore `reports`, newest first). Read-only.
 *   npm run reports            last 50
 *   npm run reports -- 200     last 200
 * Clients cannot read reports (firestore.rules); this uses the admin key from FIREBASE_SERVICE_ACCOUNT_PATH.
 */
import fs from 'node:fs';

import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Timestamp } from 'firebase-admin/firestore';

import { serviceAccountPath } from './lib/serviceAccount';

async function main() {
  const max = Number(process.argv[2]) || 50;
  const key = JSON.parse(fs.readFileSync(serviceAccountPath(), 'utf8'));
  initializeApp({ credential: cert(key), projectId: key.project_id });

  const snap = await getFirestore()
    .collection('reports')
    .orderBy('createdAt', 'desc')
    .limit(max)
    .get();
  if (snap.empty) {
    console.log('No reports yet.');
    return;
  }
  console.log(`${snap.size} report(s), newest first:\n`);
  for (const d of snap.docs) {
    const r = d.data() as {
      day: number;
      path: string;
      message: string;
      createdAt?: Timestamp;
      appVersion: string;
    };
    const when = r.createdAt
      ? r.createdAt.toDate().toISOString().replace('T', ' ').slice(0, 16)
      : '?';
    const where = r.day === 0 ? 'app' : `day ${r.day}`;
    console.log(`${when} UTC · ${where} · ${r.path} · v${r.appVersion}\n  ${r.message}\n`);
  }
}

main().catch((e: unknown) => {
  console.error('Could not list reports:', e instanceof Error ? e.message : e);
  process.exit(1);
});
