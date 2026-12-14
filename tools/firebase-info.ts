/**
 * Prints the Firestore database location and mode (read-only check, admin key).
 *   npx tsx tools/firebase-info.ts
 */
import fs from 'node:fs';

import { JWT } from 'google-auth-library';

import { serviceAccountPath } from './lib/serviceAccount';

async function main() {
  const credentials = JSON.parse(fs.readFileSync(serviceAccountPath(), 'utf8'));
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
