---
phase: 2
slug: model-training
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-10
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | pytest 8.x |
| **Config file** | pyproject.toml |
| **Quick run command** | `python -m pytest tests/test_train_models.py -x -q` |
| **Full suite command** | `python -m pytest tests/ --cov=ml --cov-report=term-missing` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `python -m pytest tests/test_train_models.py -x -q`
- **After every plan wave:** Run `python -m pytest tests/ --cov=ml --cov-report=term-missing`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | REQ-M1 | unit | `pytest tests/test_train_models.py -k "logistic"` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | REQ-M2 | unit | `pytest tests/test_train_models.py -k "xgboost"` | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 1 | REQ-M3 | unit | `pytest tests/test_train_models.py -k "evaluate"` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | REQ-M4 | unit | `pytest tests/test_train_models.py -k "save"` | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 2 | REQ-M5 | unit | `pytest tests/test_train_models.py -k "load"` | ❌ W0 | ⬜ pending |
| 02-02-03 | 02 | 2 | REQ-M6 | unit | `pytest tests/test_train_models.py -k "accuracy"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/test_train_models.py` — stubs for REQ-M1 through REQ-M6
- [ ] `tests/conftest.py` — shared fixtures (sample data, tmp model paths)

*Existing pytest infrastructure from Phase 1 covers framework installation.*

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
