/**
 * The offline companion of assistant mode (SPEC.md §16, milestone M8). It answers only from the
 * verified topics, so every answer it speaks has whitelisted sources and needs no AI service.
 * Pure functions: the use case (useCases/assistant.ts) keeps the memory between replies.
 */
import { spokenPublisher, type AssistantSource } from './assistant';
import { TIER_SCORE } from './sourceTrust';
import type { Category, Claim, Topic } from './types';

/** Summary sentences read per reply: about 20–30 seconds of speech. */
export const SENTENCES_PER_PART = 3;

const CATEGORY_SPOKEN: Record<Category, string> = {
  science: 'science and the mind',
  history: 'history',
  arts: 'arts and ideas',
  society: 'society and the economy',
  technology: 'technology',
  planet: 'our planet and space',
};

/** Words that name a category when the learner says them. */
const CATEGORY_WORDS = new Map<string, Category>([
  ['science', 'science'],
  ['scientific', 'science'],
  ['history', 'history'],
  ['historical', 'history'],
  ['art', 'arts'],
  ['arts', 'arts'],
  ['society', 'society'],
  ['economy', 'society'],
  ['money', 'society'],
  ['technology', 'technology'],
  ['tech', 'technology'],
  ['planet', 'planet'],
  ['space', 'planet'],
  ['nature', 'planet'],
  ['earth', 'planet'],
]);

/** Slug words too common to name a topic ("that's great" is not the Great Wall). */
const STOP_WORDS = new Set(['the', 'how', 'of', 'and', 'works', 'work', 'effect', 'great', 'what']);

/** Where the conversation is: the topic being told, the part reached, the topics already told. */
export type TalkMemory = { day: number | null; part: number; told: number[] };

export function freshMemory(): TalkMemory {
  return { day: null, part: 0, told: [] };
}

export type Intent =
  | { kind: 'fun' }
  | { kind: 'more' }
  | { kind: 'source' }
  | { kind: 'hello' }
  | { kind: 'topic'; day: number }
  | { kind: 'category'; category: Category }
  | { kind: 'unknown' };

export type TopicReply = { text: string; sources: AssistantSource[]; memory: TalkMemory };

/** Picks an index in [0, n). Injected so tests are repeatable. */
export type PickIndex = (n: number) => number;

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const singular = (w: string) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w);

/** Words of the slug that name the topic, e.g. "great-wall-of-china" → wall, china. */
export function topicKeywords(topic: Topic): string[] {
  return topic.slug
    .split('-')
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
    .map(singular);
}

/** What the learner asked for. Sources first, then a named topic or category, then the rest. */
export function understand(text: string, topics: Topic[]): Intent {
  const t = words(text).join(' ');
  if (/\bsources?\b|\bwhere\b.*\bfrom\b|how do you know|who says/.test(t)) {
    return { kind: 'source' };
  }
  const said = new Set(words(text).map(singular));
  const named = topics.find((topic) => topicKeywords(topic).some((k) => said.has(k)));
  if (named) return { kind: 'topic', day: named.day };
  const category = words(text)
    .map((w) => CATEGORY_WORDS.get(w))
    .find((c) => c !== undefined);
  if (category) return { kind: 'category', category };
  if (/\b(more|go on|continue|keep going|what else|next|and then)\b/.test(t))
    return { kind: 'more' };
  if (/\b(fun|surprise|teach|learn|random|another|anything|something)\b/.test(t)) {
    return { kind: 'fun' };
  }
  if (/^(hi|hello|hey)\b|how are you|good (morning|afternoon|evening)/.test(t)) {
    return { kind: 'hello' };
  }
  return { kind: 'unknown' };
}

export type TopicPart = { text: string; claims: Claim[] };

/** First part of a topic: its category, title and hook. */
function openingPart(topic: Topic): TopicPart {
  return {
    text: `Here is one about ${CATEGORY_SPOKEN[topic.category]}: ${topic.title}. ${topic.hook.text}`,
    claims: [topic.hook],
  };
}

/** A topic read aloud in parts: title and hook, the summary 3 sentences at a time, then the 3 facts. */
export function topicParts(topic: Topic): TopicPart[] {
  const parts = [openingPart(topic)];
  for (let i = 0; i < topic.summary.length; i += SENTENCES_PER_PART) {
    const claims = topic.summary.slice(i, i + SENTENCES_PER_PART);
    parts.push({ text: claims.map((c) => c.text).join(' '), claims });
  }
  for (const fact of topic.facts)
    parts.push({ text: `Did you know? ${fact.text}`, claims: [fact] });
  return parts;
}

/**
 * The sources cited by these claims. They passed the content checks of SPEC.md §9 (whitelisted,
 * exact quote found on the page), so each keeps its tier score: A 100 · B 90 · C 80.
 */
export function sourcesOf(topic: Topic, claims: Claim[]): AssistantSource[] {
  const ids = [...new Set(claims.flatMap((c) => c.citations.map((x) => x.source)))];
  return ids.flatMap((id) => {
    const s = topic.sources.find((x) => x.id === id);
    return s
      ? [{ title: s.title, publisher: s.publisher, url: s.url, score: TIER_SCORE[s.tier] }]
      : [];
  });
}

