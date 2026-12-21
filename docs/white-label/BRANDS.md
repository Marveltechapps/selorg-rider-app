# Rider app brands (Selorg, Sodakku)

One codebase builds two separate apps. The brand is chosen **when the app is
built**, never at runtime.

| | Selorg (unchanged) | Sodakku |
|---|---|---|
| Android application ID | `com.selorg.rider` | `com.sodakku.rider` |
| iOS bundle ID | `com.selorg.rider` | `com.sodakku.rider` |
| App name | SelorgRiderApp (Android) / Rider (iOS) | Sodakku Rider |
| Deep-link scheme | `riderapp://` | `sodakkurider://` |
| RN component | `SelorgRiderApp` | `SodakkuRider` |
| JS env file | `.env` | `.env.sodakku` |
| Android signing | `android/keystore.properties` | `android/keystore-sodakku.properties` |
| Android Maps key | `GOOGLE_MAPS_API_KEY` (env or `.env`) | `SODAKKU_GOOGLE_MAPS_API_KEY` (env) or `GOOGLE_MAPS_API_KEY` in `.env.sodakku` |
| Firebase (Android) | `android/app/google-services.json` | `android/app/src/sodakku/google-services.json` |
| Theme | green `#237227` | yellow `#F5C405` actions, blue `#205998` / navy `#13345E` |

## How the brand is chosen

- `APP_BRAND` (unset = `selorg`, unknown value = error) is read by
  `brand.config.js`, which Babel, Metro, Jest and `scripts/brand-exec.js` share.
- Metro resolves `@active-brand-profile` to one file in `src/brand/profiles/`,
  so a bundle contains one brand only. App code imports `brand` from
  `src/brand`.
- Android: flavors `selorg` and `sodakku`. Each flavor's release JS bundle
  task is pinned to its brand in `android/app/build.gradle`.
- iOS: `Debug-Sodakku` / `Release-Sodakku` configurations (scheme `Sodakku`).
  `ios/.xcode.env` sets `APP_BRAND` from the configuration.
- The native code starts the component of its own brand, so a bundle of the
  other brand cannot start.

## Commands

| | Selorg | Sodakku |
|---|---|---|
| Metro | `npm start` | `npm run start:sodakku` |
| Run Android | `npm run android` | `npm run android:sodakku` |
| Run iOS | `npm run ios` | `npm run ios:sodakku` (after `pod install`) |
| Release AAB | `npm run android:bundle:release` (`:app:bundleSelorgRelease`) | `npm run android:bundle:release:sodakku` |
| Tests | `npm test` | `npm run test:sodakku` |

Gradle task names now include the flavor: `assembleSelorgDebug`,
`bundleSelorgRelease`, `assembleSodakkuDebug`, and so on.

## Safety checks

- `.env.sodakku` must say `APP_BRAND=sodakku` and may not contain any
  `selorg.com` URL. A Sodakku release bundle also needs a real https API URL
  (not the `sodakku-placeholder.invalid` placeholder).
- At startup a Sodakku build refuses to call any `selorg.com` host.
- A Sodakku Android release is refused without its own keystore, its own Maps
  key (never the Selorg key) and a real Sodakku `google-services.json`.

## Before the first Sodakku release

See `pendingApprovals` in `src/brand/profiles/sodakku.ts`, plus: Sodakku
Firebase project, upload keystore, Maps key, Apple team, API URL and version
numbers.
