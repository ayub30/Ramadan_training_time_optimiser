# Requirements

## Functional Requirements

### Data Pipeline
- REQ-D1: Load workout_data_enriched.csv (351 rows, 17 columns)
- REQ-D2: Normalise features for Logistic Regression using defined divisors
- REQ-D3: Passthrough columns already in [0,1] range unchanged
- REQ-D4: Split features (X) and target (y = good_workout)
- REQ-D5: Never mutate original DataFrame (immutability)

### Model Training
- REQ-M1: Train Logistic Regression on normalised features
- REQ-M2: Train XGBoost on raw (unnormalised) features
- REQ-M3: Evaluate both models (accuracy, precision, recall, F1)
- REQ-M4: Achieve >= 65% accuracy on test set for both models
- REQ-M5: Serialise models to ml/models/ directory
- REQ-M6: Support loading saved models for inference

### API
- REQ-A1: POST /recommend endpoint accepting physiological state
- REQ-A2: Return predictions from both models with probabilities
- REQ-A3: Input validation via Pydantic schemas
- REQ-A4: GET /health endpoint returning status
- REQ-A5: CORS middleware for mobile development
- REQ-A6: Apply same normalisation as training (shared constants)

### Mobile App (Phase 4 — locked decisions from 04-CONTEXT.md)
- REQ-U1: Full-circle sun dial displaying XGBoost workout quality scores for every 30-min slot (6am–6pm); two manual inputs (suhoor carbs + overnight water) collected via daily onboarding bottom sheet — no feature sliders
- REQ-U2: Dial scores driven by ACTIVE_MODEL config constant (default: xgb); slot tap shows score percentage and natural language summary card; top-3 slots and prayer times pinned as markers on the dial ring
- REQ-U3: Color-coded dial segments by score (green >= 0.7, amber 0.4–0.69, red < 0.4)
- REQ-U4: Single-screen app — dial IS the home screen; onboarding sheet and summary card are overlays; no separate input or results screens; prayer time manual override accessible via edit icon
- REQ-U5: Error handling with user-friendly messages — HealthKit denied shows dimmed segments with prompt; API unreachable shows stale cache banner; no silent defaults

## Non-Functional Requirements
- REQ-NF1: Test coverage >= 80% for ml/ and api/
- REQ-NF2: TDD methodology (tests first)
- REQ-NF3: No hardcoded values (use constants.py)
- REQ-NF4: Immutable data patterns throughout
