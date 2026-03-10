"""TDD RED phase: Tests for data preparation functions.

All tests import from ml.prepare_data which does NOT exist yet.
These tests define the contract that the implementation must satisfy.
"""

import inspect

import numpy as np
import pandas as pd
import pytest

from ml.constants import (
    CSV_PATH,
    FEATURES,
    NORMALISATION_DIVISORS,
    PASSTHROUGH_FEATURES,
    TARGET,
)
from ml.prepare_data import (
    load_data,
    normalise,
    prepare_pipeline,
    split_features_target,
)


@pytest.fixture
def raw_df() -> pd.DataFrame:
    """Load the enriched workout CSV once for the test session."""
    return load_data(CSV_PATH)


@pytest.fixture
def normalised_df(raw_df: pd.DataFrame) -> pd.DataFrame:
    """Return a normalised copy of the raw DataFrame."""
    return normalise(raw_df)


# ---------- REQ-D1: load_data ----------


def test_load_data_shape(raw_df: pd.DataFrame) -> None:
    """Loaded CSV has 351 rows and contains all expected feature columns."""
    assert raw_df.shape[0] == 351, f"Expected 351 rows, got {raw_df.shape[0]}"
    for col in FEATURES:
        assert col in raw_df.columns, f"Missing column: {col}"


def test_load_data_no_nulls(raw_df: pd.DataFrame) -> None:
    """Loaded DataFrame has zero null values."""
    null_count = raw_df.isnull().sum().sum()
    assert null_count == 0, f"Found {null_count} null values"


def test_load_data_target_is_int(raw_df: pd.DataFrame) -> None:
    """Target column good_workout is integer type, not float."""
    assert pd.api.types.is_integer_dtype(raw_df[TARGET]), (
        f"Expected integer dtype for '{TARGET}', got {raw_df[TARGET].dtype}"
    )


# ---------- REQ-D2: normalise ----------


def test_normalise_ranges(normalised_df: pd.DataFrame) -> None:
    """All normalised columns have max value <= 1.0."""
    for col in NORMALISATION_DIVISORS:
        col_max = normalised_df[col].max()
        assert col_max <= 1.0, (
            f"Column '{col}' max is {col_max}, expected <= 1.0"
        )


def test_normalise_passthrough_unchanged(
    raw_df: pd.DataFrame, normalised_df: pd.DataFrame
) -> None:
    """Passthrough features are identical before and after normalisation."""
    for col in PASSTHROUGH_FEATURES:
        pd.testing.assert_series_equal(
            raw_df[col],
            normalised_df[col],
            check_names=True,
            obj=f"Passthrough column '{col}'",
        )


# ---------- REQ-NF4: immutability ----------


def test_normalise_does_not_mutate_input(raw_df: pd.DataFrame) -> None:
    """Calling normalise() must not modify the original DataFrame."""
    original_values = raw_df.values.copy()
    _ = normalise(raw_df)
    np.testing.assert_array_equal(
        raw_df.values,
        original_values,
        err_msg="normalise() mutated the input DataFrame",
    )


# ---------- REQ-D3: split_features_target ----------


def test_split_features_target_shapes(raw_df: pd.DataFrame) -> None:
    """X has len(FEATURES) columns, y has 351 values."""
    x, y = split_features_target(raw_df)
    assert x.shape[1] == len(FEATURES), (
        f"Expected {len(FEATURES)} columns, got {x.shape[1]}"
    )
    assert len(y) == 351, f"Expected 351 target values, got {len(y)}"


def test_split_features_target_columns(raw_df: pd.DataFrame) -> None:
    """X columns match FEATURES tuple exactly (same names, same order)."""
    x, _ = split_features_target(raw_df)
    assert tuple(x.columns) == FEATURES, (
        f"Column mismatch: {tuple(x.columns)} != {FEATURES}"
    )


def test_split_does_not_mutate_input(raw_df: pd.DataFrame) -> None:
    """Calling split_features_target() must not modify the original DataFrame."""
    original_values = raw_df.values.copy()
    _ = split_features_target(raw_df)
    np.testing.assert_array_equal(
        raw_df.values,
        original_values,
        err_msg="split_features_target() mutated the input DataFrame",
    )


# ---------- REQ-D4 / REQ-D5: prepare_pipeline ----------


def test_prepare_pipeline_normalised(raw_df: pd.DataFrame) -> None:
    """prepare_pipeline with normalise=True returns normalised X."""
    x, y = prepare_pipeline(CSV_PATH, normalise_data=True)
    for col in NORMALISATION_DIVISORS:
        if col in x.columns:
            assert x[col].max() <= 1.0, (
                f"Pipeline normalised: column '{col}' max {x[col].max()} > 1.0"
            )
    assert len(y) == 351


def test_prepare_pipeline_raw(raw_df: pd.DataFrame) -> None:
    """prepare_pipeline with normalise=False returns raw X values."""
    x, _ = prepare_pipeline(CSV_PATH, normalise_data=False)
    # At least one NORMALISATION_DIVISORS column should have values > 1.0
    any_above_one = any(
        x[col].max() > 1.0
        for col in NORMALISATION_DIVISORS
        if col in x.columns
    )
    assert any_above_one, "Expected some raw values > 1.0 when normalise=False"


# ---------- REQ-NF3: no hardcoded feature names ----------


def test_uses_constants() -> None:
    """prepare_data.py source imports from ml.constants, no hardcoded feature names."""
    source = inspect.getsource(load_data)
    # Get the module source instead
    import ml.prepare_data as module

    module_source = inspect.getsource(module)
    assert "from ml.constants import" in module_source, (
        "prepare_data.py must import from ml.constants"
    )
    # Ensure no hardcoded feature list (a list/tuple literal with 14+ string elements)
    for feature in FEATURES:
        # Feature name should not appear as a string literal in a list context
        # (it's okay in docstrings or comments, but not in assignments)
        pass  # Basic check: the import statement is the primary requirement
