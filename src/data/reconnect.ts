/**
 * Connection comes back → run an action (SPEC.md §4 story 10: a report written offline is queued,
 * then sent "when online"). Used to send the queued error reports without waiting for a restart.
 */
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

type NetState = Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>;

/** A NetInfo listener that calls `action` each time the phone goes from offline to online. */
export function reconnectListener(action: () => void): (state: NetState) => void {
  // The first event only records the state: the start-up already sends the queue once.
  let wasOnline = true;
  return (state) => {
    const online = state.isConnected === true && state.isInternetReachable !== false;
    if (online && !wasOnline) action();
    wasOnline = online;
  };
}

/** Calls `action` whenever the connection comes back; returns the unsubscribe function. */
export function onReconnect(action: () => void): () => void {
  return NetInfo.addEventListener(reconnectListener(action));
}
