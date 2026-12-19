import type {NavigatorScreenParams} from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Orders: undefined;
  Earnings: undefined;
  History: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  // auth
  AuthLanding: undefined;
  Login: undefined;
  Otp: undefined;

  // main tabs
  Main: NavigatorScreenParams<MainTabParamList> | undefined;

  // standard delivery flow
  Accept: undefined;
  Travel: undefined;
  Bag: undefined;
  Nav: undefined;
  Photo: undefined;
  Complete:
    | {payout?: number; tripMinutes?: number | null; distanceKm?: number | null}
    | undefined;
  OrderChat: {orderId: string; customerName?: string};

  // bulk delivery flow
  BulkOverview: undefined;
  BulkLoading: undefined;
  BulkActive: undefined;
  BulkAllStops: undefined;
  BulkStopDetail: undefined;
  BulkVerify: undefined;
  BulkComplete: undefined;
  BulkHistoryDetail: {batchId: string};

  // onboarding
  ObWelcome: undefined;
  ObPersonal: undefined;
  ObVehicle: undefined;
  ObHub: undefined;
  ObKyc: undefined;
  ObTraining: undefined;
  ObBank: undefined;
  ObReview: undefined;
  ObDone: undefined;
  Pending: {applicationId?: string} | undefined;
  Rejected: undefined;

  // incoming order modal
  IncomingOrder: undefined;

  // profile area
  Docs: undefined;
  ReuploadDocs: undefined;
  FloatCash: undefined;
  Wallet: undefined;
  Notifications: undefined;
  Support: undefined;
  Settings: undefined;
  HubChange: undefined;
  Privacy: undefined;
  Terms: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
