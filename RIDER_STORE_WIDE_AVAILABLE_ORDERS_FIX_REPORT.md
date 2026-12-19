# Rider Store-Wide Available Orders Fix Report

**Project:** `selorg-rider-app` only  
**Date:** 2026-11-26  
**Business rule preserved:** After HSD handover, **all** eligible online riders of the **same dark store** see the same available order; **first accept wins**; no single-rider auto-assign.

---

## 1. Root cause

### Primary (backend — not modified)

1. Offers are created at HSD picker accept with short `offerExpiresAt` (~60s).
2. Packing usually exceeds that TTL.
3. `completeHandover` sets `riderStage: 'offered'` and emits `order:ready_for_dispatch`, but does **not**:
   - renew `offerExpiresAt`, or
   - call `broadcastOfferToHub` / `tryAutoAssignRiderForOrder`.
4. `GET /picker/shared-orders/assignorders` uses `availableOrdersFilter`, which **drops** `riderStage: 'offered'` rows when `offerExpiresAt` is in the past.
5. Manual Admin assign works because it sets `pickerId` and pushes `order:assigned` to one rider — bypassing the open-offer list.

**Result:** Every Adyar rider’s app can refresh correctly and still receive an **empty** available list until the offer sweeper (~30s) re-arms TTL (or ops assigns manually). The Rider App cannot invent offers the API does not return.

### Secondary (Rider App — fixed in this pass)

| Gap | Impact |
|-----|--------|
| `goOnline` did not refresh `assignorders` | Online riders kept empty/stale Available until socket or Orders tab |
| `order:taken` cleared popup only, not `state.orders` | Losers kept dead Available cards after another rider accepted |
| Accept did not mark `assignedToMe` / `riderStage` | Winner’s order could vanish from Available without appearing in My Orders until poll |
| No global online poll; AppState resume did not refresh orders | Missed handover/sweeper events while on Home or backgrounded |
| Default list `limit=20` | Busy hubs could truncate open offers |
| Possible duplicate ids in local list | Duplicate Available cards |

Client selectors do **not** incorrectly drop valid open offers when the API returns them. Hub matching for the list is **server-side** (`currentLocationId` / `offerHubKey`); the app does not send a client hub override that would hide same-store orders.

---

## 2. Files changed (Rider App only)

### This task
- `src/components/system/RiderRealtimeServices.tsx` — `order:taken` list prune + refetch; AppState order refresh; 15s global online poll; FCM taken handling
- `src/store/RiderContext.tsx` — `goOnline` emits `rider:orders_refresh`; `goOffline` drops open offers from local state
- `src/store/reducer.ts` — `ACCEPT_ORDER` / activate marks `assignedToMe` + `riderStage: 'accepted'`
- `src/services/api/orderApi.ts` — `limit=50`, `dedupeOrdersById`
- `src/screens/orders/OrdersScreen.tsx` — 15s focus poll (aligned with global)
- `src/screens/delivery/IncomingOrderScreen.tsx` — prune list on `ORDER_ALREADY_ASSIGNED` / cancel
- `__tests__/orderListDedupe.test.ts` — dedupe unit tests

### Prior related mitigations (still in tree; see `RIDER_APP_FIX_AND_REGRESSION_REPORT.md`)
- Global `order:ready_for_dispatch` / handover refresh in `RiderRealtimeServices`
- Orders-tab `isOnline` resync before fetch

### Not modified
- `selorg-service/**`, Customer / Picker / HSD / Admin apps

---

## 3. API endpoints used

| Purpose | Endpoint |
|---------|----------|
| Store-wide + mine list | `GET /picker/shared-orders/assignorders?scope=all&page=1&limit=50` |
| Accept (first-wins) | `PUT /picker/shared-orders/:id/status` `{ "status": "accepted" }` |
| Go online / offline | `POST /picker/shifts/go-online`, `go-offline` |
| Online flag sync | `GET /picker/dashboard/today` |

No mock data, fake assignment, or hardcoded rider/store IDs.

---

## 4. Socket.IO events used

| Event | Rider App behavior |
|-------|--------------------|
| `order:ready_for_dispatch` / `order.handed_over` / `order.hhd_scanned` / `order.picked` | Global `assignorders` refresh; optional incoming popup if API returns open offer |
| `order:assigned` | Incoming popup (online only) + list refresh — **hub-wide open offer**, not exclusive assign |
| `order:taken` | Drop incoming + remove from Available + refetch |
| `order:status` (cancelled) | Clear held/incoming order |
| `reconnect` | Full list refresh |
| FCM `order:taken` / `order:assigned` | Same as socket paths |

