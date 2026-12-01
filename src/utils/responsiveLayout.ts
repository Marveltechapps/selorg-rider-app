/**
 * Layout decisions from window width/height in dp.
 * Pages fill the window on phones and tablets and keep the phone's stacked
 * structure. A centered column and a multi-column reflow both left empty
 * bands on iPad.
 */

export const BREAKPOINTS = {
  compact: 360,
  tablet: 600,
  largeTablet: 800,
  xlTablet: 1024,
  wide: 1280,
} as const;

export type LayoutSnapshot = {
  width: number;
  height: number;
  shortest: number;
  isLandscape: boolean;
  isTablet: boolean;
  isCompact: boolean;
  isNarrow: boolean;
  /** Equals the window width. Pages are not inset into a smaller column. */
  contentMaxWidth: number;
  horizontalPadding: number;
  /** Always 1. Screens must not grow a second column on tablets. */
  columns: number;
};

export function resolveLayout(width: number, height: number): LayoutSnapshot {
  const w = Number.isFinite(width) ? Math.max(0, width) : 0;
  const h = Number.isFinite(height) ? Math.max(0, height) : 0;
  const shortest = Math.min(w, h);
  const isLandscape = w > h && h > 0;
  // Shorter side, so a landscape phone (844×390) is not treated as a tablet.
  const isTablet = shortest >= BREAKPOINTS.tablet;
  const isCompact = w > 0 && w < BREAKPOINTS.compact;
  const isNarrow = w > 0 && w < 380;
  // Screens switch to a side-by-side pane when this is above 1. Keep the
  // phone stack on every window and let the cards use the measured width.
  const columns = 1;
  const horizontalPadding = isTablet ? (w >= BREAKPOINTS.xlTablet ? 24 : 20) : isCompact ? 16 : 16;

  return {
    width: w,
    height: h,
    shortest,
    isLandscape,
    isTablet,
    isCompact,
    isNarrow,
    contentMaxWidth: w,
    horizontalPadding,
    columns,
  };
}

/** Tab bar matches the page: both use the full window. */
export function tabBarSideInset(_windowWidth?: number, _max = 720): number {
  return 0;
}

export function otpCellMetrics(
  windowWidth: number,
  length: number,
  gap = 12,
  horizontalInset = 64,
): { width: number; height: number; fontSize: number } {
  const len = Math.max(1, length);
  const available = Math.max(0, windowWidth - horizontalInset);
  const raw = Math.floor((available - gap * (len - 1)) / len);
  const cellWidth = raw > 0 ? Math.max(28, Math.min(72, raw)) : 28;
  const height = Math.max(48, Math.min(64, Math.round(cellWidth * 1.05)));
  const fontSize = Math.min(26, Math.max(16, Math.round(cellWidth * 0.42)));
  return { width: cellWidth, height, fontSize };
}
