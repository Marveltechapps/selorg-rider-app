import type {BrandProfile} from '../types';

/** Marks a value that still needs an approved Sodakku replacement. */
export const SODAKKU_PLACEHOLDER = 'SODAKKU_PLACEHOLDER';
/** Reserved .invalid domain: a placeholder URL can never reach a real server. */
export const SODAKKU_PLACEHOLDER_DOMAIN = 'sodakku-placeholder.invalid';

const PD = SODAKKU_PLACEHOLDER_DOMAIN;

/**
 * Sodakku Rider.
 *
 * Approved: the rider logo (assets/brand/sodakku/rider-logo.png)
 * and the yellow theme. Primary fill is yellow #F5C405. Secondary / ink is
 * red #A12702.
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
    playStoreUrl: 'market://details?id=com.sodakku.riderapp',
  },
  web: {
    appUrl: 'https://www.sodakku.com',
  },
  api: {
    prodFallbackBaseUrl: 'https://api.sodakku.com/api/v1',
    hostedDevBaseUrl: 'http://127.0.0.1:3334/api/v1',
  },
  // Yellow call-to-action fills with red text; red replaces Selorg green as
  // ink and header colour. White text is never drawn on yellow.
  colors: {
    primary: '#A12702',
    primaryDark: '#7A1D01',
    primaryRgb: '161,39,2',
    primaryTint: 'rgba(245,196,5,0.16)',
    primaryTint06: 'rgba(245,196,5,0.10)',
    primaryTint08: 'rgba(245,196,5,0.13)',
    primaryTint12: 'rgba(245,196,5,0.20)',
    primaryBorder: 'rgba(161,39,2,0.22)',
    primaryDisabled: '#F3E3A6',
    onPrimarySoft: '#F6D4CC',
    greenText: '#6B2A1C',
    primaryFill: '#F5C405',
    onPrimaryFill: '#A12702',
    splashBackground: '#F5C405',
    splashSpinner: '#A12702',
  },
  assets: {
    logo: require('../../../assets/brand/sodakku/rider-logo.png'),
  },
  pendingApprovals: [
    'support.phone / support.email (rider helpline)',
    'api.sodakku.com DNS record and sodakku.com ownership confirmation',
    'store.playStoreUrl (confirm the published package)',
  ],
};

export default sodakkuProfile;
