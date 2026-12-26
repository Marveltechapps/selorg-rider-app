/**
 * Sodakku Rider is a separate app: own ids, own scheme, own Firebase, own
 * signing and Maps key, and no Selorg value or host anywhere in its profile.
 */
const fs = require('fs');
const path = require('path');
const {sodakkuProfile} = require('../profiles/sodakku');
const {selorgProfile} = require('../profiles/selorg');

const root = path.join(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(root, rel));

describe('Sodakku Rider profile', () => {
  it('contains no Selorg name, host or contact', () => {
    const {assets, ...rest} = sodakkuProfile;
    expect(JSON.stringify(rest)).not.toMatch(/selorg/i);
    expect(JSON.stringify(rest)).not.toContain('9444183378');
  });

  it('uses its own component name and deep-link scheme', () => {
    expect(sodakkuProfile.rnComponentName).toBe('SodakkuRider');
    expect(sodakkuProfile.deepLinkScheme).toBe('sodakkurider');
    expect(sodakkuProfile.deepLinkScheme).not.toBe(selorgProfile.deepLinkScheme);
    expect(sodakkuProfile.store.playStoreUrl).toBe('market://details?id=com.sodakku.riderapp');
  });

  it('uses the documented Sodakku hosts', () => {
    expect(sodakkuProfile.api.prodFallbackBaseUrl).toBe('https://api.sodakku.com/api/v1');
    expect(sodakkuProfile.api.hostedDevBaseUrl).toBe('http://127.0.0.1:3334/api/v1');
    expect(sodakkuProfile.web.appUrl).toBe('https://www.sodakku.com');
    expect(sodakkuProfile.support.phone).toBe('');
    expect(sodakkuProfile.pendingApprovals.length).toBeGreaterThan(0);
  });

  it('uses the approved logo and yellow theme from it', () => {
    expect(read('src/brand/profiles/sodakku.ts')).toContain('assets/brand/sodakku/rider-logo.png');
    expect(exists('assets/brand/sodakku/rider-logo.png')).toBe(true);
    expect(sodakkuProfile.colors.primaryFill).toBe('#F5C405');
    expect(sodakkuProfile.colors.onPrimaryFill).toBe('#A12702');
    expect(sodakkuProfile.colors.primary).toBe('#A12702');
    expect(sodakkuProfile.colors.splashBackground).toBe('#F5C405');
  });
});

describe('Sodakku API isolation', () => {
  const {assertBrandApiIsolation} = require('../../config/environment');

  it('refuses Selorg hosts for a non-Selorg build', () => {
    expect(() => assertBrandApiIsolation(['https://api.selorg.com/api/v1'], 'sodakku')).toThrow(/Selorg hosts/);
    expect(() => assertBrandApiIsolation(['https://dev-api.selorg.com/api/v1'], 'sodakku')).toThrow();
    expect(assertBrandApiIsolation(['https://api.example.org/api/v1'], 'sodakku')).toEqual(['https://api.example.org/api/v1']);
  });

  it('leaves Selorg untouched', () => {
    expect(assertBrandApiIsolation(['https://api.selorg.com/api/v1'], 'selorg')).toEqual(['https://api.selorg.com/api/v1']);
  });
});

