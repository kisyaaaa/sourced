import { Redirect } from 'expo-router';

import { GalleryScreen } from '@/ui/screens/GalleryScreen';

/** Dev-only route; production builds redirect away. */
export default function GalleryRoute() {
  if (!__DEV__) return <Redirect href="/today" />;
  return <GalleryScreen />;
}
