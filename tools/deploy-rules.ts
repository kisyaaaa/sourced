/**
 * Publishes firestore.rules to the real project with the service-account key (no `firebase login`).
 *   npm run deploy:rules
 * Run `npm run test:rules` first: the rules are tested on the emulator before going live.
 *
 * Uses the Firebase Admin "security rules" API (the firebase CLI needs extra Google Cloud
 * permissions that the default Firebase service account does not have).
 */
import fs from 'node:fs';
import path from 'node:path';

import { cert, initializeApp } from 'firebase-admin/app';
import { getSecurityRules } from 'firebase-admin/security-rules';

const root = path.join(__dirname, '..');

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
  const key = JSON.parse(fs.readFileSync(keyPath, 'utf8'));

  initializeApp({ credential: cert(key), projectId: key.project_id });
  const rules = getSecurityRules();
  const source = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

  console.log(`Publishing firestore.rules to ${key.project_id}…`);
  const ruleset = await rules.releaseFirestoreRulesetFromSource(source);
  console.log(`Done: ruleset ${ruleset.name} (created ${ruleset.createTime}) is now live.`);

  // Read back what is live, to be sure.
  const live = await rules.getFirestoreRuleset();
  console.log(
    live.source[0]?.content === source
      ? 'Check: live rules match firestore.rules.'
      : 'WARNING: live rules differ!',
  );
}

main().catch((e: unknown) => {
  console.error('Deploy failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