describe('Sodakku Rider Android', () => {
  const gradle = read('android/app/build.gradle');
  const flavor = gradle.match(/sodakku \{[\s\S]*?\n {8}\}/)[0];

  it('has its own application id, component, scheme, Maps key and signing', () => {
    expect(flavor).toContain('applicationId "com.sodakku.riderapp"');
    expect(flavor).toContain('RN_MAIN_COMPONENT", \'"SodakkuRider"\'');
    expect(flavor).toContain('deepLinkScheme: "sodakkurider"');
    expect(flavor).toContain('googleMapsApiKey: sodakkuMapsKey');
    expect(flavor).toContain('signingConfigs.sodakkuRelease');
    expect(flavor).not.toContain('signingConfigs.release\n');
  });

  it('reads its Maps key and keystore only from Sodakku sources', () => {
    expect(gradle).toContain('rootProject.file("keystore-sodakku.properties")');
    expect(gradle).toContain('rootProject.file("../.env.sodakku")');
    expect(gradle).toContain('System.getenv("SODAKKU_GOOGLE_MAPS_API_KEY")');
  });

  it('pins each flavor JS bundle to its brand', () => {
    expect(gradle).toContain("task.nodeExecutableAndArgs.set(['node', 'scripts/brand-exec.js', bundleBrand])");
    expect(gradle).toContain('debuggableVariants = ["selorgDebug", "sodakkuDebug"]');
  });

  it('has its own Firebase file for com.sodakku.riderapp (placeholder blocks release)', () => {
    const gs = JSON.parse(read('android/app/src/sodakku/google-services.json'));
    expect(gs.project_info.project_id).not.toBe('selorg-15948');
    expect(gs.project_info.project_id).toBe('sodakku-customer-app');
    expect(gs.client.map(c => c.client_info.android_client_info.package_name)).toContain('com.sodakku.riderapp');
    expect(gradle).toContain("f.text.contains('SODAKKU_PLACEHOLDER')");
  });

  it('has its own name, icons and yellow splash', () => {
    expect(read('android/app/src/sodakku/res/values/strings.xml')).toContain('Sodakku Rider');
    expect(read('android/app/src/sodakku/res/values/colors.xml')).toContain('#F5C405');
    expect(exists('android/app/src/sodakku/res/drawable-xxhdpi/splash_logo.png')).toBe(true);
    for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
      for (const n of ['ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground']) {
        expect(exists(`android/app/src/sodakku/res/mipmap-${d}/${n}.png`)).toBe(true);
      }
    }
  });

  it('uses the brand scheme in the manifest', () => {
    expect(read('android/app/src/main/AndroidManifest.xml')).toContain('android:scheme="${deepLinkScheme}"');
    expect(read('android/app/src/main/java/com/selorgriderapp/MainActivity.kt')).toContain('BuildConfig.RN_MAIN_COMPONENT');
  });
});

describe('Sodakku Rider iOS', () => {
  const pbx = read('ios/SelorgRiderApp.xcodeproj/project.pbxproj');
  const plist = read('ios/Sodakku/Info-Sodakku.plist');

  it('has Debug-Sodakku / Release-Sodakku with its own bundle id and no Selorg team', () => {
    expect(pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.sodakku\.riderapp;/g)).toHaveLength(2);
    expect(pbx.match(/INFOPLIST_FILE = "Sodakku\/Info-Sodakku\.plist";/g)).toHaveLength(2);
    expect(pbx.match(/ASSETCATALOG_COMPILER_APPICON_NAME = "AppIcon-Sodakku";/g)).toHaveLength(2);
    expect(pbx.match(/name = "Debug-Sodakku";/g)).toHaveLength(2);
    expect(pbx.match(/name = "Release-Sodakku";/g)).toHaveLength(2);
  });

  it('copies the Sodakku Firebase plist only for Sodakku configurations', () => {
    expect(pbx).toContain('5D0A11E0F1B2C3D4E5F60718 /* Sodakku Firebase configuration */');
    expect(pbx).toContain('/bin/sh \\"${SRCROOT}/Sodakku/copy-sodakku-google-service.sh\\"');
    const script = read('ios/Sodakku/copy-sodakku-google-service.sh');
    expect(script).not.toContain('\r');
    expect(script).toContain('*Sodakku*) ;;');
    expect(script).toContain('*) exit 0 ;;');
    expect(script).toContain('SRC="${SRCROOT}/Sodakku/GoogleService-Info.plist"');
    expect(read('ios/Sodakku/GoogleService-Info.plist')).toContain('<string>com.sodakku.riderapp</string>');
  });

  it('has its own name, scheme, component and launch screen', () => {
    expect(plist).toContain('<string>Sodakku Rider</string>');
    expect(plist).toContain('<string>sodakkurider</string>');
    expect(plist).not.toContain('<string>riderapp</string>');
    expect(plist).toContain('<key>RNMainComponent</key>\n\t<string>SodakkuRider</string>');
    expect(plist).not.toMatch(/selorg/i);
    const launch = read('ios/Sodakku/LaunchScreen-Sodakku.storyboard');
    expect(launch).toContain('image="SodakkuSplashLogo"');
    expect(launch).not.toMatch(/selorg/i);
  });

  it('bundles Sodakku JS for Sodakku configurations', () => {
    expect(read('ios/.xcode.env')).toMatch(/\*Sodakku\*\) export APP_BRAND=sodakku/);
    expect(read('ios/Podfile')).toContain("'Debug-Sodakku' => :debug, 'Release-Sodakku' => :release");
  });
});
