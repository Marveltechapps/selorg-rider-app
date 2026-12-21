import type {BrandProfile} from '../types';

/**
 * Selorg. Every value here is exactly what the Rider app used before
 * white-labelling; src/brand/__tests__/selorg-baseline.test.js pins them.
 */
export const selorgProfile: BrandProfile = {
  id: 'selorg',
  rnComponentName: 'SelorgRiderApp',
  displayName: 'Selorg',
  appName: 'Selorg Rider',
  logTag: 'SelorgRider',
  deepLinkScheme: 'riderapp',
  support: {
    phone: '+91 9444183378',
    email: 'selorginfo@gmail.com',
  },
  store: {
    playStoreUrl: 'market://details?id=com.selorgriderapp',
  },
  web: {
    appUrl: 'https://www.selorg.com',
  },
  api: {
    prodFallbackBaseUrl: 'https://api.selorg.com/api/v1',
    hostedDevBaseUrl: 'https://dev-api.selorg.com/api/v1',
  },
  colors: {
    primary: '#237227',
    primaryDark: '#1B5A1F',
    primaryRgb: '35,114,39',
    primaryTint: 'rgba(35,114,39,0.10)',
    primaryTint06: 'rgba(35,114,39,0.06)',
    primaryTint08: 'rgba(35,114,39,0.08)',
    primaryTint12: 'rgba(35,114,39,0.12)',
    primaryBorder: 'rgba(35,114,39,0.18)',
    primaryDisabled: '#C7D6C8',
    onPrimarySoft: '#CFE7D0',
    greenText: '#3f5b41',
    primaryFill: '#237227',
    onPrimaryFill: '#FFFFFF',
    splashBackground: '#F7F8FA',
    splashSpinner: '#237227',
  },
  assets: {
    logo: require('../../assets/images/selorg-logo.png'),
  },
  pendingApprovals: [],
};

export default selorgProfile;
