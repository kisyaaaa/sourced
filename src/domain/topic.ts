/** Pure helpers about a topic's content (numbering of citations, reading time). */
import type { Claim, Source, Topic } from './types';

/** Citation number shown to the reader = position of the source in sources[] + 1. */
export function sourceNumber(topic: Topic, sourceId: string): number {
  return topic.sources.findIndex((s) => s.id === sourceId) + 1;
}

export function findSource(topic: Topic, sourceId: string): Source | undefined {
  return topic.sources.find((s) => s.id === sourceId);
}

/** Unique source ids of a claim, in citation order. */
export function claimSourceIds(claim: Claim): string[] {
  return [...new Set(claim.citations.map((c) => c.source))];
}

const WORDS_PER_MINUTE = 200;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Reading time of hook + summary + facts, in whole minutes (≥ 1). */
export function readingMinutes(topic: Topic): number {
  const total = [topic.hook, ...topic.summary, ...topic.facts].reduce(
    (sum, c) => sum + words(c.text),
    0,
  );
  return Math.max(1, Math.round(total / WORDS_PER_MINUTE));
}

export const TIER_LABELS: Record<Source['tier'], string> = {
  A: 'Research',
  B: 'Institution',
  C: 'Reference work',
};
