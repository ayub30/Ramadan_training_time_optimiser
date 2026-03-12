---
phase: 04-react-native-mobile-app
plan: "01"
subsystem: mobile
tags: [expo, react-native, jest, tdd, typescript, scaffolding]
dependency_graph:
  requires: []
  provides:
    - mobile/jest.config.ts
    - mobile/src/__mocks__/react-native-health.ts
    - mobile/src/__mocks__/react-native-mmkv.ts
    - mobile/src/__tests__/featureBuilder.test.ts
    - mobile/src/__tests__/dialColors.test.ts
    - mobile/src/__tests__/OnboardingSheet.test.tsx
    - mobile/src/__tests__/SunDial.test.tsx
    - mobile/src/__tests__/SlotCard.test.tsx
    - mobile/src/__tests__/apiService.test.ts
  affects: []
tech_stack:
  added:
    - Expo SDK 55 (blank-typescript template)
    - expo-dev-client
    - react-native-health (HealthKit)
    - react-native-svg
    - react-native-reanimated
    - react-native-gesture-handler
    - "@gorhom/bottom-sheet@5"
    - zustand
    - react-native-mmkv
    - expo-location
    - expo-constants
    - dayjs
    - jest-expo
    - "@testing-library/react-native"
    - react-native-worklets (Reanimated peer dep)
  patterns:
    - TDD RED: test stubs import from non-existent paths to confirm failure
    - moduleNameMapper for native module mocks
    - In-memory Map-backed MMKV mock
    - Conditional Babel plugin exclusion via process.env.NODE_ENV
key_files:
  created:
    - mobile/package.json
    - mobile/app.json
    - mobile/tsconfig.json
    - mobile/babel.config.js
    - mobile/jest.config.ts
    - mobile/src/__mocks__/react-native-health.ts
    - mobile/src/__mocks__/react-native-mmkv.ts
    - mobile/src/__mocks__/react-native-worklets-plugin.js
    - mobile/src/__tests__/featureBuilder.test.ts
    - mobile/src/__tests__/dialColors.test.ts
    - mobile/src/__tests__/OnboardingSheet.test.tsx
    - mobile/src/__tests__/SunDial.test.tsx
    - mobile/src/__tests__/SlotCard.test.tsx
    - mobile/src/__tests__/apiService.test.ts
  modified:
    - mobile/babel.config.js (Reanimated plugin conditional on NODE_ENV)
decisions:
  - react-native-worklets installed as runtime dep (required by Reanimated v3 babel plugin even in test env)
  - Reanimated mocked via moduleNameMapper using official react-native-reanimated/mock.js
  - jest and ts-node installed manually (not included by jest-expo template)
  - babel-preset-expo installed as devDependency (missing from template when running jest directly)
  - legacy-peer-deps flag used throughout (RNTL peer dep conflict with jest-expo)
metrics:
  duration: 6min
  completed: "2026-03-12T19:23:21Z"
  tasks: 2
  files: 14
---

# Phase 4 Plan 01: Expo Scaffold and TDD RED Test Harness Summary

Expo TypeScript project scaffolded in `mobile/` with all runtime and dev dependencies installed, Jest configured with native module mocks, and 6 failing TDD RED test stubs covering all five phase requirements.

## Tasks Completed

| Task | Description | Commit |
|------|-------------|--------|
| 1 | Scaffold Expo TypeScript project and install all dependencies | 7992bc7 |
| 2 | Jest config, native module mocks, and RED test stubs | c052807 |

## What Was Built

- **Expo project**: `mobile/` directory with blank-typescript template, SDK 55
- **All runtime deps installed**: react-native-health, react-native-svg, react-native-reanimated, react-native-gesture-handler, @gorhom/bottom-sheet@5, zustand, react-native-mmkv, expo-location, expo-constants, dayjs, expo-dev-client
- **Jest test harness**: jest.config.ts with jest-expo preset, moduleNameMapper for native modules, transformIgnorePatterns for RN ecosystem
- **Native module mocks**: react-native-health (stub callbacks), react-native-mmkv (in-memory Map), react-native-reanimated (official mock.js)
- **6 failing RED test stubs**: featureBuilder (REQ-U1), dialColors (REQ-U3), OnboardingSheet (REQ-U2), SunDial (REQ-U3), SlotCard (REQ-U4), apiService (REQ-U5)
- **RED state confirmed**: `npx jest` exits non-zero with "Cannot find module" for all 6 suites

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Missing `jest` package**
- **Found during:** Task 2 — jest-expo delegates to jest but doesn't install it
- **Fix:** `npm install --save-dev jest`
- **Commit:** c052807

**2. [Rule 3 - Blocking] Missing `ts-node` for TypeScript jest config**
- **Found during:** Task 2 — jest requires ts-node to parse jest.config.ts
- **Fix:** `npm install --save-dev ts-node`
- **Commit:** c052807

**3. [Rule 3 - Blocking] Missing `babel-preset-expo`**
- **Found during:** Task 2 — not included in node_modules path accessible to jest
- **Fix:** `npm install --save-dev babel-preset-expo`
- **Commit:** c052807

**4. [Rule 3 - Blocking] `react-native-worklets/plugin` missing (Reanimated v3 peer dep)**
- **Found during:** Task 2 — Reanimated's Babel plugin imports worklets which wasn't installed
- **Fix:** `npm install react-native-worklets`; added Reanimated official mock to moduleNameMapper
- **Commit:** c052807

**5. [Rule 2 - Missing] `@testing-library/react-native/extend-expect` path obsolete in v12+**
- **Found during:** Task 2 — setupFilesAfterEnv path not found
- **Fix:** Removed from setupFilesAfterEnv (auto-imported in v12+)
- **Commit:** c052807

**6. [Rule 2 - Missing] `--legacy-peer-deps` required throughout**
- **Found during:** Task 2 — RNTL peer dep conflict with jest-expo
- **Fix:** Applied `--legacy-peer-deps` to all npm install commands
- **Commit:** c052807

## Decisions Made

- `react-native-worklets` installed as a runtime dependency — Reanimated's Babel plugin loads it at compile time and it cannot be excluded from the jest transform pipeline without breaking the preset
- Reanimated mapped to its official `mock.js` via `moduleNameMapper` — avoids the need to configure complex Reanimated jest setup
- `expo prebuild` deferred — native build setup requires Xcode and is a separate manual step

## Self-Check: PASSED

All created files verified present:
- mobile/jest.config.ts: FOUND
- mobile/src/__mocks__/react-native-health.ts: FOUND
- mobile/src/__mocks__/react-native-mmkv.ts: FOUND
- mobile/src/__tests__/featureBuilder.test.ts: FOUND
- mobile/src/__tests__/dialColors.test.ts: FOUND
- mobile/src/__tests__/OnboardingSheet.test.tsx: FOUND
- mobile/src/__tests__/SunDial.test.tsx: FOUND
- mobile/src/__tests__/SlotCard.test.tsx: FOUND
- mobile/src/__tests__/apiService.test.ts: FOUND

Commits verified:
- 7992bc7: chore(04-01): scaffold Expo TypeScript project and install all dependencies
- c052807: test(04-01): Jest config, native module mocks, and RED test stubs
