import type {Brand} from '../types';

const selorg: Brand = {
  key: 'selorg',
  colors: {
    primary: '#237227',
    primaryDark: '#1B5A1F',
    primaryRgb: '35,114,39',
    primaryDisabled: '#C7D6C8',
    primaryText: '#237227',
    onPrimary: '#FFFFFF',
    heroStart: '#237227',
    heroEnd: '#1B5A1F',
    onPrimarySoft: '#CFE7D0',
    greenText: '#3f5b41',
  },
  config: {
    name: 'Selorg',
    appName: 'Selorg Rider',
    supportPhone: '+91 9444183378',
    supportEmail: 'selorginfo@gmail.com',
  },
  assets: {
    logo: require('../../assets/images/selorg-logo.png'),
  },
};

export default selorg;
