# Roadmap — Ramadan Workout Recommendation System

## Milestone 1: MVP

### Phase 1: Data Preparation
**Goal:** Load CSV, normalise features for LR, split into X/y, output clean arrays.
**Requirements:** REQ-D1, REQ-D2, REQ-D3, REQ-D4, REQ-D5, REQ-NF1, REQ-NF2, REQ-NF3, REQ-NF4
**Plans:** 2/2 plans complete
**Deliverables:**
- ml/constants.py — feature lists, normalisation divisors
- ml/prepare_data.py — load, normalise, split functions
- tests/test_prepare_data.py — unit tests

Plans:
- [x] 01-01-PLAN.md — Project scaffolding, constants, and TDD test suite (RED)
- [x] 01-02-PLAN.md — Implement prepare_data.py (GREEN) and coverage gate

### Phase 2: Model Training
**Goal:** Train Logistic Regression and XGBoost, evaluate accuracy, serialise to disk.
**Requirements:** REQ-M1, REQ-M2, REQ-M3, REQ-M4, REQ-M5, REQ-M6, REQ-NF1, REQ-NF2
**Plans:** 2/2 plans complete
**Deliverables:**
- ml/train_models.py — training, evaluation, save/load functions
- ml/models/ — saved model artefacts (LR 73.2%, XGB 78.9%)
- tests/test_train_models.py — unit tests

Plans:
- [x] 02-01-PLAN.md — TDD RED: constants additions, test suite, and shared fixtures
- [x] 02-02-PLAN.md — TDD GREEN: implement train_models.py, train and serialise models

### Phase 3: FastAPI Backend
**Goal:** Serve both models via REST API with input validation and health check.
**Requirements:** REQ-A1, REQ-A2, REQ-A3, REQ-A4, REQ-A5, REQ-A6, REQ-NF1, REQ-NF2
**Plans:** 3/3 plans complete
**Deliverables:**
- api/schemas.py — Pydantic request/response models
- api/main.py — FastAPI server with full LR + XGBoost inference
- tests/test_api.py — integration tests (7 tests, 96% api/ coverage)

Plans:
- [x] 03-01-PLAN.md — TDD RED: install deps, asyncio_mode config, test stubs (all failing)
- [x] 03-02-PLAN.md — Schemas + /health + CORS (4 of 7 tests GREEN)
- [x] 03-03-PLAN.md — /recommend inference, model singletons, coverage gate (all GREEN)

### Phase 4: React Native Mobile App
**Goal:** Expo iOS app with full-circle sun dial showing per-slot XGBoost workout scores, prayer time markers, daily onboarding sheet, and slot summary cards.
**Requirements:** REQ-U1, REQ-U2, REQ-U3, REQ-U4, REQ-U5
**Plans:** 6/7 plans complete (07 at checkpoint)
**Deliverables:**
- mobile/ — Expo TypeScript project (iOS-first, expo-dev-client)
- SunDial SVG component — 24 arc segments, prayer markers, top-3 highlights
- OnboardingSheet — daily suhoor carb + water intake capture
- SlotCard — tapped slot summary with natural language description
- Services — HealthKit, prayer times (Aladhan), weather (OWM), feature builder, API recommend

Plans:
- [x] 04-01-PLAN.md — Expo scaffold, Jest config, native module mocks, RED test stubs (Wave 0)
- [ ] 04-02-PLAN.md — Constants, Zustand store, MMKV persistence, utility functions (Wave 1)
- [ ] 04-03-PLAN.md — HealthKit, prayer times, weather services + feature builder (Wave 2)
- [ ] 04-04-PLAN.md — API recommend service with parallel slot scoring (Wave 2)
- [ ] 04-05-PLAN.md — SunDial SVG component, DialSegment, PrayerMarker, color coding (Wave 3)
- [ ] 04-06-PLAN.md — OnboardingSheet + SlotCard overlay components (Wave 3)
- [~] 04-07-PLAN.md — App.tsx integration wiring + human verify checkpoint (Wave 4) [tasks 1+2 done, checkpoint pending]
