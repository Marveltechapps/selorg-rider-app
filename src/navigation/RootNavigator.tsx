import React, {useEffect, useRef} from 'react';
import {ActivityIndicator, Image, StyleSheet, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import type {LinkingOptions} from '@react-navigation/native';
import type {RootStackParamList} from '../types/navigation';
import {
  navigationRef,
  resetTo,
  navigate,
  flushPendingNavigation,
} from './navigationRef';
import {BottomTabNavigator} from './BottomTabNavigator';
import {GlobalSheets} from '../components/bottomSheets';
import {useRider} from '../store/RiderContext';
import {colors} from '../theme';
import {brandAssets} from '../brands';
import notifee from '@notifee/react-native';
import {dismissIncomingOrderAlert} from '../services/background/orderAlertNotification';
import {storageService, STORAGE_KEYS} from '../services/storage/storageService';
import {orderApi} from '../services/api/orderApi';
import type {IncomingOrderPayload} from '../types';
import {AuthLandingScreen} from '../screens/auth/AuthLandingScreen';
import {LoginScreen} from '../screens/auth/LoginScreen';
import {OtpScreen} from '../screens/auth/OtpScreen';

import {AcceptScreen} from '../screens/delivery/AcceptScreen';
import {TravelScreen} from '../screens/delivery/TravelScreen';
import {BagScreen} from '../screens/delivery/BagScreen';
import {NavScreen} from '../screens/delivery/NavScreen';
import {OrderChatScreen} from '../screens/delivery/OrderChatScreen';
import {PhotoScreen} from '../screens/delivery/PhotoScreen';
import {CompleteScreen} from '../screens/delivery/CompleteScreen';
import {IncomingOrderScreen} from '../screens/delivery/IncomingOrderScreen';

import {BulkOverviewScreen} from '../screens/bulk/BulkOverviewScreen';
import {BulkLoadingScreen} from '../screens/bulk/BulkLoadingScreen';
import {BulkActiveScreen} from '../screens/bulk/BulkActiveScreen';
import {BulkAllStopsScreen} from '../screens/bulk/BulkAllStopsScreen';
import {BulkStopDetailScreen} from '../screens/bulk/BulkStopDetailScreen';
import {BulkVerifyScreen} from '../screens/bulk/BulkVerifyScreen';
import {BulkCompleteScreen} from '../screens/bulk/BulkCompleteScreen';
import {BulkHistoryDetailScreen} from '../screens/history/BulkHistoryDetailScreen';

import {ObWelcomeScreen} from '../screens/onboarding/ObWelcomeScreen';
import {ObPersonalScreen} from '../screens/onboarding/ObPersonalScreen';
import {ObVehicleScreen} from '../screens/onboarding/ObVehicleScreen';
import {ObHubScreen} from '../screens/onboarding/ObHubScreen';
import {ObKycScreen} from '../screens/onboarding/ObKycScreen';
import {ObTrainingScreen} from '../screens/onboarding/ObTrainingScreen';
import {ObReviewScreen} from '../screens/onboarding/ObReviewScreen';
import {ObDoneScreen} from '../screens/onboarding/ObDoneScreen';
import {PendingScreen} from '../screens/onboarding/PendingScreen';
import {RejectedScreen} from '../screens/onboarding/RejectedScreen';
import {ForceUpdateGate} from '../components/system/ForceUpdateGate';

import {DocsScreen} from '../screens/profile/DocsScreen';
import {ReuploadDocsScreen} from '../screens/profile/ReuploadDocsScreen';
import {FloatCashScreen} from '../screens/profile/FloatCashScreen';
import {WalletScreen} from '../screens/profile/WalletScreen';
import {NotificationsScreen} from '../screens/profile/NotificationsScreen';
import {SupportScreen} from '../screens/profile/SupportScreen';
import {SettingsScreen} from '../screens/profile/SettingsScreen';
import {PrivacyScreen} from '../screens/profile/PrivacyScreen';
import {TermsScreen} from '../screens/profile/TermsScreen';

const logo = brandAssets.logo;

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['riderapp://'],
  config: {
    screens: {
      IncomingOrder: 'order/incoming',
      Accept: 'order/accept',
      Main: {
        screens: {
          Home: 'home',
          Orders: 'orders',
        },
      },
    },
  },
};

function normalizeIncomingPayload(
  raw: Record<string, unknown>,
): IncomingOrderPayload | null {
  const orderId = String(raw.orderId ?? '').trim();
  if (!orderId) {
    return null;
  }
  return {
    orderId,
    orderNum: String(raw.orderNum ?? orderId),
    pickup: String(raw.pickup ?? ''),
    deliver: String(raw.deliver ?? ''),
    payout: Number(raw.payout ?? 0),
    distance: String(raw.distance ?? ''),
    time: String(raw.time ?? ''),
    items: Number(raw.items ?? 0),
    expiresAt: Date.now() + 30_000,
  };
}

