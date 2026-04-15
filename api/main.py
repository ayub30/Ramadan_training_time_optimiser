"""FastAPI application for TrainingTimeOptimiser.

Wave 2 (complete): Model singletons loaded at startup, normalise_request helper,
and full /recommend inference route with LR (normalised) and XGBoost (raw) inputs.
"""

import math
from contextlib import asynccontextmanager

import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.schemas import RecommendRequest, RecommendResponse
from ml.constants import FEATURES, NORMALISATION_DIVISORS
from ml.train_models import load_lr_model, load_nn_model, load_xgb_model

# --- Model singletons (fail fast if files missing) ---
try:
    LR_MODEL = load_lr_model()
    XGB_MODEL = load_xgb_model()
    NN_MODEL = load_nn_model()
except Exception as exc:
    raise RuntimeError(f"Model load failed at startup: {exc}") from exc


_SAMPLE_RAW: dict = {
    "hour_sin":        math.sin(2 * math.pi * 9 / 24),   # 09:00
    "hour_cos":        math.cos(2 * math.pi * 9 / 24),
    "sleep_duration":  7.5,
    "sleep_debt":      1.0,
    "sleep_consistency": 0.8,
    "fasting_hours":   9.0,
    "water_last_4h":   1.0,
    "steps_total":     4000.0,
    "steps_last_3h":   800.0,
    "suhoor_carb":     1.0,
    "ambient_temp":    22.0,
    "ramadan_day":     15.0,
    "duration_min":    45.0,
    "is_ramadan":      1.0,
}


def _startup_sanity_check() -> None:
    """Run a single prediction through all three models and log the scores."""
    raw = _SAMPLE_RAW
    normalised = {
        k: raw[k] / NORMALISATION_DIVISORS[k] if k in NORMALISATION_DIVISORS else raw[k]
        for k in FEATURES
    }
    lr_input  = pd.DataFrame([normalised], columns=list(FEATURES))
    xgb_input = pd.DataFrame([raw],        columns=list(FEATURES))

    lr_prob  = round(float(LR_MODEL.predict_proba(lr_input)[:, 1][0])  * 100, 1)
    xgb_prob = round(float(XGB_MODEL.predict_proba(xgb_input)[:, 1][0]) * 100, 1)
    nn_prob  = round(float(NN_MODEL.predict_proba(xgb_input)[:, 1][0])  * 100, 1)

    print("", flush=True)
    print("┌─────────────────────────────────────────┐", flush=True)
    print("│       TrainingTimeOptimiser — Models    │", flush=True)
    print("├─────────────────────────────────────────┤", flush=True)
    print(f"│  LR         (logistic regression) {lr_prob:>5.1f}% │", flush=True)
    print(f"│  XGBoost    (gradient boosted)    {xgb_prob:>5.1f}% │", flush=True)
    print(f"│  NN         (neural network)      {nn_prob:>5.1f}% │", flush=True)
    print("│  (sample: 09:00, 7.5h sleep, day 15)   │", flush=True)
    print("└─────────────────────────────────────────┘", flush=True)
    print("", flush=True)


@asynccontextmanager
async def lifespan(app: FastAPI):  # noqa: ANN001
    _startup_sanity_check()
    yield


app = FastAPI(title="TrainingTimeOptimiser API", lifespan=lifespan)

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
    print(f"[REQ] sleep={raw['sleep_duration']:.1f}h debt={raw['sleep_debt']:.1f} fasting={raw['fasting_hours']:.2f}h water={raw['water_last_4h']:.2f} carb={raw['suhoor_carb']:.2f} ramadan={raw['ramadan_day']:.0f} is_ramadan={raw['is_ramadan']:.0f}", flush=True)

    normalised = normalise_request(raw)

    lr_input  = pd.DataFrame([normalised], columns=list(FEATURES))
    xgb_input = pd.DataFrame([raw],        columns=list(FEATURES))

    lr_prob  = round(float(LR_MODEL.predict_proba(lr_input)[:, 1][0]), 4)
    xgb_prob = round(float(XGB_MODEL.predict_proba(xgb_input)[:, 1][0]), 4)
    nn_prob  = round(float(NN_MODEL.predict_proba(xgb_input)[:, 1][0]), 4)  # raw input — pipeline scales internally

    return RecommendResponse(
        lr_probability=lr_prob,
        xgb_probability=xgb_prob,
        nn_probability=nn_prob,
    )
