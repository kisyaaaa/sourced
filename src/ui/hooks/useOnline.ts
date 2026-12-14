import { useEffect, useState } from 'react';

import { useCases } from '@/services';

/** True while the device has a usable connection (OS network status, no polling). */
export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => useCases.watchOnline(setOnline), []);
  return online;
}
