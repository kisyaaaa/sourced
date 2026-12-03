/**
 * Upload verified topics to Firestore (SPEC.md §9 step 4).
 *
 *   npx tsx tools/upload-topics.ts            upload every file with verification.status = "pass"
 *   npx tsx tools/upload-topics.ts --dry-run  show what would be uploaded, write nothing
 *   --prune   also delete Firestore topics whose file no longer passes (e.g. after a weekly re-run)
 *
 * Writes topics/{day} = the topic JSON + publishAt (Timestamp, SPEC.md §6.1).
 * Uses firebase-admin with the service-account key from FIREBASE_SERVICE_ACCOUNT_PATH (.env).
 * Admin access bypasses the security rules: this key never goes into the app.
 */
import fs from 'node:fs';
import path from 'node:path';

import { cert, initializeApp } from 'firebase-admin/app';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';

import { topicSchema } from '../content/schema';
import { publishAt } from '../src/domain/calendar';

const root = path.join(__dirname, '..');
const topicsDir = path.join(root, 'content', 'topics');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const prune = args.includes('--prune');

function readEnv(): Record<string, string> {
  const file = path.join(root, '.env');
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => [m[1] ?? '', m[2] ?? '']),
  );
}

async function main() {
  const env = readEnv();
  const keyPath = path.resolve(
    root,
    env.FIREBASE_SERVICE_ACCOUNT_PATH ?? './secrets/firebase-service-account.json',
  );
  if (!fs.existsSync(keyPath)) throw new Error(`Service-account key not found: ${keyPath}`);

  const toUpload: { day: number; file: string; data: Record<string, unknown> }[] = [];
  const skipped: string[] = [];
  for (const file of fs
    .readdirSync(topicsDir)
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const raw: unknown = JSON.parse(fs.readFileSync(path.join(topicsDir, file), 'utf8'));
    const parsed = topicSchema.safeParse(raw);
    if (!parsed.success) {
      skipped.push(`${file}: invalid schema`);
      continue;
    }
    const t = parsed.data;
    if (t.verification?.status !== 'pass') {
      skipped.push(
        `${file}: verification is "${t.verification?.status ?? 'missing'}" (run npm run validate)`,
      );
      continue;
    }
    toUpload.push({
      day: t.day,
      file,
      data: { ...t, publishAt: Timestamp.fromDate(publishAt(t.day)) },
    });
  }

  console.log(`To upload: ${toUpload.length}`);
  toUpload.forEach((u) =>
    console.log(`  + topics/${u.day}  (${u.file}, publishes ${publishAt(u.day).toISOString()})`),
  );
  if (skipped.length) {
    console.log(`Skipped: ${skipped.length}`);
    skipped.forEach((s) => console.log(`  - ${s}`));
  }

  const key = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  initializeApp({ credential: cert(key), projectId: key.project_id });
  const db = getFirestore();

  const remote = await db.collection('topics').select().get();
  const passing = new Set(toUpload.map((u) => String(u.day)));
  const stale = remote.docs.map((d) => d.id).filter((id) => !passing.has(id));
  if (stale.length) {
    console.log(
      `${prune ? 'Deleting' : 'In Firestore but not passing (use --prune to delete)'}: ${stale.join(', ')}`,
    );
  }

  if (dryRun) {
    console.log('\nDry run: nothing written.');
    return;
  }

  const batch = db.batch();
  for (const u of toUpload) batch.set(db.collection('topics').doc(String(u.day)), u.data);
  if (prune) for (const id of stale) batch.delete(db.collection('topics').doc(id));
  if (toUpload.length || (prune && stale.length)) await batch.commit();
  console.log(`\nDone: ${toUpload.length} uploaded${prune ? `, ${stale.length} deleted` : ''}.`);
}

main().catch((e: unknown) => {
  console.error('Upload failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
