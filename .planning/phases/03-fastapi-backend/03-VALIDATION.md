---
phase: 3
slug: fastapi-backend
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-11
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | pytest (installed, used in phases 1-2) |
| **Config file** | pytest.ini / pyproject.toml [tool.pytest.ini_options] |
| **Quick run command** | `.venv/bin/pytest tests/test_api.py -x -q` |
| **Full suite command** | `.venv/bin/pytest --cov=api --cov=ml --cov-report=term-missing` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `.venv/bin/pytest tests/test_api.py -x -q`
- **After every plan wave:** Run `.venv/bin/pytest --cov=api --cov=ml --cov-report=term-missing`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 3-01-01 | 01 | 0 | REQ-A1–A6 | integration stubs | `.venv/bin/pytest tests/test_api.py -x -q` | ❌ Wave 0 | ⬜ pending |
| 3-02-01 | 02 | 1 | REQ-A3 | integration | `pytest tests/test_api.py::test_recommend_missing_field -x` | ❌ Wave 0 | ⬜ pending |
| 3-02-02 | 02 | 1 | REQ-A3 | integration | `pytest tests/test_api.py::test_recommend_out_of_range -x` | ❌ Wave 0 | ⬜ pending |
| 3-02-03 | 02 | 1 | REQ-A4 | integration | `pytest tests/test_api.py::test_health -x` | ❌ Wave 0 | ⬜ pending |
| 3-03-01 | 03 | 2 | REQ-A1, REQ-A2 | integration | `pytest tests/test_api.py::test_recommend_valid -x` | ❌ Wave 0 | ⬜ pending |
| 3-03-02 | 03 | 2 | REQ-A2 | integration | `pytest tests/test_api.py::test_recommend_response_shape -x` | ❌ Wave 0 | ⬜ pending |
| 3-03-03 | 03 | 2 | REQ-A6 | unit | `pytest tests/test_api.py::test_normalise_request -x` | ❌ Wave 0 | ⬜ pending |
| 3-03-04 | 03 | 2 | REQ-A5 | integration | `pytest tests/test_api.py::test_cors_headers -x` | ❌ Wave 0 | ⬜ pending |
| 3-03-05 | 03 | 2 | REQ-NF1 | coverage gate | `.venv/bin/pytest --cov=api --cov-fail-under=80` | ❌ Wave 0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/test_api.py` — stubs for REQ-A1 through REQ-A6 and REQ-NF1
- [ ] `api/__init__.py` — package marker
- [ ] `pytest.ini` or `pyproject.toml` — asyncio_mode = "auto" for pytest-asyncio
- [ ] Framework install: `.venv/bin/pip install fastapi uvicorn httpx pytest-asyncio pytest-cov`

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
