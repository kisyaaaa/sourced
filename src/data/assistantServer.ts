/**
 * Assistant server adapter (milestone M9): asks our Cloudflare Worker (server/), which asks Gemini
 * (with Google Search only when the server switches it on). The phone never holds the AI key; it
 * only knows the server's public URL.
 *
 * Privacy: only the learner's last questions are sent (no answers, no name, no progress).
 */
import {
  webSearchError,
  type AssistantReply,
  type AssistantTurn,
  type WebLink,
} from '@/domain/assistant';
import type { AssistantApi } from '@/domain/ports';

/** Questions sent: the new one and up to two before it, so "tell me more" keeps its subject. */
export const QUESTIONS_SENT = 3;
/** The server answers in about 2–6 s; after this, the companion says the search did not work. */
const TIMEOUT_MS = 25_000;

type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** What the server returns (server/src/reply.ts). Anything else is treated as a failure. */
export function parseServerReply(
  data: unknown,
): { text: string; links: WebLink[]; suggestionsHtml: string | null } | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (typeof d.text !== 'string' || d.text.trim() === '' || !Array.isArray(d.links)) return null;
  const links: WebLink[] = [];
  for (const l of d.links) {
    if (!l || typeof l !== 'object') return null;
    const { title, url } = l as Record<string, unknown>;
    if (typeof title !== 'string' || typeof url !== 'string') return null;
    links.push({ title, url });
  }
  const html = d.suggestionsHtml;
  return { text: d.text, links, suggestionsHtml: typeof html === 'string' ? html : null };
}

export function createServerAssistant(baseUrl: string, fetchFn: FetchLike): AssistantApi {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/v1/reply`;
  return {
    async reply(turns: AssistantTurn[]): Promise<AssistantReply> {
      const questions = turns
        .filter((t) => t.role === 'user')
        .map((t) => t.text)
        .slice(-QUESTIONS_SENT);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      let res: Awaited<ReturnType<FetchLike>>;
      try {
        res = await fetchFn(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ questions }),
          signal: controller.signal,
        });
      } catch {
        throw webSearchError(controller.signal.aborted ? 'failed' : 'offline');
      } finally {
        clearTimeout(timer);
      }
      const body = await res.json().catch(() => null);
      const code =
        body && typeof body === 'object' ? (body as Record<string, unknown>).error : undefined;
      if (!res.ok) {
        if (res.status === 429 || code === 'quota') throw webSearchError('quota');
        if (code === 'server-config') throw webSearchError('not-configured');
        if (code === 'no-answer') throw webSearchError('no-answer');
        throw webSearchError('failed');
      }
      const reply = parseServerReply(body);
      if (!reply) throw webSearchError('failed');
      return {
        text: reply.text,
        sources: [],
        web: { links: reply.links, suggestionsHtml: reply.suggestionsHtml },
      };
    },
  };
}

// EXPO_PUBLIC_* variables are inlined at build time; they must be read with literal names.
const url = process.env.EXPO_PUBLIC_ASSISTANT_URL;

/** null when .env has no EXPO_PUBLIC_ASSISTANT_URL: the companion then uses the verified topics only. */
export const assistantServer: AssistantApi | null = url
  ? createServerAssistant(url, (u, init) => fetch(u, init))
  : null;
