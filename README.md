# Selorg Rider App

Production-quality **React Native CLI** frontend for the Selorg delivery-partner (rider) app —
a faithful native port of the provided HTML design (`Selorg Rider.dc.html`).

- 39 screens · 5 bottom sheets · custom bottom tab bar
- Standard delivery flow + full **Bulk Delivery** batch flow
- Rider onboarding (5 steps + review + pending/approved/rejected states)
- Earnings, History, Floating Cash & deposits, Shifts, Support chat, Settings, legal pages

## Stack

React Native 0.75 · TypeScript · React Navigation v6 · react-native-svg ·
react-native-screens · react-native-safe-area-context · react-native-gesture-handler.

No WebView / no HTML rendering — every screen is native.

## Getting started

```bash
npm install

# iOS only (macOS)
cd ios && pod install && cd ..

# start Metro
npm start

# run
npm run android      # emulator running / device attached
npm run ios
```

> The four native libs are pinned (not `^`) to their RN 0.75.4-compatible releases — newer
> majors need RN 0.76+. `cd android && ./gradlew :app:assembleDebug` builds a debug APK cleanly.

## Quality gates

```bash
npx tsc --noEmit     # 0 errors
npm run lint         # 0 errors
npm test             # App renders
```

## Where things live

| Concern                                        | Path                                                       |
| ---------------------------------------------- | ---------------------------------------------------------- |
| Screens                                        | `src/screens/<feature>/`                                   |
| Reusable components                            | `src/components/<kind>/`                                   |
| Global state (reducer + actions)               | `src/store/RiderContext.tsx`, `reducer.ts`, `selectors.ts` |
| Navigation                                     | `src/navigation/`                                          |
| Design tokens                                  | `src/theme/`                                               |
| Mock data                                      | `src/mock/`                                                |
| API service interfaces (swap for real backend) | `src/services/api/`                                        |
| Types                                          | `src/types/`                                               |

## Connecting a backend

Set `apiBaseUrl` in `src/config/environment.ts` (or wire `react-native-config`) and replace the
`mockDelay(...)` bodies in `src/services/api/*.ts` with `fetch` calls. Screens and the store consume
the typed service interfaces only, so no UI code changes.

## Design-fidelity docs

- `UI_AUDIT.md` — every screen's element inventory
- `INTERACTION_AUDIT.md` — every interactive element → handler → result
- `SCREEN_MATRIX.md` — HTML screen ↔ RN route table + navigation flows
- `COMPONENT_MAP.md` — HTML construct ↔ RN primitive mapping
- `NO_UI_LOSS.md` — screen-by-screen "nothing dropped" verification
- `FINAL_REPORT.md` — totals and build status
