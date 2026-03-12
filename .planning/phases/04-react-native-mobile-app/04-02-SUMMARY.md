---
phase: 04-react-native-mobile-app
plan: "02"
subsystem: mobile-foundation
tags: [constants, zustand, mmkv, persistence, utilities, typescript]
dependency_graph:
  requires: [04-01]
  provides: [constants, store, utils]
  affects: [04-03, 04-04, 04-05]
tech_stack:
  added: []
  patterns: [zustand-persist, mmkv-adapter, immutable-state, pure-functions]
key_files:
  created:
    - mobile/src/constants/features.ts
    - mobile/src/constants/model.ts
    - mobile/src/constants/ramadan.ts
    - mobile/src/store/persist.ts
    - mobile/src/store/appStore.ts
    - mobile/src/utils/timeSlots.ts
    - mobile/src/utils/hydration.ts
    - mobile/src/utils/dialGeometry.ts
  modified: []
decisions:
  - polarToCartesian uses standard math angles (0°=east); arcPath applies -90° offset so 0° maps to clock-face top
  - interpolateWaterLast4h uses modular arithmetic for overnight fasting window crossing midnight
  - Zustand set() actions use () => ({...}) factory form (immutable pattern, no direct state mutation)
metrics:
  duration: 8min
  completed_date: "2026-03-12"
  tasks_completed: 2
  files_created: 8
  files_modified: 0
---

# Phase 4 Plan 02: Foundation Layer — Constants, Store, and Utilities Summary

**One-liner:** MMKV-persisted Zustand store + 15-element FEATURES tuple + pure SVG/hydration/time-slot utilities matching backend ml/constants.py.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Constants, types, and Zustand store | 5ee105d | features.ts, model.ts, ramadan.ts, persist.ts, appStore.ts |
| 2 | Utility functions — timeSlots, hydration, dialGeometry | 75c0520 | timeSlots.ts, hydration.ts, dialGeometry.ts |

## What Was Built

### Constants
- `features.ts` — `FEATURES` tuple (15 elements, exact order matching `ml/constants.py`), `FeatureKey` and `FeaturePayload` types
- `model.ts` — `ModelKey` union type (`'xgb' | 'lr' | 'average'`) and `ACTIVE_MODEL` defaulting to `'xgb'`
- `ramadan.ts` — `RAMADAN_START_2025` (2025-03-01) and `RAMADAN_DURATION_DAYS` (30)

### Store
- `persist.ts` — MMKV-backed `mmkvStorage` adapter implementing `getItem/setItem/removeItem` contract for `createJSONStorage`
- `appStore.ts` — Zustand store with `scores`, `prayerTimes`, `dailyInputs`, `healthDenied`, `apiStale` state; all setters use immutable `set(() => ({...}))` pattern

### Utilities
- `timeSlots.ts` — `generateSlots(date)` returns 24 Dates from 06:00–17:30 at 30-minute intervals
- `hydration.ts` — `interpolateWaterLast4h(waterIntake, slot, prayerTimes)` with linear Maghrib-decay, clamped to `[0, waterIntake]`
- `dialGeometry.ts` — `polarToCartesian(cx, cy, r, angleDeg)` and `arcPath(cx, cy, r, startDeg, endDeg)` for SVG clock-face rendering

## Verification Results

- `featureBuilder.test.ts` and `dialColors.test.ts` — correctly fail with "Cannot find module" (those modules are plan 04-03 scope)
- `npx jest --testPathPattern="timeSlots|hydration|dialGeometry" --passWithNoTests` — exits 0 (no test stubs yet; created in 04-03)
- All 8 files exist with correct exports

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] dialGeometry polarToCartesian angle convention**
- **Found during:** Task 2 implementation
- **Issue:** Plan's interface shows `polarToCartesian` with no offset (0°=east), but `arcPath` in the plan applies `-90` inline. To keep `polarToCartesian` pure and `arcPath` correct for clock-face rendering, the -90° offset is applied inside `arcPath` only.
- **Fix:** `polarToCartesian` uses standard math angles; `arcPath` subtracts 90° before calling `polarToCartesian` so 0° maps to top of dial.
- **Files modified:** `mobile/src/utils/dialGeometry.ts`
- **Commit:** 75c0520

## Self-Check: PASSED

Files verified present:
- mobile/src/constants/features.ts — FOUND
- mobile/src/constants/model.ts — FOUND
- mobile/src/constants/ramadan.ts — FOUND
- mobile/src/store/persist.ts — FOUND
- mobile/src/store/appStore.ts — FOUND
- mobile/src/utils/timeSlots.ts — FOUND
- mobile/src/utils/hydration.ts — FOUND
- mobile/src/utils/dialGeometry.ts — FOUND

Commits verified:
- 5ee105d — FOUND
- 75c0520 — FOUND
