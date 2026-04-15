# Phase 3: FastAPI Backend - Context

**Gathered:** 2026-03-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a REST API that accepts 14 physiological features and returns predictions + probabilities
from both the Logistic Regression and XGBoost models. Scope: two endpoints (/recommend, /health),
Pydantic validation, CORS middleware, and shared normalisation constants. Mobile app and model
training are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Response structure
- POST /recommend returns only probabilities — no recommendation label, no input echo
- Flat structure with separate fields: `{ lr_probability: 0.8235, xgb_probability: 0.7912 }`
- Probabilities rounded to 4 decimal places
- No models array — flat fields are easier to destructure in the mobile app

### Input validation
- All 14 features required in every request — no optional fields or defaults
- Out-of-range values rejected with HTTP 422 (no silent clamping)
- Field names match ml/constants.py FEATURES tuple exactly (snake_case: hour_sin, fasting_hours, etc.)
- FastAPI/Pydantic default 422 response format is acceptable — no custom error envelope needed

### Model loading
- Both models loaded once at startup (module-level singletons)
- Server crashes with a clear error message if model files are missing — fail fast before any traffic
- No dependency injection — module-level globals are sufficient for this scale

### Claude's Discretion
- CORS allowed origins (can open `*` for dev simplicity)
- Exact Pydantic field constraints (ge/le bounds per feature)
- Normalisation applied inside the route handler using ml.constants and ml.prepare_data logic
- /health response body structure (e.g. `{ status: "ok" }`)

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ml/constants.py`: FEATURES tuple (14 features in exact order), NORMALISATION_DIVISORS, PASSTHROUGH_FEATURES, LR_MODEL_PATH, XGB_MODEL_PATH — use directly in schemas and normalisation
- `ml/train_models.py`: `load_lr_model()` and `load_xgb_model()` — call at startup to populate singletons
- `ml/prepare_data.py`: normalise_features logic — reuse or replicate in API handler for REQ-A6

### Established Patterns
- Immutability: never mutate input data — create new normalised dict before inference
- No hardcoded values: all feature names and divisors from constants.py
- Type hints throughout — follow same pattern in api/ module

### Integration Points
- `ml/models/logistic_regression.joblib` and `ml/models/xgboost_model.json` — model files loaded at startup
- LR expects normalised features; XGBoost expects raw features (same distinction as training)
- Both models expose `predict_proba()` — use `[:, 1]` for positive class probability

</code_context>

<specifics>
## Specific Ideas

- No specific references — open to standard FastAPI patterns

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-fastapi-backend*
*Context gathered: 2026-03-11*
