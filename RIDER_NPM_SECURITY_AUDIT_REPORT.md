# Rider App – npm Security Audit Remediation Report

**Project:** `selorg-rider-app` (SelorgRiderApp)  
**Branch context:** `rider-main`  
**Date:** 2026-10-30  
**Approach:** Targeted `package.json` `overrides` + Metro-compatible forks/shims. **No** `npm audit fix --force`. React Native remains **0.75.4**. React Navigation remains **6.x**. React Native Firebase remains **21.x**.

---

## 1. Original audit (`npm audit --omit=dev`)

**24 vulnerabilities: 15 high, 6 moderate, 3 low**

| Advisory / package | Severity | Root cause (why installed) |
| --- | --- | --- |
| `@grpc/grpc-js` (≤1.13.5) | High | `@react-native-firebase/app` → `firebase` → `@firebase/firestore` → `@grpc/grpc-js@1.9.16` |
| `firebase` / `@firebase/firestore` / compat | High | Same Firebase JS SDK chain |
| `@react-native-firebase/app` / `messaging` | High | Direct deps; audit “fix” suggested unsafe downgrade to `20.1.0` |
| `decode-uri-component` (≤0.5.0) | High | React Navigation 6 → `query-string@7.1.3` → `decode-uri-component@0.2.2` |
| `query-string` / `@react-navigation/*` | High | Same Navigation 6 chain; forced fix required Navigation 7 |
| `deepmerge` (≥4.2.0) | Low | RN CLI 14.1.0 + Jest 29.7.0; upstream **no patched release** |
| `@react-native-community/cli*` / `react-native` | Low–Moderate | deepmerge + fast-xml-parser under CLI; audit “fix” suggested RN 0.88.1 |
| `fast-xml-parser` (&lt;5.7.0) | Moderate | CLI Android/Apple platforms |
| `image-size` (0.6.3–2.0.2) | High | Metro via `@react-native/metro-config` |
| `node-forge` (≤1.4.0) | High | `@react-native/dev-middleware` → `selfsigned` |

---

## 2. Remediation applied

### 2.1 Backups (deepmerge Option A)

Before Option A:

- `.security-backups/package.json.20261030-172650.bak`
- `.security-backups/package-lock.json.20261030-172650.bak`

### 2.2 `package.json` overrides (current)

```json
"overrides": {
  "@grpc/grpc-js": "1.13.6",
  "decode-uri-component": "file:./security-shims/decode-uri-component",
  "deepmerge": "npm:@stackline/deepmerge@1.1.0",
  "fast-xml-parser": "5.7.0",
  "image-size": "npm:image-size-next@1.2.2",
  "node-forge": "1.4.2"
}
```

### 2.3 Before → after dependency versions

| Package | Before | After | Notes |
| --- | --- | --- | --- |
| `@grpc/grpc-js` | 1.9.16 | **1.13.6** | Patched without Firebase downgrade |
| `decode-uri-component` | 0.2.2 | **0.5.1 CJS shim** | Upstream 0.5.1 ESM breaks Navigation 6 |
| `fast-xml-parser` | 4.5.7 | **5.7.0** | CLI parse/validate path only |
| `image-size` | 1.2.1 | **image-size-next@1.2.2** | Metro sync API preserved |
| `node-forge` | 1.4.0 (lock) | **1.4.2** | Compatible patch |
| `deepmerge` | 4.3.1 | **`npm:@stackline/deepmerge@1.1.0`** | Official upstream still unpatched; drop-in fork |
| `react-native` | 0.75.4 | 0.75.4 | Not upgraded |
| `@react-navigation/*` | 6.x | 6.x | Not upgraded |
| `@react-native-firebase/*` | 21.14.0 | 21.14.0 | Aligned |

### 2.4 Local artifacts

- `security-shims/decode-uri-component/` — CJS port of decode-uri-component 0.5.1 security fix
- `.security-backups/` — pre–Option A package manifests

---

## 3. Option A verification (`@stackline/deepmerge@1.1.0`) — executed before override

| Check | Result |
| --- | --- |
| npm package identity | `@stackline/deepmerge@1.1.0`, MIT, Node `>=14.17.0` |
| Repository | Public `alexandroit/stackline-deepmerge` (MIT) |
| Provenance | npm **attestations present** (publish attestation + **SLSA provenance v1**) |
| Security claims | Documents CVE-2026-93753 fix; SECURITY.md present |
| CJS / ESM / default | `require` → `./dist/index.cjs` callable function; works with Babel `_interopRequireDefault(...).default` used by RN CLI / Jest |
| Merge parity vs `deepmerge@4.3.1` | **Pass** — basic merge, `arrayMerge` overwrite (CLI pattern), `deepmerge.all`, jest-like globals |
| Prototype pollution | **Pass** — `__proto__` / `constructor.prototype` payloads did not set `Object.prototype.*` |
| CLI merge helper simulation | **Pass** |
| Compatibility target | RN **0.75.4**, `@react-native-community/cli@14.1.0`, Jest **29.7.0** |

