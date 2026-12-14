/**
 * Assistant mode use cases (SPEC.md §16). The companion answers from the verified topics that are
 * open (offline: the ones saved on the phone); other questions get an AI answer from the assistant
 * server (milestone M9), when it is set up: from the model's memory, or with Google Search if it is switched on.
 */
import { chooseVoices, speechParts, type VoiceOption } from '../assistant';
import { SPEECH } from '../config';
import { isOpen } from '../calendar';
import type {
  AssistantApi,
  AssistantSettings,
  AssistantSettingsStore,
  Speaker,
  TopicSource,
} from '../ports';
import {
  freshMemory,
  replyFromTopics,
  routeQuestion,
  WEB_SOURCE_REPLY,
  WEB_SOURCE_REPLY_NO_LINK,
} from '../topicAssistant';
import type { Topic } from '../types';

/**
 * `web`: the assistant server (AI answers); null when this build has no server URL.
 * `seasonStart`: the learner's day 1 (only the open topics are talked about).
 */
export type AssistantDeps = {
  topics: TopicSource;
  seasonStart: () => Promise<string>;
  web?: AssistantApi | null;
};

/**
 * One conversation: a new companion keeps its own memory of what it has already told. Verified
 * topics answer first; other questions go to the assistant server (routeQuestion in topicAssistant.ts).
 */
export function createTopicAssistant(
  deps: AssistantDeps,
  now: () => Date,
  random: () => number = Math.random,
): AssistantApi {
  let memory = freshMemory();
  let topics: Topic[] | null = null;
  return {
    async reply(turns) {
      if (!topics || topics.length === 0) {
        const at = now();
        const start = await deps.seasonStart();
        topics = (await deps.topics.listPublished()).filter((t) => isOpen(t.day, at, start));
      }
      const lastUser = [...turns].reverse().find((t) => t.role === 'user');
      const lastAnswer = [...turns].reverse().find((t) => t.role === 'assistant');
      const text = lastUser?.text ?? '';
      const route = routeQuestion(text, topics, !!lastAnswer?.web, !!deps.web);
      if (route === 'web' && deps.web) return deps.web.reply(turns);
      if (route === 'web-source') {
        const linked = (lastAnswer?.web?.links.length ?? 0) > 0;
        return { text: linked ? WEB_SOURCE_REPLY : WEB_SOURCE_REPLY_NO_LINK, sources: [] };
      }
      if (topics.length === 0) {
        throw new Error(
          'No topic is saved on this phone yet. Connect to the internet once, then retry.',
        );
      }
      const r = replyFromTopics(topics, text, memory, (n) =>
        Math.min(n - 1, Math.floor(random() * n)),
      );
      memory = r.memory;
      return { text: r.text, sources: r.sources };
    },
  };
}

/** Voices for the companion picker (English, at most 4). Never throws: no voice list → []. */
export async function listVoices(speaker: Speaker): Promise<VoiceOption[]> {
  try {
    return chooseVoices(await speaker.voices());
  } catch {
    return [];
  }
}

/**
 * The saved settings, with a voice the picker no longer offers (removed from the phone, or a joke
 * voice saved by an older version) replaced by the phone default: iOS refuses to speak with a
 * voice it cannot find.
 */
export async function getAssistantSettings(
  store: AssistantSettingsStore,
  speaker: Speaker,
): Promise<AssistantSettings> {
  const settings = await store.get();
  if (settings.voice === null) return settings;
  const offered = await listVoices(speaker);
  return offered.some((v) => v.id === settings.voice) ? settings : { ...settings, voice: null };
}

export function saveAssistantSettings(
  store: AssistantSettingsStore,
  change: Pick<AssistantSettings, 'avatar' | 'voice'>,
): Promise<void> {
  return store.set({ ...change, chosen: true });
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * The companion's voice: speaks one sentence at a time, a little slower than the phone default,
 * with a pause between sentences (SPEECH in config.ts). A new `speak` or `stop` ends the one before.
 */
export function createPacedVoice(speaker: Speaker, wait: (ms: number) => Promise<void> = sleep) {
  let generation = 0;
  return {
    async speak(text: string, voice: string | null): Promise<void> {
      const mine = ++generation;
      const parts = speechParts(text);
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) await wait(SPEECH.sentencePauseMs);
        if (generation !== mine) return;
        await speaker.speak(parts[i] as string, voice, SPEECH.rate);
      }
    },
    stop(): void {
      generation++;
      speaker.stop();
    },
  };
}
