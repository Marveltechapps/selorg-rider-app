/* eslint-disable no-undef */
require('react-native-gesture-handler/jestSetup');

jest.mock('./src/services/api/client', () => {
  const actual = jest.requireActual('./src/services/api/client');
  return {
    ...actual,
    ensureReachableApiHost: jest.fn(async () => true),
  };
});

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async key => (store.has(key) ? store.get(key) : null)),
      setItem: jest.fn(async (key, value) => {
        store.set(key, value);
      }),
      removeItem: jest.fn(async key => {
        store.delete(key);
      }),
      clear: jest.fn(async () => {
        store.clear();
      }),
      getAllKeys: jest.fn(async () => Array.from(store.keys())),
      multiRemove: jest.fn(async keys => {
        keys.forEach(k => store.delete(k));
      }),
    },
  };
});

// react-native-screens: only enableScreens is called at import time by
// @react-navigation/native-stack; stub it so the native module isn't required.
jest.mock('react-native-screens', () => ({
  enableScreens: jest.fn(),
  enableFreeze: jest.fn(),
  screensEnabled: jest.fn(() => false),
  Screen: 'Screen',
  ScreenContainer: 'ScreenContainer',
  ScreenStack: 'ScreenStack',
  NativeScreen: 'NativeScreen',
  NativeScreenContainer: 'NativeScreenContainer',
  ScreenStackHeaderConfig: 'ScreenStackHeaderConfig',
  ScreenStackHeaderSubview: 'ScreenStackHeaderSubview',
}));

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(async () => ({didCancel: true, assets: []})),
  launchImageLibrary: jest.fn(async () => ({didCancel: true, assets: []})),
}));

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    getCurrentPosition: jest.fn((_ok, err) => {
      if (typeof err === 'function') {
        err({message: 'GPS unavailable in tests'});
      }
    }),
    watchPosition: jest.fn(() => 1),
    clearWatch: jest.fn(),
  },
}));

jest.mock('@notifee/react-native', () => {
  const api = {
    createChannel: jest.fn(async () => 'channel'),
    displayNotification: jest.fn(async () => 'id'),
    cancelNotification: jest.fn(async () => {}),
    cancelAllNotifications: jest.fn(async () => {}),
    cancelDisplayedNotification: jest.fn(async () => {}),
    stopForegroundService: jest.fn(async () => {}),
    registerForegroundService: jest.fn(),
    requestPermission: jest.fn(async () => ({authorizationStatus: 1})),
    getNotificationSettings: jest.fn(async () => ({authorizationStatus: 1})),
    getInitialNotification: jest.fn(async () => null),
    onForegroundEvent: jest.fn(() => () => {}),
    onBackgroundEvent: jest.fn(),
    isBatteryOptimizationEnabled: jest.fn(async () => false),
    openBatteryOptimizationSettings: jest.fn(async () => {}),
    getPowerManagerInfo: jest.fn(async () => ({activity: null})),
    openPowerManagerSettings: jest.fn(async () => {}),
  };
  return {
    __esModule: true,
    default: api,
    AndroidImportance: {HIGH: 4, DEFAULT: 3, LOW: 2},
    AndroidVisibility: {PUBLIC: 1, PRIVATE: 0},
    AndroidCategory: {CALL: 'call', SERVICE: 'service'},
    AndroidForegroundServiceType: {FOREGROUND_SERVICE_TYPE_LOCATION: 8},
    AuthorizationStatus: {AUTHORIZED: 1, DENIED: 0},
    EventType: {PRESS: 1, ACTION_PRESS: 2, DISMISSED: 0},
  };
});

jest.mock('@react-native-firebase/app', () => ({
  __esModule: true,
  default: () => ({}),
  getApp: jest.fn(() => ({})),
}));

jest.mock('@react-native-firebase/messaging', () => {
  const instance = {
    requestPermission: jest.fn(async () => 1),
    getToken: jest.fn(async () => 'test-token'),
    onTokenRefresh: jest.fn(() => () => {}),
    onMessage: jest.fn(() => () => {}),
    setBackgroundMessageHandler: jest.fn(),
    getInitialNotification: jest.fn(async () => null),
    onNotificationOpenedApp: jest.fn(() => () => {}),
  };
  const messaging = () => instance;
  return {__esModule: true, default: messaging, getMessaging: () => instance};
});

jest.mock('react-native-maps', () => {
  const React = require('react');
  const {View} = require('react-native');
  const Mock = props => React.createElement(View, props, props.children);
  return {
    __esModule: true,
    default: Mock,
    Marker: Mock,
    Polyline: Mock,
    Circle: Mock,
    PROVIDER_GOOGLE: 'google',
  };
});

jest.mock('react-native-sound', () => {
  function Sound(_file, _base, cb) {
    if (typeof cb === 'function') {
      cb(null);
    }
  }
  Sound.prototype.play = jest.fn();
  Sound.prototype.stop = jest.fn();
  Sound.prototype.release = jest.fn();
  Sound.prototype.setNumberOfLoops = jest.fn();
  Sound.prototype.setVolume = jest.fn();
  Sound.setCategory = jest.fn();
  Sound.MAIN_BUNDLE = '';
  return Sound;
});

jest.mock('react-native-webview', () => {
  const React = require('react');
  const {View} = require('react-native');
  return {__esModule: true, WebView: props => React.createElement(View, props)};
});

jest.mock('react-native-network-logger', () => ({
  __esModule: true,
  default: () => null,
  startNetworkLogging: jest.fn(),
}));
