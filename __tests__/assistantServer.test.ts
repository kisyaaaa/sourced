/**
 * Milestone M9: the assistant server (server/src/reply.ts), the phone's adapter
 * (src/data/assistantServer.ts) and how the companion routes a question (topics or Google Search).
 */
import {
  assistantReducer,
  initialAssistant,
  spokenReply,
  WEB_INTRO,
  WEB_INTRO_NO_LINK,
  WEB_SEARCH_MESSAGES,
  type AssistantSource,
  type AssistantTurn,
} from '@/domain/assistant';
import type { AssistantApi, TopicSource } from '@/domain/ports';
import { routeQuestion, WEB_SOURCE_REPLY, WEB_SOURCE_REPLY_NO_LINK } from '@/domain/topicAssistant';
import type { Topic } from '@/domain/types';
import { createTopicAssistant } from '@/domain/useCases/assistant';
import { createServerAssistant, parseServerReply } from '@/data/assistantServer';
import {
  geminiRequest,
  handleReply,
  parseGemini,
  promptFor,
  readQuestions,
  type FetchLike,
} from '../server/src/reply';

// ---------- Gemini fakes ----------

const GEMINI_OK = {
  candidates: [
    {
      content: {
        parts: [
          { text: 'The clarinet is a woodwind instrument ', thought: false },
          { text: 'with a single reed.' },
        ],
      },
      groundingMetadata: {
        groundingChunks: [
          {
            web: {
              uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/a',
              title: 'britannica.com',
            },
          },
          {
            web: {
              uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/b',
              title: 'en.wikipedia.org',
            },
          },
        ],
        searchEntryPoint: { renderedContent: '<div class="chips">clarinet</div>' },
      },
    },
  ],
};

type Sent = { url: string; headers: Record<string, string>; body: unknown };

function fakeGemini(status: number, data: unknown, sent: Sent[] = []): FetchLike {
  return async (url, init) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => data,
      text: async () => JSON.stringify(data),
    };
  };
}

const settings = (fetch: FetchLike) => ({
  apiKey: 'test-key' as string | undefined,
  model: 'gemini-3.5-flash-lite',
  fetch,
});

describe('assistant server — request', () => {
  test('keeps the last 3 non-empty questions, trimmed and cut to 300 characters', () => {
    expect(readQuestions({ questions: ['a', ' ', 'b', 'c', ' d ', 42] })).toEqual(['b', 'c', 'd']);
    expect(readQuestions({ questions: ['x'.repeat(400)] })?.[0]).toHaveLength(300);
    expect(readQuestions({})).toBeNull();
    expect(readQuestions({ questions: [] })).toBeNull();
    expect(readQuestions('clarinet')).toBeNull();
  });

  test('earlier questions are context; the last one is the question', () => {
    expect(promptFor(['clarinet?'])).toBe('clarinet?');
    expect(promptFor(['clarinet?', 'tell me more'])).toBe(
      'Earlier questions in this conversation: "clarinet?".\nAnswer this one: "tell me more"',
    );
  });

  test('asks Gemini with the Google Search tool and a spoken-answer instruction', () => {
    const body = geminiRequest(['clarinet?']);
    expect(body.tools).toEqual([{ google_search: {} }]);
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'clarinet?' }] }]);
    expect(body.systemInstruction.parts[0]?.text).toMatch(/plain text/);
  });

  test('search off: no Google Search tool, and the model is told it cannot search', () => {
    const body = geminiRequest(['clarinet?'], false);
    expect(body).not.toHaveProperty('tools');
    expect(body.systemInstruction.parts[0]?.text).toMatch(/cannot search the web/);
  });
});

describe('assistant server — answer kept as Google returned it', () => {
  test('text parts joined, links and Search Suggestions unchanged', () => {
    expect(parseGemini(GEMINI_OK)).toEqual({
      text: 'The clarinet is a woodwind instrument with a single reed.',
      links: [
        {
          title: 'britannica.com',
          url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/a',
        },
        {
          title: 'en.wikipedia.org',
          url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/b',
        },
      ],
      suggestionsHtml: '<div class="chips">clarinet</div>',
    });
  });

  test('no grounding: no links, no suggestions; no text: no answer; thoughts are skipped', () => {
    const plain = { candidates: [{ content: { parts: [{ text: 'Hello.' }] } }] };
    expect(parseGemini(plain)).toEqual({ text: 'Hello.', links: [], suggestionsHtml: null });
    expect(parseGemini({ candidates: [{ finishReason: 'SAFETY' }] })).toBeNull();
    expect(parseGemini(null)).toBeNull();
    const thought = {
      candidates: [{ content: { parts: [{ text: 'plan', thought: true }, { text: 'Yes.' }] } }],
    };
    expect(parseGemini(thought)?.text).toBe('Yes.');
  });
});

