# Phase 2: Model Training - Research

**Researched:** 2026-03-10
**Domain:** Binary classification (Logistic Regression + XGBoost), model serialisation
**Confidence:** HIGH

## Summary

Phase 2 trains two classifiers -- Logistic Regression (on normalised features) and XGBoost (on raw features) -- to predict `good_workout`. The existing `prepare_pipeline()` in `ml/prepare_data.py` already supports both modes via the `normalise_data` parameter, providing clean `(X, y)` tuples ready for `train_test_split`.

The dataset is small (351 rows), so training is near-instant. The main complexity lies in proper evaluation (accuracy, precision, recall, F1), meeting the 65% accuracy threshold, and serialising models with reproducible loading. scikit-learn 1.8.0 and xgboost 3.2.0 are the current stable versions.

**Primary recommendation:** Use `sklearn.linear_model.LogisticRegression` and `xgboost.XGBClassifier` (scikit-learn API), evaluate with `sklearn.metrics.classification_report`, serialise LR with `joblib` and XGBoost with its native `save_model`/`load_model` (JSON format for portability).

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REQ-M1 | Train Logistic Regression on normalised features | `LogisticRegression.fit()` on output of `prepare_pipeline(csv_path, normalise_data=True)` |
| REQ-M2 | Train XGBoost on raw (unnormalised) features | `XGBClassifier.fit()` on output of `prepare_pipeline(csv_path, normalise_data=False)` |
| REQ-M3 | Evaluate both models (accuracy, precision, recall, F1) | `classification_report(output_dict=True)` + `accuracy_score` |
| REQ-M4 | Achieve >= 65% accuracy on test set | `train_test_split` with `random_state` for reproducibility; assert `accuracy_score >= 0.65` |
| REQ-M5 | Serialise models to ml/models/ directory | `joblib.dump` for LR, `xgb_model.save_model("model.json")` for XGBoost |
| REQ-M6 | Support loading saved models for inference | `joblib.load` for LR, `XGBClassifier().load_model()` for XGBoost |
| REQ-NF1 | Test coverage >= 80% for ml/ | pytest-cov already configured; mock training for fast unit tests |
| REQ-NF2 | TDD methodology (tests first) | Write `tests/test_train_models.py` RED phase before `ml/train_models.py` |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| scikit-learn | >=1.8.0 | LogisticRegression, metrics, train_test_split | Industry standard for classical ML |
| xgboost | >=3.2.0 | XGBClassifier (gradient boosted trees) | Best-in-class gradient boosting, scikit-learn compatible API |
| joblib | (bundled with sklearn) | Model serialisation for sklearn models | Optimised for numpy arrays, sklearn recommended |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| numpy | >=1.24 | Array operations, assertions | Already installed (Phase 1 dep) |
| pandas | >=2.0 | DataFrame handling | Already installed (Phase 1 dep) |
| pytest | >=7.0 | Testing | Already installed |
| pytest-cov | >=4.0 | Coverage | Already installed |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| joblib for XGBoost | xgb native save_model | Native JSON is portable across xgboost versions; joblib ties to pickle compat |
| classification_report | manual metric calculation | classification_report gives all metrics in one call |

**Installation:**
```bash
pip install scikit-learn>=1.8.0 xgboost>=3.2.0
```

## Architecture Patterns

### Recommended Project Structure
```
ml/
  constants.py          # (exists) feature lists, divisors, paths
  prepare_data.py       # (exists) load, normalise, split
  train_models.py       # (NEW) train, evaluate, save, load
  models/               # (NEW) saved model artefacts
    logistic_regression.joblib
    xgboost_model.json
tests/
  test_prepare_data.py  # (exists)
  test_train_models.py  # (NEW)
```

### Pattern 1: Pure Functions for Training
**What:** Each training function takes (X_train, y_train) and returns a fitted model. No side effects.
**When to use:** Always -- matches project immutability requirement.
**Example:**
```python
from sklearn.linear_model import LogisticRegression

def train_logistic_regression(
    x_train: pd.DataFrame, y_train: pd.Series,
    random_state: int = 42,
) -> LogisticRegression:
    model = LogisticRegression(random_state=random_state, max_iter=1000)
    model.fit(x_train, y_train)
    return model
```

