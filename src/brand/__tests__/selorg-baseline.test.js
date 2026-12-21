/**
 * Selorg must behave exactly as before white-labelling. These values are the
 * literals the Rider app used before; if one changes, Selorg changed.
 */
const fs = require('fs');
const path = require('path');
const {selorgProfile} = require('../profiles/selorg');

const root = path.join(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

describe('Selorg Rider profile (unchanged values)', () => {
  it('keeps names, links and contacts', () => {
    expect(selorgProfile).toMatchObject({
      id: 'selorg',
      rnComponentName: 'SelorgRiderApp',
      displayName: 'Selorg',
      appName: 'Selorg Rider',
      logTag: 'SelorgRider',
      deepLinkScheme: 'riderapp',
      support: {phone: '+91 9444183378', email: 'selorginfo@gmail.com'},
      store: {playStoreUrl: 'market://details?id=com.selorgriderapp'},
      web: {appUrl: 'https://www.selorg.com'},
      api: {
        prodFallbackBaseUrl: 'https://api.selorg.com/api/v1',
        hostedDevBaseUrl: 'https://dev-api.selorg.com/api/v1',
      },
      pendingApprovals: [],
    });
  });

  it('keeps the green theme; fills equal the old primary with white text', () => {
    expect(selorgProfile.colors).toEqual({
      primary: '#237227',
      primaryDark: '#1B5A1F',
      primaryRgb: '35,114,39',
      primaryTint: 'rgba(35,114,39,0.10)',
      primaryTint06: 'rgba(35,114,39,0.06)',
      primaryTint08: 'rgba(35,114,39,0.08)',
      primaryTint12: 'rgba(35,114,39,0.12)',
      primaryBorder: 'rgba(35,114,39,0.18)',
      primaryDisabled: '#C7D6C8',
      onPrimarySoft: '#CFE7D0',
      greenText: '#3f5b41',
      primaryFill: '#237227',
      onPrimaryFill: '#FFFFFF',
      // in-app loading screen: old colors.screen background, old primary spinner
      splashBackground: '#F7F8FA',
      splashSpinner: '#237227',
    });
  });

  it('rgba literals rebuilt from primaryRgb are the old strings', () => {
    expect(`rgba(${selorgProfile.colors.primaryRgb},.3)`).toBe('rgba(35,114,39,.3)');
  });

  // Only meaningful in the Selorg run (`npm test`); `npm run test:sodakku` bundles Sodakku.
  const selorgRun = require('../../../brand.config').resolveBuildBrand() === 'selorg';
  (selorgRun ? it : it.skip)('active theme (npm test) is Selorg', () => {
    const {colors} = require('../../theme/colors');
    expect(colors.primary).toBe('#237227');
    expect(colors.screen).toBe('#F7F8FA');
    expect(colors.splashBackground).toBe(colors.screen);
  });
});

describe('Selorg Rider native config (unchanged)', () => {
  const gradle = read('android/app/build.gradle');

  it('keeps applicationId com.selorg.rider, version and riderapp:// in defaultConfig', () => {
    expect(gradle).toMatch(/defaultConfig \{\s*applicationId "com\.selorg\.rider"/);
    expect(gradle).toContain('versionCode 15');
    expect(gradle).toContain('versionName "1.4"');
    expect(gradle).toContain('manifestPlaceholders = [googleMapsApiKey: googleMapsApiKey, deepLinkScheme: "riderapp"]');
  });

  it('signs Selorg releases with keystore.properties exactly as before', () => {
    const selorgFlavor = gradle.match(/selorg \{[\s\S]*?\n {8}\}/)[0];
    expect(selorgFlavor).toContain('RN_MAIN_COMPONENT", \'"SelorgRiderApp"\'');
    expect(selorgFlavor).toContain('signingConfig signingConfigs.release');
    expect(selorgFlavor).not.toContain('sodakku');
  });

  it('keeps the Selorg Firebase file and iOS settings', () => {
    const gs = JSON.parse(read('android/app/google-services.json'));
    expect(gs.project_info.project_id).toBe('selorg-15948');
    const pbx = read('ios/SelorgRiderApp.xcodeproj/project.pbxproj');
    expect(pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.selorg\.rider;/g)).toHaveLength(2);
    expect(pbx.match(/DEVELOPMENT_TEAM = 387A8ZCB5C;/g)).toHaveLength(2);
    expect(read('ios/SelorgRiderApp/Info.plist')).toContain('<string>riderapp</string>');
    expect(read('ios/SelorgRiderApp/AppDelegate.mm')).toContain('@"SelorgRiderApp"');
  });

  it('uses the Selorg release task in the release npm script', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.scripts['android:bundle:release']).toContain(':app:bundleSelorgRelease');
  });
});
