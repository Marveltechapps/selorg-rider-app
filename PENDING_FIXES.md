# Rider App — Pending Fixes for Team

**Date:** 2026-09-18  
**For:** Dev team sprint starting 2026-09-19

---

## How to read this file

- **P0** — Blocks the app completely. Fix first.
- **P1** — Major feature broken. Fix after P0.
- **P2** — Feature degraded. Fix after P1.
- **FE** = Rider app (frontend) only
- **BE** = Backend (selorg-service) only
- **BOTH** = Changes needed on both sides

---

## P0 — App Cannot Function (Security + Core)

### 1. Login never calls the API `FE`
**File:** `src/screens/auth/LoginScreen.tsx`  
**Problem:** Dispatches `SEND_OTP` locally and navigates to OTP screen. `authApi.sendOtp` is never called. No SMS is sent.  
**Fix:** On phone submit, call `await authApi.sendOtp(phone, channel)`. On success, navigate to Otp screen. On error, show the error banner.

---

### 2. OTP verify never calls the API `FE`
**File:** `src/screens/auth/OtpScreen.tsx`  
**Problem:** Hard-codes failure for `9000000000`. Otherwise dispatches `VERIFY_OTP` locally. `authApi.verifyOtp` is never called. No JWT obtained.  
**Fix:** Call `await authApi.verifyOtp(otp)`. Use the returned `token`, `status`, and `onboardingCompleted` to navigate to `Main`, `ObWelcome`, `Pending`, or `Rejected`.

---

### 3. JWT lost on every app restart `FE`
**File:** `src/services/api/client.ts` + `src/services/storage/storageService.ts`  
**Problem:** Token stored in `let _token` (module-level variable). `storageService` is an in-memory `Map`. Every restart forces a full re-OTP.  
**Fix:** On `setToken`, persist to `AsyncStorage`. On app mount in `RiderContext`, read from `AsyncStorage` and set `_token`.

---

### 4. No 401 interceptor — expired sessions show generic error `FE`
**File:** `src/services/api/client.ts`  
**Problem:** `request()` returns `{ ok: false, error }` for all failures including 401. Nothing clears the token or redirects to login.  
**Fix:** In the fetch wrapper, when `response.status === 401`, clear token from storage, dispatch a `LOGOUT` action, and navigate to `AuthLanding`.

---

### 5. Delivery OTP always passes — fraud vector `BE` ⚠️ SECURITY
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `completeSharedOrder`  
**Problem:** Returns `{ orderId, completed: true }` for **any** input. Any OTP or no OTP succeeds.  
**Fix:** Port the real logic from `order.controller.verifyOtp`:
- Compare `req.body.otp` against `order.deliveryOtp`
- Cap at 5 attempts → 429 on breach
- On success: set `status: 'delivered'`, `deliveredAt: new Date()`, update `paymentStatus` from `cod_pending` to `paid`, append timeline entry
- Return HTTP 400 with `{ code: 'WRONG_OTP' }` on mismatch

---

### 6. No ownership check on order endpoints — IDOR vulnerability `BE` ⚠️ SECURITY
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `getSharedOrder`, `updateSharedOrderStatus`, `completeSharedOrder`  
**Problem:** No check that `req.pickerId === order.riderId`. Any authenticated picker can view and modify any order.  
**Fix:** Add `if (order.riderId !== req.pickerId) return res.status(403).json(...)` to all three handlers.

---

### 7. Picker JWT accepted by admin middleware `BE` ⚠️ SECURITY
**File:** `selorg-service/src/modules/picker/picker.auth.service.ts` + `src/middleware/auth.middleware.ts`  
**Problem:** Both picker and admin JWTs use `process.env.JWT_SECRET`. A picker token passes `authenticateAdmin`, giving access to dispatch, fleet, HR, compliance, and admin picker operations.  
**Fix Option A (fastest):** Add an `aud: 'picker'` claim when signing picker tokens. In `authenticateAdmin`, reject tokens where `aud` is `'picker'`.  
**Fix Option B:** Use a separate `PICKER_JWT_SECRET` env variable.

---

### 8. Rider shift routes have no authentication `BE` ⚠️ SECURITY
**File:** `selorg-service/src/modules/rider/rider.routes.ts` lines 70–75  
**Problem:** `GET /api/v1/rider/shifts/available/list`, `/shifts/my`, `POST /shifts/select`, `/cancel`, `/start`, `/end` have no middleware. Anyone can enumerate and mutate any rider's shifts.  
**Fix:** Add `authenticatePicker` (or `authenticateRider`) to each. Derive `riderId` from the token, never from the request body or query.

