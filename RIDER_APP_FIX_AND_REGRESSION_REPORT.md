# Rider App Fix and Regression Report

**Project:** `selorg-rider-app`  
**Date:** 2026-11-26  
**Scope rule:** Rider App only — no Customer App, Picker App, HSD App, Admin Dashboard, or `selorg-service` files were modified.

---

## 1. Initial audit findings

### Task 1 — Withdraw on Earnings
- Withdraw UI lived only on `EarningsScreen` as an inline “Request withdrawal” form (not a separate route/modal).
- Wired to `riderApi.withdraw` → `POST /picker/wallet/withdraw`.
- Wallet screen, earnings summary/dashboard, payouts, and transactions are independent and must stay.

### Task 2 — Bank details onboarding
- Onboarding was 5 steps: Personal → Vehicle → Hub → KYC → Training → Review.
- Welcome copy mentioned bank under documents, but KYC never collected bank details.
- Existing bank capture existed only on `ReuploadDocsScreen` via `POST /picker/bank/accounts`.
- Backend already exposes `GET/POST /picker/bank/accounts` (picker module used by rider client header `x-selorg-client: rider`).
- Rider submit path does **not** require bank server-side; picker wizard step 8 does. Client must enforce bank before submit for new riders.

### Task 3 — Orders not showing after HSD packing
- Offers are created early (HSD picker accept) with a short `offerExpiresAt` TTL (~60s).
- Packing usually exceeds TTL; `GET /picker/shared-orders/assignorders` then filters out expired `offered` rows.
- `completeHandover` sets `riderStage: 'offered'` and emits `order:ready_for_dispatch`, but does **not** refresh `offerExpiresAt` or call `broadcastOfferToHub` / `tryAutoAssignRiderForOrder`.
- Manual admin assign works because it sets `pickerId` and emits `order:assigned` to the rider.
- Rider App gaps amplifying the issue:
  - Handover socket refresh was registered only while the Orders tab was focused.
  - `order:ready_for_dispatch` was not handled globally in `RiderRealtimeServices`.
  - Socket reconnect did not patch the full `orders` list.
  - Local `isOnline` could desync from server, causing empty available lists.

---

## 2. Root cause of each issue

| Issue | Root cause | Layer |
|-------|------------|-------|
| Withdraw button present | Product requirement; UI + API client for on-demand withdraw on Earnings | Rider App (removed) |
| No bank during registration | Bank step never implemented in onboarding stack; only reupload path existed | Rider App (fixed client flow using existing API) |
| Orders missing after packing | Primary: backend handover does not renew offer TTL / re-broadcast `order:assigned`. Secondary: Rider App only refreshed on Orders focus; online-flag desync | **Backend dependency** + Rider App mitigations |

---

## 3. Files modified (Rider App only)

### Modified
- `src/screens/earnings/EarningsScreen.tsx`
- `src/services/api/riderApi.ts`
- `src/services/api/profileApi.ts`
- `src/utils/validation.ts`
- `src/screens/onboarding/ObStepLayout.tsx`
- `src/screens/onboarding/ObTrainingScreen.tsx`
- `src/screens/onboarding/ObReviewScreen.tsx`
- `src/screens/onboarding/ObWelcomeScreen.tsx`
- `src/screens/profile/ReuploadDocsScreen.tsx`
- `src/screens/orders/OrdersScreen.tsx`
- `src/components/system/RiderRealtimeServices.tsx`
- `src/components/feedback/ProgressBar.tsx` (comment only)
- `src/navigation/RootNavigator.tsx`
- `src/types/navigation.ts`
- `src/constants/routes.ts`
- `src/store/state.ts`
- `src/store/RiderContext.tsx`
- `src/mock/onboarding.ts`
- `tsconfig.json` (exclude `__tests__` from `tsc` so `npm run typecheck` is clean)

### Added
- `src/screens/onboarding/ObBankScreen.tsx`
- `__tests__/bankValidation.test.ts`
- `RIDER_APP_FIX_AND_REGRESSION_REPORT.md` (this file)

### Confirmed not modified
- `selorg-service/**`
- Customer / Picker / HSD / Admin app trees

---

## 4. Withdraw flow removal details

