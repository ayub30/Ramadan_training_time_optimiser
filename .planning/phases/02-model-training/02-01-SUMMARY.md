---
phase: 02-model-training
plan: 01
subsystem: testing
tags: [scikit-learn, xgboost, pytest, tdd, logistic-regression]

requires:
  - phase: 01-data-preparation
    provides: prepare_pipeline, constants (FEATURES, CSV_PATH, NORMALISATION_DIVISORS)

provides:
  - Model training constants (MODELS_DIR, LR_MODEL_PATH, XGB_MODEL_PATH, RANDOM_STATE, TEST_SIZE)
  - TDD RED test suite for ml/train_models.py (10 tests covering REQ-M1 through REQ-M6)
  - Shared pytest fixtures (sample_features, sample_target, tmp_model_dir)

affects: [02-model-training plan 02]

tech-stack:
  added: [scikit-learn>=1.8.0, xgboost>=3.2.0]
  patterns: [TDD RED before implementation, @pytest.mark.integration for real-data tests, monkeypatch for path constants in save/load tests]

key-files:
  created:
    - tests/conftest.py
    - tests/test_train_models.py
  modified:
    - ml/constants.py

key-decisions:
  - "monkeypatch used for LR_MODEL_PATH/XGB_MODEL_PATH in save/load tests to avoid filesystem side effects"
  - "@pytest.mark.integration marks accuracy threshold tests that require real CSV data"
  - "sample_features/sample_target use np.random.default_rng(42) for reproducible synthetic data"

patterns-established:
  - "Integration tests marked with @pytest.mark.integration and use prepare_pipeline with real CSV"
  - "Save/load tests use tmp_model_dir fixture + monkeypatch to isolate filesystem"

requirements-completed: [REQ-NF2]

duration: 8min
completed: 2026-03-10
---

# Phase 2 Plan 1: Model Training TDD RED Summary

**TDD RED suite for scikit-learn LR and XGBoost train/evaluate/save/load contract, with shared fixtures and model path constants added to constants.py**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-10T01:38:00Z
- **Completed:** 2026-03-10T01:46:00Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- Added 5 model training constants to ml/constants.py (MODELS_DIR, LR_MODEL_PATH, XGB_MODEL_PATH, RANDOM_STATE, TEST_SIZE)
- Installed scikit-learn>=1.8.0 and xgboost>=3.2.0 into .venv
- Created tests/conftest.py with sample_features, sample_target, tmp_model_dir fixtures
- Created tests/test_train_models.py with 10 RED tests covering all REQ-M* requirements

## Task Commits

Each task was committed atomically:

1. **Task 1: Add model-training constants** - `74078ef` (feat)
2. **Task 2: Write TDD RED test suite and shared fixtures** - `877878d` (test)

## Files Created/Modified

- `ml/constants.py` - Added MODELS_DIR, LR_MODEL_PATH, XGB_MODEL_PATH, RANDOM_STATE, TEST_SIZE
- `tests/conftest.py` - Shared fixtures: sample_features (50 rows, 14 cols), sample_target (50 binary), tmp_model_dir
- `tests/test_train_models.py` - 10 tests: train LR/XGB, evaluate metrics, save/load files, accuracy thresholds, constants import check

## Decisions Made

- monkeypatch used for path constants in save/load tests to avoid test filesystem side effects
- Integration tests (accuracy threshold) marked with @pytest.mark.integration and use real CSV via prepare_pipeline
- np.random.default_rng(42) used for reproducible synthetic fixtures (consistent with project RANDOM_STATE=42)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 02 can now implement ml/train_models.py against this test contract
- All 10 tests are RED (ImportError on ml.train_models) — GREEN requires implementing: train_logistic_regression, train_xgboost, evaluate_model, save_lr_model, save_xgb_model, load_lr_model, load_xgb_model
- Existing test_prepare_data.py tests remain GREEN (12 passed)

---
*Phase: 02-model-training*
*Completed: 2026-03-10*