---

### 9. All bulk delivery routes return 404 `BE`
**File:** `selorg-service/src/modules/picker/picker.routes.ts` (routes missing)  
**Problem:** The frontend calls 7 bulk routes — all return 404 because they do not exist.  

**Models to create first (`picker.models.ts`):**
```ts
PickerBulkBatch: {
  batchId, pickerId, storeId, vehicleType,
  status: 'assigned' | 'loading' | 'ready' | 'dispatched' | 'in_transit' | 'completed',
  stops: [{
    stopId, orderId, seq, customerName, address, bagCode,
    distanceKm, etaMinutes, itemCount,
    status: 'pending' | 'delivered' | 'failed',
    failureReason?, deliveredAt?, podPhotoId?
  }],
  totalDistanceKm, durationMinutes, earnings, createdAt
}
```

**Routes to build:**

| Route | Purpose |
|---|---|
| `GET /picker/bulk/batch` | Current assigned batch with ordered stops |
| `POST /picker/bulk/bag/load` | Mark one bag loaded at darkstore |
| `POST /picker/bulk/start` | Dispatch once all bags loaded |
| `POST /picker/bulk/stops/:stopId/arrive` | Persist arrive phase |
| `POST /picker/bulk/stops/:stopId/deliver` | Mark delivered + POD photo |
| `POST /picker/bulk/stops/:stopId/fail` | Mark failed + reason |
| `GET /picker/bulk/batches` | Completed batch history |
| `GET /picker/bulk/batches/:batchId` | Batch detail |

---

### 10. All float cash / COD routes return 404 `BE`
**File:** New routes needed in `selorg-service/src/modules/picker/picker.routes.ts`  
**Problem:** `GET /picker/cash/summary`, `/cash/transactions`, `POST /picker/cash/deposits` all return 404. No model exists.  

**Model to create (`picker.models.ts`):**
```ts
PickerCashLedger: {
  pickerId, type: 'cod_collected' | 'deposit' | 'adjustment',
  amount, orderId?, method?: 'upi' | 'bank' | 'card',
  ref, // server-issued unique reference (not client-generated)
  createdAt
}
```

**Routes to build:**
- `GET /picker/cash/summary` → `{ cashInHand, limit: 2000, shiftEndDeadline }`
- `GET /picker/cash/transactions` → `CashTxnDto[]`
- `POST /picker/cash/deposits` → accept `{ amount, method }`, return `{ ok, ref }`

---

### 11. Order assign/available endpoints are stubs `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `getAssignOrders`, `getSharedOrder`, `updateSharedOrderStatus`  
**Problem:**
- `getAssignOrders` returns `{ orders: [], total: 0 }` — orders screen always empty
- `getSharedOrder` returns `{ orderId }` — bag screen has no items
- `updateSharedOrderStatus` echoes request — accept/pickup never persisted  

**Fix:**
- `getAssignOrders`: Query `Order` collection for orders assigned to `req.pickerId` or available (`riderId: null`). Return `Order[]` with `id, num, payout, pickup, bay, deliver, distance, time, items, priority`.
- `getSharedOrder`: Return full order with `itemsList: [{ name, qty }]`, `bagCode`, `bay`, and customer details.
- `updateSharedOrderStatus`: Implement a guarded state machine. Atomic claim for `accepted` status using `findOneAndUpdate` with `{ riderId: null }` filter.

---

## P1 — Major Features Broken

### 12. `GET /picker/onboarding/state` returns wrong value `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `getOnboardingState`  
**Problem:** Always returns `{ state: 'pending', steps: [] }`. Frontend maps to `none | pending | approved | rejected`.  
**Fix:** Read `PickerUser.status` and `PickerUser.rejectedReason` and `PickerDocument.status`. Return:
```json
{
  "state": "approved",
  "onboardingCompleted": true,
  "rejectedReason": null,
  "appId": "APP-KA01AB1234",
  "steps": { "personal": true, "vehicle": true, "hub": true, "kyc": true, "training": true }
}
```

---

### 13. `POST /picker/auth/verify-otp` missing routing fields `BE`
**File:** `selorg-service/src/modules/picker/picker.auth.service.ts` → `verifyOtp`  
**Problem:** Returns `{ success, message, token, isNewUser, user }`. Frontend needs `user.status`, `user.onboardingCompleted`, `user.rejectedReason` to decide where to navigate after login.  
**Fix:** Add these fields to the verify response. Also add a derived `nextScreen: 'Main' | 'ObWelcome' | 'Pending' | 'Rejected'` hint.

