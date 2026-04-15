# Phase 3: FastAPI Backend - Research

**Researched:** 2026-03-11
**Domain:** FastAPI, Pydantic v2, scikit-learn/XGBoost inference, pytest with httpx
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- POST /recommend returns only probabilities — no recommendation label, no input echo
- Flat structure: `{ lr_probability: 0.8235, xgb_probability: 0.7912 }`
- Probabilities rounded to 4 decimal places
- All 14 features required in every request — no optional fields or defaults
- Out-of-range values rejected with HTTP 422 (no silent clamping)
- Field names match ml/constants.py FEATURES tuple exactly (snake_case)
- FastAPI/Pydantic default 422 response format is acceptable — no custom error envelope
- Both models loaded once at startup (module-level singletons)
- Server crashes with clear error if model files missing — fail fast
- No dependency injection — module-level globals sufficient for this scale

### Claude's Discretion
- CORS allowed origins (can open `*` for dev simplicity)
- Exact Pydantic field constraints (ge/le bounds per feature)
- Normalisation applied inside the route handler using ml.constants and ml.prepare_data logic
- /health response body structure (e.g. `{ status: "ok" }`)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REQ-A1 | POST /recommend endpoint accepting physiological state | FastAPI @app.post decorator with Pydantic request body |
| REQ-A2 | Return predictions from both models with probabilities | predict_proba()[:, 1] pattern; round() to 4dp in response schema |
| REQ-A3 | Input validation via Pydantic schemas | Pydantic v2 BaseModel with Field(ge=..., le=...) constraints |
| REQ-A4 | GET /health endpoint returning status | FastAPI @app.get; returns {"status": "ok"} |
| REQ-A5 | CORS middleware for mobile development | fastapi.middleware.cors.CORSMiddleware added via app.add_middleware |
| REQ-A6 | Apply same normalisation as training (shared constants) | Import NORMALISATION_DIVISORS from ml.constants; replicate normalise() logic on dict |
| REQ-NF1 | Test coverage >= 80% for ml/ and api/ | pytest-cov; httpx AsyncClient for integration tests |
| REQ-NF2 | TDD methodology (tests first) | Write tests/test_api.py (RED) before api/main.py (GREEN) |
</phase_requirements>

---

## Summary

Phase 3 builds a FastAPI server that wraps the two serialised models (joblib LR, JSON XGBoost) behind a single `/recommend` endpoint. The core complexity is threefold: (1) normalising only the 9 non-passthrough features before LR inference while passing all 14 raw features to XGBoost, (2) enforcing strict Pydantic validation on 14 required fields with per-field range constraints, and (3) loading models at module level so startup crashes are immediate and informative.

The project already has `ml/constants.py` (FEATURES, NORMALISATION_DIVISORS, PASSTHROUGH_FEATURES, model paths) and `ml/prepare_data.py` (`normalise()` operating on DataFrames). The API handler should replicate the normalisation logic on a plain dict/array — not re-import the DataFrame-based function — to avoid a pandas dependency in the request path (or it may reuse it; either approach works given the small scale).

Testing uses pytest + httpx `AsyncClient` with `app` as the transport. The existing test suite uses pytest fixtures and monkeypatching patterns that should be continued here.

**Primary recommendation:** Two-file API (`api/schemas.py` + `api/main.py`) with module-level model singletons, inline normalisation using imported constants, and a single integration test file using httpx AsyncClient against the live app.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| fastapi | >=0.111 | Web framework with automatic OpenAPI | De-facto standard for Python ML APIs |
| pydantic | v2 (bundled with fastapi) | Request/response validation and serialisation | FastAPI requires it; v2 is current |
| uvicorn | >=0.29 | ASGI server | FastAPI's recommended server |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| httpx | >=0.27 | Async HTTP client for testing | Required by FastAPI's TestClient async path |
| pytest-asyncio | >=0.23 | Async test support | Needed when using AsyncClient |
| joblib | already installed | Load LR model (.joblib) | Already used in ml/train_models.py |
| xgboost | already installed | Load XGB model (.json) | Already used in ml/train_models.py |
| numpy | already installed | Array construction for predict_proba | Already transitive dep |