describe('assistant server — handleReply', () => {
  test('200: sends only the questions, with the key in a header (never in the URL)', async () => {
    const sent: Sent[] = [];
    const r = await handleReply(
      { questions: ['clarinet?'], name: 'Ana', progress: 900 },
      settings(fakeGemini(200, GEMINI_OK, sent)),
    );
    expect(r.status).toBe(200);
    expect(sent[0]?.url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    );
    expect(sent[0]?.headers['x-goog-api-key']).toBe('test-key');
    expect(JSON.stringify(sent[0]?.body)).not.toMatch(/Ana|900/);
  });

  test('errors: bad request 400, no key 500, quota 429, refused 500, no answer 502, network 502', async () => {
    const ok = fakeGemini(200, GEMINI_OK);
    expect((await handleReply({}, settings(ok))).status).toBe(400);
    expect(await handleReply({ questions: ['q'] }, { ...settings(ok), apiKey: undefined })).toEqual(
      {
        status: 500,
        body: { error: 'server-config' },
      },
    );
    expect(await handleReply({ questions: ['q'] }, settings(fakeGemini(429, {})))).toEqual({
      status: 429,
      body: { error: 'quota' },
    });
    expect((await handleReply({ questions: ['q'] }, settings(fakeGemini(403, {})))).body).toEqual({
      error: 'server-config',
    });
    expect((await handleReply({ questions: ['q'] }, settings(fakeGemini(200, {})))).body).toEqual({
      error: 'no-answer',
    });
    const down: FetchLike = async () => {
      throw new Error('network down');
    };
    expect((await handleReply({ questions: ['q'] }, settings(down))).status).toBe(502);
  });
});

// ---------- the phone's adapter ----------

type AppFetch = Parameters<typeof createServerAssistant>[1];

