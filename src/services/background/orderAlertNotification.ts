/**
 * Full-screen incoming-order alert.
 *
 * When an assignment arrives while the app is backgrounded or the phone is
 * locked, a normal notification is not enough — the rider has ~30s to accept.
 * A `fullScreenAction` notification on a HIGH-importance, CALL-category channel
 * makes Android launch the app over the lock screen, exactly like an incoming
 * call, which is the behaviour riders expect from delivery apps.
 *
 * Requires in AndroidManifest.xml:
 *   <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
 *   MainActivity: android:showOnLockScreen="true"  (already set)
 *
 * On Android 14+ the permission is granted by default only for apps in the
 * "calling or alarm" category; otherwise the notification degrades gracefully
 * to a heads-up notification, which is why Accept/Reject actions are attached.
 */
import {Platform} from 'react-native';
import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  type Notification,
} from '@notifee/react-native';

/** Must match the channel created in MainApplication.kt and the FCM manifest meta-data. */
export const ORDER_ALERT_CHANNEL_ID = 'selorg_order_alerts';
export const ORDER_ALERT_NOTIFICATION_ID = 'selorg_incoming_order';

export const ORDER_ACTION_ACCEPT = 'order-accept';
export const ORDER_ACTION_REJECT = 'order-reject';

export interface IncomingOrderAlert {
  orderId: string;
  orderNum?: string;
  pickup?: string;
  deliver?: string;
  payout?: number | string;
  distance?: string;
  pickupDistance?: string;
}

/**
 * MainApplication.kt already creates this channel, but it is recreated here so
 * the alert still works if the app data was cleared or the native channel
 * creation was skipped. Creating an existing channel is a no-op in Android.
 */
async function ensureOrderChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: ORDER_ALERT_CHANNEL_ID,
    name: 'Order alerts',
    description: 'New delivery assignments. Keep this on to receive orders.',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    // Resolved from res/raw by resource name; falls back to the default
    // ringtone if the file is missing.
    sound: 'order_alert',
    vibration: true,
    vibrationPattern: [300, 500, 300, 500],
    bypassDnd: true,
  });
}

function buildBody(order: IncomingOrderAlert): string {
  const parts: string[] = [];
  if (order.payout != null && order.payout !== '') {
    parts.push(`₹${order.payout}`);
  }
  // Same two legs the offer card shows, so the notification and the screen
  // agree: how far to the pickup, then how far the delivery runs.
  if (order.pickupDistance && order.distance) {
    parts.push(`${order.pickupDistance} → ${order.distance}`);
  } else if (order.distance) {
    parts.push(order.distance);
  }
  if (order.deliver) {
    parts.push(order.deliver);
  }
  return parts.join(' · ') || 'Tap to view the order';
}

export async function displayIncomingOrderAlert(
  order: IncomingOrderAlert,
): Promise<void> {
  if (!order?.orderId) {
    return;
  }
  await ensureOrderChannel();

  const notification: Notification = {
    id: ORDER_ALERT_NOTIFICATION_ID,
    title: `New order ${order.orderNum ?? order.orderId}`,
    body: buildBody(order),
    data: {type: 'order:assigned', orderId: String(order.orderId)},
    android: {
      channelId: ORDER_ALERT_CHANNEL_ID,
      importance: AndroidImportance.HIGH,
      // CALL category + fullScreenAction is what lifts this over the lock screen.
      category: AndroidCategory.CALL,
      visibility: AndroidVisibility.PUBLIC,
      smallIcon: 'ic_launcher',
      ongoing: true,
      autoCancel: false,
      loopSound: true,
      // Mirrors the 30s countdown in IncomingOrderScreen.
      timeoutAfter: 30000,
      fullScreenAction: {id: 'default', launchActivity: 'default'},
      pressAction: {id: 'default', launchActivity: 'default'},
      actions: [
        {
          title: 'Accept',
          pressAction: {id: ORDER_ACTION_ACCEPT, launchActivity: 'default'},
        },
        {
          title: 'Reject',
          pressAction: {id: ORDER_ACTION_REJECT},
        },
      ],
    },
    ios: {
      sound: 'order_alert.wav',
      critical: true,
      interruptionLevel: 'timeSensitive',
    },
  };

  await notifee.displayNotification(notification);
}

export async function dismissIncomingOrderAlert(): Promise<void> {
  try {
    await notifee.cancelNotification(ORDER_ALERT_NOTIFICATION_ID);
  } catch {
    // Already dismissed.
  }
}