### Pattern 2: Evaluation Returns Dict (Immutable Result)
**What:** Evaluation function returns a frozen dict/dataclass of metrics, never prints.
**When to use:** Keeps evaluation testable and composable.
**Example:**
```python
from sklearn.metrics import accuracy_score, classification_report

def evaluate_model(
    model, x_test: pd.DataFrame, y_test: pd.Series,
) -> dict:
    y_pred = model.predict(x_test)
    report = classification_report(y_test, y_pred, output_dict=True)
    return {
        "accuracy": accuracy_score(y_test, y_pred),
        "precision": report["weighted avg"]["precision"],
        "recall": report["weighted avg"]["recall"],
        "f1": report["weighted avg"]["f1-score"],
    }
```

### Pattern 3: Save/Load with Path Constants
**What:** Model paths defined in constants.py, save/load functions use pathlib.
**When to use:** Always -- avoids hardcoded paths (REQ-NF3).
**Example:**
```python
# In constants.py (additions)
MODELS_DIR: str = "ml/models"
LR_MODEL_PATH: str = "ml/models/logistic_regression.joblib"
XGB_MODEL_PATH: str = "ml/models/xgboost_model.json"
```

### Pattern 4: Reproducible Splitting
**What:** Use `train_test_split` with fixed `random_state` and `stratify=y`.
**When to use:** Always -- small dataset (351 rows), stratification prevents class imbalance in splits.
**Example:**
```python
from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y,
)
```

### Anti-Patterns to Avoid
- **Fitting inside evaluate:** Train and evaluate must be separate functions
- **Saving model inside train:** Training returns model; saving is a separate step
- **Using pickle for XGBoost:** Use native `save_model`/`load_model` for version portability
- **Mutating DataFrames:** All inputs passed immutably, consistent with Phase 1

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Classification metrics | Manual precision/recall calc | `sklearn.metrics.classification_report` | Handles edge cases (zero division, multiclass) |
| Model serialisation | Custom JSON export | `joblib` (sklearn) / `save_model` (xgboost) | Handles numpy dtypes, model internals |
| Train/test splitting | Manual index slicing | `sklearn.model_selection.train_test_split` | Stratification, reproducibility, shuffling |
| Directory creation | Manual os.makedirs checks | `pathlib.Path.mkdir(parents=True, exist_ok=True)` | Idiomatic, safe |

## Common Pitfalls

### Pitfall 1: LogisticRegression max_iter Too Low
**What goes wrong:** Default `max_iter=100` may not converge with 14 features.
**Why it happens:** Solver needs more iterations for convergence on normalised data.
**How to avoid:** Set `max_iter=1000` explicitly.
**Warning signs:** `ConvergenceWarning` in output.

### Pitfall 2: XGBoost eval_metric Warning
**What goes wrong:** XGBoost 3.x warns if `eval_metric` not set for classification.
**Why it happens:** Default metric changed across versions.
**How to avoid:** Set `eval_metric="logloss"` in constructor.
**Warning signs:** FutureWarning or UserWarning during fit.

### Pitfall 3: Not Stratifying Small Dataset Split
**What goes wrong:** Random split on 351 rows can create class imbalance in test set.
**Why it happens:** Small dataset + random split = uneven class distribution.
**How to avoid:** Use `stratify=y` in `train_test_split`.
**Warning signs:** Wildly different accuracy between runs.

### Pitfall 4: Saving XGBoost with joblib
**What goes wrong:** Model loads fail after xgboost version upgrade.
**Why it happens:** joblib uses pickle which is version-sensitive.
**How to avoid:** Use `model.save_model("path.json")` for XGBoost (version-portable).
**Warning signs:** Unpickling errors after `pip install --upgrade xgboost`.

