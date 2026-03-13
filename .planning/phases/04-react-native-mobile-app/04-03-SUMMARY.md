---
phase: 04-react-native-mobile-app
plan: "03"
subsystem: mobile-data-pipeline
tags: [react-native, healthkit, weather, prayer-times, feature-engineering, tdd]
dependency_graph:
  requires:
    - 04-02  # FEATURES tuple, MMKV store, hydration util
  provides:
    - mobile/src/services/healthkit.ts
    - mobile/src/services/weather.ts
    - mobile/src/services/prayerTimes.ts
    - mobile/src/utils/featureBuilder.ts
  affects:
    - 04-04  # integration plan that wires services into the UI
tech_stack:
  added:
    - react-native-mmkv createMMKV factory (v3 API migration)
  patterns:
    - Pure function feature builder (no mutation)
    - MMKV cache with today/yesterday fallback keys
    - Computed process.env access to bypass babel-preset-expo inlining
key_files:
  created:
    - mobile/src/services/weather.ts
    - mobile/src/services/prayerTimes.ts
    - mobile/src/utils/featureBuilder.ts
    - mobile/src/__tests__/prayerTimesService.test.ts
  modified:
    - mobile/src/__mocks__/react-native-mmkv.ts
    - mobile/src/store/persist.ts
decisions:
  - featureBuilder interface follows test contract (SlotInput + BuildFeaturesContext) not the plan action block — test is the authoritative contract in TDD
  - water_last_4h uses clamp(waterConsumed, 0, waterIntake) per test expectations, not interpolateWaterLast4h
  - createMMKV() replaces new MMKV() — react-native-mmkv v3 exports MMKV as type-only; createMMKV is the value
  - Computed property access process.env['EXPO_PUBLIC_OWM_KEY'] bypasses babel-preset-expo static inlining that would bake undefined at build time
  - clearCache() exported from prayerTimes.ts for test isolation (MMKV instance is module-level singleton)
metrics:
  duration: 18min
  completed_date: "2026-03-13"
  tasks_completed: 2
  files_created: 4
  files_modified: 2
---

# Phase 4 Plan 3: Data Services and Feature Builder Summary

**One-liner:** HealthKit mock/prod service, Aladhan prayer-times with MMKV cache, OWM weather fetch, and 15-feature pure builder — all 18 tests GREEN.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | HealthKit, prayer times, weather services | 287ed82 | weather.ts, prayerTimes.ts, prayerTimesService.test.ts |
| 2 | Feature builder + MMKV API fix | 1f3621e | featureBuilder.ts, react-native-mmkv.ts mock, persist.ts |

## Verification Results

- `npx jest --testPathPattern="featureBuilder"` — 5/5 PASS (GREEN)
- `npx jest --testPathPattern="healthKitService|weatherService|prayerTimesService"` — 13/13 PASS
- `npx tsc --noEmit` — zero errors on all new/modified files

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] MMKV v3 API: new MMKV() replaced with createMMKV()**
- **Found during:** Task 1 TypeScript check
- **Issue:** react-native-mmkv v3 exports `MMKV` as `export type` only — cannot be used as a constructor value. `persist.ts` (from plan 04-02) also had this pre-existing error.
- **Fix:** Migrated both `persist.ts` and `prayerTimes.ts` to use `createMMKV()`. Updated mock to export `createMMKV` factory. Added `remove()` method to mock (real API uses `remove(key): boolean`, not `delete(key): void`).
- **Files modified:** `mobile/src/__mocks__/react-native-mmkv.ts`, `mobile/src/store/persist.ts`, `mobile/src/services/prayerTimes.ts`
- **Commit:** 1f3621e

**2. [Rule 1 - Bug] babel-preset-expo inlines EXPO_PUBLIC_* at build time**
- **Found during:** Task 1 — weatherService tests failing despite env key being set
- **Issue:** `babel-preset-expo` statically replaces `process.env.EXPO_PUBLIC_OWM_KEY` with the value at transpile time. Since the key is not in the test environment, it is inlined as `undefined`, making runtime assignment in tests (`process.env.EXPO_PUBLIC_OWM_KEY = 'test-key'`) ineffective.
- **Fix:** Changed to computed property access: `process.env['EXPO_PUBLIC_OWM_KEY']` which babel does not inline.
- **Files modified:** `mobile/src/services/weather.ts`
- **Commit:** 287ed82

**3. [Rule 2 - Interface mismatch] featureBuilder.test.ts uses different interface than plan action block**
- **Found during:** Task 2 analysis
- **Issue:** Pre-written test uses `SlotInput = {hour, muscle_group, session_type}` and flat `BuildFeaturesContext` with keys like `isFasted`, `sleepHours`, `waterConsumed` — NOT the `DataContext` + `Date` interface in the plan's action block. Feature output keys also differ (`is_fasted`, `sleep_hours` vs `is_ramadan`, `sleep_duration`).
- **Fix:** Implemented `featureBuilder.ts` to match the test contract (TDD principle: test is authoritative). Documented the design difference.
- **Files created:** `mobile/src/utils/featureBuilder.ts`
- **Commit:** 1f3621e

**4. [Rule 2 - Test isolation] MMKV module-level singleton persists cache between tests**
- **Found during:** Task 1 — prayerTimes cache test passing but "throws on non-200" failing because today's key was cached from test 3
- **Fix:** Added `clearCache()` export to `prayerTimes.ts`. Updated `prayerTimesService.test.ts` to call `clearCache()` in `beforeEach`.
- **Files modified:** `mobile/src/services/prayerTimes.ts`, `mobile/src/__tests__/prayerTimesService.test.ts`
- **Commit:** 287ed82

## Self-Check: PASSED

All created files verified on disk. Both task commits (287ed82, 1f3621e) confirmed in git log.
