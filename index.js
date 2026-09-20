/**
 * @format
 */
import 'react-native-gesture-handler';
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';

// FCM background / killed-state message handler.
// Must be registered before AppRegistry.registerComponent.
// When the app is in the background or killed and a data message arrives,
// this handler stores the orderId so the foreground app can pick it up.
try {
  const messaging = require('@react-native-firebase/messaging').default;
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    const data = remoteMessage?.data ?? {};
    if (data.type === 'order:assigned' && data.orderId) {
      try {
        const AsyncStorage =
          require('@react-native-async-storage/async-storage').default;
        await AsyncStorage.setItem(
          '@selorg_rider:pendingNotificationOrderId',
          String(data.orderId),
        );
      } catch {
        // storage failure must not crash the background handler
      }
    }
  });
} catch {
  // Firebase not linked — background handler is no-op; foreground WS path still works.
}

AppRegistry.registerComponent(appName, () => App);
