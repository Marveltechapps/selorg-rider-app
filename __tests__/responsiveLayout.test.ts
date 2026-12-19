import {
  otpCellMetrics,
  resolveLayout,
  tabBarSideInset,
} from '../src/utils/responsiveLayout';

const WINDOWS = [
  { label: '4.0in', width: 320, height: 568 },
  { label: '6.1in', width: 390, height: 844 },
  { label: '6.7in', width: 430, height: 932 },
  { label: '7in portrait', width: 600, height: 960 },
  { label: '10.5in', width: 834, height: 1194 },
  { label: '12.9in', width: 1024, height: 1366 },
  { label: '13in landscape', width: 1366, height: 1024 },
  { label: 'phone landscape', width: 844, height: 390 },
];

describe('rider responsive layout', () => {
  it.each(WINDOWS)('$label column never exceeds the window', ({ width, height }) => {
    const layout = resolveLayout(width, height);
    if (layout.contentMaxWidth) {
      expect(layout.contentMaxWidth).toBeLessThanOrEqual(width);
    }
    expect(layout.width).toBe(width);
    expect(layout.horizontalPadding * 2).toBeLessThan(width);
  });

  it('does not treat a portrait phone as a tablet', () => {
    const phone = resolveLayout(390, 844);
    expect(phone.isTablet).toBe(false);
    expect(phone.columns).toBe(1);
    expect(phone.contentMaxWidth).toBe(390);
  });

  it('fills 7-inch through 13-inch windows with the same single column as a phone', () => {
    const seven = resolveLayout(600, 960);
    const eleven = resolveLayout(834, 1194);
    const thirteen = resolveLayout(1366, 1024);
    expect(seven.isTablet).toBe(true);
    expect(seven.contentMaxWidth).toBe(600);
    expect(seven.columns).toBe(1);
    expect(seven.horizontalPadding).toBeLessThanOrEqual(24);
    expect(eleven.contentMaxWidth).toBe(834);
    expect(eleven.columns).toBe(1);
    expect(thirteen.isTablet).toBe(true);
    expect(thirteen.contentMaxWidth).toBe(1366);
    expect(thirteen.columns).toBe(1);
    const phoneLandscape = resolveLayout(844, 390);
    expect(phoneLandscape.isTablet).toBe(false);
    expect(phoneLandscape.contentMaxWidth).toBe(844);
  });

  it('keeps the tab bar full width on phones and tablets', () => {
    expect(tabBarSideInset(390)).toBe(0);
    expect(tabBarSideInset(600)).toBe(0);
    expect(tabBarSideInset(1366)).toBe(0);
  });

  it('keeps a 6-digit OTP row inside a 320dp window', () => {
    const cell = otpCellMetrics(320, 6);
    const row = cell.width * 6 + 12 * 5;
    expect(row).toBeLessThanOrEqual(320 - 64);
    expect(cell.fontSize).toBeLessThanOrEqual(26);
    expect(cell.height).toBeGreaterThanOrEqual(48);
  });
});
