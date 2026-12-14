import whitelistJson from '../content/whitelist.json';
import {
  assistantReducer,
  initialAssistant,
  keepTrusted,
  lastReply,
  MAX_TURNS_SENT,
  parseCommand,
  spokenReply,
  turnsToSend,
  type AssistantEvent,
  type AssistantSource,
  type AssistantState,
} from '@/domain/assistant';
import {
  isTrusted,
  TIER_SCORE,
  tiersForUrl,
  TRUST_THRESHOLD,
  type Whitelist,
} from '@/domain/sourceTrust';

const whitelist = whitelistJson as unknown as Whitelist;

const src = (publisher: string, score: number): AssistantSource => ({
  title: `${publisher} page`,
  publisher,
  url: `https://example.org/${publisher}`,
  score,
});

const run = (events: AssistantEvent[], from: AssistantState = initialAssistant()) =>
  events.reduce(assistantReducer, from);

describe('source trust', () => {
  it('trusts every whitelist tier, and nothing under the threshold', () => {
    expect(Object.values(TIER_SCORE).every(isTrusted)).toBe(true);
    expect(isTrusted(TRUST_THRESHOLD - 1)).toBe(false);
  });
  it('finds the whitelist tier of a source URL', () => {
    expect(tiersForUrl('https://www.nature.com/articles/x', whitelist)).toEqual(['A']);
    expect(tiersForUrl('https://www.britannica.com/topic/clarinet', whitelist)).toEqual(['C']);
    expect(tiersForUrl('https://some-blog.example.com/post', whitelist)).toEqual([]);
  });
});

describe('assistant conversation', () => {
  it('goes listening → thinking → speaking → listening', () => {
    let s = run([{ type: 'start' }]);
    expect(s.phase).toBe('listening');
    s = run([{ type: 'heard', text: ' Tell me about the clarinet ' }], s);
    expect(s.phase).toBe('thinking');
    expect(s.turns).toEqual([{ role: 'user', text: 'Tell me about the clarinet' }]);
    s = run([{ type: 'replied', text: 'It is a woodwind.', sources: [src('Britannica', 80)] }], s);
    expect(s.phase).toBe('speaking');
    s = run([{ type: 'spoken' }], s);
    expect(s.phase).toBe('listening');
  });
  it('ignores silence and events in the wrong phase', () => {
    const listening = run([{ type: 'start' }]);
    expect(run([{ type: 'heard', text: '   ' }], listening)).toBe(listening);
    expect(run([{ type: 'spoken' }], listening)).toBe(listening);
    const idle = initialAssistant();
    expect(run([{ type: 'heard', text: 'hi' }], idle)).toBe(idle);
  });
  it('keeps only trusted sources, best first', () => {
    const s = run([
      { type: 'start' },
      { type: 'heard', text: 'Something fun' },
      {
        type: 'replied',
        text: 'Octopuses have three hearts.',
        sources: [src('Blog', 55), src('NOAA', 90), src('Smithsonian', 95)],
      },
    ]);
    expect(lastReply(s)?.sources?.map((x) => x.publisher)).toEqual(['Smithsonian', 'NOAA']);
    expect(keepTrusted([src('Low', 79)])).toEqual([]);
  });
  it('shows an error, then retries', () => {
    let s = run([
      { type: 'start' },
      { type: 'heard', text: 'hi' },
      { type: 'failed', message: 'No connection' },
    ]);
    expect(s).toMatchObject({ phase: 'error', error: 'No connection' });
    s = run([{ type: 'retry' }], s);
    expect(s).toMatchObject({ phase: 'listening', error: null });
  });
  it('stops from any phase and keeps the conversation', () => {
    const s = run([{ type: 'start' }, { type: 'heard', text: 'hi' }, { type: 'stop' }]);
    expect(s.phase).toBe('idle');
    expect(s.turns).toHaveLength(1);
  });
  it('sends only the last turns to the server', () => {
    const turns = Array.from({ length: 20 }, (_, i) => ({ role: 'user' as const, text: `t${i}` }));
    const sent = turnsToSend(turns);
    expect(sent).toHaveLength(MAX_TURNS_SENT);
    expect(sent.at(-1)?.text).toBe('t19');
  });
});

describe('voice helpers', () => {
  it('recognises stop and repeat', () => {
    expect(parseCommand('Stop!')).toBe('stop');
    expect(parseCommand("That's all")).toBe('stop');
    expect(parseCommand('Say that again')).toBe('repeat');
    expect(parseCommand('Stop telling me about rocks')).toBeNull();
  });
  it('reads the answer, then its sources', () => {
    expect(spokenReply({ role: 'assistant', text: 'Hi there.' })).toBe('Hi there.');
    expect(
      spokenReply({
        role: 'assistant',
        text: 'Corals are animals.',
        sources: [src('NOAA', 90), src('NOAA', 90), src('Smithsonian', 95)],
      }),
    ).toBe('Corals are animals. Source: NOAA and Smithsonian.');
  });
});
