/**
 * Assistant mode (SPEC.md §16): a spoken conversation, as a pure state machine.
 * The screen sends events; the adapters (microphone, voice, server) live in src/data.
 *
 *   idle → listening → thinking → speaking → listening → …
 *                  ↘ error (retry → listening)        stop → idle (from any phase)
 */
import { isTrusted } from './sourceTrust';

export type AssistantSource = {
  title: string;
  publisher: string;
  url: string;
  /** Trust score 0–100 from scoreSource(). */
  score: number;
};

export type AssistantTurn = {
  role: 'user' | 'assistant';
  text: string;
  /** Assistant turns only: the sources kept (score ≥ TRUST_THRESHOLD). */
  sources?: AssistantSource[];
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
  | { type: 'replied'; text: string; sources: AssistantSource[] }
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
          { role: 'assistant', text: event.text, sources: keepTrusted(event.sources) },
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

/** The turns sent to the server for the next reply. */
export function turnsToSend(state: AssistantState): AssistantTurn[] {
  return state.turns.slice(-MAX_TURNS_SENT);
}

/** Publisher name as it is said aloud: without the details in brackets. */
export function spokenPublisher(publisher: string): string {
  return publisher.replace(/\s*\([^)]*\)/g, '').trim();
}

/** How a reply is read aloud: the answer, then where it comes from. */
export function spokenReply(turn: AssistantTurn): string {
  const sources = turn.sources ?? [];
  if (sources.length === 0) return turn.text;
  const names = [...new Set(sources.map((s) => spokenPublisher(s.publisher)))].slice(0, 2);
  return `${turn.text} Source: ${names.join(' and ')}.`;
}

/** What the companion says when the mode starts. */
export function greeting(companionName: string): string {
  return `Hey, how are you today? I'm ${companionName}. Ask me for something fun, and I'll tell you about a topic where every fact has a source.`;
}

/** A text-to-speech voice installed on the phone. */
export type VoiceOption = { id: string; name: string; language: string };

/** Voices offered in the companion picker: English only, one per name, US and UK first, at most `max`. */
export function chooseVoices(all: VoiceOption[], max = 4): VoiceOption[] {
  const rank = (v: VoiceOption) => {
    const lang = v.language.toLowerCase().replace('_', '-');
    return lang === 'en-us' ? 0 : lang === 'en-gb' ? 1 : 2;
  };
  const seen = new Set<string>();
  return all
    .filter((v) => /^en([-_]|$)/i.test(v.language))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .filter((v) => (seen.has(v.name) ? false : (seen.add(v.name), true)))
    .slice(0, max);
}
