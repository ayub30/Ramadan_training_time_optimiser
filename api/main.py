"""FastAPI application for TrainingTimeOptimiser.

Wave 2 (complete): Model singletons loaded at startup, normalise_request helper,
and full /recommend inference route with LR (normalised) and XGBoost (raw) inputs.
"""

import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.schemas import RecommendRequest, RecommendResponse
from ml.constants import FEATURES, NORMALISATION_DIVISORS
from ml.train_models import load_lr_model, load_xgb_model

# --- Model singletons (fail fast if files missing) ---
try:
    LR_MODEL = load_lr_model()
    XGB_MODEL = load_xgb_model()
except Exception as exc:
    raise RuntimeError(f"Model load failed at startup: {exc}") from exc

app = FastAPI(title="TrainingTimeOptimiser API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def normalise_request(raw: dict) -> dict:
    """Return a new dict with non-passthrough features divided by their divisors.

    Immutable: never modifies the input dict. Features in NORMALISATION_DIVISORS
    are divided by their divisor; all other features are passed through unchanged.
    """
    return {
        k: raw[k] / NORMALISATION_DIVISORS[k] if k in NORMALISATION_DIVISORS else raw[k]
        for k in FEATURES
    }


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/recommend", response_model=RecommendResponse)
def recommend(body: RecommendRequest) -> RecommendResponse:
    raw = body.model_dump()

    normalised = normalise_request(raw)

    lr_input = np.array([[normalised[f] for f in FEATURES]])
    xgb_input = np.array([[raw[f] for f in FEATURES]])

    lr_prob = round(float(LR_MODEL.predict_proba(lr_input)[:, 1][0]), 4)
    xgb_prob = round(float(XGB_MODEL.predict_proba(xgb_input)[:, 1][0]), 4)

    return RecommendResponse(lr_probability=lr_prob, xgb_probability=xgb_prob)