function fakeServer(status: number, body: unknown, sent: unknown[] = []): AppFetch {
  return async (_url, init) => {
    sent.push(JSON.parse(init.body));
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
}

const user = (text: string): AssistantTurn => ({ role: 'user', text });
const said = (text: string): AssistantTurn => ({ role: 'assistant', text });

describe('phone adapter (src/data/assistantServer.ts)', () => {
  test('sends only the last 3 questions, never the answers', async () => {
    const sent: unknown[] = [];
    const api = createServerAssistant(
      'https://example.workers.dev/',
      fakeServer(200, parseGemini(GEMINI_OK), sent),
    );
    const r = await api.reply([user('q1'), said('a1'), user('q2'), user('q3'), user('q4')]);
    expect(sent[0]).toEqual({ questions: ['q2', 'q3', 'q4'] });
    expect(r.sources).toEqual([]);
    expect(r.web?.links).toHaveLength(2);
    expect(r.web?.suggestionsHtml).toContain('chips');
  });

  test('each failure becomes a sentence the companion can say', async () => {
    const ask = (f: AppFetch) => createServerAssistant('https://x.dev', f).reply([user('q')]);
    await expect(ask(fakeServer(429, { error: 'quota' }))).rejects.toThrow(
      WEB_SEARCH_MESSAGES.quota,
    );
    await expect(ask(fakeServer(500, { error: 'server-config' }))).rejects.toThrow(
      WEB_SEARCH_MESSAGES['not-configured'],
    );
    await expect(ask(fakeServer(502, { error: 'no-answer' }))).rejects.toThrow(
      WEB_SEARCH_MESSAGES['no-answer'],
    );
    await expect(ask(fakeServer(200, { text: 5 }))).rejects.toThrow(WEB_SEARCH_MESSAGES.failed);
    const offline: AppFetch = async () => {
      throw new TypeError('Network request failed');
    };
    await expect(ask(offline)).rejects.toThrow(WEB_SEARCH_MESSAGES.offline);
  });

  test('parseServerReply refuses a malformed body', () => {
    expect(parseServerReply({ text: 'Hi', links: [{ title: 'a' }] })).toBeNull();
    expect(parseServerReply({ text: ' ', links: [] })).toBeNull();
    expect(parseServerReply({ text: 'Hi', links: [] })).toEqual({
      text: 'Hi',
      links: [],
      suggestionsHtml: null,
    });
  });
});

// ---------- routing and speech ----------

const TOPICS = [
  { day: 3, slug: 'terracotta-army', title: 'The Terracotta Army', category: 'history' },
] as unknown as Topic[];

describe('who answers: verified topics or the assistant server', () => {
  test('buttons and short requests stay on the verified topics', () => {
    for (const q of ['Something fun', 'Tell me more', 'Where is that from?', 'history', 'hello']) {
      expect(routeQuestion(q, TOPICS, false, true)).toBe('topics');
    }
  });

  test('a question naming a verified topic stays on it, even a long one', () => {
    expect(
      routeQuestion('Why was the terracotta army painted in bright colours?', TOPICS, false, true),
    ).toBe('topics');
  });

  test('other questions go to the assistant server, only when it is set up', () => {
    expect(routeQuestion('I want to learn about the clarinet', TOPICS, false, true)).toBe('web');
    expect(routeQuestion('Teach me about volcanoes', TOPICS, false, true)).toBe('web');
    expect(routeQuestion('Who invented the telephone?', TOPICS, false, true)).toBe('web');
    expect(routeQuestion('I want to learn about the clarinet', TOPICS, false, false)).toBe(
      'topics',
    );
  });

  test('after an AI answer: "tell me more" asks the server again, "where is it from" stays on the phone', () => {
    expect(routeQuestion('Tell me more', TOPICS, true, true)).toBe('web');
    expect(routeQuestion('Where is that from?', TOPICS, true, true)).toBe('web-source');
  });

  test('the companion asks the server only for web questions', async () => {
    const asked: AssistantTurn[][] = [];
    const web: AssistantApi = {
      async reply(turns) {
        asked.push(turns);
        return {
          text: 'A reed instrument.',
          sources: [],
          web: { links: [], suggestionsHtml: null },
        };
      },
    };
    const topics: TopicSource = {
      listPublished: async () => [],
      get: async () => null,
    } as unknown as TopicSource;
    const api = createTopicAssistant(
      { topics, web, seasonStart: async () => '2026-12-01' },
      () => new Date('2026-12-14T12:00:00Z'),
    );
    const r = await api.reply([user('I want to learn about the clarinet')]);
    expect(r.web).toBeDefined();
    expect(asked).toHaveLength(1);
    const where = await api.reply([
      user('I want to learn about the clarinet'),
      { role: 'assistant', text: r.text, sources: [], web: r.web },
      user('Where is that from?'),
    ]);
    // Google Search off: no link, so the companion must not claim Google or links.
    expect(where.text).toBe(WEB_SOURCE_REPLY_NO_LINK);
    expect(asked).toHaveLength(1);
    const linked = {
      links: [{ title: 'britannica.com', url: 'https://x.org' }],
      suggestionsHtml: null,
    };
    const whereLinked = await api.reply([
      user('I want to learn about the clarinet'),
      { role: 'assistant', text: r.text, sources: [], web: linked },
      user('Where is that from?'),
    ]);
    expect(whereLinked.text).toBe(WEB_SOURCE_REPLY);
  });
});

describe('an AI answer in the conversation', () => {
  const source: AssistantSource = { title: 't', publisher: 'p', url: 'https://x.org', score: 10 };

  test('kept as returned: no trust filter on it', () => {
    let s = assistantReducer(initialAssistant(), { type: 'start' });
    s = assistantReducer(s, { type: 'heard', text: 'clarinet?' });
    s = assistantReducer(s, {
      type: 'replied',
      text: 'Answer.',
      sources: [source],
      web: { links: [{ title: 'britannica.com', url: 'https://g/a' }], suggestionsHtml: '<div/>' },
    });
    const turn = s.turns[s.turns.length - 1];
    expect(turn?.web?.links).toHaveLength(1);
    expect(turn?.sources).toEqual([]);
  });

  test('announced as an AI answer (as Google Search when it is on), then read without markdown', () => {
    const web = { links: [{ title: 'a', url: 'https://g/a' }], suggestionsHtml: null };
    expect(spokenReply({ role: 'assistant', text: 'It is **loud**.', web })).toBe(
      `${WEB_INTRO} It is loud.`,
    );
    expect(
      spokenReply({ role: 'assistant', text: 'Hi.', web: { links: [], suggestionsHtml: null } }),
    ).toBe(`${WEB_INTRO_NO_LINK} Hi.`);
  });
});
