declare module '@env' {
  export const APP_MODE: string | undefined;
  export const API_BASE_URL: string | undefined;
  export const DEV_API_BASE_URL: string | undefined;
  export const PROD_API_BASE_URL: string | undefined;
  export const GOOGLE_MAPS_API_KEY: string | undefined;
  /** Optional local webapp origin for legal pages in Metro/debug builds. */
  export const WEB_APP_URL: string | undefined;
}
