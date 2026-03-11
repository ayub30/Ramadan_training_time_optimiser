"""FastAPI application for TrainingTimeOptimiser.

Wave 1 (partial): /health endpoint and CORS middleware are fully implemented.
/recommend is a stub that raises NotImplementedError until Wave 2 adds model inference.
normalise_request is implemented here so test_normalise_request can run GREEN.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.schemas import RecommendRequest, RecommendResponse
from ml.constants import NORMALISATION_DIVISORS, PASSTHROUGH_FEATURES

app = FastAPI(title="TrainingTimeOptimiser API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def normalise_request(raw: dict) -> dict:
    """Return a new dict with normalised feature values.

    - Features in NORMALISATION_DIVISORS are divided by their divisor.
    - Features in PASSTHROUGH_FEATURES are passed through unchanged.
    - Any other features are passed through unchanged.
    """
    result = {}
    for key, value in raw.items():
        if key in NORMALISATION_DIVISORS:
            result[key] = value / NORMALISATION_DIVISORS[key]
        else:
            result[key] = value
    return result


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/recommend", response_model=RecommendResponse)
def recommend(body: RecommendRequest) -> RecommendResponse:
    raise NotImplementedError("Model inference not yet implemented")
