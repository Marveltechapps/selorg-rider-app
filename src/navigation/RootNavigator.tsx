import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';
import {navigationRef} from './navigationRef';
import {BottomTabNavigator} from './BottomTabNavigator';
import {GlobalSheets} from '../components/bottomSheets';

import {AuthLandingScreen} from '../screens/auth/AuthLandingScreen';
import {LoginScreen} from '../screens/auth/LoginScreen';
import {OtpScreen} from '../screens/auth/OtpScreen';

import {AcceptScreen} from '../screens/delivery/AcceptScreen';
import {TravelScreen} from '../screens/delivery/TravelScreen';
import {BagScreen} from '../screens/delivery/BagScreen';
import {NavScreen} from '../screens/delivery/NavScreen';
import {PhotoScreen} from '../screens/delivery/PhotoScreen';
import {CompleteScreen} from '../screens/delivery/CompleteScreen';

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

import {DocsScreen} from '../screens/profile/DocsScreen';
import {ShiftsScreen} from '../screens/profile/ShiftsScreen';
import {FloatCashScreen} from '../screens/profile/FloatCashScreen';
import {SupportScreen} from '../screens/profile/SupportScreen';
import {SettingsScreen} from '../screens/profile/SettingsScreen';
import {PrivacyScreen} from '../screens/profile/PrivacyScreen';
import {TermsScreen} from '../screens/profile/TermsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <>
      <NavigationContainer ref={navigationRef}>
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
          <Stack.Screen name="Photo" component={PhotoScreen} />
          <Stack.Screen name="Complete" component={CompleteScreen} />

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
          <Stack.Screen name="Shifts" component={ShiftsScreen} />
          <Stack.Screen name="FloatCash" component={FloatCashScreen} />
          <Stack.Screen name="Support" component={SupportScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="Privacy" component={PrivacyScreen} />
          <Stack.Screen name="Terms" component={TermsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      <GlobalSheets />
    </>
  );
}
