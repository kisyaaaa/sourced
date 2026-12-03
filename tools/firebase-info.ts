/**
 * Prints the Firestore database location and mode (read-only check, admin key).
 *   npx tsx tools/firebase-info.ts
 */
import fs from 'node:fs';
import path from 'node:path';

import { JWT } from 'google-auth-library';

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
  const keyFile = path.resolve(
    root,
    env.FIREBASE_SERVICE_ACCOUNT_PATH ?? './secrets/firebase-service-account.json',
  );
  const credentials = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  const client = new JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const projectId: string = credentials.project_id;
  const res = await client.request<{ locationId?: string; type?: string; name?: string }>({
    url: `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)`,
  });
  console.log('project :', projectId);
  console.log('database:', res.data.name);
  console.log('location:', res.data.locationId);
  console.log('type    :', res.data.type);
  const cfg = await client.request<{ signIn?: { anonymous?: { enabled?: boolean } } }>({
    url: `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`,
  });
  console.log('anonymous auth:', cfg.data.signIn?.anonymous?.enabled ? 'enabled' : 'NOT enabled');
}

main().catch((e: unknown) => {
  console.error('Failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
