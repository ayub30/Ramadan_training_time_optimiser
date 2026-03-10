---
phase: 01-data-preparation
plan: 01
subsystem: data
tags: [python, pytest, tdd, pandas, numpy, constants]

requires: []
provides:
  - "Python package structure (ml/, tests/)"
  - "Constants: FEATURES, TARGET, NORMALISATION_DIVISORS, PASSTHROUGH_FEATURES, CSV_PATH, DROP_COLUMNS"
  - "Failing test suite (12 tests) defining data preparation contract"
  - "requirements.txt and pyproject.toml with pytest config"
affects: [01-data-preparation]

tech-stack:
  added: [pandas, numpy, pytest, pytest-cov]
  patterns: [tdd-red-phase, immutable-tuples-for-constants, virtual-environment]

key-files:
  created:
    - ml/constants.py
    - tests/test_prepare_data.py
    - requirements.txt
    - pyproject.toml
    - ml/__init__.py
    - tests/__init__.py
    - .gitignore
  modified: []

key-decisions:
  - "Used tuples for immutable sequences (FEATURES, PASSTHROUGH_FEATURES, DROP_COLUMNS) per REQ-NF4"
  - "Dict for NORMALISATION_DIVISORS (module-level constant, acceptable immutability)"
  - "Virtual environment (.venv) for dependency isolation"

patterns-established:
  - "TDD RED phase: write tests before implementation, verify import failure"
  - "Constants-first: all feature names and config in ml/constants.py"
  - "Immutable data structures for configuration constants"

requirements-completed: [REQ-D1, REQ-D2, REQ-D3, REQ-D4, REQ-D5, REQ-NF2, REQ-NF3, REQ-NF4]

duration: 4min
completed: 2026-03-10
---

# Phase 1 Plan 1: Project Scaffolding and TDD Test Suite Summary

**Python package scaffolding with 14-feature constants module and 12 failing tests defining the data preparation contract**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-10T01:30:03Z
- **Completed:** 2026-03-10T01:34:00Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Created Python package structure with ml/ and tests/ modules
- Defined all constants (FEATURES x14, NORMALISATION_DIVISORS x9, PASSTHROUGH_FEATURES x5) using immutable types
- Wrote 12 failing tests covering load_data, normalise, split_features_target, prepare_pipeline, immutability, and constants usage

## Task Commits

Each task was committed atomically:

1. **Task 1: Project scaffolding and constants** - `3913b34` (feat)
2. **Task 2: Write failing test suite (RED phase)** - `792cdb7` (test)

## Files Created/Modified
- `ml/constants.py` - All feature names, normalisation divisors, file paths, drop columns
- `ml/__init__.py` - Package marker
- `tests/test_prepare_data.py` - 12 failing tests for data preparation functions
- `tests/__init__.py` - Package marker
- `requirements.txt` - pandas, numpy, pytest, pytest-cov
- `pyproject.toml` - Pytest configuration with testpaths and pythonpath
- `.gitignore` - Excludes .venv, __pycache__, .DS_Store

## Decisions Made
- Used tuples (not lists) for FEATURES, PASSTHROUGH_FEATURES, DROP_COLUMNS to enforce immutability per REQ-NF4
- Dict used for NORMALISATION_DIVISORS (module-level constant, not mutated in practice)
- Created virtual environment for dependency isolation (PEP 668 compliance)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Created virtual environment for dependency installation**
- **Found during:** Task 2 (test verification)
- **Issue:** System Python refused pip install due to PEP 668 (externally-managed-environment)
- **Fix:** Created .venv with python3 -m venv, installed dependencies there
- **Files modified:** .gitignore (added .venv/ exclusion)
- **Verification:** pytest and imports work correctly in venv
- **Committed in:** 792cdb7 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Essential for dependency installation. No scope creep.

## Issues Encountered
- Test collection shows ModuleNotFoundError for ml.prepare_data -- this is the expected TDD RED state, not an error

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Constants and test contracts ready for Plan 02 (implementation)
- Plan 02 will create ml/prepare_data.py to make all 12 tests pass (GREEN phase)
- Virtual environment must be activated: `source .venv/bin/activate`

---
*Phase: 01-data-preparation*
*Completed: 2026-03-10*
