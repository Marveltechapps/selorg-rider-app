import type {ImageSourcePropType} from 'react-native';

export type BrandId = 'selorg' | 'sodakku';

/** Everything in the Rider app that differs between brands. */
export interface BrandProfile {
  id: BrandId;
  /** AppRegistry name; must match MainActivity / AppDelegate for this build. */
  rnComponentName: string;
  /** Company name used in sentences ("Deposit cash to Selorg"). */
  displayName: string;
  /** App name shown to riders ("Selorg Rider"). */
  appName: string;
  /** Prefix of dev-only console logs. */
  logTag: string;
  /** Custom URL scheme for notification deep links (no "://"). */
  deepLinkScheme: string;
  support: {
    /** Rider helpline. Empty: no number to dial yet. */
    phone: string;
    email: string;
  };
  store: {
    /** Force-update target. */
    playStoreUrl: string;
  };
  web: {
    /** Published webapp origin for legal pages (release builds). */
    appUrl: string;
  };
  api: {
    /** Used only when the env file has no production URL. */
    prodFallbackBaseUrl: string;
    /** Used only in debug when no local backend candidate exists. */
    hostedDevBaseUrl: string;
  };
  colors: {
    /** Brand ink: text, icons, borders, headers (white text on it is fine). */
    primary: string;
    primaryDark: string;
    /** "r,g,b" of primary, for rgba() borders and halos. */
    primaryRgb: string;
    primaryTint: string;
    primaryTint06: string;
    primaryTint08: string;
    primaryTint12: string;
    primaryBorder: string;
    /** Disabled primary button background. */
    primaryDisabled: string;
    /** Light text on primary / gradient headers. */
    onPrimarySoft: string;
    greenText: string;
    /** Main call-to-action fill (primary buttons, active tab, chips). */
    primaryFill: string;
    /** Text and icons on primaryFill. */
    onPrimaryFill: string;
    /** In-app loading screen background and spinner. */
    splashBackground: string;
    splashSpinner: string;
  };
  assets: {
    logo: ImageSourcePropType;
  };
  /** Values that are placeholders until approved. Empty for a finished brand. */
  pendingApprovals: string[];
}
