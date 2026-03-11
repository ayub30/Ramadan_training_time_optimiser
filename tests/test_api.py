"""Integration test stubs for FastAPI backend — TDD RED phase.

Tests import from api.main which does not exist yet (intentional ImportError = RED).
Covers REQ-A1 through REQ-A6 and REQ-NF1.
"""

import pytest
import httpx
from httpx import ASGITransport

from api.main import app, normalise_request
from ml.constants import NORMALISATION_DIVISORS, PASSTHROUGH_FEATURES

# ---------------------------------------------------------------------------
# Shared fixture
# ---------------------------------------------------------------------------

VALID_PAYLOAD = {
    "hour_sin": 0.5,
    "hour_cos": 0.5,
    "sleep_duration": 7.0,
    "sleep_debt": 1.0,
    "sleep_consistency": 0.8,
    "fasting_hours": 10.0,
    "water_last_4h": 0.5,
    "steps_total": 5000.0,
    "steps_last_3h": 1000.0,
    "suhoor_carb": 1.0,
    "ambient_temp": 25.0,
    "ramadan_day": 15.0,
    "duration_min": 30.0,
    "is_ramadan": 1.0,
}


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------


async def test_health():
    """GET /health returns 200 with body {"status": "ok"}."""
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_recommend_valid():
    """POST /recommend with all 14 valid features returns 200."""
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.post("/recommend", json=VALID_PAYLOAD)
    assert response.status_code == 200


async def test_recommend_response_shape():
    """Response has lr_probability and xgb_probability as floats rounded to 4 dp."""
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.post("/recommend", json=VALID_PAYLOAD)
    data = response.json()
    assert "lr_probability" in data
    assert "xgb_probability" in data
    assert isinstance(data["lr_probability"], float)
    assert isinstance(data["xgb_probability"], float)
    # Verify rounded to 4 decimal places (value should equal round to 4dp)
    assert data["lr_probability"] == round(data["lr_probability"], 4)
    assert data["xgb_probability"] == round(data["xgb_probability"], 4)


async def test_recommend_missing_field():
    """POST /recommend with one field omitted returns 422."""
    payload = {k: v for k, v in VALID_PAYLOAD.items() if k != "hour_sin"}
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.post("/recommend", json=payload)
    assert response.status_code == 422


async def test_recommend_out_of_range():
    """POST /recommend with hour_sin=999.0 returns 422."""
    payload = {**VALID_PAYLOAD, "hour_sin": 999.0}
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.post("/recommend", json=payload)
    assert response.status_code == 422


async def test_cors_headers():
    """GET /health with Origin header includes access-control-allow-origin in response."""
    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get(
            "/health", headers={"Origin": "http://localhost:8081"}
        )
    assert "access-control-allow-origin" in response.headers


async def test_normalise_request():
    """Unit test: normalise_request divides normalised features, passes through passthrough features."""
    raw = dict(VALID_PAYLOAD)
    result = normalise_request(raw)

    # Check a normalised feature is divided by its divisor
    for feature, divisor in NORMALISATION_DIVISORS.items():
        if feature in raw:
            assert result[feature] == pytest.approx(raw[feature] / divisor), (
                f"{feature}: expected {raw[feature] / divisor}, got {result[feature]}"
            )

    # Check passthrough features are unchanged
    for feature in PASSTHROUGH_FEATURES:
        if feature in raw:
            assert result[feature] == raw[feature], (
                f"Passthrough {feature} was modified"
            )