### Pitfall 5: Forgetting to Create models/ Directory
**What goes wrong:** `FileNotFoundError` when saving.
**Why it happens:** `ml/models/` doesn't exist yet.
**How to avoid:** `Path(MODELS_DIR).mkdir(parents=True, exist_ok=True)` before save.

### Pitfall 6: Testing With Real Training (Slow Tests)
**What goes wrong:** Unit tests take seconds instead of milliseconds.
**Why it happens:** Fitting models on real data in every test.
**How to avoid:** Use `unittest.mock.patch` or tiny synthetic datasets for unit tests; reserve real data for one integration test.

## Code Examples

### Train Both Models End-to-End
```python
from ml.prepare_data import prepare_pipeline
from ml.constants import CSV_PATH
from sklearn.model_selection import train_test_split

# LR: normalised data
X_norm, y = prepare_pipeline(CSV_PATH, normalise_data=True)
X_train, X_test, y_train, y_test = train_test_split(
    X_norm, y, test_size=0.2, random_state=42, stratify=y,
)
lr_model = train_logistic_regression(X_train, y_train)
lr_metrics = evaluate_model(lr_model, X_test, y_test)

# XGBoost: raw data
X_raw, y = prepare_pipeline(CSV_PATH, normalise_data=False)
X_train_r, X_test_r, y_train_r, y_test_r = train_test_split(
    X_raw, y, test_size=0.2, random_state=42, stratify=y,
)
xgb_model = train_xgboost(X_train_r, y_train_r)
xgb_metrics = evaluate_model(xgb_model, X_test_r, y_test_r)
```

### Save and Load Models
```python
import joblib
from pathlib import Path
from xgboost import XGBClassifier
from ml.constants import MODELS_DIR, LR_MODEL_PATH, XGB_MODEL_PATH

def save_models(lr_model, xgb_model) -> None:
    Path(MODELS_DIR).mkdir(parents=True, exist_ok=True)
    joblib.dump(lr_model, LR_MODEL_PATH)
    xgb_model.save_model(XGB_MODEL_PATH)

def load_lr_model():
    return joblib.load(LR_MODEL_PATH)

def load_xgb_model():
    model = XGBClassifier()
    model.load_model(XGB_MODEL_PATH)
    return model
```