**Installation (new deps only):**
```bash
.venv/bin/pip install fastapi uvicorn httpx pytest-asyncio
```

---

## Architecture Patterns

### Recommended Project Structure
```
api/
├── __init__.py
├── main.py          # FastAPI app, lifespan, routes, model singletons
└── schemas.py       # Pydantic request/response models

tests/
└── test_api.py      # Integration tests (httpx AsyncClient)
```

### Pattern 1: Module-Level Singletons with Startup Validation
**What:** Load both models at import time (module level), raise `RuntimeError` immediately if files are missing.
**When to use:** Small-scale single-process APIs where DI adds no benefit.
**Example:**
```python
# api/main.py
from ml.train_models import load_lr_model, load_xgb_model

try:
    LR_MODEL = load_lr_model()
    XGB_MODEL = load_xgb_model()
except Exception as exc:
    raise RuntimeError(f"Failed to load models at startup: {exc}") from exc
```

### Pattern 2: Pydantic v2 BaseModel with Field constraints
**What:** Declare all 14 features as required fields with `ge`/`le` bounds matching the known data ranges.
**When to use:** Every endpoint that accepts physiological feature input.
**Example:**
```python
# api/schemas.py
from pydantic import BaseModel, Field

class RecommendRequest(BaseModel):
    hour_sin: float = Field(ge=-1.0, le=1.0)
    hour_cos: float = Field(ge=-1.0, le=1.0)
    sleep_duration: float = Field(ge=0.0, le=10.0)
    sleep_debt: float = Field(ge=0.0, le=6.0)
    sleep_consistency: float = Field(ge=0.0, le=1.0)
    fasting_hours: float = Field(ge=0.0, le=17.0)
    water_last_4h: float = Field(ge=0.0, le=1.0)
    steps_total: float = Field(ge=0.0, le=20000.0)
    steps_last_3h: float = Field(ge=0.0, le=6000.0)
    suhoor_carb: float = Field(ge=0.0, le=2.0)
    ambient_temp: float = Field(ge=0.0, le=40.0)
    ramadan_day: float = Field(ge=1.0, le=30.0)
    duration_min: float = Field(ge=0.0, le=120.0)
    is_ramadan: float = Field(ge=0.0, le=1.0)

class RecommendResponse(BaseModel):
    lr_probability: float
    xgb_probability: float
```

### Pattern 3: Inline Normalisation in Route Handler
**What:** Apply NORMALISATION_DIVISORS inside the route handler on the raw request dict, building a normalised array for LR and a raw array for XGBoost — both in FEATURES order.
**When to use:** Every call to POST /recommend.
**Example:**
```python
# api/main.py
import numpy as np
from ml.constants import FEATURES, NORMALISATION_DIVISORS

@app.post("/recommend", response_model=RecommendResponse)
def recommend(body: RecommendRequest) -> RecommendResponse:
    raw = body.model_dump()

    # Build normalised dict for LR
    normalised = {
        k: raw[k] / NORMALISATION_DIVISORS[k] if k in NORMALISATION_DIVISORS else raw[k]
        for k in FEATURES
    }

    lr_input = np.array([[normalised[f] for f in FEATURES]])
    xgb_input = np.array([[raw[f] for f in FEATURES]])

    lr_prob = round(float(LR_MODEL.predict_proba(lr_input)[:, 1][0]), 4)
    xgb_prob = round(float(XGB_MODEL.predict_proba(xgb_input)[:, 1][0]), 4)

    return RecommendResponse(lr_probability=lr_prob, xgb_probability=xgb_prob)
```

