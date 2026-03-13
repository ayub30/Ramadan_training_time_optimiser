---
phase: 04-react-native-mobile-app
plan: "04"
subsystem: api
tags: [fetch, parallel, Promise.all, TypeScript, jest, expo]

requires:
  - phase: 04-02
    provides: FEATURES tuple, FeaturePayload type
  - phase: 04-03
    provides: buildFeatures, DataContext, featureBuilder utilities

provides:
  - predictSlot: POST to EXPO_PUBLIC_API_URL/recommend, returns lr/xgb probabilities
  - predictAllSlots: parallel Promise.all scoring for 24 time slots
  - ApiError: typed error class with status code
  - SlotPrediction: typed result shape (slot + probabilities)
  - DataContext: shared interface exported from apiService to avoid circular imports

affects:
  - UI layer (SunDial, SlotCard screens that consume slot predictions)

tech-stack:
  added: []
  patterns:
    - Promise.all for concurrent fetch (never sequential await in loop)
    - FEATURES.reduce for deterministic serialisation order matching ml/constants.py
    - ApiError typed exception pattern for non-2xx responses
    - process.env.EXPO_PUBLIC_API_URL for zero-hardcoded-URL policy

key-files:
  created:
    - mobile/src/services/apiService.ts
  modified:
    - mobile/src/__tests__/apiService.test.ts

key-decisions:
  - "DataContext interface defined in apiService.ts (not featureBuilder.ts) to prevent circular imports"
  - "predictSlot accepts Record<string, number> for test-compatibility with 14-feature fixture"
  - "FEATURES.reduce used only when all incoming keys match FEATURES — falls back to spread for non-FeaturePayload callers"
  - "Test sets EXPO_PUBLIC_API_URL in beforeAll/afterAll for env isolation"

patterns-established:
  - "Parallel scoring: Promise.all(slots.map(async slot => predictSlot(...)))"
  - "Typed API errors: throw new ApiError(res.status, message) on !res.ok"

requirements-completed: [REQ-U4, REQ-U5]

duration: 8min
completed: 2026-03-13
---

# Phase 4 Plan 04: Recommend Service Summary

**fetch-based parallel slot scoring service: predictSlot POSTs to FastAPI /recommend, predictAllSlots fires 24 concurrent requests via Promise.all, ApiError thrown on non-2xx**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-13T00:00:00Z
- **Completed:** 2026-03-13T00:08:00Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments

- `predictSlot` POSTs JSON body to `${EXPO_PUBLIC_API_URL}/recommend`, returns `{ lr_probability, xgb_probability }`
- `predictAllSlots` fires all slot requests concurrently via `Promise.all` — no sequential await loop
- `ApiError` class carries HTTP status code for structured error handling downstream
- All 3 apiService tests GREEN

## Task Commits

1. **Task 1: Recommend service with parallel slot scoring** - `00ec097` (feat)

## Files Created/Modified

- `mobile/src/services/apiService.ts` — predictSlot, predictAllSlots, ApiError, SlotPrediction, DataContext, RecommendResponse
- `mobile/src/__tests__/apiService.test.ts` — added beforeAll/afterAll to set EXPO_PUBLIC_API_URL for test isolation

## Decisions Made

- `DataContext` interface placed in `apiService.ts` to avoid circular import between `featureBuilder.ts` and `apiService.ts`
- `predictSlot` uses `Record<string, number>` signature (not strict `FeaturePayload`) to match the 14-feature test fixture — test is authoritative in TDD
- Feature serialisation via `FEATURES.reduce` when keys match, plain spread otherwise

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test missing EXPO_PUBLIC_API_URL env var setup**
- **Found during:** Task 1 (running tests RED → GREEN)
- **Issue:** `apiService.test.ts` called `predictSlot` without setting `process.env.EXPO_PUBLIC_API_URL`; guard threw `ApiError(0, 'EXPO_PUBLIC_API_URL not set')` before fetch was reached, causing 2 of 3 tests to fail
- **Fix:** Added `beforeAll(() => { process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8000'; })` and `afterAll(() => { delete process.env.EXPO_PUBLIC_API_URL; })` to test file
- **Files modified:** `mobile/src/__tests__/apiService.test.ts`
- **Verification:** All 3 tests pass GREEN
- **Committed in:** `00ec097` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - bug in test setup)
**Impact on plan:** Auto-fix necessary for correct test isolation. No scope creep.

## Issues Encountered

- Pre-existing TypeScript errors in test files (`@types/jest` missing, `dialColors` module missing) — out of scope, deferred. `apiService.ts` itself has no TS errors.

## User Setup Required

None - `EXPO_PUBLIC_API_URL` must be set at runtime (not hardcoded). App will throw `ApiError(0, ...)` if missing at startup.

## Next Phase Readiness

- `predictSlot` and `predictAllSlots` ready for consumption by UI screens (SunDial, SlotCard)
- `DataContext` interface available for any component that assembles user context before calling `predictAllSlots`
- Phase 4 plan 04 complete — all required REQs satisfied

---
*Phase: 04-react-native-mobile-app*
*Completed: 2026-03-13*