---

### 14. Vehicle fields missing from `PickerUser` schema `BE`
**File:** `selorg-service/src/modules/picker/picker.models.ts`  
**Problem:** `vehicleType`, `vehicleRegistrationNumber`, `deliveryMode` do not exist. Onboarding step 2 data is silently discarded.  
**Fix:** Add to `PickerUser` schema:
```ts
vehicleType: { type: String, enum: ['bike','scooter','ev','cycle','auto','van'] },
vehicleRegistrationNumber: String,
deliveryMode: { type: String, enum: ['standard','bulk'], default: 'standard' }
```
Also add to the `updateProfile` whitelist.

---

### 15. `GET /picker/shifts/available` — wrong shape, missing `booked` flag `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `listAvailableShifts`  
**Problem:** Returns raw `PickerShift` docs. Frontend needs `{ id, time, label, pay, booked }`.  
**Fix:** Project the view model. `booked` requires a join: check `PickerShiftAssignment` for the calling picker. Add a date filter to exclude past shifts. Add remaining capacity.

---

### 16. `POST /picker/shifts/select` — no guards `BE`
**File:** `selorg-service/src/modules/picker/picker.service.ts` → `selectShift`  
**Problem:** No capacity check, no duplicate check (double-tap creates two assignments), `date: new Date()` always (can't book tomorrow's shift).  
**Fix:** Check `PickerShift.capacity` vs existing assignments count. Add unique constraint on `(userId, shiftId, date)`. Use the shift's own scheduled date, not today.

---

### 17. Earnings endpoints are stubs `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts`  
**Problem:** `getEarningsBreakdown` → `{ breakdown: [] }`. `getWalletHistory` → `{ history: [] }`.  
**Fix:** Aggregate from `PickerAttendance.totalWorkedMinutes` and completed orders. Return:
- Breakdown: standard deliveries / bulk delivery / incentives split
- History: per-day `{ day, date, orders, hours, amount }`
- Add `?period=week|month` parameter

---

### 18. `POST /picker/onboarding/submit` endpoint missing `BE`
**File:** `selorg-service/src/modules/picker/picker.routes.ts` + `picker.controller.ts`  
**Problem:** `ObReviewScreen` submits the application for review. No such endpoint exists. The picker never enters the review queue.  
**Fix:** Add `POST /picker/onboarding/submit`. Validate all 5 steps are complete. Set `PickerUser.status = 'PENDING'`. Record `submittedAt`. Return a server-issued `appId`.

---

### 19. Document upload has no multipart support `BE`
**File:** `selorg-service/src/modules/picker/picker.routes.ts` + `picker.upload.middleware.ts`  
**Problem:** `POST /picker/documents` requires a pre-hosted `url`. The KYC screen captures files on-device. No picker-facing file upload endpoint exists.  
**Fix:** Add multer middleware to `POST /picker/documents` (or `POST /picker/uploads`). Accept multipart `photo` field. Enumerate `type` as `aadhar | pan | dl | rc | ins`. Return `{ id, url }`.

---

### 20. Hub list has no distance sorting `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `getStoresNearby`  
**Problem:** Stub returns empty. `ObHubScreen` requests location and shows hubs sorted by distance. `PickerWorkLocation` has `coordinates` but no `2dsphere` index and no distance computation.  
**Fix:** Add `2dsphere` index to `PickerWorkLocation.coordinates`. Implement `GET /picker/stores/nearby?lat=&lng=` with `$near` geo query. Return `{ id, name, address, distanceKm }`.

---

### 21. `POST /picker/shifts/start` body form bug `BE`
**File:** `selorg-service/src/modules/picker/picker.service.ts` → `startShift`  
**Problem:** Reads `shiftId` from `req.params` but the no-param route `POST /shifts/start` has no params — always gets `undefined` → 404.  
**Fix:** When called via body route, read `shiftId` from `req.body.shiftId`. Also set `PickerUser.isOnline = true` on shift start.

---

### 22. Delivery history endpoint is stub `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `getCompletedSharedOrders`  
**Problem:** Returns `{ orders: [], total: 0 }`.  
**Fix:** Query `Order` for delivered orders where `riderId === req.pickerId`. Return `{ time, addr, num, items, dist, payout }`. Add `?type=all|standard|bulk` filter.

---

