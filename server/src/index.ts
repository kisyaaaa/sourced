/**
 * Sourced assistant server: a Cloudflare Worker (Workers Free plan).
 *
 *   GET  /           → { ok, model, search, keySet }   (check that the Worker runs and has its key)
 *   POST /v1/reply   { questions: string[] } → { text, links, suggestionsHtml } | { error }
 *
 * The Gemini key is a Worker secret (GEMINI_API_KEY), never in the app or in Git. See README.md.
 */
import { DEFAULT_MODEL, handleReply } from './reply';

type Env = { GEMINI_API_KEY?: string; GEMINI_MODEL?: string; GEMINI_SEARCH?: string };

const HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
  // The web build of the app (development only) calls the server from a browser.
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  // Google's grounding terms: answers are not cached.
  'cache-control': 'no-store',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const model = env.GEMINI_MODEL || DEFAULT_MODEL;
    const search = env.GEMINI_SEARCH !== 'off';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEADERS });
    if (pathname === '/' && request.method === 'GET') {
      return json(200, { ok: true, model, search, keySet: Boolean(env.GEMINI_API_KEY) });
    }
    if (pathname !== '/v1/reply') return json(404, { error: 'not-found' });
    if (request.method !== 'POST') return json(405, { error: 'method-not-allowed' });

    const body: unknown = await request.json().catch(() => null);
    const result = await handleReply(body, {
      apiKey: env.GEMINI_API_KEY,
      model,
      search,
      fetch: (url, init) => fetch(url, init),
      log: (message) => console.error(message),
    });
    return json(result.status, result.body);
  },
};