### Test Pattern (Matching Phase 1 Style)
```python
import pytest
import numpy as np
from unittest.mock import patch, MagicMock

def test_train_logistic_regression_returns_fitted_model():
    """LR model has predict and predict_proba after training."""
    X = pd.DataFrame(np.random.rand(50, 14), columns=FEATURES)
    y = pd.Series(np.random.randint(0, 2, 50))
    model = train_logistic_regression(X, y)
    assert hasattr(model, "predict")
    assert hasattr(model, "predict_proba")
    preds = model.predict(X)
    assert len(preds) == 50

def test_evaluate_model_returns_required_keys():
    """Evaluation dict contains accuracy, precision, recall, f1."""
    # ...mock or use tiny data...
    metrics = evaluate_model(model, X_test, y_test)
    for key in ("accuracy", "precision", "recall", "f1"):
        assert key in metrics
        assert 0.0 <= metrics[key] <= 1.0
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| pickle for all models | joblib (sklearn) + native save (xgb) | xgboost 2.0+ | Version-portable XGBoost models |
| xgboost.train() (Learning API) | XGBClassifier (sklearn API) | xgboost 1.0+ | Consistent fit/predict interface |
| Manual metric loops | classification_report(output_dict=True) | sklearn 0.20+ | Single call for all metrics |
| xgboost use_label_encoder | Removed in xgboost 2.0+ | 2023 | No longer needed; remove if seen |

**Deprecated/outdated:**
- `use_label_encoder=False` parameter: removed in xgboost 2.0+, do not include
- `sklearn.externals.joblib`: use `import joblib` directly (standalone package bundled with sklearn)

## Open Questions

1. **Train/test split consistency across LR and XGBoost**
   - What we know: Both need same `random_state=42` and `stratify=y` for comparable evaluation
   - What's unclear: Whether the split should happen once (shared) or twice (independent)
   - Recommendation: Split once per data variant (normalised/raw) using same random_state; the rows will correspond since source CSV is identical

2. **XGBoost hyperparameter tuning**
   - What we know: Default XGBClassifier params work reasonably for small datasets
   - What's unclear: Whether defaults will hit 65% accuracy on this specific dataset
   - Recommendation: Start with defaults + `n_estimators=100, eval_metric="logloss", random_state=42`; tune only if accuracy threshold not met

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | pytest >=7.0 + pytest-cov >=4.0 |
| Config file | pyproject.toml or pytest.ini (check existing; likely implicit) |
| Quick run command | `python -m pytest tests/test_train_models.py -x -q` |
| Full suite command | `python -m pytest tests/ --cov=ml --cov-report=term-missing` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REQ-M1 | LR trains on normalised features | unit | `pytest tests/test_train_models.py::test_train_logistic_regression -x` | No - Wave 0 |
| REQ-M2 | XGBoost trains on raw features | unit | `pytest tests/test_train_models.py::test_train_xgboost -x` | No - Wave 0 |
| REQ-M3 | Evaluate accuracy/precision/recall/F1 | unit | `pytest tests/test_train_models.py::test_evaluate_model -x` | No - Wave 0 |
| REQ-M4 | >= 65% accuracy on test set | integration | `pytest tests/test_train_models.py::test_accuracy_threshold -x` | No - Wave 0 |
| REQ-M5 | Serialise models to ml/models/ | unit | `pytest tests/test_train_models.py::test_save_models -x` | No - Wave 0 |
| REQ-M6 | Load saved models for inference | unit | `pytest tests/test_train_models.py::test_load_models -x` | No - Wave 0 |
| REQ-NF1 | 80% test coverage | gate | `pytest tests/ --cov=ml --cov-fail-under=80` | N/A |
| REQ-NF2 | TDD (tests first) | process | Write test_train_models.py before train_models.py | N/A |

### Sampling Rate
- **Per task commit:** `python -m pytest tests/test_train_models.py -x -q`
- **Per wave merge:** `python -m pytest tests/ --cov=ml --cov-report=term-missing`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/test_train_models.py` -- covers REQ-M1 through REQ-M6
- [ ] `ml/models/` directory -- created by save function
- [ ] Install dependencies: `pip install scikit-learn>=1.8.0 xgboost>=3.2.0`
- [ ] Add new constants to `ml/constants.py`: MODELS_DIR, LR_MODEL_PATH, XGB_MODEL_PATH, RANDOM_STATE, TEST_SIZE

## Sources

### Primary (HIGH confidence)
- [scikit-learn 1.8.0 docs - LogisticRegression](https://scikit-learn.org/1.5/modules/generated/sklearn.linear_model.LogisticRegression.html)
- [scikit-learn 1.8.0 docs - classification_report](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.classification_report.html)
- [scikit-learn 1.8.0 docs - model evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html)
- [xgboost 3.2.0 docs - Model IO](https://xgboost.readthedocs.io/en/latest/tutorials/saving_model.html)
- [xgboost 3.2.0 docs - Python API](https://xgboost.readthedocs.io/en/latest/python/python_api.html)
- [scikit-learn PyPI](https://pypi.org/project/scikit-learn/) - version 1.8.0 confirmed
- [xgboost PyPI](https://pypi.org/project/xgboost/) - version 3.2.0 confirmed

### Secondary (MEDIUM confidence)
- [Save and Load sklearn models](https://machinelearningmastery.com/save-load-machine-learning-models-python-scikit-learn/)
- [XGBoost save/load best practices](https://mljar.com/blog/xgboost-save-load-python/)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - verified versions on PyPI, well-established libraries
- Architecture: HIGH - follows patterns established in Phase 1, standard sklearn/xgboost APIs
- Pitfalls: HIGH - well-documented issues with convergence, serialisation, small datasets

**Research date:** 2026-03-10
**Valid until:** 2026-04-10 (stable libraries, slow-moving ecosystem)
