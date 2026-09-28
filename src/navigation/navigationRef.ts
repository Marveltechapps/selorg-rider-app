import {
  CommonActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import type {RootStackParamList} from '../types/navigation';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/**
 * Navigation requested before the container mounted.
 *
 * Cold-start session restore can finish in a few milliseconds — it only reads
 * AsyncStorage, and when the API is unreachable it never waits on the network at
 * all. That routinely beat `NavigationContainer` to the first render, and both
 * helpers below used to silently drop the request, stranding a signed-in rider
 * on `initialRouteName="AuthLanding"`. We keep the last request instead and
 * replay it from the container's `onReady`.
 */
let pending: {type: 'reset' | 'navigate'; name: string; params?: unknown} | null =
  null;

/** Replays a navigation that was requested before the container was ready. */
export function flushPendingNavigation(): void {
  const next = pending;
  pending = null;
  if (!next || !navigationRef.isReady()) {
    return;
  }
  if (next.type === 'reset') {
    navigationRef.dispatch(
      CommonActions.reset({index: 0, routes: [{name: next.name}]}),
    );
  } else {
    // @ts-expect-error params typing is loose here on purpose
    navigationRef.navigate(next.name, next.params);
  }
}

export function navigate<Name extends keyof RootStackParamList>(
  name: Name,
  params?: RootStackParamList[Name],
) {
  if (!navigationRef.isReady()) {
    pending = {type: 'navigate', name: name as string, params};
    return;
  }
  // @ts-expect-error params typing is loose here on purpose
  navigationRef.navigate(name, params);
}

export function resetTo(name: keyof RootStackParamList) {
  if (!navigationRef.isReady()) {
    pending = {type: 'reset', name: name as string};
    return;
  }
  navigationRef.dispatch(
    CommonActions.reset({index: 0, routes: [{name: name as string}]}),
  );
}
