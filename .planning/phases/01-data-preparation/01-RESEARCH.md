# Phase 1: Data Preparation - Research

**Researched:** 2026-03-10
**Domain:** Python data loading, normalisation, train/test splitting
**Confidence:** HIGH

## Summary

Phase 1 prepares the workout dataset (351 rows, 18 columns) for two downstream models: Logistic Regression (needs normalised features) and XGBoost (uses raw features). The work is pure Python data wrangling with pandas, producing clean NumPy arrays.

The dataset has no nulls, a balanced binary target (164 bad / 187 good workouts), and 15 usable features (excluding `date`, `source`, `workout_hour`, and `good_workout`). The critical investigation item -- `fasting_hours` range -- is resolved: it spans 0.0 to 16.49, so dividing by 17 (ceiling) brings it into [0, ~0.97].

**Primary recommendation:** Use pandas for CSV loading and column selection, apply normalisation via immutable column-wise division using a constants dict, return NumPy arrays for scikit-learn/XGBoost compatibility.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REQ-D1 | Load workout_data_enriched.csv (351 rows, 17 columns) | pandas.read_csv; verified 351 rows, 18 cols (17 + source) |
| REQ-D2 | Normalise features for LR using defined divisors | Divisor dict in constants.py; immutable df.div() pattern |
| REQ-D3 | Passthrough columns already in [0,1] range unchanged | 5 columns identified: hour_sin, hour_cos, sleep_consistency, water_last_4h, is_ramadan |
| REQ-D4 | Split features (X) and target (y = good_workout) | Feature list constant; df[FEATURES].values / df[TARGET].values |
| REQ-D5 | Never mutate original DataFrame (immutability) | Always return new DataFrames; use .copy() and functional patterns |
| REQ-NF1 | Test coverage >= 80% for ml/ | pytest + pytest-cov; target 90%+ for this small module |
| REQ-NF2 | TDD methodology (tests first) | pytest as framework; test file written before implementation |
| REQ-NF3 | No hardcoded values (use constants.py) | All feature lists, divisors, file paths in constants.py |
| REQ-NF4 | Immutable data patterns throughout | Functional style: input -> new output, never modify in place |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| pandas | >=2.0 | CSV loading, DataFrame operations | Industry standard for tabular data |
| numpy | >=1.24 | Array output for ML models | Required by scikit-learn and XGBoost |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| pytest | >=7.0 | Test framework | All unit tests |
| pytest-cov | >=4.0 | Coverage reporting | Enforce 80%+ coverage |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| pandas | polars | Faster but overkill for 351 rows; less ecosystem compatibility |
| Manual normalisation | sklearn StandardScaler | Scaler uses mean/std not divide-by-max; doesn't match user spec |

**Installation:**
```bash
pip install pandas numpy pytest pytest-cov
```

## Architecture Patterns

### Recommended Project Structure
```
ml/
  __init__.py          # Empty, makes ml a package
  constants.py         # Feature lists, normalisation divisors, file paths
  prepare_data.py      # load_data(), normalise(), split_features_target()
tests/
  __init__.py          # Empty
  test_prepare_data.py # Unit tests for all prepare_data functions
data/
  workout_data_enriched.csv  # Source dataset (already exists)
```

### Pattern 1: Constants as Frozen Data
**What:** All magic numbers and feature lists live in `constants.py` as module-level constants (tuples for immutability).
**When to use:** Always -- REQ-NF3 mandates no hardcoded values.
**Example:**
```python
# ml/constants.py

# Features used by both models (order matters for consistency)
FEATURES: tuple[str, ...] = (
    "hour_sin", "hour_cos", "sleep_duration", "sleep_debt",
    "sleep_consistency", "fasting_hours", "water_last_4h",
    "steps_total", "steps_last_3h", "suhoor_carb",
    "ambient_temp", "ramadan_day", "duration_min", "is_ramadan",
)

TARGET: str = "good_workout"

# Divisors for normalisation (LR only). Keys = column names, values = divisor.
# Columns NOT in this dict are already [0,1] and pass through unchanged.
NORMALISATION_DIVISORS: dict[str, float] = {
    "sleep_duration": 10.0,
    "sleep_debt": 6.0,
    "steps_total": 20_000.0,
    "steps_last_3h": 6_000.0,
    "ambient_temp": 40.0,
    "ramadan_day": 30.0,
    "duration_min": 120.0,
    "suhoor_carb": 2.0,
    "fasting_hours": 17.0,  # max in data is 16.49, use 17 as clean ceiling
}

# Columns that are already in [0,1] and need no scaling
PASSTHROUGH_FEATURES: tuple[str, ...] = (
    "hour_sin", "hour_cos", "sleep_consistency",
    "water_last_4h", "is_ramadan",
)

CSV_PATH: str = "data/workout_data_enriched.csv"

# Columns to drop (not features, not target)
DROP_COLUMNS: tuple[str, ...] = ("date", "workout_hour", "source")
```

