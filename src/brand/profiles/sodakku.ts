import type {BrandProfile} from '../types';

/** Marks a value that still needs an approved Sodakku replacement. */
export const SODAKKU_PLACEHOLDER = 'SODAKKU_PLACEHOLDER';
/** Reserved .invalid domain: a placeholder URL can never reach a real server. */
export const SODAKKU_PLACEHOLDER_DOMAIN = 'sodakku-placeholder.invalid';

const PD = SODAKKU_PLACEHOLDER_DOMAIN;

/**
 * Sodakku Rider.
 *
 * Approved (2026-12-21): the rider logo (assets/brand/sodakku/rider-logo.png)
 * and the yellow theme. Colours are sampled from that logo: yellow #F5C405,
 * blue #205998, navy #13345E.
 *
 * TODO(sodakku-asset): support contacts, domains and the Play Store listing
 * are placeholders (see pendingApprovals).
 */
export const sodakkuProfile: BrandProfile = {
  id: 'sodakku',
  rnComponentName: 'SodakkuRider',
  displayName: 'Sodakku',
  appName: 'Sodakku Rider',
  logTag: 'SodakkuRider',
  // Own scheme: a Selorg Rider install never receives Sodakku links (and back).
  deepLinkScheme: 'sodakkurider',
  support: {
    // Empty: the app has no helpline to dial until one is approved.
    phone: '',
    email: `support@${PD}`,
  },
  store: {
    playStoreUrl: 'market://details?id=com.sodakku.rider',
  },
  web: {
    appUrl: `https://www.${PD}`,
  },
  api: {
    prodFallbackBaseUrl: `https://api.${PD}/api/v1`,
    hostedDevBaseUrl: `https://dev-api.${PD}/api/v1`,
  },
  // Yellow call-to-action fills with navy text; blue replaces Selorg green as
  // ink and header colour. White text is never drawn on yellow.
  colors: {
    primary: '#205998',
    primaryDark: '#13345E',
    primaryRgb: '32,89,152',
    primaryTint: 'rgba(245,196,5,0.16)',
    primaryTint06: 'rgba(245,196,5,0.10)',
    primaryTint08: 'rgba(245,196,5,0.13)',
    primaryTint12: 'rgba(245,196,5,0.20)',
    primaryBorder: 'rgba(32,89,152,0.22)',
    primaryDisabled: '#F3E3A6',
    onPrimarySoft: '#D6E3F3',
    greenText: '#2B4466',
    primaryFill: '#F5C405',
    onPrimaryFill: '#13345E',
    splashBackground: '#F5C405',
    splashSpinner: '#13345E',
  },
  assets: {
    logo: require('../../../assets/brand/sodakku/rider-logo.png'),
  },
  pendingApprovals: [
    'support.phone / support.email (rider helpline)',
    'web.appUrl (legal pages domain)',
    'api.prodFallbackBaseUrl / api.hostedDevBaseUrl',
    'store.playStoreUrl (confirm the published package)',
  ],
};

export default sodakkuProfile;
