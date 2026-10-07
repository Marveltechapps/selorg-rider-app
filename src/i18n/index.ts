import {useCallback} from 'react';

/** UI copy for shared surfaces. The app ships English-only. */
const en = {
  'tab.Home': 'Home',
  'tab.Orders': 'Orders',
  'tab.Earnings': 'Earnings',
  'tab.History': 'History',
  'tab.Profile': 'Profile',

  'home.online': 'Online',
  'home.offline': 'Offline',
  'home.onBreak': 'On break',

  'profile.title': 'Profile',
  'profile.account': 'Account',
  'profile.supportSettings': 'Support & Settings',
  'profile.docs': 'Documents & KYC',
  'profile.docsSub': 'View document status',
  'profile.float': 'Floating Cash & Deposits',
  'profile.floatSub': 'Cash in hand ₹{amount}',
  'profile.wallet': 'Wallet',
  'profile.walletSub': 'Balance and payouts',
  'profile.shifts': 'My Shifts',
  'profile.shiftsSub': 'Book slots and start a shift',
  'profile.notifications': 'Notifications',
  'profile.notificationsSub': 'Order and account alerts',
  'profile.support': 'Help & Support',
  'profile.supportSub': 'Chat with our team',
  'profile.settings': 'Settings',
  'profile.settingsSub': 'Notifications, language, privacy',
  'profile.totalTrips': 'Total trips',
  'profile.onTime': 'On-time',
  'profile.acceptance': 'Acceptance',
  'profile.floatCash': 'Float cash',
  'profile.vehicleMode': 'Vehicle & Mode',
  'profile.switchMode': 'Switch mode',
  'profile.bulk': 'Bulk Delivery',
  'profile.standard': 'Standard Delivery',
  'profile.logout': '⏻ Log out',

  'settings.title': 'Settings',
  'settings.push': 'Push notifications',
  'settings.location': 'Location sharing',
  'settings.sound': 'Order sound alerts',
  'settings.lang': 'Language',
  'settings.privacy': 'Privacy Policy',
  'settings.terms': 'Terms of Service',
  'settings.version': 'App version',

  'lang.title': 'Language',
  'lang.subtitle': 'The app is available in English',

  'support.title': 'Help & Support',
  'support.call': 'Call',
  'support.email': 'Email',
  'support.chat': 'Live Chat',
  'support.tickets': 'Support tickets',
  'support.quickHelp': 'Quick help',
};

export type TranslationKey = keyof typeof en;

export function translate(
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = en[key];
  if (!vars) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] != null ? String(vars[name]) : `{${name}}`,
  );
}

export function useT() {
  return useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(key, vars),
    [],
  );
}
