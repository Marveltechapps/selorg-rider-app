import {brandColors} from '../brands';

const tint = (alpha: string) => `rgba(${brandColors.primaryRgb},${alpha})`;

/**
 * Colour tokens extracted verbatim from `Selorg Rider.dc.html`.
 * Keep these in sync with the design; never hardcode hex in components.
 * Brand tokens come from src/brands; the selorg values are the design's.
 */
export const colors = {
  // brand
  primary: brandColors.primary,
  primaryDark: brandColors.primaryDark,
  primaryTint: tint('0.10'),
  primaryTint06: tint('0.06'),
  primaryTint08: tint('0.08'),
  primaryTint12: tint('0.12'),
  primaryTint16: tint('.16'),
  primaryTint22: tint('0.22'),
  primaryTint25: tint('.25'),
  primaryTint30: tint('.3'),
  primaryBorder: tint('0.18'),
  primaryDisabled: brandColors.primaryDisabled,
  primaryText: brandColors.primaryText,
  onPrimary: brandColors.onPrimary,
  heroStart: brandColors.heroStart,
  heroEnd: brandColors.heroEnd,
  onPrimarySoft: brandColors.onPrimarySoft,
  greenText: brandColors.greenText,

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