### Pattern 2: Immutable DataFrame Operations
**What:** Every function returns a new DataFrame; never mutates input.
**When to use:** All data transformations (REQ-D5, REQ-NF4).
**Example:**
```python
import pandas as pd
from ml.constants import NORMALISATION_DIVISORS, FEATURES, TARGET

def load_data(csv_path: str) -> pd.DataFrame:
    """Load CSV and return DataFrame. No mutation."""
    return pd.read_csv(csv_path)

def normalise(df: pd.DataFrame) -> pd.DataFrame:
    """Return new DataFrame with normalised feature columns.
    Original df is never modified."""
    result = df.copy()
    for col, divisor in NORMALISATION_DIVISORS.items():
        result[col] = result[col] / divisor
    return result

def split_features_target(
    df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.Series]:
    """Return (X, y) without modifying input df."""
    X = df[list(FEATURES)].copy()
    y = df[TARGET].copy()
    return X, y
```

### Pattern 3: Functional Pipeline
**What:** Compose load -> normalise -> split as a pipeline function for convenience.
**When to use:** When downstream callers need the full pipeline.
**Example:**
```python
def prepare_pipeline(
    csv_path: str, normalise_features: bool = True
) -> tuple[pd.DataFrame, pd.Series]:
    """Full pipeline: load -> optionally normalise -> split."""
    df = load_data(csv_path)
    if normalise_features:
        df = normalise(df)
    return split_features_target(df)
```

### Anti-Patterns to Avoid
- **In-place mutation:** Never use `df.drop(inplace=True)` or `df[col] = ...` on the input DataFrame. Always `.copy()` first.
- **Hardcoded column names in functions:** Always reference `constants.py`.
- **Returning raw lists:** Return DataFrames/Series or `.values` (NumPy arrays) for ML compatibility.
- **Coupling normalisation to loading:** Keep them separate so XGBoost can use raw data.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSV parsing | Custom file reader | `pd.read_csv()` | Handles encoding, dtypes, edge cases |
| Array conversion | Manual loops | `df.values` or `df.to_numpy()` | Correct dtype handling, contiguous memory |
| Test runner | Custom test harness | pytest | Fixtures, parametrize, coverage integration |

**Key insight:** This phase is intentionally simple -- the complexity is in getting the constants and normalisation rules exactly right, not in the code itself.

## Common Pitfalls

### Pitfall 1: Mutating the Original DataFrame
**What goes wrong:** `normalise()` modifies the input DataFrame, corrupting raw data for XGBoost.
**Why it happens:** Forgetting `.copy()` before column assignment.
**How to avoid:** Every function that transforms data must `.copy()` first. Tests should verify original is unchanged.
**Warning signs:** XGBoost getting normalised data; test comparing `id(input_df)` to internal state.

### Pitfall 2: hour_sin Range is [-1, 1], Not [0, 1]
**What goes wrong:** Treating hour_sin and hour_cos as [0,1] features when they actually range [-1, 1].
**Why it happens:** The spec says "leave as-is (already 0-1)" but sin/cos are [-1, 1].
**How to avoid:** They ARE passthrough (no normalisation needed) since both models can handle [-1, 1]. Document this clearly in constants. Do NOT try to rescale them.
**Warning signs:** Someone adding hour_sin to NORMALISATION_DIVISORS.

### Pitfall 3: water_last_4h Exceeds 1.0
**What goes wrong:** Assuming water_last_4h is strictly [0, 1] when data shows max of 1.2.
**Why it happens:** Listed as passthrough but actual range is [0.13, 1.2].
**How to avoid:** Accept values > 1.0 as valid (the spec says leave as-is). Do not clip or renormalise.
**Warning signs:** Adding water_last_4h to divisors dict.

### Pitfall 4: Feature Order Inconsistency
**What goes wrong:** Training uses one column order, inference uses another, producing wrong predictions.
**Why it happens:** Using set-like operations or different column lists in training vs API.
**How to avoid:** Single `FEATURES` tuple in constants.py used everywhere. Tuple preserves order.
**Warning signs:** Different feature lists in different files.

### Pitfall 5: Integer vs Float Target
**What goes wrong:** `good_workout` loaded as float instead of int, causing issues with classification metrics.
**Why it happens:** pandas may infer float dtype.
**How to avoid:** Explicitly cast: `df[TARGET].astype(int)`.
**Warning signs:** Warnings from sklearn about continuous targets.

## Code Examples

### Loading and Verifying Shape
```python
# Source: pandas documentation + project dataset analysis
df = pd.read_csv("data/workout_data_enriched.csv")
assert df.shape == (351, 18), f"Unexpected shape: {df.shape}"
assert df.isnull().sum().sum() == 0, "Dataset contains nulls"
```

