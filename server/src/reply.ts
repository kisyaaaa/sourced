/**
 * Assistant server core (SPEC.md §16, milestone M9): the learner's question in, a Google Search
 * answer out. Pure: the Worker (index.ts) passes fetch and the settings, so Jest tests it without
 * Cloudflare (__tests__/assistantServer.test.ts).
 *
 * Gemini API free tier, model GEMINI_MODEL (wrangler.toml), with Grounding with Google Search. Google's terms for
 * grounding: the answer and its links are returned exactly as Gemini gave them, with the Search
 * Suggestions HTML that the app must show next to the answer. Nothing is stored or cached here.
 */

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models';

/** The new question and at most two before it (so "tell me more" keeps its subject). */
export const MAX_QUESTIONS = 3;
export const MAX_QUESTION_CHARS = 300;
const TIMEOUT_MS = 20_000;

/** How the companion should answer: short, spoken, plain text. */
export const SYSTEM_INSTRUCTION = [
  'You are the spoken companion of Sourced, an app for learning one topic a day.',
  'The learner may be listening while driving, so your answer is read aloud.',
  'Answer in English in 2 to 4 short sentences of plain text: no lists, no markdown, no links, no emojis.',
  'Always use Google Search, and prefer facts from encyclopedias, universities, museums, scientific journals and public institutions.',
  'If you cannot find a reliable answer, say so in one sentence.',
  'For medical, legal or financial questions, give general information only and suggest asking a professional.',
].join(' ');

/** Without Google Search the model answers from memory: it must say when it is not sure. */
export const NO_SEARCH_INSTRUCTION = SYSTEM_INSTRUCTION.replace(
  'Always use Google Search, and prefer facts from encyclopedias, universities, museums, scientific journals and public institutions.',
  'You cannot search the web: answer only with well-established facts, and say so when you are not sure.',
);

export type ServerLink = { title: string; url: string };
export type ServerReply = { text: string; links: ServerLink[]; suggestionsHtml: string | null };
export type ServerError = 'bad-request' | 'server-config' | 'quota' | 'no-answer' | 'failed';
export type Result = { status: number; body: ServerReply | { error: ServerError } };

export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }>;

export type Settings = {
  apiKey: string | undefined;
  model: string;
  /** false = no Google Search tool (GEMINI_SEARCH = "off"): an AI answer without any source. */
  search?: boolean;
  fetch: FetchLike;
  /** Server log (wrangler tail). Never given the learner's question. */
  log?: (message: string) => void;
};

const asObject = (x: unknown): Record<string, unknown> | null =>
  x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null;
const asArray = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);

/** The questions from the app's request body `{ questions: string[] }`; null if unusable. */
export function readQuestions(body: unknown): string[] | null {
  const raw = asArray(asObject(body)?.questions);
  const questions = raw
    .filter((q): q is string => typeof q === 'string')
    .map((q) => q.trim().slice(0, MAX_QUESTION_CHARS))
    .filter((q) => q.length > 0)
    .slice(-MAX_QUESTIONS);
  return questions.length > 0 ? questions : null;
}

/** One prompt: the new question, with the earlier ones as context. */
export function promptFor(questions: string[]): string {
  const last = questions[questions.length - 1] ?? '';
  const earlier = questions.slice(0, -1);
  if (earlier.length === 0) return last;
  return `Earlier questions in this conversation: ${earlier.map((q) => `"${q}"`).join('; ')}.\nAnswer this one: "${last}"`;
}

/** Body of Gemini's generateContent request, with the Google Search tool unless `search` is false. */
export function geminiRequest(questions: string[], search = true) {
  return {
    systemInstruction: { parts: [{ text: search ? SYSTEM_INSTRUCTION : NO_SEARCH_INSTRUCTION }] },
    contents: [{ role: 'user', parts: [{ text: promptFor(questions) }] }],
    ...(search ? { tools: [{ google_search: {} }] } : {}),
  };
}

/**
 * The answer text, the web sources (groundingChunks) and the Search Suggestions
 * (searchEntryPoint.renderedContent), as Gemini returned them. null when there is no answer text.
 */
export function parseGemini(data: unknown): ServerReply | null {
  const candidate = asObject(asArray(asObject(data)?.candidates)[0]);
  if (!candidate) return null;
  const text = asArray(asObject(candidate.content)?.parts)
    .map(asObject)
    .filter((p) => p !== null && p.thought !== true && typeof p.text === 'string')
    .map((p) => p?.text as string)
    .join('')
    .trim();
  if (!text) return null;
  const meta = asObject(candidate.groundingMetadata);
  const links: ServerLink[] = [];
  for (const chunk of asArray(meta?.groundingChunks)) {
    const web = asObject(asObject(chunk)?.web);
    if (!web || typeof web.uri !== 'string') continue;
    links.push({
      title: typeof web.title === 'string' && web.title ? web.title : web.uri,
      url: web.uri,
    });
  }
  const html = asObject(meta?.searchEntryPoint)?.renderedContent;
  return { text, links, suggestionsHtml: typeof html === 'string' && html.trim() ? html : null };
}

/** POST /v1/reply. */
export async function handleReply(body: unknown, s: Settings): Promise<Result> {
  const questions = readQuestions(body);
  if (!questions) return { status: 400, body: { error: 'bad-request' } };
  if (!s.apiKey) {
    s.log?.('GEMINI_API_KEY is not set: run `npx wrangler secret put GEMINI_API_KEY`.');
    return { status: 500, body: { error: 'server-config' } };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Awaited<ReturnType<FetchLike>>;
  try {
    res = await s.fetch(`${GEMINI_API}/${encodeURIComponent(s.model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': s.apiKey },
      body: JSON.stringify(geminiRequest(questions, s.search !== false)),
      signal: controller.signal,
    });
  } catch (e) {
    s.log?.(`Gemini request failed: ${e instanceof Error ? e.message : String(e)}`);
    return { status: 502, body: { error: 'failed' } };
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    s.log?.(`Gemini answered ${res.status} (model ${s.model}): ${detail.slice(0, 3000)}`);
    // No billing account: a used-up free quota is an error (429), never a bill.
    if (res.status === 429) return { status: 429, body: { error: 'quota' } };
    // Wrong key, model not open to this account, or a request Google refuses.
    if ([400, 401, 403, 404].includes(res.status)) {
      return { status: 500, body: { error: 'server-config' } };
    }
    return { status: 502, body: { error: 'failed' } };
  }

  const reply = parseGemini(await res.json().catch(() => null));
  if (!reply) return { status: 502, body: { error: 'no-answer' } };
  return { status: 200, body: reply };
}
