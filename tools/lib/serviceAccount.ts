/**
 * The Firebase service-account key used by the admin scripts (upload, rules, reports, info).
 * It stays on the author's computer and is never committed: its path is FIREBASE_SERVICE_ACCOUNT_PATH in .env.
 */
import fs from 'node:fs';
import path from 'node:path';

/** The project folder. */
export const root = path.join(__dirname, '..', '..');

/** KEY=value lines of the project's .env file (empty when there is no .env). */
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

/** Path of the service-account key file; throws when the file does not exist. */
export function serviceAccountPath(): string {
  const keyPath = path.resolve(
    root,
    readEnv().FIREBASE_SERVICE_ACCOUNT_PATH ?? './secrets/firebase-service-account.json',
  );
  if (!fs.existsSync(keyPath)) throw new Error(`Service-account key not found: ${keyPath}`);
  return keyPath;
}
