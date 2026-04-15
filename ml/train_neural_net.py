"""Train a neural network (MLPClassifier) for TrainingTimeOptimiser.

Uses StandardScaler (zero-mean, unit-variance) for normalisation — more
appropriate for neural networks than simple division scaling.
The fitted scaler is saved alongside the model so the API can apply it
at inference time.

Run from the project root:
    python -m ml.train_neural_net
"""

import pathlib

import joblib
import pandas as pd
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

from ml.constants import (
    CSV_PATH,
    DROP_COLUMNS,
    FEATURES,
    LR_MODEL_PATH,
    MODELS_DIR,
    NORMALISATION_DIVISORS,
    RANDOM_STATE,
    TARGET,
    TEST_SIZE,
    XGB_MODEL_PATH,
)

NN_MODEL_PATH: str = f"{MODELS_DIR}/nn_model.pkl"


def _load_raw() -> tuple:
    """Load enriched CSV and return (X_raw, y)."""
    df = pd.read_csv(CSV_PATH).drop(columns=list(DROP_COLUMNS), errors="ignore")
    return df[list(FEATURES)].copy(), df[TARGET].copy()


def _lr_normalise(X: pd.DataFrame) -> pd.DataFrame:
    """Apply the same simple-division normalisation used by LR, for comparison."""
    X_norm = X.copy()
    for col, divisor in NORMALISATION_DIVISORS.items():
        if col in X_norm.columns:
            X_norm[col] = X_norm[col] / divisor
    return X_norm


# ---------------------------------------------------------------------------
# Load + split (stratified to preserve class balance)
# ---------------------------------------------------------------------------
X_raw, y = _load_raw()

X_train, X_test, y_train, y_test = train_test_split(
    X_raw, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
)

# ---------------------------------------------------------------------------
# Neural Net: StandardScaler + MLP in a Pipeline
# Pipeline makes it trivially deployable — scaler state is saved with the model
# ---------------------------------------------------------------------------
nn_pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("mlp", MLPClassifier(
        hidden_layer_sizes=(64, 32),   # smaller network — less overfitting
        activation="relu",
        solver="adam",
        alpha=0.05,            # stronger L2 regularisation (was 0.001)
        batch_size=32,
        learning_rate="adaptive",
        max_iter=500,
        early_stopping=True,
        validation_fraction=0.20,
        n_iter_no_change=30,
        random_state=RANDOM_STATE,
    )),
])

nn_pipeline.fit(X_train, y_train)

nn_train_acc = accuracy_score(y_train, nn_pipeline.predict(X_train))
nn_test_acc  = accuracy_score(y_test,  nn_pipeline.predict(X_test))

print(f"Neural Net  — train accuracy: {nn_train_acc:.4f}")
print(f"Neural Net  — test accuracy:  {nn_test_acc:.4f}")

# ---------------------------------------------------------------------------
# Compare against existing LR and XGBoost on same test split
# ---------------------------------------------------------------------------
try:
    X_norm_test = _lr_normalise(X_test)

    lr_model = joblib.load(LR_MODEL_PATH)
    lr_test_acc = accuracy_score(y_test, lr_model.predict(X_norm_test))

    xgb_model = XGBClassifier()
    xgb_model.load_model(XGB_MODEL_PATH)
    xgb_test_acc = accuracy_score(y_test, xgb_model.predict(X_test))

    print("\n" + "=" * 45)
    print(f"{'Model':<25} {'Test Accuracy':>12}")
    print("-" * 45)
    print(f"{'Logistic Regression':<25} {lr_test_acc:>12.4f}")
    print(f"{'XGBoost':<25} {xgb_test_acc:>12.4f}")
    print(f"{'Neural Net (MLP)':<25} {nn_test_acc:>12.4f}")
    print("=" * 45)
except FileNotFoundError as e:
    print(f"\nCould not load existing models for comparison: {e}")
    print("Run 'python -m ml.train_models' first.")

# ---------------------------------------------------------------------------
# Save neural net pipeline (scaler + model together)
# ---------------------------------------------------------------------------
pathlib.Path(MODELS_DIR).mkdir(parents=True, exist_ok=True)
joblib.dump(nn_pipeline, NN_MODEL_PATH)
print(f"\nNeural network pipeline saved to {NN_MODEL_PATH}")
