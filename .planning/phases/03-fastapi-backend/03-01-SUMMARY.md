---
phase: 03-fastapi-backend
plan: 01
subsystem: api
tags: [tdd, fastapi, pytest-asyncio, red-phase]
dependency_graph:
  requires: []
  provides: [api-package-stub, test-stubs-red]
  affects: [03-02-fastapi-implementation]
tech_stack:
  added: [fastapi, uvicorn, httpx, pytest-asyncio, pytest-cov]
  patterns: [tdd-red, async-client-asgi-transport]
key_files:
  created:
    - api/__init__.py
    - tests/test_api.py
  modified:
    - pyproject.toml
decisions:
  - asyncio_mode=auto in pyproject.toml so async test functions collected without explicit markers
  - httpx.AsyncClient + ASGITransport pattern for in-process async endpoint testing
  - Imports from api.main intentionally absent to keep tests RED
key_decisions:
  - asyncio_mode=auto eliminates need for per-test @pytest.mark.asyncio decorators
  - httpx ASGITransport used over live server for deterministic in-process testing
metrics:
  duration: 5min
  completed_date: "2026-03-11"
  tasks_completed: 2
  files_changed: 3
---

# Phase 03 Plan 01: FastAPI TDD RED Phase Summary

**One-liner:** pytest-asyncio configured with asyncio_mode=auto, 7 failing integration test stubs written targeting api.main (which does not exist yet).

## What Was Built

TDD RED phase scaffolding for the FastAPI backend:

- `api/__init__.py` — empty package marker enabling `from api.main import app` import path
- `tests/test_api.py` — 7 integration test stubs covering all API contracts (REQ-A1 through REQ-A6, REQ-NF1)
- `pyproject.toml` — `asyncio_mode = "auto"` added to `[tool.pytest.ini_options]`

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Install dependencies and configure pytest-asyncio | 5dd975d | pyproject.toml |
| 2 | Create api/__init__.py and write test stubs (RED) | 41e02f8 | api/__init__.py, tests/test_api.py |

## Test Stubs Written

| Test | Covers |
|------|--------|
| test_health | GET /health → 200 {"status": "ok"} |
| test_recommend_valid | POST /recommend with 14 valid features → 200 |
| test_recommend_response_shape | Response has lr_probability + xgb_probability floats (4dp) |
| test_recommend_missing_field | Missing field → 422 |
| test_recommend_out_of_range | hour_sin=999.0 → 422 |
| test_cors_headers | access-control-allow-origin present in response |
| test_normalise_request | normalise_request() divides normalised features, passes through passthrough features |

## RED State Confirmed

```
ERROR tests/test_api.py
ModuleNotFoundError: No module named 'api.main'
1 error in collection
```

All tests fail as required — no production code written in this plan.

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

- api/__init__.py: FOUND
- tests/test_api.py: FOUND
- pyproject.toml asyncio_mode: FOUND
- commit 5dd975d: FOUND
- commit 41e02f8: FOUND
