/**
 * Both brands: text on the call-to-action fill, white text on the brand
 * colour (headers, pills) and brand ink on white must stay readable
 * (WCAG AA, 4.5:1). Guards against e.g. white text on Sodakku yellow.
 */
const {selorgProfile} = require('../profiles/selorg');
const {sodakkuProfile} = require('../profiles/sodakku');

const luminance = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each([
  ['selorg', selorgProfile],
  ['sodakku', sodakkuProfile],
])('%s colours', (_, p) => {
  it('text on the call-to-action fill is readable', () => {
    expect(contrast(p.colors.onPrimaryFill, p.colors.primaryFill)).toBeGreaterThanOrEqual(4.5);
  });
  it('white text on the brand colour and dark brand colour is readable', () => {
    expect(contrast('#FFFFFF', p.colors.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', p.colors.primaryDark)).toBeGreaterThanOrEqual(4.5);
  });
  it('the loading spinner shows on the splash background', () => {
    expect(contrast(p.colors.splashSpinner, p.colors.splashBackground)).toBeGreaterThanOrEqual(3);
  });
});