---

## 5. Store matching verification

| Check | Result |
|-------|--------|
| List hub filter | Server `riderHubClause(offerHubKey)` vs rider `currentLocationId` — client does not override |
| Client hubId on wire | Not sent (by design); profile hub used server-side |
| Socket hub room | `subscribe:hub` with `epHubId \|\| obHub` |
| Cross-store visibility | Enforced by backend list filter — app does not broaden hub |
| Offline available offers | Server demotes `scope=all` → `mine`; app clears open offers on `goOffline` |

---

## 6. Five-rider test results

**Scenario required:** Adyar riders A–E online; HSD handover; all five see Order #1001; C accepts; others lose the card; duplicate accept blocked.

| Step | Result |
|------|--------|
| Code paths for multi-rider visibility + first-accept-wins | **Implemented** (audit + unit tests) |
| Live 5-rider staging run (real order → HSD → 5 apps) | **Blocked** — no multi-device staging session in this run |
| Claim: “all five apps display the order after packing” | **Not claimed fixed** while backend leaves expired `offerExpiresAt` after handover |

**Honest dependency:** With expired offers, all five apps can refresh correctly and still show **zero** available orders until sweeper/admin. Rider App fixes maximize visibility **when** `assignorders` returns open offers and remove stale cards after accept.

---

## 7. Duplicate acceptance results

| Check | Result |
|-------|--------|
| Accept uses existing conditional claim API | **Passed** (code) |
| `ORDER_ALREADY_ASSIGNED` UI + list prune | **Passed** (code) |
| `order:taken` removes Available row | **Passed** (code) |
| Live race between two devices | **Blocked** (needs staging) |

Backend `acceptOrder` still enforces `pickerId: null` + `riderStage: 'offered'` — not bypassed.

---

## 8. Regression results

| Area | Result |
|------|--------|
| `npm run typecheck` | **Passed** |
| `npm test` | **Passed** — 6 suites, 20 tests |
| ESLint (touched order files) | **Passed** — 0 errors |
| Offline → go online refresh | **Passed** (code: emit `rider:orders_refresh`) |
| Background → foreground refresh | **Passed** (code: AppState → `refreshOrdersFromServer`) |
| Socket reconnect refresh | **Passed** (code) |
| Global 15s poll while online | **Passed** (code) |
| Accept → My Orders optimistic | **Passed** (code: reducer) |
| Pickup/delivery workflow | **Not device-tested** this run |
| Android APK build | **Blocked** (prior Gradle download timeout; not re-run) |
| E2E suite | **None** in repo |

### Counts (this task)

| Status | Count |
|--------|-------|
| Passed | Typecheck + 20 Jest tests + lint (0 errors) + code-level acceptance-path checks |
| Failed | 0 in automated suite |
| Blocked | Live 5-rider E2E, cross-store device test, APK build, full pickup/delivery device pass |

---

## 9. Build results

| Command | Result |
|---------|--------|
| `npm run typecheck` | Pass |
| `npm test` | Pass (20/20) |
| ESLint | Pass (0 errors) |
| Android `assembleDebug` | Blocked / not re-attempted this pass |

---

## 10. Remaining backend dependencies

**Required for reliable post-handover store-wide visibility (document only — do not apply here):**

In `selorg-service` `fulfillment.service.ts` → `completeHandover`, for unassigned orders:

1. Set `offerExpiresAt = now + OFFER_TTL_MS` (same TTL as early offer path).
2. Call `tryAutoAssignRiderForOrder(claimed)` **or** `broadcastOfferToHub` so every online eligible rider at that hub gets `order:assigned` and `assignorders` returns the row.

Optional hardening:

- Scope `listOnlineRiderIds` / sweeper to the order’s `offerHubKey` (same dark store only) for push targeting (list filter is already hub-scoped).
- Prefer offer creation/renewal at **handover** rather than only at HSD picker accept.

Until that lands, ops may still need Admin assign or wait for the offer sweeper when TTL expired during packing.

---

## 11. Confirmation

- Rider App only modified.
- Open-offer / first-accept-wins business logic preserved (no exclusive auto-assign).
- No mock available orders, no fake APIs, no hardcoded hub/rider IDs.
- Customer-selected hub / other apps unchanged.
- **Do not treat UI refresh alone as a full fix** for post-packing visibility while backend leaves expired offers out of `assignorders`.