/** One item of a non-empty list, chosen by `pick`. */
function pickFrom<T>(list: readonly T[], pick: PickIndex): T | undefined {
  return list[Math.max(0, Math.min(list.length - 1, pick(list.length)))];
}

function startTopic(topic: Topic, memory: TalkMemory, prefix = ''): TopicReply {
  const first = openingPart(topic);
  const hint = memory.told.length === 0 ? ' Say "tell me more" to hear the rest.' : '';
  return {
    text: `${prefix}${first.text}${hint}`,
    sources: sourcesOf(topic, first.claims),
    memory: {
      day: topic.day,
      part: 0,
      told: memory.told.includes(topic.day) ? memory.told : [...memory.told, topic.day],
    },
  };
}

/** One spoken reply to what the learner said, from the open topics only. */
export function replyFromTopics(
  topics: Topic[],
  userText: string,
  memory: TalkMemory,
  pick: PickIndex,
): TopicReply {
  const current = topics.find((t) => t.day === memory.day) ?? null;
  const intent = understand(userText, topics);
  const say = (text: string): TopicReply => ({ text, sources: [], memory });
  const example = pickFrom(topics, pick);
  if (!example) return say('No topic is open yet. Come back when the first one opens.');

  switch (intent.kind) {
    case 'hello':
      return say(
        'Hi! I\'m doing great, thanks. Say "something fun" and I\'ll tell you about one of the verified topics.',
      );
    case 'unknown': {
      return say(
        `I can only talk about the ${topics.length} verified topics for now, like ${example.title}. Say "something fun", or name a topic.`,
      );
    }
    case 'topic': {
      const topic = topics.find((t) => t.day === intent.day);
      return topic ? startTopic(topic, memory) : say('That topic is not open yet.');
    }
    case 'category': {
      const inCategory = topics.filter((t) => t.category === intent.category);
      if (inCategory.length === 0) {
        return say(`No ${CATEGORY_SPOKEN[intent.category]} topic is open yet.`);
      }
      const fresh = inCategory.filter((t) => !memory.told.includes(t.day));
      return startTopic(pickFrom(fresh, pick) ?? pickFrom(inCategory, pick) ?? example, memory);
    }
    case 'fun': {
      const fresh = pickFrom(
        topics.filter((t) => !memory.told.includes(t.day)),
        pick,
      );
      if (fresh) return startTopic(fresh, memory);
      return startTopic(
        example,
        { ...memory, told: [] },
        "You've heard them all! Here's one again. ",
      );
    }
    case 'more': {
      if (!current) return say('Say "something fun" first, and I\'ll pick a topic for you.');
      const next = memory.part + 1;
      const part = topicParts(current)[next];
      if (!part) {
        return say(
          `That's everything I have on ${current.title}. Say "something fun" for another topic, or take its quiz in the app later.`,
        );
      }
      return {
        text: part.text,
        sources: sourcesOf(current, part.claims),
        memory: { ...memory, part: next },
      };
    }
    case 'source': {
      if (!current) return say('I haven\'t told you anything yet. Say "something fun" to start.');
      const part = topicParts(current)[memory.part] ?? openingPart(current);
      const sources = sourcesOf(current, part.claims).slice(0, 2);
      const list = sources
        .map((s) => `${spokenPublisher(s.publisher)}, in "${s.title}"`)
        .join('; and ');
      return say(
        `That came from ${list}. Every source was checked: the exact sentence is on its page. You can open it from the transcript.`,
      );
    }
  }
}

/** Who answers what the learner said: the verified topics, the AI (assistant server), or a fixed reply. */
export type Route = 'topics' | 'web' | 'web-source';

/** Up to this many words, a request is a short command ("something fun", "tell me more", "history"). */
const SHORT_REQUEST_WORDS = 4;

/** Said for "where's it from?" after a Google Search answer (with links). */
export const WEB_SOURCE_REPLY =
  'That answer came from Google Search, so it is not one of the verified topics. Its links are in the transcript.';
/** Said for "where's it from?" after an AI answer without any link (Google Search off). */
export const WEB_SOURCE_REPLY_NO_LINK =
  "That answer came from the AI model's memory, not from a source, so it may be wrong. It is not one of the verified topics.";

/**
 * Verified topics first: a short request (the buttons, "history", "hello") or a question that names
 * an open topic. Any other question ("I want to learn about the clarinet") goes to the assistant
 * server (an AI answer) when it is set up. After an AI answer, "tell me more" asks the server again
 * and "where's it from?" says where that answer came from (WEB_SOURCE_REPLY…).
 */
export function routeQuestion(
  text: string,
  topics: Topic[],
  lastAnswerWasWeb: boolean,
  webAvailable: boolean,
): Route {
  const intent = understand(text, topics);
  if (lastAnswerWasWeb && intent.kind === 'source') return 'web-source';
  if (lastAnswerWasWeb && intent.kind === 'more' && webAvailable) return 'web';
  if (intent.kind === 'topic') return 'topics';
  const short = words(text).length <= SHORT_REQUEST_WORDS;
  // "Teach me about volcanoes" is about volcanoes, not a request for a random topic.
  const aboutSomething = intent.kind === 'fun' && /\babout\b/i.test(text);
  if (short && intent.kind !== 'unknown' && !aboutSomething) return 'topics';
  return webAvailable ? 'web' : 'topics';
}
