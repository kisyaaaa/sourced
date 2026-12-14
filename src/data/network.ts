/**
 * Network status from the OS (NetInfo): events only, no polling (SPEC.md §12).
 * Used for the offline banner, the topic cache and the queued error reports (SPEC.md §4 story 10:
 * a report written offline is sent as soon as the connection comes back, not at the next start).
 */
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

type NetState = Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>;

/** Online = connected, and the internet not known to be unreachable (null = not checked yet). */
export function isOnlineState(state: NetState): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/** The connection right now. */
export async function isOnline(): Promise<boolean> {
  return isOnlineState(await NetInfo.fetch());
}

/** Calls `listener` with true/false each time the connection changes; returns the unsubscribe function. */
export function watchOnline(listener: (online: boolean) => void): () => void {
  return NetInfo.addEventListener((s) => listener(isOnlineState(s)));
}

/** A NetInfo listener that calls `action` each time the phone goes from offline to online. */
export function reconnectListener(action: () => void): (state: NetState) => void {
  // The first event only records the state: the start-up already sends the queue once.
  let wasOnline = true;
  return (state) => {
    const online = isOnlineState(state);
    if (online && !wasOnline) action();
    wasOnline = online;
  };
}

/** Calls `action` whenever the connection comes back; returns the unsubscribe function. */
export function onReconnect(action: () => void): () => void {
  return NetInfo.addEventListener(reconnectListener(action));
}