### Pattern 4: CORS Middleware
**What:** Add CORSMiddleware allowing all origins for development.
**When to use:** Any FastAPI app consumed by a mobile/browser client.
**Example:**
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Pattern 5: httpx AsyncClient Integration Tests
**What:** Use `httpx.AsyncClient` with `transport=ASGITransport(app=app)` to test the live FastAPI app in-process without spinning up a real server.
**When to use:** All API integration tests.
**Example:**
```python
# tests/test_api.py
import pytest
import httpx
from httpx import ASGITransport
from api.main import app

@pytest.mark.anyio
async def test_health():
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
```

### Anti-Patterns to Avoid
- **Loading models inside the route handler:** Causes a multi-second cold start on every request. Load once at module level.
- **Mutating the request dict for normalisation:** Violates immutability. Build a new normalised dict (`normalised = {...}` comprehension), never `raw[k] /= ...`.
- **Hardcoding feature names or divisors in schemas.py:** All values must come from `ml.constants`. Schemas may reference constants for constraint values.
- **Using `TestClient` (sync) with async tests:** Use `httpx.AsyncClient` + `pytest-asyncio` (or `anyio`) for consistency with the async-capable ASGI stack.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Input validation | Custom validator functions | Pydantic v2 Field(ge/le) | Handles type coercion, missing fields, range errors, and 422 formatting automatically |
| HTTP 422 error body | Custom exception handlers | FastAPI default | Already produces RFC-7807-style detail list with field paths |
| CORS handling | Manual header injection | CORSMiddleware | Handles preflight OPTIONS, vary headers, credential edge cases |
| Async test client | requests + subprocess server | httpx.AsyncClient + ASGITransport | In-process, no port conflicts, works in CI without binding |

---

## Common Pitfalls

### Pitfall 1: Feature Order Mismatch
**What goes wrong:** Passing features to `predict_proba` in the wrong order silently produces wrong probabilities — no error is raised.
**Why it happens:** numpy arrays have no column labels; the model was trained on a specific column order.
**How to avoid:** Always build input arrays by iterating over `FEATURES` tuple in order: `[raw[f] for f in FEATURES]`.
**Warning signs:** Probabilities consistently near 0.5 or obviously wrong for known inputs.

### Pitfall 2: LR Receives Raw (Un-normalised) Features
**What goes wrong:** LR model returns garbage probabilities because it was trained on normalised data.
**Why it happens:** Forgetting that LR and XGBoost need different preprocessing.
**How to avoid:** Build two separate input arrays — `lr_input` (normalised) and `xgb_input` (raw). Test both paths explicitly.

### Pitfall 3: Startup Model Load Silently Succeeds with Stale/Wrong File
**What goes wrong:** Models directory excluded from VCS (per STATE.md decision). Server starts but models are from an old training run or missing.
**How to avoid:** README/setup docs must say "run training before starting API". Health check can optionally verify model metadata.

### Pitfall 4: pytest-asyncio Mode Not Configured
**What goes wrong:** `@pytest.mark.asyncio` tests are silently skipped or error with "PytestUnraisableExceptionWarning".
**How to avoid:** Add `asyncio_mode = "auto"` (or `"strict"`) to `pytest.ini` or `pyproject.toml`. Or use `anyio` marker with `pytest-anyio`.

### Pitfall 5: XGBClassifier.predict_proba on JSON-loaded Model
**What goes wrong:** `load_xgb_model()` creates a bare `XGBClassifier()` then calls `load_model()`. The loaded model has no `classes_` attribute set. `predict_proba` works but `predict` may differ.
**How to avoid:** Use `predict_proba(input)[:, 1]` exclusively — this is already the established pattern. Do not call `predict()` in the API handler.

---

## Code Examples

### Health Endpoint
```python
# Source: FastAPI official docs pattern
@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
```

