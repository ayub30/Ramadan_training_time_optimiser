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

NN_MODEL_PATH: str = f"{MODELS_DIR}/nn_model.pkl"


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
        n_estimators=300,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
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


def load_nn_model(path: str = None):  # noqa: ANN201
    """Load a serialised Neural Network (MLPClassifier) model from disk.

    Parameters
    ----------
    path:
        File path to the ``.pkl`` file.  Defaults to NN_MODEL_PATH constant.

    Returns
    -------
    MLPClassifier
        Deserialised fitted model ready for inference.
    """
    import ml.train_models as _self
    resolved_path = path if path is not None else _self.NN_MODEL_PATH
    return joblib.load(resolved_path)


if __name__ == "__main__":
    from sklearn.model_selection import train_test_split
    from ml.constants import CSV_PATH, TEST_SIZE
    from ml.prepare_data import prepare_pipeline

    print("Loading data from", CSV_PATH)
    # LR uses normalised features; XGBoost uses raw features (API matches this)
    X_norm, y = prepare_pipeline(CSV_PATH, normalise_data=True)
    X_raw, _  = prepare_pipeline(CSV_PATH, normalise_data=False)

    X_norm_train, X_norm_test, y_train, y_test = train_test_split(
        X_norm, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )
    X_raw_train, X_raw_test, _, _ = train_test_split(
        X_raw, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )

    print("\nTraining Logistic Regression (normalised features)...")
    lr = train_logistic_regression(X_norm_train, y_train)
    save_lr_model(lr)
    lr_metrics = evaluate_model(lr, X_norm_test, y_test)
    print(f"  Saved → {LR_MODEL_PATH}  accuracy: {lr_metrics['accuracy']:.4f}")

    print("Training XGBoost (raw features)...")
    xgb = train_xgboost(X_raw_train, y_train)
    save_xgb_model(xgb)
    xgb_metrics = evaluate_model(xgb, X_raw_test, y_test)
    print(f"  Saved → {XGB_MODEL_PATH}  accuracy: {xgb_metrics['accuracy']:.4f}")

    print("\nDone. Run 'python -m ml.train_neural_net' to also train the neural net.")
