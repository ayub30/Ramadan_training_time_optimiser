"""Constants for the ML data preparation pipeline.

All feature names, normalisation divisors, and file paths are defined here.
No hardcoded values should appear in other modules.
"""

from typing import Dict, Tuple

# 14 features in exact order
FEATURES: Tuple[str, ...] = (
    "hour_sin",
    "hour_cos",
    "sleep_duration",
    "sleep_debt",
    "sleep_consistency",
    "fasting_hours",
    "water_last_4h",
    "steps_total",
    "steps_last_3h",
    "suhoor_carb",
    "ambient_temp",
    "ramadan_day",
    "duration_min",
    "is_ramadan",
)

TARGET: str = "good_workout"

# Divisors for min-max-style normalisation (column -> divisor)
NORMALISATION_DIVISORS: Dict[str, float] = {
    "sleep_duration": 10.0,
    "sleep_debt": 6.0,
    "steps_total": 20000.0,
    "steps_last_3h": 6000.0,
    "ambient_temp": 40.0,
    "ramadan_day": 30.0,
    "duration_min": 120.0,
    "suhoor_carb": 2.0,
    "fasting_hours": 17.0,
}

# Features that should not be normalised (already in [0, 1] or categorical)
PASSTHROUGH_FEATURES: Tuple[str, ...] = (
    "hour_sin",
    "hour_cos",
    "sleep_consistency",
    "water_last_4h",
    "is_ramadan",
)

CSV_PATH: str = "data/workout_data_enriched.csv"

# Columns to drop from the raw CSV before feature extraction
DROP_COLUMNS: Tuple[str, ...] = (
    "date",
    "workout_hour",
    "source",
)

# ----- Model Training Constants -----
MODELS_DIR: str = "ml/models"
LR_MODEL_PATH: str = "ml/models/logistic_regression.joblib"
XGB_MODEL_PATH: str = "ml/models/xgboost_model.json"
RANDOM_STATE: int = 42
TEST_SIZE: float = 0.2
