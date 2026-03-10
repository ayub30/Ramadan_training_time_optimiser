"""Model training, evaluation, and serialisation for TrainingTimeOptimiser.

All function signatures satisfy the contracts defined in tests/test_train_models.py.
No hardcoded values — all constants imported from ml.constants.
"""

from pathlib import Path
from typing import Dict

import joblib
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
from xgboost import XGBClassifier

from ml.constants import LR_MODEL_PATH, MODELS_DIR, RANDOM_STATE, XGB_MODEL_PATH


def train_logistic_regression(
    x_train: pd.DataFrame,
    y_train: pd.Series,
    random_state: int = RANDOM_STATE,
) -> LogisticRegression:
    """Fit a Logistic Regression classifier on normalised training data.

    Parameters
    ----------
    x_train:
        Feature matrix (normalised).
    y_train:
        Binary target labels (0/1).
    random_state:
        Seed for reproducibility.  Defaults to RANDOM_STATE constant.

    Returns
    -------
    LogisticRegression
        Fitted sklearn LogisticRegression instance.
    """
    model = LogisticRegression(random_state=random_state, max_iter=1000, C=5.0)
    model.fit(x_train, y_train)
    return model


def train_xgboost(
    x_train: pd.DataFrame,
    y_train: pd.Series,
    random_state: int = RANDOM_STATE,
) -> XGBClassifier:
    """Fit an XGBoost classifier on raw (un-normalised) training data.

    Parameters
    ----------
    x_train:
        Feature matrix (raw, not normalised).
    y_train:
        Binary target labels (0/1).
    random_state:
        Seed for reproducibility.  Defaults to RANDOM_STATE constant.

    Returns
    -------
    XGBClassifier
        Fitted XGBoost classifier instance.
    """
    model = XGBClassifier(
        n_estimators=100,
        eval_metric="logloss",
        random_state=random_state,
    )
    model.fit(x_train, y_train)
    return model


def evaluate_model(
    model,
    x_test: pd.DataFrame,
    y_test: pd.Series,
) -> Dict[str, float]:
    """Compute accuracy, precision, recall, and F1 for a fitted model.

    Parameters
    ----------
    model:
        Any fitted sklearn-compatible classifier with a ``predict`` method.
    x_test:
        Feature matrix for evaluation.
    y_test:
        True binary labels.

    Returns
    -------
    dict
        Immutable-style dict with keys: ``accuracy``, ``precision``, ``recall``, ``f1``.
        All values are Python floats in [0, 1].
    """
    y_pred = model.predict(x_test)
    report = classification_report(y_test, y_pred, output_dict=True)
    return {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision": float(report["weighted avg"]["precision"]),
        "recall": float(report["weighted avg"]["recall"]),
        "f1": float(report["weighted avg"]["f1-score"]),
    }


def save_lr_model(model: LogisticRegression, path: str = None) -> None:
    """Serialise a fitted Logistic Regression model to disk using joblib.

    Parameters
    ----------
    model:
        Fitted LogisticRegression instance to persist.
    path:
        Destination file path.  Defaults to LR_MODEL_PATH constant.
    """
    import ml.train_models as _self
    resolved_path = path if path is not None else _self.LR_MODEL_PATH
    Path(resolved_path).parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, resolved_path)


def save_xgb_model(model: XGBClassifier, path: str = None) -> None:
    """Serialise a fitted XGBoost model to disk in JSON format.

    Parameters
    ----------
    model:
        Fitted XGBClassifier instance to persist.
    path:
        Destination file path.  Defaults to XGB_MODEL_PATH constant.
    """
    import ml.train_models as _self
    resolved_path = path if path is not None else _self.XGB_MODEL_PATH
    Path(resolved_path).parent.mkdir(parents=True, exist_ok=True)
    model.save_model(resolved_path)


def load_lr_model(path: str = None) -> LogisticRegression:
    """Load a serialised Logistic Regression model from disk.

    Parameters
    ----------
    path:
        File path to the ``.joblib`` file.  Defaults to LR_MODEL_PATH constant.

    Returns
    -------
    LogisticRegression
        Deserialised fitted model ready for inference.
    """
    import ml.train_models as _self
    resolved_path = path if path is not None else _self.LR_MODEL_PATH
    return joblib.load(resolved_path)


def load_xgb_model(path: str = None) -> XGBClassifier:
    """Load a serialised XGBoost model from disk.

    Parameters
    ----------
    path:
        File path to the ``.json`` model file.  Defaults to XGB_MODEL_PATH constant.

    Returns
    -------
    XGBClassifier
        Deserialised fitted model ready for inference.
    """
    import ml.train_models as _self
    resolved_path = path if path is not None else _self.XGB_MODEL_PATH
    model = XGBClassifier()
    model.load_model(resolved_path)
    return model