**Note:** This is a third-party drop-in, not an official TehShrike `deepmerge` release. RN **0.88.1** still depends on `deepmerge ^4.3.0` and would **not** have fixed the advisory.

---

## 4. Vulnerabilities fixed vs remaining

### Audit after all overrides (executed)

| Command | Result |
| --- | --- |
| `npm audit --omit=dev` | **`found 0 vulnerabilities`** |
| `npm audit` | **`found 0 vulnerabilities`** |
| Audit JSON metadata | `info:0 low:0 moderate:0 high:0 critical:0 total:0` |

### Fixed

- Original 24 omit=dev findings (high/moderate/low), including the remaining **deepmerge** chain after Option A.

### Remaining

- **None reported by npm audit** at time of verification.

### `npm ls` (executed)

```
deepmerge@npm:@stackline/deepmerge@1.1.0
  via jest → jest-config
  via react-native → @react-native-community/cli (+ cli-config, cli-doctor)
```

`npm ls @stackline/deepmerge` prints empty at the top level because the package is installed **as the `deepmerge` alias**, not as a direct named dependency. Lock entries resolve to `https://registry.npmjs.org/@stackline/deepmerge/-/deepmerge-1.1.0.tgz`.

---

## 5. Breaking changes avoided

| Suggested by tooling | Action |
| --- | --- |
| RN upgrade to 0.88.1 | **Not done** |
| `npm audit fix --force` | **Not used** |
| Navigation 7 / Firebase 20 downgrade | **Not done** |
| Android/iOS project config edits | **Not done** (wrapper props left at original values) |

---

## 6. Build and automated test results (executed)

| Check | Result |
| --- | --- |
| `npm run typecheck` | **Pass** (`tsc --noEmit`, exit 0) |
| `npm run lint` | **Pass** — 0 errors, 55 warnings (pre-existing style warnings; exit 0) |
| `npm test` | **Pass** — 3 suites, **12 tests passed** (`App.test.tsx`, `deliveryFlow.test.ts`, `mapsKey.security.test.ts`) |
| Post-override CLI merge | **Pass** — `@react-native-community/cli-config` merge helper used `@stackline/deepmerge` and overwrote arrays as expected |
| `npx react-native config` | **Pass** — emitted project config JSON (CLI XML/deepmerge paths exercised) |
| Android `assembleDebug` | **Pass** — `BUILD SUCCESSFUL`; `android/app/build/outputs/apk/debug/app-debug.apk` |
| Android `assembleRelease` | **Pass** — `BUILD SUCCESSFUL`; `android/app/build/outputs/apk/release/app-release.apk` |
| iOS `pod install` / Xcode | **Not executed** — Windows host; CocoaPods unavailable |

---

## 7. Device / Rider regression tests

**Not executed on device/emulator in this session.**

Evidence:

- `adb devices` → daemon started; **no devices attached**
- Host OS: Windows; no `pod`

Therefore the following were **not** run and are **not** claimed as passed:

- App launch, login/OTP
- Firebase init / FCM / Notifee
- Navigation flows, online/offline
- Location tracking, Socket.IO
- Order accept / pickup / delivery OTP / completion
- Wallet, live API calls, background/foreground behavior

**Recommended follow-up on a rider device or emulator:** install the freshly built debug APK and smoke the flows above.

---

## 8. Remaining security / operational risks

1. **Third-party deepmerge replacement** — monitor `@stackline/deepmerge` releases and prefer official TehShrike patch if/when published.
2. **Override maintenance** — re-validate after RN / Metro / Firebase / Navigation upgrades.
3. **Device QA gap** — dependency remediation ≠ full product regression; run on hardware before production release.
4. **Backups** — restore from `.security-backups/*20261030-172650.bak` if Option A must be rolled back (`package.json` + `package-lock.json`, then `npm install`).

---

## 9. Files changed for remediation

- `package.json` — overrides (including `deepmerge`)
- `package-lock.json` — lock updates from `npm install`
- `security-shims/decode-uri-component/` — decode shim
- `.security-backups/` — pre–Option A backups
- `RIDER_NPM_SECURITY_AUDIT_REPORT.md` — this report

---

## 10. Verdict

- Pre–Option A residual: **5 low** (`deepmerge` via RN CLI) / **10 low** full audit (plus Jest).
- Post–Option A verified audits: **`0 vulnerabilities`** (`npm audit --omit=dev` and `npm audit`).
- Typecheck, Jest (12/12), ESLint (0 errors), Android debug + release builds: **passed as executed**.
- Comprehensive on-device Rider regression: **not run** (no device); do not treat as verified.
