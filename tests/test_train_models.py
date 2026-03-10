"""TDD RED phase: Tests for ml/train_models.py functions.

All tests import from ml.train_models which does NOT exist yet.
These tests define the contract that Plan 02 must satisfy.
"""

import inspect
import os

import numpy as np
import pandas as pd
import pytest

from ml.constants import (
    CSV_PATH,
    FEATURES,
    LR_MODEL_PATH,
    MODELS_DIR,
    RANDOM_STATE,
    TEST_SIZE,
    XGB_MODEL_PATH,
)
from ml.train_models import (
    evaluate_model,
    load_lr_model,
    load_xgb_model,
    save_lr_model,
    save_xgb_model,
    train_logistic_regression,
    train_xgboost,
)


# ---------- REQ-M1: train_logistic_regression ----------


def test_train_logistic_regression_returns_fitted_model(
    sample_features: pd.DataFrame, sample_target: pd.Series
) -> None:
    """LR model has predict and predict_proba after fit on normalised data (REQ-M1).

    Verifies the returned object exposes the sklearn predictor interface.
    """
    model = train_logistic_regression(sample_features, sample_target)
    assert hasattr(model, "predict"), "LR model must have a predict method"
    assert hasattr(model, "predict_proba"), "LR model must have a predict_proba method"
    preds = model.predict(sample_features)
    assert len(preds) == len(sample_features), (
        f"predict() returned {len(preds)} values, expected {len(sample_features)}"
    )


# ---------- REQ-M2: train_xgboost ----------


def test_train_xgboost_returns_fitted_model(
    sample_features: pd.DataFrame, sample_target: pd.Series
) -> None:
    """XGBoost model has predict and predict_proba after fit on raw data (REQ-M2).

    Verifies the returned object exposes the sklearn predictor interface.
    """
    model = train_xgboost(sample_features, sample_target)
    assert hasattr(model, "predict"), "XGBoost model must have a predict method"
    assert hasattr(model, "predict_proba"), (
        "XGBoost model must have a predict_proba method"
    )
    preds = model.predict(sample_features)
    assert len(preds) == len(sample_features), (
        f"predict() returned {len(preds)} values, expected {len(sample_features)}"
    )


# ---------- REQ-M3: evaluate_model ----------


def test_evaluate_model_returns_required_keys(
    sample_features: pd.DataFrame, sample_target: pd.Series
) -> None:
    """evaluate_model returns dict with accuracy, precision, recall, f1 keys (REQ-M3).

    All metric values must be floats in [0, 1].
    """
    model = train_logistic_regression(sample_features, sample_target)
    metrics = evaluate_model(model, sample_features, sample_target)
    required_keys = {"accuracy", "precision", "recall", "f1"}
    assert required_keys.issubset(metrics.keys()), (
        f"Missing keys: {required_keys - metrics.keys()}"
    )
    for key in required_keys:
        value = metrics[key]
        assert 0.0 <= value <= 1.0, (
            f"Metric '{key}' value {value} is outside [0, 1]"
        )


def test_evaluate_model_values_are_floats(
    sample_features: pd.DataFrame, sample_target: pd.Series
) -> None:
    """All values returned by evaluate_model are Python floats (REQ-M3).

    Ensures downstream code can safely use float arithmetic on metrics.
    """
    model = train_logistic_regression(sample_features, sample_target)
    metrics = evaluate_model(model, sample_features, sample_target)
    for key, value in metrics.items():
        assert isinstance(value, float), (
            f"Metric '{key}' is {type(value).__name__}, expected float"
        )


# ---------- REQ-M5: save_lr_model and save_xgb_model ----------


def test_save_models_creates_files(
    sample_features: pd.DataFrame,
    sample_target: pd.Series,
    tmp_model_dir,
    monkeypatch,
) -> None:
    """save_lr_model creates a .joblib file, save_xgb_model creates a .json file (REQ-M5).

    Uses tmp_model_dir so no filesystem side effects escape the test.
    """
    lr_path = str(tmp_model_dir / "logistic_regression.joblib")
    xgb_path = str(tmp_model_dir / "xgboost_model.json")

    monkeypatch.setattr("ml.train_models.LR_MODEL_PATH", lr_path)
    monkeypatch.setattr("ml.train_models.XGB_MODEL_PATH", xgb_path)

    lr_model = train_logistic_regression(sample_features, sample_target)
    xgb_model = train_xgboost(sample_features, sample_target)

    save_lr_model(lr_model)
    save_xgb_model(xgb_model)

    assert os.path.exists(lr_path), f"Expected .joblib at {lr_path}"
    assert os.path.exists(xgb_path), f"Expected .json at {xgb_path}"