### Normalisation Verification
```python
# After normalisation, all features should be roughly [0, 1]
# (except hour_sin/hour_cos which are [-1, 1])
normalised = normalise(df)
for col, divisor in NORMALISATION_DIVISORS.items():
    max_val = normalised[col].max()
    assert max_val <= 1.0, f"{col} max {max_val} exceeds 1.0 after normalisation"
```

### Immutability Test
```python
def test_normalise_does_not_mutate_input():
    df = load_data(CSV_PATH)
    original_values = df.values.copy()
    _ = normalise(df)
    assert (df.values == original_values).all(), "Original DataFrame was mutated"
```

## Dataset Analysis Summary

| Property | Value |
|----------|-------|
| Rows | 351 |
| Columns | 18 (15 features + date + workout_hour + source) |
| Target | good_workout (binary: 0=164, 1=187) |
| Nulls | 0 |
| fasting_hours range | 0.0 - 16.49 (use /17 divisor) |
| suhoor_carb range | 0 - 2 (matches /2 spec) |
| water_last_4h range | 0.13 - 1.2 (exceeds 1.0, leave as-is per spec) |
| hour_sin/hour_cos range | [-1, 1] (passthrough, not [0,1]) |
| source column | "real" or "synthetic" (drop for ML) |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | pytest >= 7.0 |
| Config file | none -- Wave 0 must create pytest.ini or pyproject.toml [tool.pytest] |
| Quick run command | `python -m pytest tests/test_prepare_data.py -x -q` |
| Full suite command | `python -m pytest tests/ --cov=ml --cov-report=term-missing --cov-fail-under=80` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REQ-D1 | Load CSV returns correct shape/columns | unit | `python -m pytest tests/test_prepare_data.py::test_load_data -x` | Wave 0 |
| REQ-D2 | Normalised values within expected range | unit | `python -m pytest tests/test_prepare_data.py::test_normalise_ranges -x` | Wave 0 |
| REQ-D3 | Passthrough columns unchanged | unit | `python -m pytest tests/test_prepare_data.py::test_passthrough_unchanged -x` | Wave 0 |
| REQ-D4 | X has correct features, y is target | unit | `python -m pytest tests/test_prepare_data.py::test_split_features_target -x` | Wave 0 |
| REQ-D5 | Original DataFrame not mutated | unit | `python -m pytest tests/test_prepare_data.py::test_immutability -x` | Wave 0 |
| REQ-NF3 | No hardcoded values in prepare_data.py | unit | `python -m pytest tests/test_prepare_data.py::test_uses_constants -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `python -m pytest tests/test_prepare_data.py -x -q`
- **Per wave merge:** `python -m pytest tests/ --cov=ml --cov-report=term-missing --cov-fail-under=80`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/__init__.py` -- make tests a package
- [ ] `tests/test_prepare_data.py` -- covers REQ-D1 through REQ-D5, REQ-NF3
- [ ] `ml/__init__.py` -- make ml a package
- [ ] `pyproject.toml` or `pytest.ini` -- pytest configuration
- [ ] `requirements.txt` -- pandas, numpy, pytest, pytest-cov

## Open Questions

1. **hour_sin/hour_cos range [-1, 1]**
   - What we know: These are sine/cosine encodings of workout hour, naturally [-1, 1]
   - What's unclear: The spec says "already 0-1" but they are [-1, 1]
   - Recommendation: Leave as-is (passthrough). Both LR and XGBoost handle [-1, 1] fine. Document the discrepancy.

2. **water_last_4h exceeds 1.0 (max 1.2)**
   - What we know: Spec says passthrough but data has values > 1.0
   - What's unclear: Whether this is intentional or data quality issue
   - Recommendation: Leave as-is per spec. Do not clip or normalise.

3. **`source` column usage**
   - What we know: Values are "real" or "synthetic", not a feature
   - What's unclear: Whether to filter by source or use all data
   - Recommendation: Drop for ML (not a predictive feature). Include all 351 rows.

## Sources

### Primary (HIGH confidence)
- Dataset analysis: Direct CSV inspection of `data/workout_data_enriched.csv` (351 rows verified)
- pandas documentation: read_csv, DataFrame.copy(), DataFrame.values
- pytest documentation: fixtures, parametrize, coverage

### Secondary (MEDIUM confidence)
- User specification: normalisation divisors and passthrough rules from phase description

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - pandas/numpy/pytest are universally standard for this task
- Architecture: HIGH - simple CRUD-level data wrangling, patterns well-established
- Pitfalls: HIGH - identified from direct dataset inspection (hour_sin range, water_last_4h > 1.0)
- Normalisation rules: MEDIUM - fasting_hours divisor (17) is a reasonable ceiling but user should confirm

**Research date:** 2026-03-10
**Valid until:** 2026-04-10 (stable domain, no fast-moving dependencies)