### 23. Wire orders screen to API `FE`
**File:** `src/screens/orders/OrdersScreen.tsx`  
**Problem:** Always renders `dummyOrdersForHub()` mock.  
**Fix:** Call `await orderApi.listAvailable('available', state.hubId)` on mount. Render real orders. Show `EmptyState` when list is empty.

---

### 24. Wire accept/travel/bag/nav/complete screens to API `FE`
**Files:** `src/screens/delivery/AcceptScreen.tsx`, `TravelScreen.tsx`, `BagScreen.tsx`, `CompleteScreen.tsx`  
**Problem:** All use local reducer state only. Accept and bag are never persisted to server.  
**Fix:**
- `AcceptScreen`: Call `orderApi.accept(orderId)` before dispatching local `ACCEPT_ORDER`
- `BagScreen`: Call `orderApi.getBagItems(orderId)` to get real item list
- `TravelScreen` / `NavScreen`: Call `locationApi.track(lat, lng)` on position updates
- `CompleteScreen`: The `photoScreen → confirmDelivery` path is already wired; ensure the complete summary from the API response is shown

---

### 25. Wire bulk screens to `bulkApi` `FE`
**Files:** `src/screens/bulk/*.tsx`  
**Problem:** All bulk screens use local reducer state. The 7 API calls they make return 404.  
**Fix (depends on fix #9 backend first):**
- `BulkOverviewScreen`: Call `bulkApi.getBatch()` on mount
- `BulkLoadingScreen`: Call `bulkApi.loadBag(bagCode)` per bag
- `BulkActiveScreen`: Render stop from API batch data
- `BulkVerifyScreen`: Call `bulkApi.deliverStop(stopId, { otp, photoId })`
- `BulkCompleteScreen`: Render completion summary from batch response

---

### 26. Wire float cash screens to API `FE`
**Files:** `src/screens/profile/FloatCashScreen.tsx`, `src/components/bottomSheets/DepositSheet.tsx`  
**Problem:** `FloatCashScreen` calls API but gets 404. `DepositSheet` calls `POST /picker/wallet/deposit` which doesn't exist — the correct path is `/picker/cash/deposits`.  
**Fix:** Fix the endpoint path in `riderApi.recordDeposit`. Render real data from `getCashSummary()` and `getCashTransactions()`.

---

### 27. `POST /picker/auth/logout` missing `BE`
**File:** `selorg-service/src/modules/picker/picker.routes.ts` + `picker.controller.ts`  
**Problem:** Logout only clears the client token. `PickerUser.sessionToken` stays valid for 7 days.  
**Fix:** Add `POST /picker/auth/logout`. Set `PickerUser.sessionToken = null`. Return `{ ok: true }`.

---

### 28. Support chat is a fake canned reply `FE` + `BE`
**File (FE):** `src/screens/profile/SupportScreen.tsx`  
**Problem:** The frontend fakes a canned support reply with `setTimeout(900ms)`. No real chat endpoint is called.  
**Fix (FE):** Call `supportApi.sendMessage(text)` and poll or use WebSocket for replies.  
**Fix (BE):** Extend the existing `support-chat` module (which has a `riderRouter`) to accept picker-authenticated tokens.

---

## P2 — Features Degraded / Incomplete

### 29. `GET /picker/performance` missing rider-specific fields `BE`
**File:** `selorg-service/src/modules/picker/picker.service.ts` → `getPerformance`  
**Problem:** Returns `{ totalShifts, present, absent, totalWorkedMinutes, totalOrdersCompleted }`. `ProfileScreen` shows **rating (★4.9), total trips (1,284), on-time %** — none of which are computed.  
**Fix:** Add `rating`, `totalTrips`, `onTimePercent` to the performance aggregate. Source from order completion data.

---

### 30. App config is fully hardcoded `FE`
**File:** `src/config/environment.ts`  
**Problem:** `otpLength: 4`, `codDepositLimit: 2000`, `supportPhone`, `supportEmail`, `appVersion` are all hardcoded. Cannot change without a store release.  
**Fix:** Call `GET /picker/config` on app boot (once implemented). The backend stub needs to delegate to the real `app-config` module.

---

### 31. Legal pages show empty strings `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `getLegalTerms`, `getLegalPrivacy`  
**Problem:** Return `{ terms: '' }` and `{ privacy: '' }`. Real content exists at `/customer/legal/terms|privacy`.  
**Fix:** Proxy the legal service routes. Return the sectioned document body the frontend renders as `LegalSection[] { h, b }`.

---

### 32. FAQs screen is empty `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `listFAQ`  
**Problem:** Stub returns `{ faqs: [] }`. A real FAQ module exists at `/customer/faq`.  
**Fix:** Delegate to the existing `faq.service` with `category: 'rider'`. Map `question → q`, `answer → a`.

---

### 33. Push token not stored — push notifications impossible `BE`
**File:** `selorg-service/src/modules/picker/picker.controller.ts` → `registerPushToken`  
**Problem:** Returns `{ registered: true }`. No model exists for tokens.  
**Fix:** Create a push token field on `PickerUser` or a separate `PickerPushToken` collection. Store `token`, `platform: 'ios' | 'android'`, `updatedAt`.

---

### 34. Settings toggles are local-only `FE` + `BE`
**File:** `src/screens/profile/SettingsScreen.tsx`  
**Problem:** Push notifications, location sharing, sound toggles are pure local state. Lost on reinstall.  
**Fix (FE):** Call `PUT /picker/settings/preferences` when a toggle changes.  
**Fix (BE):** Implement `GET`/`PUT /picker/settings/preferences` with a preferences model.

---

### 35. COD deposit reference generated client-side `FE`
**File:** `src/store/reducer.ts` → `CONFIRM_DEPOSIT`  
**Problem:** `depositRef = 'DP' + Math.random()...` — client-side, not auditable, not unique across restarts.  
**Fix:** Remove client-side ref generation. Use the `ref` returned by `POST /picker/cash/deposits` (fix #10).

---

## Quick Reference — File Locations

| Fix # | File to change |
|---|---|
| 1 | `src/screens/auth/LoginScreen.tsx` |
| 2 | `src/screens/auth/OtpScreen.tsx` |
| 3 | `src/services/api/client.ts` + `src/services/storage/storageService.ts` |
| 4 | `src/services/api/client.ts` |
| 5, 6 | `selorg-service/src/modules/picker/picker.controller.ts` |
| 7 | `selorg-service/src/modules/picker/picker.auth.service.ts` + `auth.middleware.ts` |
| 8 | `selorg-service/src/modules/rider/rider.routes.ts` |
| 9 | `selorg-service/src/modules/picker/picker.routes.ts` + `picker.models.ts` (new) |
| 10 | `selorg-service/src/modules/picker/picker.routes.ts` + `picker.models.ts` (new) |
| 11 | `selorg-service/src/modules/picker/picker.controller.ts` |
| 12, 13 | `selorg-service/src/modules/picker/picker.controller.ts` + `picker.auth.service.ts` |
| 14 | `selorg-service/src/modules/picker/picker.models.ts` |
| 15, 16, 17 | `selorg-service/src/modules/picker/picker.controller.ts` + `picker.service.ts` |
| 18, 19, 20 | `selorg-service/src/modules/picker/picker.routes.ts` + `picker.controller.ts` |
| 21 | `selorg-service/src/modules/picker/picker.service.ts` |
| 23 | `src/screens/orders/OrdersScreen.tsx` |
| 24 | `src/screens/delivery/AcceptScreen.tsx`, `BagScreen.tsx`, `TravelScreen.tsx` |
| 25 | `src/screens/bulk/*.tsx` |
| 26 | `src/screens/profile/FloatCashScreen.tsx` + `src/components/bottomSheets/DepositSheet.tsx` |
| 27 | `selorg-service/src/modules/picker/picker.routes.ts` + `picker.controller.ts` |
| 35 | `src/store/reducer.ts` |

---

## Suggested Team Split

| Developer | Owns |
|---|---|
| BE Dev 1 | Fix #5, #6, #7, #8 (P0 security — delivery OTP, IDOR, JWT secret, shift auth) |
| BE Dev 2 | Fix #9 (bulk backend — models + all 7 routes) |
| BE Dev 3 | Fix #10 (float cash backend), #11, #12, #13 (onboarding state + verify response) |
| BE Dev 4 | Fix #14, #15, #16, #17, #18, #21 (vehicle schema, shifts, earnings, onboarding submit) |
| FE Dev 1 | Fix #1, #2, #3, #4 (wire auth, persist token, 401 handler) |
| FE Dev 2 | Fix #23, #24 (wire order/delivery screens) + #26 (wire float cash) |
| FE Dev 3 | Fix #25 (wire bulk screens — depends on BE Dev 2 finishing first) |

---

*Full functionality report → see `FUNCTIONALITY_REPORT.md`*
