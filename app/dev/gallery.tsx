import { Redirect } from 'expo-router';

import { useCases } from '@/services';
import { GalleryScreen } from '@/ui/screens/GalleryScreen';

/** Demo-only route (development, or the grader's APK); other builds redirect away. */
export default function GalleryRoute() {
  if (!useCases.demoTools) return <Redirect href="/today" />;
  return <GalleryScreen />;
}
