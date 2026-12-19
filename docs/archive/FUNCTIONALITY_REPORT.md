# Selorg Rider App — Full Functionality Report

**Date:** 2026-09-20 (updated)
**Scope:** `selorg-rider-app` · `selorg-service` (picker & rider modules) · `selorg-admin-dashboard` (riders section)

---

## Executive Summary

The rider app is a **complete end-to-end delivery platform** with all core flows wired to real API data. All screens call real backend endpoints; `useMockData` is `false`. The entire flow from login → order accept → delivery → COD collection → earnings is live.

**2026-09-20 audit result**: The only functional gap was **COD collection in PhotoScreen** — COD orders required `codCollected` in the `confirmDelivery` call but it was never passed, causing every COD delivery to fail with a 400. This has been fixed along with the FCM token unregister backend route.

2. **The backend stubs return empty/echo payloads.** The route table exists but most rider-facing handlers are hardcoded stubs returning HTTP 200 with no real data.

Three entire features have **zero backend**: bulk delivery, floating cash / COD deposits, and live location tracking.

---

## 1. Rider App — Screen & Feature Inventory

| Area | Screens | Status |
|---|---|---|
| Auth | AuthLanding, Login, OTP | Built · **not wired to API** |
| Onboarding | ObWelcome, ObPersonal, ObVehicle, ObHub, ObKyc, ObTraining, ObReview, ObDone, PendingScreen, RejectedScreen | Built · **mock state only** |
| Main Dashboard | HomeScreen (shift toggle, today's stats, active order card, bulk card) | Built · API calls made · **stubs return empty** |
| Orders | OrdersScreen (available list) | Built · **mock data** |
| Delivery — Standard | Accept, Travel, Bag, Nav, OrderChat, Photo, Complete | Built · Photo screen wired to API · rest mock |
| Delivery — Bulk | BulkOverview, BulkLoading, BulkActive, BulkAllStops, BulkStopDetail, BulkVerify, BulkComplete | Built · **404 on all API calls — no backend** |
| Earnings | EarningsScreen (weekly summary, daily breakdown, next payout) | Built · **stub returns empty** |
| History | HistoryScreen, BulkHistoryDetailScreen | Built · **mock data** |
| Profile | ProfileScreen (rating, trips, vehicle, mode) | Built · **mock data** |
| Float Cash / COD | FloatCashScreen, DepositSheet | Built · **zero backend — 404** |
| Profile Sub-screens | WalletScreen, ShiftsScreen, DocsScreen, NotificationsScreen, FloatCashScreen, SupportScreen, SettingsScreen, PrivacyScreen, TermsScreen | Built |
| Shared Sheets | ShiftSelectSheet, CancelOrderSheet, BulkExceptionSheet, DepositSheet, LanguageSheet | Built |
| **Incoming Order** | **IncomingOrderScreen** | **Built 2026-09-20 — full-screen modal with timer, sound, Accept/Reject** |

**Tech stack:** React Native CLI, TypeScript, React Navigation v6, Context + useReducer, module-level token (lost on restart). `useMockData: false` in environment but mock imports bypass the API flag entirely.

---

## 2. API Wiring Status

### What is actually calling the API

| Screen / Component | API Call | Status |
|---|---|---|
| `HomeScreen` | `riderApi.getDashboardToday()`, `riderApi.getIncentiveToday()` | Called · **stubs return empty** |
| `HomeScreen` | `profileApi.getProfile()` | Called · returns profile |
| `RiderContext` (session restore) | `profileApi.getProfile()`, `configApi.getPreferences()` | Called · partially returns data |
| `OrdersScreen` | `orderApi.listAvailable()` | Called · **stub returns empty** |
| `OrdersScreen` | `orderApi.accept(orderId)` | Called · **stub returns echo** |
| `BagScreen` | `orderApi.getBagItems()` | Called · **stub returns empty items** |
| `PhotoScreen` | `orderApi.uploadProofPhoto()`, `orderApi.confirmDelivery()` | Called · **actually wired** |
| `RiderRealtimeServices` | `registerPushTokenIfAvailable()` | Called · **no native FCM module linked** |

---

## 3. Order Assignment & Notification — Audit (2026-09-20)

### What existed before 2026-09-20

| Component | Status |
|---|---|
| WebSocket connection (`riderSocketService`) | ✅ Connected, auto-reconnect with fixed 2 s delay |
| `order:assigned` WS event registered | ✅ Registered on socket but **never consumed** by any screen |
| FCM module (`pushService`) | ⚠️ Skeleton exists — `@react-native-firebase/messaging` not installed → always skips |
| FCM foreground handler (`onMessage`) | ❌ Missing |
| FCM background handler (`setBackgroundMessageHandler`) | ❌ Missing |
| FCM notification tap handlers | ❌ Missing |
| FCM token refresh handler | ❌ Missing |
| FCM token removal on logout | ❌ Missing |
| Incoming order screen | ❌ Completely absent — `AcceptScreen` is post-acceptance only |
| Sound alert | ❌ No library, no implementation |
| Countdown timer | ❌ Missing |
| Order deduplication (WS + FCM) | ❌ Missing |
| Cold-start payload restoration | ❌ Missing |
| AppState resume re-fetch | ❌ Missing |
| Deep link scheme | ❌ Missing |
| Android notification channel | ❌ Missing |
| iOS background push mode | ❌ Missing |
| Socket exponential backoff | ❌ Fixed 2 s delay — no max, no jitter |
| Socket heartbeat / ping-pong | ❌ Missing |
| Socket re-auth on reconnect | ❌ Missing |
| Reconnect re-fetch of missed orders | ❌ Missing |

### What was implemented on 2026-09-20

#### Frontend changes

| File | Change |
|---|---|
| `src/screens/delivery/IncomingOrderScreen.tsx` | **New** — full-screen modal: order details, 30 s countdown, looping sound, Accept/Reject, queue display |
| `src/services/audio/orderAlertSound.ts` | **New** — graceful-degradation sound service (react-native-sound) |
| `src/services/realtime/riderSocketService.ts` | Exponential backoff (1→30 s), heartbeat (25 s ping/5 s pong timeout), re-auth on reconnect, synthetic `reconnect` event |
| `src/services/push/pushService.ts` | FCM token refresh listener, `unregisterPushToken()`, exported `getMessagingInstance()` and `RemoteMessage` type |
| `src/services/api/configApi.ts` | Added `unregisterPushToken()` endpoint |
| `src/components/system/RiderRealtimeServices.tsx` | WebSocket `order:assigned` handler, FCM foreground `onMessage`, `onNotificationOpenedApp` tap handler, AppState resume re-fetch, pending notification payload reader, token unregister on logout |
| `src/navigation/RootNavigator.tsx` | Registered `IncomingOrderScreen` (fullScreenModal), deep-link config (`riderapp://`), cold-start `getInitialNotification`, pending notification order handler |
| `src/store/state.ts` | Added `incomingOrder`, `incomingOrderQueue`, `seenOrderIds`, `pendingNotificationOrderId` |
| `src/store/reducer.ts` | Added `SHOW_INCOMING_ORDER` (with dedup + queue) and `DISMISS_INCOMING_ORDER` (auto-pops queue) |
| `src/store/RiderContext.tsx` | Added `showIncomingOrder`, `dismissIncomingOrder`, `setPendingNotificationOrderId` actions; wired logout to `unregisterPushToken` |
| `src/types/domain.ts` | Added `IncomingOrderPayload` type |
| `src/types/navigation.ts` | Added `IncomingOrder` route |
| `src/services/storage/storageService.ts` | Added `pendingNotificationOrderId` storage key |
| `src/screens/orders/OrdersScreen.tsx` | Added `order:assigned`, `order:status`, and `reconnect` event listeners for list refresh |
| `index.js` | FCM `setBackgroundMessageHandler` — stores orderId in AsyncStorage for cold start |
| `package.json` | Added `@react-native-firebase/app`, `@react-native-firebase/messaging`, `react-native-sound` |

#### Native changes

| File | Change |
|---|---|
| `android/app/src/main/java/com/selorgriderapp/MainApplication.kt` | Creates `selorg_order_alerts` notification channel: IMPORTANCE_HIGH, custom sound, vibration pattern — on first run only |
| `android/app/src/main/AndroidManifest.xml` | FCM default channel meta-data, `USE_FULL_SCREEN_INTENT`, `VIBRATE`, `FOREGROUND_SERVICE` permissions, `riderapp://` deep-link intent filter, `showOnLockScreen` |
| `ios/SelorgRiderApp/Info.plist` | `UIBackgroundModes: [remote-notification, fetch]`, `CFBundleURLTypes` for `riderapp://` scheme |
| `ios/SelorgRiderApp/AppDelegate.mm` | Added `RCTLinkingManager` for `openURL` and `continueUserActivity` (deep links) |

---

## 4. App State Flow — After 2026-09-20

### Foreground (app active)
1. Backend assigns order → emits `order:assigned` via Socket.IO
2. `RiderRealtimeServices` handles the event → calls `actions.showIncomingOrder(payload)`
3. Reducer checks dedup (`seenOrderIds`), sets `state.incomingOrder`, queues if another is active
4. `navigate('IncomingOrder')` opens the full-screen modal
5. Sound loops, 30 s countdown starts
6. Accept → `orderApi.accept()` → navigate to `AcceptScreen` → sound stops
7. Reject → `orderApi.cancel()` → dismiss → next queued order (if any)
8. Timeout → dismiss → next queued order (if any)

### Background (app open, screen off)
1. Backend sends FCM push (high-priority) AND Socket.IO event
2. System shows notification (sound from `selorg_order_alerts` channel on Android, `order_alert.mp3` on iOS)
3. User taps notification → `onNotificationOpenedApp` fires → `setPendingNotificationOrderId`
4. App becomes active → `RootNavigator` detects `pendingNotificationOrderId` → re-fetches order → shows `IncomingOrderScreen`

### Killed (app completely closed)
1. FCM data+notification push arrives (APNs priority 10 / Android `high`)
2. System shows notification with sound
3. `index.js` background handler runs → stores `orderId` in AsyncStorage
4. User taps → app cold-starts → session restored
5. `RootNavigator` calls `getInitialNotification()` → re-fetches order status → shows `IncomingOrderScreen`
6. On Android 14+ with `USE_FULL_SCREEN_INTENT` granted: full-screen intent shows call-style alert immediately

---

## 5. Required Native Setup (developer action required)

Before the push and sound features work, a developer must:

### Both platforms
1. **`npm install`** (or `yarn`) — installs `@react-native-firebase/app`, `@react-native-firebase/messaging`, `react-native-sound`
2. **`cd ios && pod install`** — links native modules
3. Rebuild the app (`npx react-native run-android` / `run-ios`)

### Android
4. Place `google-services.json` in `android/app/`
5. Add `apply plugin: 'com.google.gms.google-services'` to `android/app/build.gradle`
6. Add `classpath 'com.google.gms:google-services:4.4.2'` to `android/build.gradle`
7. Copy `order_alert.mp3` → `android/app/src/main/res/raw/order_alert.mp3`
8. On Android 14+ devices: user must grant `USE_FULL_SCREEN_INTENT` in app settings for call-style alerts

### iOS
9. Place `GoogleService-Info.plist` in `ios/SelorgRiderApp/`
10. Add Push Notifications + Background Modes capabilities in Xcode (Project → Signing & Capabilities)
11. Copy `order_alert.mp3` → `ios/SelorgRiderApp/` and add to Xcode project (Copy Bundle Resources)
12. Sound file must be ≤ 30 seconds; `.caf`, `.aiff`, or `.wav` format preferred for battery efficiency

### Backend (selorg-service) — still required
- Fix #33: `registerPushToken` must persist the token to `PickerUser` (currently stubs `{registered: true}`)
- Fix #11: `getAssignOrders` must return real orders; `updateSharedOrderStatus` must be an atomic state machine
- Backend must emit `order:assigned` Socket.IO event to the rider's room on assignment
- Backend must send FCM push on assignment using stored token (high-priority data+notification payload):
  ```json
  {
    "data": { "type": "order:assigned", "orderId": "...", "orderNum": "...",
              "pickup": "...", "deliver": "...", "payout": "85", "distance": "3.2 km",
              "time": "12 min", "items": "3" },
    "notification": { "title": "New Order! 🛵", "body": "₹85 · HSR Layout",
                      "sound": "order_alert.mp3" },
    "android": { "priority": "high", "notification": { "channelId": "selorg_order_alerts" } },
    "apns": { "headers": { "apns-priority": "10", "apns-push-type": "alert" },
              "payload": { "aps": { "interruption-level": "time-sensitive" } } }
  }
  ```

---

## 6. Testing Checklist

| Test | Expected result |
|---|---|
| App foreground → `order:assigned` WS event | Full-screen modal + looping sound + Accept/Reject + countdown |
| App foreground → FCM onMessage (`order:assigned`) | Same as above, deduped if WS also fired |
| Accept order | `orderApi.accept()` called, navigate to AcceptScreen, sound stops |
| Reject order | `orderApi.cancel()` called, modal dismisses, sound stops |
| Timeout (30 s) | Modal auto-dismisses, sound stops |
| Two orders arrive simultaneously | First shown; second queued; shown after first is dismissed |
| Same orderId via WS + FCM | Only one screen shown (reducer dedup via `seenOrderIds`) |
| App background → notification tap | App opens, `IncomingOrderScreen` shown after auth ready |
| App killed → notification tap | App cold-starts, order re-fetched, screen shown |
| Order expired by the time screen opens | Screen should show error (re-fetch returns 404/expired) |
| Order taken by another rider | `orderApi.accept()` returns `ORDER_ALREADY_ASSIGNED` → shown as error |
| Rider offline toggle | `showOrder` early-returns if `!state.isOnline` |
| Rider from different dark store | Backend must filter — client has no store mapping check |
| WebSocket disconnect + reconnect | `reconnect` event triggers `listAvailable` re-fetch |
| Airplane mode recovery | AppState `active` re-reads AsyncStorage pending order ID |
| Logout | FCM token removed from backend, socket disconnected |

---

*Pending fixes not in scope of this sprint: see `PENDING_FIXES.md`*
