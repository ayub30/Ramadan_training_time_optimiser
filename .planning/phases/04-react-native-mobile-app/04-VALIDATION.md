---
phase: 4
slug: react-native-mobile-app
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | jest 29.x + @testing-library/react-native |
| **Config file** | mobile/jest.config.ts |
| **Quick run command** | `cd mobile && npx jest --testPathPattern="__tests__" --passWithNoTests` |
| **Full suite command** | `cd mobile && npx jest --coverage` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd mobile && npx jest --testPathPattern="__tests__" --passWithNoTests`
- **After every plan wave:** Run `cd mobile && npx jest --coverage`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 4-01-01 | 01 | 0 | REQ-U1 | unit | `cd mobile && npx jest --testPathPattern="featureBuilder"` | ❌ W0 | ⬜ pending |
| 4-01-02 | 01 | 0 | REQ-U1 | unit | `cd mobile && npx jest --testPathPattern="healthKitService"` | ❌ W0 | ⬜ pending |
| 4-02-01 | 02 | 1 | REQ-U2 | unit | `cd mobile && npx jest --testPathPattern="TrainingDial"` | ❌ W0 | ⬜ pending |
| 4-02-02 | 02 | 1 | REQ-U3 | unit | `cd mobile && npx jest --testPathPattern="FeatureSlider"` | ❌ W0 | ⬜ pending |
| 4-03-01 | 03 | 1 | REQ-U4 | unit | `cd mobile && npx jest --testPathPattern="apiService"` | ❌ W0 | ⬜ pending |
| 4-03-02 | 03 | 1 | REQ-U5 | unit | `cd mobile && npx jest --testPathPattern="weatherService"` | ❌ W0 | ⬜ pending |
| 4-04-01 | 04 | 2 | REQ-U2 | manual | N/A — HealthKit on device | N/A | ⬜ pending |
| 4-04-02 | 04 | 2 | REQ-U3 | manual | N/A — fasting window calc | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `mobile/__tests__/featureBuilder.test.ts` — stubs for REQ-U1 (feature order validation)
- [ ] `mobile/__tests__/healthKitService.test.ts` — stubs for REQ-U1 (HealthKit data extraction)
- [ ] `mobile/__tests__/TrainingDial.test.tsx` — stubs for REQ-U2 (SVG dial renders)
- [ ] `mobile/__tests__/FeatureSlider.test.tsx` — stubs for REQ-U3 (slider inputs render)
- [ ] `mobile/__tests__/apiService.test.ts` — stubs for REQ-U4 (API integration)
- [ ] `mobile/__tests__/weatherService.test.ts` — stubs for REQ-U5 (weather data fetch)
- [ ] `mobile/jest.config.ts` + `mobile/babel.config.js` — test infrastructure setup

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| HealthKit data read from Apple Health | REQ-U1 | Requires physical iPhone with HealthKit entitlement | Open app on device, grant HealthKit permissions, verify HRV/sleep/steps populate fields |
| Fasting window calculated from prayer times | REQ-U2 | Requires location + real-time prayer time API | Open app, allow location, verify fasting hours match Fajr→Maghrib window |
| Training score dial animates on result | REQ-U2 | Visual animation — not automatable in Jest | Tap predict, verify SVG arc animates to correct score |
| Dual-model results display side-by-side | REQ-U3 | Visual layout on device | Verify GBT and XGBoost scores appear side-by-side with labels |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
