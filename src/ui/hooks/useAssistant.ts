import { useEffect, useReducer, useState } from 'react';

import {
  assistantReducer,
  greeting,
  initialAssistant,
  lastReply,
  MAX_TURNS_SENT,
  parseCommand,
  spokenReply,
} from '@/domain/assistant';
import type { AssistantSettings } from '@/domain/ports';
import { useCases } from '@/services';
import { COMPANIONS } from '@/ui/companions';

/** "Thinking" stays on screen at least this long, so the state change can be seen (ms). */
const MIN_THINKING_MS = 400;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs one conversation of assistant mode: the domain state machine (assistant.ts) drives the
 * voice (speaking) and the companion (thinking). Stop ends speech at once.
 */
export function useAssistant(settings: AssistantSettings) {
  const [state, dispatch] = useReducer(assistantReducer, undefined, initialAssistant);
  const [api] = useState(() => useCases.newAssistant());
  const [speakCount, setSpeakCount] = useState(0);
  const voice = settings.voice;

  // Speaking: say the last answer (and its source), then wait for the next question.
  const toSay = state.phase === 'speaking' ? lastReply(state) : null;
  useEffect(() => {
    if (!toSay) return;
    let cancelled = false;
    useCases.speak(spokenReply(toSay), voice).then(
      () => !cancelled && dispatch({ type: 'spoken' }),
      () =>
        !cancelled &&
        dispatch({ type: 'failed', message: 'The voice could not play. Check the volume.' }),
    );
    return () => {
      cancelled = true;
    };
  }, [toSay, speakCount, voice]);

  // Thinking: ask the companion for the next answer.
  const pending = state.phase === 'thinking' ? state.turns : null;
  useEffect(() => {
    if (!pending) return;
    let cancelled = false;
    const started = Date.now();
    api.reply(pending.slice(-MAX_TURNS_SENT)).then(
      async (r) => {
        await wait(MIN_THINKING_MS - (Date.now() - started));
        if (!cancelled) dispatch({ type: 'replied', text: r.text, sources: r.sources, web: r.web });
      },
      (e: unknown) =>
        !cancelled &&
        dispatch({
          type: 'failed',
          message: e instanceof Error ? e.message : 'Something went wrong.',
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [pending, api]);

  // Error: say what went wrong, so nothing has to be read (UC-10, alternative flow).
  const error = state.phase === 'error' ? state.error : null;
  useEffect(() => {
    if (error) useCases.speak(`Sorry. ${error}`, voice).catch(() => undefined);
  }, [error, voice]);

  // Leaving the screen ends the speech.
  useEffect(() => () => useCases.stopSpeaking(), []);

  const stop = () => {
    useCases.stopSpeaking();
    dispatch({ type: 'stop' });
  };

  const start = () => {
    const name = COMPANIONS[settings.avatar].name;
    dispatch({ type: 'start', greeting: state.turns.length === 0 ? greeting(name) : undefined });
  };

  const repeat = () => {
    useCases.stopSpeaking();
    setSpeakCount((n) => n + 1);
    if (state.phase === 'idle' || state.phase === 'error') {
      dispatch({ type: state.phase === 'idle' ? 'start' : 'retry' });
    }
    dispatch({ type: 'repeat' });
  };

  /** What the learner says: a button, a typed question, later speech recognition (M8 part 2). */
  const ask = (text: string) => {
    const command = parseCommand(text);
    if (command === 'stop') return stop();
    if (command === 'repeat') return repeat();
    if (state.phase === 'thinking') return;
    if (state.phase === 'speaking') {
      useCases.stopSpeaking();
      dispatch({ type: 'spoken' });
    } else if (state.phase === 'idle') {
      dispatch({ type: 'start' });
    } else if (state.phase === 'error') {
      dispatch({ type: 'retry' });
    }
    dispatch({ type: 'heard', text });
  };

  return { state, start, stop, repeat, ask, canRepeat: lastReply(state) !== null };
}