# ---------- REQ-M6: load_lr_model and load_xgb_model ----------


def test_load_lr_model_returns_predictor(
    sample_features: pd.DataFrame,
    sample_target: pd.Series,
    tmp_model_dir,
    monkeypatch,
) -> None:
    """Loaded LR model can predict on unseen data (REQ-M6).

    Saves a model then loads it to verify round-trip persistence.
    """
    lr_path = str(tmp_model_dir / "logistic_regression.joblib")
    monkeypatch.setattr("ml.train_models.LR_MODEL_PATH", lr_path)

    lr_model = train_logistic_regression(sample_features, sample_target)
    save_lr_model(lr_model)

    loaded = load_lr_model()
    assert hasattr(loaded, "predict"), "Loaded LR model must have predict method"
    preds = loaded.predict(sample_features)
    assert len(preds) == len(sample_features), (
        f"Loaded LR model predict() returned {len(preds)} values, "
        f"expected {len(sample_features)}"
    )


def test_load_xgb_model_returns_predictor(
    sample_features: pd.DataFrame,
    sample_target: pd.Series,
    tmp_model_dir,
    monkeypatch,
) -> None:
    """Loaded XGBoost model can predict on unseen data (REQ-M6).

    Saves a model then loads it to verify round-trip persistence.
    """
    xgb_path = str(tmp_model_dir / "xgboost_model.json")
    monkeypatch.setattr("ml.train_models.XGB_MODEL_PATH", xgb_path)

    xgb_model = train_xgboost(sample_features, sample_target)
    save_xgb_model(xgb_model)

    loaded = load_xgb_model()
    assert hasattr(loaded, "predict"), "Loaded XGBoost model must have predict method"
    preds = loaded.predict(sample_features)
    assert len(preds) == len(sample_features), (
        f"Loaded XGBoost model predict() returned {len(preds)} values, "
        f"expected {len(sample_features)}"
    )


# ---------- REQ-M4: accuracy thresholds (integration tests) ----------


@pytest.mark.integration
def test_accuracy_threshold_lr() -> None:
    """LR accuracy >= 0.65 on the real dataset test split (REQ-M4).

    Integration test: uses prepare_pipeline with normalised data.
    """
    from sklearn.model_selection import train_test_split

    from ml.prepare_data import prepare_pipeline

    x, y = prepare_pipeline(CSV_PATH, normalise_data=True)
    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )
    model = train_logistic_regression(x_train, y_train)
    metrics = evaluate_model(model, x_test, y_test)
    assert metrics["accuracy"] >= 0.65, (
        f"LR accuracy {metrics['accuracy']:.3f} is below 0.65 threshold"
    )


@pytest.mark.integration
def test_accuracy_threshold_xgb() -> None:
    """XGBoost accuracy >= 0.65 on the real dataset test split (REQ-M4).

    Integration test: uses prepare_pipeline with raw (non-normalised) data.
    """
    from sklearn.model_selection import train_test_split

    from ml.prepare_data import prepare_pipeline

    x, y = prepare_pipeline(CSV_PATH, normalise_data=False)
    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )
    model = train_xgboost(x_train, y_train)
    metrics = evaluate_model(model, x_test, y_test)
    assert metrics["accuracy"] >= 0.65, (
        f"XGBoost accuracy {metrics['accuracy']:.3f} is below 0.65 threshold"
    )


# ---------- REQ-NF3: no hardcoded values in train_models ----------


def test_train_models_uses_constants() -> None:
    """train_models.py source imports from ml.constants, no hardcoded paths (REQ-NF3).

    Ensures all magic values are centralised in constants.py.
    """
    import ml.train_models as module

    module_source = inspect.getsource(module)
    assert "from ml.constants import" in module_source, (
        "train_models.py must import from ml.constants"
    )
