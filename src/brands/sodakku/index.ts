import type {Brand} from '../types';

// #F3E008 is the brand fill. Text and icons use the navy from the logo outline,
// because yellow is unreadable on white and white is unreadable on yellow.
const PRIMARY = '#F3E008';
const NAVY = '#14355E';
const NAVY_DEEP = '#0E2645';

const sodakku: Brand = {
  key: 'sodakku',
  colors: {
    primary: PRIMARY,
    primaryDark: '#C9B906',
    primaryRgb: '243,224,8',
    primaryDisabled: '#F3EDA6',
    primaryText: NAVY,
    onPrimary: '#16231B',
    heroStart: NAVY,
    heroEnd: NAVY_DEEP,
    onPrimarySoft: '#C9D6EA',
    greenText: NAVY,
  },
  config: {
    name: 'Sodakku',
    appName: 'Sodakku Rider',
    supportPhone: '+91 9498050649',
    supportEmail: 'admin@sodakku.com',
  },
  assets: {
    logo: require('../../assets/images/sodakku-rider-logo.png'),
    splash: require('../../assets/images/sodakku-rider-logo.png'),
    // Sampled from the logo artwork so the full-screen splash has no visible edge.
    splashBackground: '#F5C404',
  },
};

export default sodakku;
