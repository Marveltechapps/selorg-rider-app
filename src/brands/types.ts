import type {ImageSourcePropType} from 'react-native';

export type BrandKey = 'selorg' | 'sodakku';

export interface BrandColors {
  /** Solid brand fill: buttons, toggles, checkboxes, progress, chat bubbles. */
  primary: string;
  primaryDark: string;
  /** `r,g,b` of `primary`, used for the translucent tints. */
  primaryRgb: string;
  primaryDisabled: string;
  /** Brand-coloured text and icons on light surfaces. */
  primaryText: string;
  /** Text and icons drawn on a `primary` fill. */
  onPrimary: string;
  /** Large hero surfaces (gradient headers and cards) that carry white text. */
  heroStart: string;
  heroEnd: string;
  /** Secondary text on a hero surface. */
  onPrimarySoft: string;
  /** Success banner text. */
  greenText: string;
}

export interface BrandConfig {
  name: string;
  /** Rider app name shown in copy. */
  appName: string;
  supportPhone: string;
  supportEmail: string;
}

export interface BrandAssets {
  logo: ImageSourcePropType;
  /** Full-screen splash artwork; absent means the logo tile + spinner splash. */
  splash?: ImageSourcePropType;
  splashBackground?: string;
}

export interface Brand {
  key: BrandKey;
  colors: BrandColors;
  config: BrandConfig;
  assets: BrandAssets;
}