export function RootNavigator() {
  const {state, actions} = useRider();
  const restored = useRef(false);

  // ─── Cold-start session restore ───────────────────────────────────────────
  useEffect(() => {
    if (!state.sessionReady || restored.current) {
      return;
    }
    if (!state.isAuthenticated) {
      restored.current = true;
      return;
    }
    restored.current = true;
    const route =
      state.accountStatus === 'approved' || state.accountStatus === 'docs_required'
        ? 'Main'
        : state.accountStatus === 'pending'
          ? 'Pending'
          : state.accountRejected
          ? 'Rejected'
          : 'ObWelcome';
    const t = setTimeout(() => resetTo(route), 0);
    return () => clearTimeout(t);
  }, [
    state.sessionReady,
    state.isAuthenticated,
    state.accountStatus,
    state.accountRejected,
  ]);

  // ─── Cold start: which order did the rider tap? ───────────────────────────
  //
  // The alert is drawn by NOTIFEE (the backend sends data-only messages), so
  // `messaging().getInitialNotification()` is always null for it — FCM never
  // displayed anything. The tap that launched the app is on
  // `notifee.getInitialNotification()`. The stored id is the fallback for the
  // case where the background handler ran but the rider opened the app from the
  // launcher instead of the notification.
  useEffect(() => {
    if (!state.sessionReady || !state.isAuthenticated || state.accountStatus !== 'approved') {
      return;
    }
    let cancelled = false;

    const openOrder = async (orderId: string) => {
      if (cancelled || !orderId) {
        return;
      }
      // Re-fetch rather than trusting the payload: another rider may already
      // have taken it while the app was closed.
      const detail = await orderApi.getOrderDetail(orderId).catch(() => null);
      if (cancelled || !detail?.ok || !detail.data) {
        return;
      }
      const d = detail.data;
      const payload = normalizeIncomingPayload({
        orderId,
        orderNum: d.num ?? orderId,
        pickup: typeof d.pickup === 'string' ? d.pickup : (d.pickup as {name?: string})?.name ?? '',
        deliver:
          typeof d.delivery === 'string'
            ? d.delivery
            : (d.delivery as {address?: string})?.address ?? d.deliver ?? '',
        payout: d.payout ?? 0,
        distance: d.distance ?? '',
        pickupDistance: d.pickupDistance ?? '',
        time: d.time ?? '',
        items: d.items ?? 0,
      });
      if (payload) {
        actions.showIncomingOrder(payload);
        navigate('IncomingOrder');
      }
    };

    void (async () => {
      // 1. The notification the rider actually tapped to launch the app.
      try {
        const initial = await notifee.getInitialNotification();
        const tappedId = initial?.notification?.data?.orderId;
        if (tappedId) {
          await storageService.remove(STORAGE_KEYS.pendingNotificationOrderId);
          await dismissIncomingOrderAlert();
          await openOrder(String(tappedId));
          return;
        }
      } catch {
        // Fall through to the stored id.
      }

      // 2. An offer that arrived while the app was closed, opened from the
      //    launcher. AppState never fires 'change' on a cold start, so this
      //    read has to happen on mount.
      const storedId = await storageService.get(STORAGE_KEYS.pendingNotificationOrderId);
      if (storedId) {
        await storageService.remove(STORAGE_KEYS.pendingNotificationOrderId);
        await openOrder(storedId);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state.sessionReady, state.isAuthenticated, state.accountStatus, actions]);

  // ─── Pending notification stored by background/tap handlers ──────────────
  useEffect(() => {
    const orderId = state.pendingNotificationOrderId;
    if (!orderId || !state.isAuthenticated || state.accountStatus !== 'approved') {
      return;
    }
    actions.setPendingNotificationOrderId(null);
    void orderApi.getOrderDetail(orderId).then(detail => {
      if (!detail.ok || !detail.data) {
        return;
      }
      const d = detail.data;
      const payload = normalizeIncomingPayload({
        orderId,
        orderNum: d.num ?? orderId,
        pickup: typeof d.pickup === 'string' ? d.pickup : (d.pickup as {name?: string})?.name ?? '',
        deliver:
          typeof d.delivery === 'string'
            ? d.delivery
            : (d.delivery as {address?: string})?.address ?? d.deliver ?? '',
        payout: d.payout ?? 0,
        distance: d.distance ?? '',
        pickupDistance: d.pickupDistance ?? '',
        time: d.time ?? '',
        items: d.items ?? 0,
      });
      if (payload) {
        actions.showIncomingOrder(payload);
        navigate('IncomingOrder');
      }
    });
  }, [
    state.pendingNotificationOrderId,
    state.isAuthenticated,
    state.accountStatus,
    actions,
  ]);

  return (
    <>
      <NavigationContainer
        ref={navigationRef}
        linking={linking}
        onReady={flushPendingNavigation}>
        <Stack.Navigator
          initialRouteName="AuthLanding"
          screenOptions={{headerShown: false, animation: 'slide_from_right'}}>
          <Stack.Screen name="AuthLanding" component={AuthLandingScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Otp" component={OtpScreen} />

          <Stack.Screen name="Main" component={BottomTabNavigator} />

          <Stack.Screen name="Accept" component={AcceptScreen} />
          <Stack.Screen name="Travel" component={TravelScreen} />
          <Stack.Screen name="Bag" component={BagScreen} />
          <Stack.Screen name="Nav" component={NavScreen} />
          <Stack.Screen name="OrderChat" component={OrderChatScreen} />
          <Stack.Screen name="Photo" component={PhotoScreen} />
          <Stack.Screen name="Complete" component={CompleteScreen} />

          {/* Full-screen incoming order modal — shown over any screen */}
          <Stack.Screen
            name="IncomingOrder"
            component={IncomingOrderScreen}
            options={{
              presentation: 'fullScreenModal',
              animation: 'slide_from_bottom',
              gestureEnabled: false,
            }}
          />

          <Stack.Screen name="BulkOverview" component={BulkOverviewScreen} />
          <Stack.Screen name="BulkLoading" component={BulkLoadingScreen} />
          <Stack.Screen name="BulkActive" component={BulkActiveScreen} />
          <Stack.Screen name="BulkAllStops" component={BulkAllStopsScreen} />
          <Stack.Screen
            name="BulkStopDetail"
            component={BulkStopDetailScreen}
          />
          <Stack.Screen name="BulkVerify" component={BulkVerifyScreen} />
          <Stack.Screen name="BulkComplete" component={BulkCompleteScreen} />
          <Stack.Screen
            name="BulkHistoryDetail"
            component={BulkHistoryDetailScreen}
          />

          <Stack.Screen name="ObWelcome" component={ObWelcomeScreen} />
          <Stack.Screen name="ObPersonal" component={ObPersonalScreen} />
          <Stack.Screen name="ObVehicle" component={ObVehicleScreen} />
          <Stack.Screen name="ObHub" component={ObHubScreen} />
          <Stack.Screen name="ObKyc" component={ObKycScreen} />
          <Stack.Screen name="ObTraining" component={ObTrainingScreen} />
          <Stack.Screen name="ObReview" component={ObReviewScreen} />
          <Stack.Screen name="ObDone" component={ObDoneScreen} />
          <Stack.Screen name="Pending" component={PendingScreen} />
          <Stack.Screen name="Rejected" component={RejectedScreen} />

          <Stack.Screen name="Docs" component={DocsScreen} />
          <Stack.Screen name="ReuploadDocs" component={ReuploadDocsScreen} />
          <Stack.Screen name="FloatCash" component={FloatCashScreen} />
          <Stack.Screen name="Wallet" component={WalletScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Support" component={SupportScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="Privacy" component={PrivacyScreen} />
          <Stack.Screen name="Terms" component={TermsScreen} />
        </Stack.Navigator>
        <GlobalSheets />
      </NavigationContainer>
      <ForceUpdateGate />
      {!state.sessionReady &&
        (brandAssets.splash ? (
          <View
            style={[
              styles.splash,
              {backgroundColor: brandAssets.splashBackground ?? colors.screen},
            ]}
            pointerEvents="auto">
            <Image
              source={brandAssets.splash}
              style={styles.splashFull}
              resizeMode="contain"
            />
            <ActivityIndicator
              color={colors.primaryText}
              size="large"
              style={styles.splashSpinner}
            />
          </View>
        ) : (
          <View style={styles.splash} pointerEvents="auto">
            <View style={styles.splashLogoTile}>
              <Image source={logo} style={styles.splashLogo} resizeMode="cover" />
            </View>
            <ActivityIndicator color={colors.primaryText} size="large" />
          </View>
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.screen,
    zIndex: 100,
  },
  splashLogoTile: {
    width: 120,
    height: 120,
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: 28,
  },
  splashLogo: {width: '100%', height: '100%'},
  splashFull: {width: '100%', aspectRatio: 1},
  splashSpinner: {position: 'absolute', bottom: 72},
});