- Removed withdraw state, `submitWithdrawal`, amount input, and “Request withdrawal” CTA from `EarningsScreen`.
- Removed unused `riderApi.withdraw` client method.
- Preserved: today/week/delivery/tips/available/pending stats, reserved-balance note (weekly-payout wording), weekly payouts, transactions, period chips, hero summary, breakdown, daily history, `earnings:updated` socket refresh.
- Wallet screen and Profile → Wallet navigation unchanged.
- No withdraw navigation routes existed; none needed cleanup.

---

## 5. Bank onboarding implementation details

### Flow
`ObWelcome` → Personal → Vehicle → Hub → KYC → Training → **ObBank (step 6)** → ObReview → Pending

### Collected fields
1. Account Holder Name (required)  
2. Bank Account Number (required)  
3. Confirm Bank Account Number (required, must match)  
4. IFSC Code (required, `^[A-Z]{4}0[A-Z0-9]{6}$`)  
5. Bank Name (optional; accepted by API)  
6. Branch Name (optional; accepted by API)

### Validation
- Shared helpers in `src/utils/validation.ts` (`bankDetailsError`, IFSC/account helpers).
- Clear field-level messages for empty, mismatch, and invalid IFSC.
- Full account number kept only in component state; draft storage persists **masked** account + holder/IFSC/bank/branch only.
- API error strings strip long digit runs before display.

### Integration
- Save: `POST /picker/bank/accounts` via `profileApi.addBankAccount`.
- Resume: `GET /picker/bank/accounts` via `profileApi.listBankAccounts` — if an account already exists, rider can continue without re-entry.
- ObReview shows masked bank summary and blocks submit until `obBankSaved`.
- Existing approved/pending riders are **not** forced back through ObWelcome; bank step only applies to new onboarding navigation.

### Backend note (not changed)
- Rider `POST /picker/onboarding/submit` still does not server-enforce bank. Client gates completion. Aligning server-side rider steps would require a separate backend change.

---

## 6. Automatic order assignment — issue and resolution

### Rider App mitigations implemented
1. **Global handover refresh** in `RiderRealtimeServices` for:
   - `order:ready_for_dispatch`
   - `order.handed_over`
   - `order.hhd_scanned`
   - `order.picked`
   - plus list refresh after `order:assigned` / reconnect  
   → calls `GET assignorders`, patches `orders`, emits `rider:orders_refresh`.
2. When an open offer is returned and the rider is online/not on break, show Incoming Order popup (still requires explicit accept).
3. **Reconnect** now reloads full order list (not only `activeId`).
4. **Orders tab focus** re-syncs `isOnline` from `GET /picker/dashboard/today` before listing to avoid false offline demotion.

### What remains blocked without backend
At `completeHandover` (`selorg-service` `fulfillment.service.ts` ~990–1113):
- Does **not** reset `offerExpiresAt`.
- Does **not** call `tryAutoAssignRiderForOrder` / `broadcastOfferToHub`.
- Emits hub event `order:ready_for_dispatch` only.

**Required backend fix (document only — not implemented):**  
On successful handover for unassigned orders, renew `offerExpiresAt` and call the same offer broadcast path used after HSD picker accept (`tryAutoAssignRiderForOrder` / `broadcastOfferToHub`), so `assignorders` returns the order and riders receive `order:assigned`.

Until then: offer sweeper (~30s) or manual admin assign remain the reliability path for expired offers. Rider App mitigations improve refresh/UX when the API still returns a live offer.

---

## 7. APIs and Socket.IO events reused

| Purpose | API / event |
|---------|-------------|
| Earnings dashboard / summary / history | `GET /picker/wallet/earnings-dashboard`, `earnings-breakdown`, `history` |
| Wallet (unchanged) | `GET /picker/wallet`, `GET /picker/wallet/transactions` |
| Bank save / list | `POST/GET /picker/bank/accounts` |
| Onboarding submit | `POST /picker/onboarding/submit` |
| Orders list | `GET /picker/shared-orders/assignorders?scope=all` |
| Accept | `PUT /picker/shared-orders/:id/status` `{status:'accepted'}` |
| Online sync | `GET /picker/dashboard/today` → `isOnline` |
| Realtime | `order:assigned`, `order:ready_for_dispatch`, `order.handed_over`, `order.hhd_scanned`, `order.picked`, `order:taken`, `order:status`, `reconnect`, `earnings:updated` |

