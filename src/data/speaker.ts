/** Text-to-speech adapter (expo-speech, works in Expo Go). Used by assistant mode. */
import * as Speech from 'expo-speech';

import type { Speaker } from '@/domain/ports';

// Incremented by stop(): an utterance interrupted on purpose ends quietly, a real failure rejects.
let generation = 0;

export const expoSpeaker: Speaker = {
  speak(text, voice) {
    const mine = generation;
    return new Promise<void>((resolve, reject) => {
      Speech.speak(text, {
        // The phone may be set to another language: always read in English (v1 content is English).
        language: 'en-US',
        ...(voice ? { voice } : {}),
        onDone: () => resolve(),
        onStopped: () => resolve(),
        onError: (e) => (generation !== mine ? resolve() : reject(e)),
      });
    });
  },
  stop() {
    generation += 1;
    Speech.stop().catch(() => undefined);
  },
  async voices() {
    const all = await Speech.getAvailableVoicesAsync();
    return all.map((v) => ({ id: v.identifier, name: v.name, language: v.language }));
  },
};
