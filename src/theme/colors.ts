import {brand} from '../brand';
/**
 * Colour tokens extracted verbatim from `Selorg Rider.dc.html`.
 * Keep these in sync with the design; never hardcode hex in components.
 */
export const colors = {
  // brand green
  // Brand colours come from the build's brand profile (src/brand/profiles).
  // Selorg values are unchanged: #237227 / #1B5A1F and the same tints.
  primary: brand.colors.primary,
  primaryDark: brand.colors.primaryDark,
  /** "r,g,b" of primary, for rgba() borders and halos. */
  primaryRgb: brand.colors.primaryRgb,
  primaryTint: brand.colors.primaryTint,
  primaryTint06: brand.colors.primaryTint06,
  primaryTint08: brand.colors.primaryTint08,
  primaryTint12: brand.colors.primaryTint12,
  primaryBorder: brand.colors.primaryBorder,
  primaryDisabled: brand.colors.primaryDisabled,
  onPrimarySoft: brand.colors.onPrimarySoft,
  greenText: brand.colors.greenText,
  /** Main call-to-action fill (Selorg: = primary). */
  primaryFill: brand.colors.primaryFill,
  /** Text / icons on primaryFill (Selorg: white). */
  onPrimaryFill: brand.colors.onPrimaryFill,
  splashBackground: brand.colors.splashBackground,
  splashSpinner: brand.colors.splashSpinner,

  // bulk / purple
  bulk: '#4F39F6',
  bulkDark: '#3730D6',
  bulkTint: '#EFF1FF',
  bulkBorder: '#DCE0FF',
  bulkText: '#4F39F6',
  bulkOnDark: '#D6D9FF',
  incentiveA: '#4F39F6',
  incentiveB: '#9810FA',
  incentiveOnDark: '#E0E7FF',
  incentiveOnDark2: '#C6D2FF',

  // ink / text
  ink: '#101828',
  inkStrong: '#071123',
  textPrimary: '#101828',
  textSecondary: '#364153',
  textMuted: '#6B7280',
  textFaint: '#9CA3AF',
  textFaint2: '#B4BAC2',
  slate: '#4A5565',

  // surfaces
  screen: '#F7F8FA',
  card: '#FFFFFF',
  fieldBg: '#F9FAFB',
  fieldBg2: '#F3F4F6',
  chipBg: '#EEF1EE',
  neutralTile: '#E5E7EB',

  // hairlines / borders
  border: '#EDEFF2',
  borderStrong: '#E6E9EF',
  divider: '#F2F4F6',
  hairline: '#EEF0F2',
  inputBorder: '#E6E9EF',

  // status
  danger: '#E7000B',
  dangerBright: '#FB2C36',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FFE2E2',
  dangerTextDeep: '#7A1E1E',
  dangerDisabled: '#E7A3A8',
  dangerDisabled2: '#F3C6C8',
  warn: '#B45309',
  warnBg: '#FFF7ED',
  warnBorder: '#FFEAD5',
  warnText: '#9a5b16',
  /** Amber ink for the Home "on break" control, matching its tinted chip. */
  breakActiveInk: '#92400E',
  info: '#2196F3',
  infoBg: '#EFF6FF',
  purpleChipBg: '#FAF5FF',
  purpleIcon: '#9810FA',
  amber: '#FF9800',

  white: '#FFFFFF',
  black: '#0b0d10',
  scrim: 'rgba(7,17,35,0.5)',
  sheetShadow: 'rgba(0,0,0,0.22)',
} as const;

export type ColorToken = keyof typeof colors;