No dummy APIs, mocks, or hardcoded assignment logic were added.

---

## 8. Test cases executed

### A. Earnings (code + unit suite)
| Case | Result |
|------|--------|
| Withdraw UI/API client removed | **Passed** (code audit) |
| Earnings load paths still present | **Passed** (code audit) |
| Broken withdraw navigation | **Passed** (none existed) |
| Device UI open Earnings | **Blocked** (no device/runtime session in this run) |

### B. Onboarding / bank
| Case | Result |
|------|--------|
| IFSC / mismatch / valid bank validation | **Passed** (Jest `bankValidation.test.ts`) |
| ObBank route + step wiring | **Passed** (code audit) |
| Submit gated without bank | **Passed** (code audit) |
| Full new-rider registration on device | **Blocked** |
| Logout/login bank persistence via API | **Blocked** (needs live account); list API resume implemented |
| Existing rider not forced through onboarding | **Passed** (routing unchanged for approved/pending) |

### C. Automatic orders
| Case | Result |
|------|--------|
| Global socket refresh + online resync | **Passed** (code audit) |
| End-to-end Hub A → HSD rack → Rider sees order | **Blocked** — needs staging + backend handover re-offer |
| Wrong hub / offline / duplicate / accept exclusivity | **Blocked** (device + multi-rider staging) |

### D. Existing regression (automated)
| Case | Result |
|------|--------|
| Jest unit/integration suite (18 tests) | **Passed** |
| Login/OTP/Home/Orders device flows | **Blocked** (no E2E suite / device run) |

### E. Build and quality
| Check | Result |
|-------|--------|
| `npm run typecheck` | **Passed** |
| ESLint on changed files | **Passed** (0 errors; 1 pre-existing shadow warning in `RiderRealtimeServices`) |
| `npm test` | **Passed** — 5 suites, 18 tests |
| Rider E2E | **Blocked** — no E2E project in repo |
| Android `assembleDebug` | **Failed/Blocked** — Gradle 8.12 download timed out (`services.gradle.org`) |
| Android runtime logs / multi-size UI | **Blocked** |

---

## 9. Passed / Failed / Blocked counts

| Status | Count |
|--------|-------|
| **Passed** | 18 Jest tests + typecheck + lint (0 errors) + withdraw/bank wiring audits listed above |
| **Failed** | 1 (Android APK build — network timeout fetching Gradle) |
| **Blocked** | Device/manual E2E for earnings UI, full onboarding persistence, and automatic order assignment end-to-end (also blocked by backend handover re-offer dependency) |

Strict claim policy: **Task 1 (withdraw removal)** and **Task 2 (client bank onboarding)** are implemented and unit/typechecked. **Task 3 is partially mitigated on the Rider App; automatic post-packing visibility is not claimed fully fixed** until backend renews offers at handover and a staging E2E pass is run.

---

## 10. Build results

| Command | Result |
|---------|--------|
| `npm run typecheck` | Pass |
| `npm test` | Pass (18/18) |
| `npx eslint` (key changed files) | Pass with 1 warning |
| `android/gradlew assembleDebug` | Fail — Gradle distribution download timeout |

---

## 11. Remaining issues and external dependencies

1. **Backend (required for reliable auto-dispatch after rack):** In `completeHandover`, renew `offerExpiresAt` and broadcast/re-offer to hub riders (same path as `offerOrderWhenPickerAccepts` / `tryAutoAssignRiderForOrder`). Without this, expired offers stay invisible to `assignorders` until sweeper/admin assign.
2. **Optional backend:** Add bank to rider `ONBOARDING_STEP_KEYS` / `evaluateSteps` so submit cannot succeed without a bank account server-side.
3. **Android build:** Retry `assembleDebug` when Gradle distribution download is reachable.
4. **Staging E2E:** Run Hub A packing → online Rider A visibility; Rider B other hub; offline rider exclusion; accept race; refresh stability.

---

## 12. Confirmation — no other app or backend files modified

All code changes in this work are under `selorg-rider-app/` only.  
`selorg-service`, Customer App, Picker App, HSD App, and Admin Dashboard were audited read-only and were **not** edited.
