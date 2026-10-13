/**
 * Rider duty foreground service.
 *
 * Android freezes the JS thread (and with it the Socket.IO connection and the
 * location ping interval) shortly after the app is backgrounded, and hard-stops
 * it under Doze when the screen is off. A foreground service with an ongoing
 * notification is the only supported way to keep a rider genuinely "online"
 * while the app is not on screen — this is what every delivery app does.
 *
 * The service is bound to duty state, not to app lifecycle:
 *   goOnline()  -> startDutyService()
 *   goOffline() -> stopDutyService()
 *
 * FCM high-priority data push remains the wake-up path for a fully killed app;
 * this service covers "app alive but backgrounded / screen off".
 */
import {PermissionsAndroid, Platform} from 'react-native';
import {brandConfig} from '../../brands';
import notifee, {
  AndroidForegroundServiceType,
  AndroidImportance,
  AndroidVisibility,
} from '@notifee/react-native';

export const DUTY_CHANNEL_ID = 'selorg_rider_duty';
export const DUTY_NOTIFICATION_ID = 'selorg_rider_duty_status';

let dutyActive = false;

export function isDutyServiceActive(): boolean {
  return dutyActive;
}

/**
 * Low-importance channel: the ongoing notification must be silent and
 * non-intrusive. Order alerts use the separate high-importance
 * `selorg_order_alerts` channel.
 */
async function ensureDutyChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: DUTY_CHANNEL_ID,
    name: 'On-duty status',
    description: 'Shown while you are online and available for orders.',
    importance: AndroidImportance.LOW,
    visibility: AndroidVisibility.PUBLIC,
    sound: undefined,
    vibration: false,
  });
}

/**
 * Picks the foreground service types this start is actually allowed to use.
 *
 * From Android 14, starting an FGS of type `location` while location permission
 * is not granted throws a SecurityException *inside the service* — which is an
 * immediate native crash, not a rejected promise, so it cannot be caught in JS.
 * The rider may be online with location denied or on a one-time grant that has
 * since lapsed, so the type is included only when the permission is held right
 * now. `dataSync` alone still keeps the socket alive.
 */
async function resolveServiceTypes(): Promise<AndroidForegroundServiceType[]> {
  const types = [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_DATA_SYNC];
  try {
    const granted =
      (await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      )) ||
      (await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ));
    if (granted) {
      types.unshift(AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_LOCATION);
    }
  } catch {
    // Treat an unreadable permission state as "not granted" — a missing
    // location type costs background GPS, the wrong one costs a crash.
  }
  return types;
}

/**
 * Starts the ongoing notification that hosts the foreground service.
 *
 * The service types must also be declared in AndroidManifest.xml.
 */
export async function startDutyService(subtitle?: string): Promise<void> {
  if (Platform.OS !== 'android') {
    dutyActive = true;
    return;
  }
  try {
    await ensureDutyChannel();
    const serviceTypes = await resolveServiceTypes();
    await notifee.displayNotification({
      id: DUTY_NOTIFICATION_ID,
      title: "You're online",
      body: subtitle ?? `Receiving order requests. Tap to open ${brandConfig.appName}.`,
      android: {
        channelId: DUTY_CHANNEL_ID,
        asForegroundService: true,
        foregroundServiceTypes: serviceTypes,
        ongoing: true,
        // Rider must not be able to swipe away their own duty state.
        autoCancel: false,
        onlyAlertOnce: true,
        smallIcon: 'ic_launcher',
        importance: AndroidImportance.LOW,
        visibility: AndroidVisibility.PUBLIC,
        pressAction: {id: 'default', launchActivity: 'default'},
      },
    });
    dutyActive = true;
  } catch (err) {
    // A failed foreground service must never block going online — the rider
    // still works normally while the app is in the foreground.
    if (__DEV__) {
      console.warn('[duty] startDutyService failed:', err);
    }
  }
}

/** Updates the ongoing notification text without restarting the service. */
export async function updateDutyNotification(
  title: string,
  body: string,
): Promise<void> {
  if (Platform.OS !== 'android' || !dutyActive) {
    return;
  }
  try {
    const serviceTypes = await resolveServiceTypes();
    await notifee.displayNotification({
      id: DUTY_NOTIFICATION_ID,
      title,
      body,
      android: {
        channelId: DUTY_CHANNEL_ID,
        asForegroundService: true,
        foregroundServiceTypes: serviceTypes,
        ongoing: true,
        autoCancel: false,
        onlyAlertOnce: true,
        smallIcon: 'ic_launcher',
        importance: AndroidImportance.LOW,
        visibility: AndroidVisibility.PUBLIC,
        pressAction: {id: 'default', launchActivity: 'default'},
      },
    });
  } catch {
    // Non-fatal: the service keeps running with the previous text.
  }
}

export async function stopDutyService(): Promise<void> {
  dutyActive = false;
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    await notifee.stopForegroundService();
    await notifee.cancelNotification(DUTY_NOTIFICATION_ID);
  } catch (err) {
    if (__DEV__) {
      console.warn('[duty] stopDutyService failed:', err);
    }
  }
}

/**
 * OEM battery optimisation (Xiaomi, Oppo, Vivo, Samsung…) kills foreground
 * services aggressively. Riders must whitelist the app or they will silently
 * stop receiving orders. Call once after the rider first goes online.
 */
export async function checkBatteryOptimization(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    return await notifee.isBatteryOptimizationEnabled();
  } catch {
    return false;
  }
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  try {
    await notifee.openBatteryOptimizationSettings();
  } catch {
    // Some OEMs do not expose the intent; nothing to do.
  }
}

export async function openPowerManagerSettings(): Promise<void> {
  try {
    await notifee.openPowerManagerSettings();
  } catch {
    // Not available on stock Android.
  }
}
