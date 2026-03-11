---
phase: 03-fastapi-backend
plan: "02"
subsystem: api
tags: [fastapi, pydantic, cors, tdd-green, schemas]
dependency_graph:
  requires: [03-01]
  provides: [api/schemas.py, api/main.py]
  affects: [03-03]
tech_stack:
  added: []
  patterns: [Pydantic v2 ge/le field validation, CORSMiddleware, stub endpoint pattern]
key_files:
  created:
    - api/schemas.py
    - api/main.py
  modified: []
decisions:
  - "normalise_request implemented in api/main.py (test_api.py imports it at module level)"
  - "api/schemas.py has no ml/ import — bounds hardcoded per field for self-containment"
  - "CORS allow_origins=[*] per CONTEXT.md Claude's Discretion"
  - "/recommend raises NotImplementedError as stub — Wave 2 adds inference"
metrics:
  duration: 5min
  completed_date: "2026-03-11"
  tasks_completed: 2
  files_created: 2
---

# Phase 03 Plan 02: FastAPI Schemas and App Skeleton Summary

Pydantic v2 RecommendRequest (14 ge/le validated fields) + FastAPI app with /health, CORS, /recommend stub, and normalise_request helper — 4 of 7 tests GREEN, 2 inference tests intentionally RED.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create api/schemas.py | c718ab4 | api/schemas.py |
| 2 | Create api/main.py | 6ccb9b5 | api/main.py |

## Verification Results

- test_health: PASS
- test_recommend_missing_field: PASS
- test_recommend_out_of_range: PASS
- test_cors_headers: PASS
- test_recommend_valid: FAIL (expected — inference stub)
- test_recommend_response_shape: FAIL (expected — inference stub)
- test_normalise_request: PASS (normalise_request implemented in main.py)

## Decisions Made

1. `normalise_request` placed in `api/main.py` — the test file imports it at module level from `api.main`, so it must exist there. No separate utility module needed at this stage.
2. `api/schemas.py` imports nothing from `ml/` — field bounds are hardcoded constants, keeping the schema self-contained and importable without the ML layer.
3. CORS `allow_origins=["*"]` per CONTEXT.md Claude's Discretion (frontend origin unknown at this stage).
4. `/recommend` raises `NotImplementedError` — Pydantic validation still fires (422 for bad input) while keeping inference tests RED until Wave 2.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing functionality] normalise_request added to api/main.py**
- **Found during:** Task 2 (running tests revealed module-level import of `normalise_request`)
- **Issue:** test_api.py line 11 imports `normalise_request` from `api.main`; plan did not mention this function
- **Fix:** Implemented `normalise_request(raw: dict) -> dict` in `api/main.py` — divides by `NORMALISATION_DIVISORS`, passes through `PASSTHROUGH_FEATURES` unchanged
- **Files modified:** api/main.py
- **Commit:** 6ccb9b5

## Self-Check: PASSED

- api/schemas.py: FOUND
- api/main.py: FOUND
- Commit c718ab4: FOUND
- Commit 6ccb9b5: FOUND
