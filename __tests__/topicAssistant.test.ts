import fs from 'node:fs';
import path from 'node:path';

import {
  assistantReducer,
  chooseVoices,
  greeting,
  initialAssistant,
  spokenReply,
  type AssistantEvent,
  type AssistantState,
} from '@/domain/assistant';
import { publishAt } from '@/domain/calendar';
import type { TopicSource } from '@/domain/ports';
import { TRUST_THRESHOLD } from '@/domain/sourceTrust';
import {
  freshMemory,
  replyFromTopics,
  SENTENCES_PER_PART,
  topicParts,
  understand,
  type TalkMemory,
} from '@/domain/topicAssistant';
import type { Topic } from '@/domain/types';
import { createTopicAssistant } from '@/domain/useCases/assistant';

const dir = path.join(__dirname, '..', 'content', 'topics');
const topics: Topic[] = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Topic);
const byDay = (day: number) => topics.find((t) => t.day === day) as Topic;

const first = () => 0;
const run = (events: AssistantEvent[], from: AssistantState = initialAssistant()) =>
  events.reduce(assistantReducer, from);

describe('companion: understanding the learner', () => {
  it.each([
    ['Something fun', 'fun'],
    ['Surprise me', 'fun'],
    ['Tell me more', 'more'],
    ['Go on', 'more'],
    ['Where is that from?', 'source'],
    ['Hello, how are you?', 'hello'],
    ["That's great", 'unknown'],
    ['constructor', 'unknown'],
  ])('"%s" → %s', (text, kind) => {
    expect(understand(text, topics).kind).toBe(kind);
  });

  it('recognises a topic named in a sentence, singular or plural', () => {
    expect(understand('Tell me about auroras', topics)).toEqual({ kind: 'topic', day: 13 });
    expect(understand('What about the aurora?', topics)).toEqual({ kind: 'topic', day: 13 });
    expect(understand('the great wall please', topics)).toEqual({ kind: 'topic', day: 12 });
  });

  it('recognises a category', () => {
    expect(understand('Something about history', topics)).toEqual({
      kind: 'category',
      category: 'history',
    });
  });
});

describe('companion: telling a topic', () => {
  it('reads every summary sentence and the 3 facts, in parts', () => {
    const t = byDay(13);
    const parts = topicParts(t);
    expect(parts).toHaveLength(1 + Math.ceil(t.summary.length / SENTENCES_PER_PART) + 3);
    const all = parts.map((p) => p.text).join(' ');
    for (const claim of [...t.summary, ...t.facts]) expect(all).toContain(claim.text);
  });

  it('starts a topic with its verified sources, then goes on part by part to the end', () => {
    let memory: TalkMemory = freshMemory();
    const start = replyFromTopics(topics, 'Tell me about auroras', memory, first);
    expect(start.text).toContain('Auroras');
    expect(start.text).toContain('tell me more');
    expect(start.sources.length).toBeGreaterThan(0);
    expect(start.sources.every((s) => s.score >= TRUST_THRESHOLD)).toBe(true);
    memory = start.memory;
    expect(memory).toEqual({ day: 13, part: 0, told: [13] });

    const total = topicParts(byDay(13)).length;
    for (let i = 1; i < total; i++) {
      const r = replyFromTopics(topics, 'Tell me more', memory, first);
      expect(r.sources.length).toBeGreaterThan(0);
      memory = r.memory;
    }
    const end = replyFromTopics(topics, 'Tell me more', memory, first);
    expect(end.text).toContain("That's everything I have on Auroras");
    expect(end.sources).toEqual([]);
  });

  it('says where the last part comes from, without the details in brackets', () => {
    const start = replyFromTopics(topics, 'Tell me about photosynthesis', freshMemory(), first);
    const where = replyFromTopics(topics, 'Where is that from?', start.memory, first);
    expect(where.text).toMatch(/^That came from /);
    expect(where.text).not.toContain('(');
  });

  it('does not repeat a topic before all of them were told', () => {
    let memory = freshMemory();
    const seen = new Set<number>();
    for (let i = 0; i < topics.length; i++) {
      const r = replyFromTopics(topics, 'Something fun', memory, first);
      memory = r.memory;
      seen.add(memory.day as number);
    }
    expect(seen.size).toBe(topics.length);
    const again = replyFromTopics(topics, 'Something fun', memory, first);
    expect(again.text).toMatch(/^You've heard them all!/);
  });

  it('asks for a topic first when "more" or "source" come too early', () => {
    expect(replyFromTopics(topics, 'Tell me more', freshMemory(), first).text).toContain(
      'something fun',
    );
    expect(replyFromTopics(topics, 'Where is that from?', freshMemory(), first).text).toContain(
      "haven't told you anything",
    );
  });
});

describe('companion use case', () => {
  const source = (list: Topic[]): TopicSource => ({
    getTopic: async (day) => list.find((t) => t.day === day) ?? null,
    listPublished: async () => list, // unfiltered on purpose
  });

  it('never talks about a locked topic', async () => {
    const api = createTopicAssistant({ topics: source(topics) }, () => publishAt(6), first);
    const r = await api.reply([{ role: 'user', text: 'Tell me about auroras' }]);
    // Day 13 is locked on launch day: the companion does not recognise it.
    expect(r.text).not.toContain('Auroras');
  });

  it('fails clearly when no topic is saved on the phone', async () => {
    const api = createTopicAssistant({ topics: source([]) }, () => publishAt(13));
    await expect(api.reply([{ role: 'user', text: 'Something fun' }])).rejects.toThrow(
      /No topic is saved/,
    );
  });
});

describe('assistant mode: greeting, repeat, voices', () => {
  it('greets first when the mode starts, then listens', () => {
    let s = run([{ type: 'start', greeting: greeting('Luna') }]);
    expect(s.phase).toBe('speaking');
    expect(s.turns[0]).toEqual({ role: 'assistant', text: expect.stringContaining("I'm Luna") });
    s = run([{ type: 'spoken' }], s);
    expect(s.phase).toBe('listening');
  });

  it('repeats the last answer without a new turn', () => {
    const listening = run([{ type: 'start', greeting: 'Hi.' }, { type: 'spoken' }]);
    const s = run([{ type: 'repeat' }], listening);
    expect(s.phase).toBe('speaking');
    expect(s.turns).toHaveLength(1);
    const silent = run([{ type: 'start' }]);
    expect(run([{ type: 'repeat' }], silent)).toBe(silent);
  });

  it('says a publisher without the details in brackets', () => {
    expect(
      spokenReply({
        role: 'assistant',
        text: 'Plants make sugar.',
        sources: [
          { title: 't', publisher: 'University of Illinois (Govindjee)', url: 'u', score: 90 },
        ],
      }),
    ).toBe('Plants make sugar. Source: University of Illinois.');
  });

  it('offers at most 4 English voices, one per name, US and UK first', () => {
    const v = (name: string, language: string) => ({ id: `${name}-${language}`, name, language });
    const chosen = chooseVoices([
      v('Amelie', 'fr-FR'),
      v('Karen', 'en-AU'),
      v('Daniel', 'en-GB'),
      v('Samantha', 'en-US'),
      v('Samantha', 'en-US'),
      v('Rishi', 'en-IN'),
      v('Moira', 'en-IE'),
    ]);
    expect(chosen.map((x) => x.name)).toEqual(['Samantha', 'Daniel', 'Karen', 'Moira']);
  });
});
