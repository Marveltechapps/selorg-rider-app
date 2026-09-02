/**
 * Environment configuration. When wiring a real backend, populate `apiBaseUrl`
 * (or read it from a `.env` via `react-native-config`) and the services in
 * `src/services/api` will start hitting the network instead of mock data.
 */
export const environment = {
  apiBaseUrl: '' as string, // e.g. 'https://api.selorg.in'
  useMockData: true,
  otpLength: 4,
  codDepositLimit: 2000,
  supportPhone: '+91 1800 266 0800',
  supportEmail: 'support@selorg.in',
  appVersion: 'v1.0.0',
};
