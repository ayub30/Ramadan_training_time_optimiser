---
phase: 1
slug: data-preparation
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-10
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | pytest >= 7.0 |
| **Config file** | pyproject.toml [tool.pytest] — Wave 0 creates |
| **Quick run command** | `python -m pytest tests/test_prepare_data.py -x -q` |
| **Full suite command** | `python -m pytest tests/ --cov=ml --cov-report=term-missing --cov-fail-under=80` |
| **Estimated runtime** | ~2 seconds |

---

## Sampling Rate

- **After every task commit:** Run `python -m pytest tests/test_prepare_data.py -x -q`
- **After every plan wave:** Run `python -m pytest tests/ --cov=ml --cov-report=term-missing --cov-fail-under=80`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | REQ-NF3 | unit | `python -m pytest tests/test_prepare_data.py::test_uses_constants -x` | Wave 0 | ⬜ pending |
| 01-01-02 | 01 | 1 | REQ-D1, REQ-D2, REQ-D3, REQ-D4, REQ-D5 | unit | `python -m pytest tests/test_prepare_data.py -x -q` | Wave 0 | ⬜ pending |
| 01-02-01 | 02 | 2 | REQ-D1, REQ-D2, REQ-D3, REQ-D4, REQ-D5 | unit | `python -m pytest tests/test_prepare_data.py -x -q` | Wave 0 | ⬜ pending |
| 01-02-02 | 02 | 2 | REQ-NF1 | coverage | `python -m pytest tests/ --cov=ml --cov-fail-under=80` | Wave 0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `ml/__init__.py` — make ml a package
- [ ] `tests/__init__.py` — make tests a package
- [ ] `tests/test_prepare_data.py` — stubs for REQ-D1 through REQ-D5, REQ-NF3
- [ ] `pyproject.toml` — pytest configuration
- [ ] `requirements.txt` — pandas, numpy, pytest, pytest-cov

*All covered by Plan 01-01 (Wave 1).*

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
