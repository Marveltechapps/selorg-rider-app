import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@selorg_rider:';
const TOKEN_SERVICE = 'selorg.rider.session';

type KeychainModule = {
  ACCESSIBLE?: {AFTER_FIRST_UNLOCK?: string};
  getGenericPassword: (options: {service: string}) => Promise<false | {password: string}>;
  setGenericPassword: (
    username: string,
    password: string,
    options: {service: string; accessible?: string},
  ) => Promise<unknown>;
  resetGenericPassword: (options: {service: string}) => Promise<unknown>;
};

function keychainOptions(): {service: string; accessible?: string} {
  const accessible = loadKeychain()?.ACCESSIBLE?.AFTER_FIRST_UNLOCK;
  return accessible ? {service: TOKEN_SERVICE, accessible} : {service: TOKEN_SERVICE};
}

let installChecked = false;

/** Reinstall wipes AsyncStorage but iOS can keep Keychain. An upgrade still has app keys. */
async function respectInstallBoundary(): Promise<void> {
  if (installChecked) {
    return;
  }
  installChecked = true;
  const marker = PREFIX + 'installMarker';
  const existing = await AsyncStorage.getItem(marker);
  if (existing) {
    return;
  }
  const keys = await AsyncStorage.getAllKeys();
  const hasAppData = keys.some(key => key.startsWith(PREFIX));
  await AsyncStorage.setItem(marker, '1');
  if (!hasAppData) {
    await clearSecureToken();
  }
}

function loadKeychain(): KeychainModule | null {
  try {
    return require('react-native-keychain') as KeychainModule;
  } catch {
    return null;
  }
}

async function readSecureToken(): Promise<string | null> {
  const keychain = loadKeychain();
  if (!keychain) {
    return null;
  }
  try {
    const creds = await keychain.getGenericPassword({service: TOKEN_SERVICE});
    return creds && creds.password ? creds.password : null;
  } catch {
    return null;
  }
}

async function writeSecureToken(value: string): Promise<boolean> {
  const keychain = loadKeychain();
  if (!keychain) {
    return false;
  }
  try {
    await keychain.setGenericPassword('session', value, keychainOptions());
    return true;
  } catch {
    return false;
  }
}

async function clearSecureToken(): Promise<void> {
  const keychain = loadKeychain();
  if (!keychain) {
    return;
  }
  try {
    await keychain.resetGenericPassword({service: TOKEN_SERVICE});
  } catch {
    // A missing native module must not block logout.
  }
}

export const storageService = {
  async get(key: string): Promise<string | null> {
    try {
      if (key === STORAGE_KEYS.token) {
        await respectInstallBoundary();
        const secure = await readSecureToken();
        if (secure) {
          return secure;
        }
        const legacy = await AsyncStorage.getItem(PREFIX + key);
        if (legacy) {
          await writeSecureToken(legacy);
        }
        return legacy;
      }
      return await AsyncStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      if (key === STORAGE_KEYS.token) {
        await writeSecureToken(value);
      }
      await AsyncStorage.setItem(PREFIX + key, value);
    } catch {
      // ignore persistence failures
    }
  },
  async remove(key: string): Promise<void> {
    try {
      if (key === STORAGE_KEYS.token) {
        await clearSecureToken();
      }
      await AsyncStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  },
  async clear(): Promise<void> {
    try {
      await clearSecureToken();
      const keys = await AsyncStorage.getAllKeys();
      const ours = keys.filter(k => k.startsWith(PREFIX));
      await Promise.all(ours.map(k => AsyncStorage.removeItem(k)));
    } catch {
      // ignore
    }
  },
};

export const STORAGE_KEYS = {
  token: 'token',
  user: 'user',
  deviceId: 'deviceId',
  pendingNotificationOrderId: 'pendingNotificationOrderId',
  // Written by the notifee background handler when the rider taps "Reject" on
  // the full-screen alert while the app is backgrounded or killed.
  rejectedNotificationOrderId: 'rejectedNotificationOrderId',
  onboardingDraft: 'onboardingDraft',
} as const;
