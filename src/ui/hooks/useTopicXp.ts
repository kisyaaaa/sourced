import { useCallback, useEffect, useRef, useState } from 'react';

import { SUMMARY_MIN_SECONDS } from '@/domain/config';
import type { LevelInfo } from '@/domain/levels';
import type { ActionKind } from '@/domain/ports';
import { useCases } from '@/services';

const LABELS: Record<ActionKind, string> = {
  summary: 'Summary read',
  facts: 'Fun facts revealed',
  video: 'Video watched',
  deepDive: 'Go deeper opened',
};

/**
 * XP for reading actions on the topic screen (SPEC.md §6.2). Each action pays once per topic
 * (enforced by the domain). Summary = scrolled to its end AND ≥ 20 s on the screen.
 */
export function useTopicXp(day: number, onToast: (text: string) => void) {
  const [openedAt] = useState(() => Date.now());
  const [levelUp, setLevelUp] = useState<LevelInfo | null>(null);
  const summaryDone = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const record = useCallback(
    (kind: ActionKind) => {
      useCases.recordAction(day, kind).then(
        (g) => {
          if (g.xp > 0) onToast(`+${g.xp} XP · ${LABELS[kind]}`);
          if (g.leveledUp) setLevelUp(g.levelAfter);
        },
        () => onToast('Could not save your progress'),
      );
    },
    [day, onToast],
  );

  const onSummaryEnd = useCallback(() => {
    if (summaryDone.current) return;
    summaryDone.current = true;
    const remaining = SUMMARY_MIN_SECONDS * 1000 - (Date.now() - openedAt);
    if (remaining <= 0) record('summary');
    else timer.current = setTimeout(() => record('summary'), remaining);
  }, [openedAt, record]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return {
    onSummaryEnd,
    onAllFactsRevealed: useCallback(() => record('facts'), [record]),
    onDeepDiveOpened: useCallback(() => record('deepDive'), [record]),
    onVideoWatched: useCallback(() => record('video'), [record]),
    levelUp,
    closeLevelUp: useCallback(() => setLevelUp(null), []),
  };
}
