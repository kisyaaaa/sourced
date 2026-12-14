/**
 * Assistant mode (SPEC.md §16): a spoken conversation, as a pure state machine.
 * The screen sends events; the adapters (voice, server) live in src/data. "listening" means waiting
 * for the learner: a button or a typed question (speech recognition was not built, SPEC.md M8).
 *
 *   idle → listening → thinking → speaking → listening → …
 *                  ↘ error (retry → listening)        stop → idle (from any phase)
 */
import { isTrusted } from './sourceTrust';

export type AssistantSource = {
  title: string;
  publisher: string;
  url: string;
  /** Trust score 0–100: the whitelist tier score of a verified topic source (sourceTrust.ts). */
  score: number;
};

/** A link that came with a Google Search answer, exactly as Google gave it (title + URL). */
export type WebLink = { title: string; url: string };

/**
 * An answer from Google Search (assistant server, milestone M9). Google's terms for Grounding with
 * Google Search: the answer is shown and read as Google returned it, together with its Search
 * Suggestions (`suggestionsHtml`, Google's own HTML); it is never modified, sorted or scored. It is
 * an AI answer, never a verified topic.
 */
export type WebAnswer = { links: WebLink[]; suggestionsHtml: string | null };

/** What the companion answers: verified-topic sources, or (web) a Google Search answer. */
export type AssistantReply = { text: string; sources: AssistantSource[]; web?: WebAnswer };

export type AssistantTurn = {
  role: 'user' | 'assistant';
  text: string;
  /** Assistant turns only: the sources kept (score ≥ TRUST_THRESHOLD). */
  sources?: AssistantSource[];
  /** Assistant turns only: the answer came from Google Search (not verified). */
  web?: WebAnswer;
};

export type AssistantPhase = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

export type AssistantState = {
  phase: AssistantPhase;
  turns: AssistantTurn[];
  error: string | null;
};

export type AssistantEvent =
  /** With a greeting, the assistant speaks first (SPEC.md §16.1: "Hey, how are you today?"). */
  | { type: 'start'; greeting?: string }
  | { type: 'heard'; text: string }
  | { type: 'replied'; text: string; sources: AssistantSource[]; web?: WebAnswer }
  | { type: 'spoken' }
  | { type: 'failed'; message: string }
  | { type: 'retry' }
  /** Say the last answer again, without a new request (AC11.3). */
  | { type: 'repeat' }
  | { type: 'stop' };

/** Spoken commands handled on the phone, without calling the server. */
export type VoiceCommand = 'stop' | 'repeat';

/** Keeps the conversation short: only the last turns are sent to the server. */
export const MAX_TURNS_SENT = 12;

export function initialAssistant(): AssistantState {
  return { phase: 'idle', turns: [], error: null };
}

export function parseCommand(text: string): VoiceCommand | null {
  const t = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim();
  if (/^(stop|stop it|goodbye|bye|thats all)$/.test(t)) return 'stop';
  if (/^(repeat|say that again|again|pardon)$/.test(t)) return 'repeat';
  return null;
}

/** Drops sources under the threshold and sorts the rest, most trusted first. */
export function keepTrusted(sources: AssistantSource[]): AssistantSource[] {
  return sources.filter((s) => isTrusted(s.score)).sort((a, b) => b.score - a.score);
}

export function assistantReducer(state: AssistantState, event: AssistantEvent): AssistantState {
  switch (event.type) {
    case 'start':
      if (state.phase !== 'idle') return state;
      return event.greeting
        ? {
            phase: 'speaking',
            error: null,
            turns: [...state.turns, { role: 'assistant', text: event.greeting }],
          }
        : { ...state, phase: 'listening', error: null };
    case 'heard': {
      if (state.phase !== 'listening') return state;
      const text = event.text.trim();
      if (!text) return state;
      return {
        ...state,
        phase: 'thinking',
        turns: [...state.turns, { role: 'user', text }],
      };
    }
    case 'replied':
      if (state.phase !== 'thinking') return state;
      return {
        ...state,
        phase: 'speaking',
        turns: [
          ...state.turns,
          event.web
            ? // Google Search answer: kept as Google returned it (no trust score, no sorting).
              { role: 'assistant', text: event.text, sources: [], web: event.web }
            : { role: 'assistant', text: event.text, sources: keepTrusted(event.sources) },
        ],
      };
    case 'spoken':
      return state.phase === 'speaking' ? { ...state, phase: 'listening' } : state;
    case 'failed':
      return state.phase === 'idle' ? state : { ...state, phase: 'error', error: event.message };
    case 'retry':
      return state.phase === 'error' ? { ...state, phase: 'listening', error: null } : state;
    case 'repeat':
      return (state.phase === 'listening' || state.phase === 'speaking') && lastReply(state)
        ? { ...state, phase: 'speaking' }
        : state;
    case 'stop':
      return { ...state, phase: 'idle', error: null };
  }
}

/** The text to say again for "repeat": the last assistant turn. */
export function lastReply(state: AssistantState): AssistantTurn | null {
  return [...state.turns].reverse().find((t) => t.role === 'assistant') ?? null;
}

/** The turns sent to the server for the next reply: the last MAX_TURNS_SENT. */
export function turnsToSend(turns: AssistantTurn[]): AssistantTurn[] {
  return turns.slice(-MAX_TURNS_SENT);
}

/** Publisher name as it is said aloud: without the details in brackets. */
export function spokenPublisher(publisher: string): string {
  return publisher.replace(/\s*\([^)]*\)/g, '').trim();
}