### Normalisation (dict-based, immutable)
```python
# Mirrors ml/prepare_data.py normalise() but operates on a plain dict
from ml.constants import FEATURES, NORMALISATION_DIVISORS

def normalise_request(raw: dict) -> dict:
    return {
        k: raw[k] / NORMALISATION_DIVISORS[k] if k in NORMALISATION_DIVISORS else raw[k]
        for k in FEATURES
    }
```

### Model Singleton Pattern
```python
# Module-level — runs once at import time
try:
    LR_MODEL = load_lr_model()   # joblib.load(LR_MODEL_PATH)
    XGB_MODEL = load_xgb_model() # XGBClassifier().load_model(XGB_MODEL_PATH)
except Exception as exc:
    raise RuntimeError(f"Model load failed: {exc}") from exc
```

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | pytest (already installed, used in phases 1-2) |
| Config file | pytest.ini or pyproject.toml [tool.pytest.ini_options] |
| Quick run command | `.venv/bin/pytest tests/test_api.py -x -q` |
| Full suite command | `.venv/bin/pytest --cov=api --cov=ml --cov-report=term-missing` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REQ-A1 | POST /recommend returns 200 with valid payload | integration | `pytest tests/test_api.py::test_recommend_valid -x` | ❌ Wave 0 |
| REQ-A2 | Response contains lr_probability and xgb_probability floats | integration | `pytest tests/test_api.py::test_recommend_response_shape -x` | ❌ Wave 0 |
| REQ-A3 | Missing field returns 422 | integration | `pytest tests/test_api.py::test_recommend_missing_field -x` | ❌ Wave 0 |
| REQ-A3 | Out-of-range value returns 422 | integration | `pytest tests/test_api.py::test_recommend_out_of_range -x` | ❌ Wave 0 |
| REQ-A4 | GET /health returns {"status": "ok"} | integration | `pytest tests/test_api.py::test_health -x` | ❌ Wave 0 |
| REQ-A5 | CORS headers present on response | integration | `pytest tests/test_api.py::test_cors_headers -x` | ❌ Wave 0 |
| REQ-A6 | LR receives normalised input, XGBoost receives raw | unit | `pytest tests/test_api.py::test_normalise_request -x` | ❌ Wave 0 |
| REQ-NF1 | Coverage >= 80% for api/ | coverage gate | `.venv/bin/pytest --cov=api --cov-fail-under=80` | ❌ Wave 0 |
| REQ-NF2 | TDD: tests written before implementation | process | n/a (enforced by plan wave ordering) | n/a |

### Sampling Rate
- **Per task commit:** `.venv/bin/pytest tests/test_api.py -x -q`
- **Per wave merge:** `.venv/bin/pytest --cov=api --cov=ml --cov-report=term-missing`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/test_api.py` — all REQ-A1 through REQ-A6 and REQ-NF1 tests
- [ ] `api/__init__.py` — package marker
- [ ] `pytest.ini` or `pyproject.toml` asyncio_mode setting — needed for async httpx tests
- [ ] Framework install: `.venv/bin/pip install fastapi uvicorn httpx pytest-asyncio`

---

## Sources

### Primary (HIGH confidence)
- FastAPI official docs (fastapi.tiangolo.com) — startup events, middleware, Pydantic integration
- Pydantic v2 official docs (docs.pydantic.dev) — Field constraints, model_dump()
- Existing project code: ml/constants.py, ml/train_models.py, ml/prepare_data.py — verified directly

### Secondary (MEDIUM confidence)
- httpx docs (www.python-httpx.org) — ASGITransport pattern for in-process testing
- pytest-asyncio docs — asyncio_mode configuration

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — FastAPI + Pydantic v2 + uvicorn is the canonical Python ML API stack
- Architecture: HIGH — patterns derived directly from existing codebase and official FastAPI docs
- Pitfalls: HIGH — feature order and normalisation split are project-specific, verified from source

**Research date:** 2026-03-11
**Valid until:** 2026-04-11 (stable libraries)
