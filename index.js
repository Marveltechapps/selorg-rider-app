/**
 * @format
 */
import 'react-native-gesture-handler';

// react-native-firebase logs a console.warn on every namespaced-API call. It
// fires dozens of times per screen and the RN LogBox overlay then covers the
// UI during development. The library exposes this flag for exactly that; it
// silences the notice only, not real errors. Remove once the codebase moves to
// the modular `getApp()` API.
globalThis.RNFB_SILENCE_MODULAR_DEPRECATION_WARNINGS = true;
import {AppRegistry} from 'react-native';
import notifee, {EventType} from '@notifee/react-native';
import App from './App';
import {brand} from './src/brand';
import {
  displayIncomingOrderAlert,
  dismissIncomingOrderAlert,
  ORDER_ACTION_ACCEPT,
  ORDER_ACTION_REJECT,
} from './src/services/background/orderAlertNotification';

const PENDING_ORDER_KEY = '@selorg_rider:pendingNotificationOrderId';
const REJECTED_ORDER_KEY = '@selorg_rider:rejectedNotificationOrderId';

async function storeKey(key, value) {
  try {
    const AsyncStorage =
      require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.setItem(key, String(value));
  } catch {
    // Storage failure must never crash a background handler.
  }
}

async function removeKey(key) {
  try {
    const AsyncStorage =
      require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.removeItem(key);
  } catch {
    // Storage failure must never crash a background handler.
  }
}

/**
 * Keeps the JS context alive for as long as the duty foreground service runs.
 *
 * Notifee requires a registered task for `asForegroundService: true`. The
 * promise intentionally never resolves — it is torn down by
 * `notifee.stopForegroundService()` when the rider goes offline. The socket and
 * location ping timers set up in the app keep running inside this context.
 */
notifee.registerForegroundService(
  () =>
    new Promise(() => {
      // Resolving here would end the foreground service and drop the rider
      // offline, so this deliberately never settles.
    }),
);

/**
 * FCM background / killed-state handler.
 *
 * The backend sends data-only, priority:high messages so this runs even in
 * Doze. It posts the full-screen alert itself — a data-only message shows no
 * notification on its own — and records the orderId so a cold start can
 * restore the incoming-order screen.
 */
try {
  const messaging = require('@react-native-firebase/messaging').default;
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    const data = remoteMessage?.data ?? {};

    // Another rider won this offer. Pull the alert down and drop the pending
    // id so a cold start does not resurrect a dead order.
    if (data.type === 'order:taken') {
      await removeKey(PENDING_ORDER_KEY);
      await dismissIncomingOrderAlert();
      return;
    }

    if (data.type !== 'order:assigned' || !data.orderId) {
      return;
    }
    await storeKey(PENDING_ORDER_KEY, data.orderId);
    try {
      await displayIncomingOrderAlert({
        orderId: data.orderId,
        orderNum: data.orderNum,
        pickup: data.pickup,
        deliver: data.deliver,
        payout: data.payout,
        distance: data.distance,
        pickupDistance: data.pickupDistance,
      });
    } catch {
      // Alert failure still leaves the pending orderId for the cold start.
    }
  });
} catch {
  // Firebase not linked — foreground WebSocket path still works.
}

/**
 * Notifee background events — fired when the app is backgrounded or killed and
 * the rider taps an action on the full-screen alert.
 */
notifee.onBackgroundEvent(async ({type, detail}) => {
  const {notification, pressAction} = detail ?? {};
  const orderId = notification?.data?.orderId;

  if (type === EventType.ACTION_PRESS && pressAction?.id === ORDER_ACTION_REJECT) {
    if (orderId) {
      await storeKey(REJECTED_ORDER_KEY, orderId);
      // Otherwise the cold start would still raise the incoming screen for an
      // order the rider has already turned down.
      await removeKey(PENDING_ORDER_KEY);
    }
    await dismissIncomingOrderAlert();
    return;
  }

  if (
    type === EventType.PRESS ||
    (type === EventType.ACTION_PRESS && pressAction?.id === ORDER_ACTION_ACCEPT)
  ) {
    // The app is being launched; the pending orderId drives the incoming screen.
    if (orderId) {
      await storeKey(PENDING_ORDER_KEY, orderId);
    }
    await dismissIncomingOrderAlert();
  }
});

// Selorg: 'SelorgRiderApp' (app.json name, unchanged). Native code starts the
// component of its own brand, so a bundle of the other brand cannot start.
AppRegistry.registerComponent(brand.rnComponentName, () => App);