/** Said before a Google Search answer, as its own sentence: the answer itself is read unchanged. */
export const WEB_INTRO = 'Here is what Google Search found.';
/** Said before an AI answer that came back without any web source. */
export const WEB_INTRO_NO_LINK = 'Here is an AI answer. I found no source for it.';

/** Why an AI answer (assistant server) could not come back. The companion says the message aloud. */
export type WebSearchFailure = 'not-configured' | 'offline' | 'quota' | 'no-answer' | 'failed';

export const WEB_SEARCH_MESSAGES: Record<WebSearchFailure, string> = {
  'not-configured':
    'My AI answers are not working on the server yet. Ask me about a verified topic instead.',
  offline: 'I need an internet connection for that. Ask me about a verified topic instead.',
  quota:
    "I've used up today's free AI answers. Ask me about a verified topic, or try again tomorrow.",
  'no-answer': "I couldn't find an answer to that. Try asking another way.",
  failed: "That didn't work this time. Try again, or ask me about a verified topic.",
};

export function webSearchError(reason: WebSearchFailure): Error {
  return new Error(WEB_SEARCH_MESSAGES[reason]);
}

/**
 * How a reply is read aloud: the answer, then where it comes from. A Google Search answer is
 * announced first (it is not a verified topic), then read exactly as Google returned it.
 */
export function spokenReply(turn: AssistantTurn): string {
  if (turn.web) {
    // Markdown signs (*, #, `) are layout, not words: the voice must not read them out.
    const words = turn.text.replace(/[*#`]+/g, '');
    return `${turn.web.links.length > 0 ? WEB_INTRO : WEB_INTRO_NO_LINK} ${words}`;
  }
  const sources = turn.sources ?? [];
  if (sources.length === 0) return turn.text;
  const names = [...new Set(sources.map((s) => spokenPublisher(s.publisher)))].slice(0, 2);
  return `${turn.text} Source: ${names.join(' and ')}.`;
}

// A sentence end that is not one: an initial ("J. R. R."), a title, a saint, a mountain…
const ABBREVIATION = /(?:^|[\s("])(?:[a-z]|mr|mrs|ms|dr|prof|st|mt|jr|sr|vs|approx|ca)\.$/i;

/**
 * Splits what the companion says into sentences, so the voice can pause between them.
 * "3.5 million", "e.g. the" and "J. R. R. Tolkien" stay in one piece.
 */
export function speechParts(text: string): string[] {
  const parts: string[] = [];
  for (const raw of text.match(/[^.!?]+(?:[.!?]+["”’)\]]*|$)/g) ?? []) {
    const piece = raw.trim();
    if (!piece) continue;
    const prev = parts[parts.length - 1];
    if (prev !== undefined && (/^[a-z0-9]/.test(piece) || ABBREVIATION.test(prev))) {
      parts[parts.length - 1] = prev + raw.trimEnd();
    } else {
      parts.push(piece);
    }
  }
  return parts;
}

/** What the companion says when the mode starts. */
export function greeting(companionName: string): string {
  return `Hey, how are you today? I'm ${companionName}. Ask me for something fun, and I'll tell you about a topic where every fact has a source.`;
}

/** A text-to-speech voice installed on the phone. `enhanced`: a higher-quality voice the phone reports. */
export type VoiceOption = { id: string; name: string; language: string; enhanced?: boolean };

// iOS lists joke voices (Bad News sings, Bells rings…) and old robotic ones (Fred, Eloquence's Grandma…)
// next to the real ones. They are unusable for reading facts aloud, so the picker never offers them.
const NOVELTY_VOICE_ID = /com\.apple\.speech\.synthesis\.voice\.|com\.apple\.eloquence\./i;
const NOVELTY_VOICE_NAMES = new Set(
  [
    'Albert',
    'Bad News',
    'Bahh',
    'Bells',
    'Boing',
    'Bubbles',
    'Cellos',
    'Good News',
    'Jester',
    'Organ',
    'Pipe Organ',
    'Superstar',
    'Trinoids',
    'Whisper',
    'Wobble',
    'Zarvox',
  ].map((n) => n.toLowerCase()),
);

export function isNoveltyVoice(v: VoiceOption): boolean {
  return NOVELTY_VOICE_ID.test(v.id) || NOVELTY_VOICE_NAMES.has(v.name.toLowerCase());
}

/**
 * Voices offered in the companion picker: English only, no joke voices, one per name, at most `max`.
 * Best sound first (premium, then enhanced), then US and UK accents.
 */
export function chooseVoices(all: VoiceOption[], max = 4): VoiceOption[] {
  const quality = (v: VoiceOption) =>
    /premium/i.test(v.id) ? 0 : v.enhanced || /enhanced/i.test(v.id) ? 1 : 2;
  const accent = (v: VoiceOption) => {
    const lang = v.language.toLowerCase().replace('_', '-');
    return lang === 'en-us' ? 0 : lang === 'en-gb' ? 1 : 2;
  };
  const seen = new Set<string>();
  return all
    .filter((v) => /^en([-_]|$)/i.test(v.language) && !isNoveltyVoice(v))
    .sort(
      (a, b) => quality(a) - quality(b) || accent(a) - accent(b) || a.name.localeCompare(b.name),
    )
    .filter((v) => (seen.has(v.name) ? false : (seen.add(v.name), true)))
    .slice(0, max);
}
