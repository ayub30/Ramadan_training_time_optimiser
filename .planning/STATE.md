# Project State

## Current Phase: 1 (Data Preparation)
## Status: Planning

## History
- 2026-03-10: Project initialized with roadmap (4 phases)
- 2026-03-10: Planning Phase 1

## Decisions
- Two models: Logistic Regression (normalised) + XGBoost (raw)
- Single constants.py for feature lists and normalisation divisors
- TDD methodology: tests written before implementation
- Immutable data patterns: no DataFrame mutation
- Dataset: 351 rows (51 real + 300 synthetic)
