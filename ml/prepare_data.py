"""Data preparation functions for the training time optimiser.

Loads, normalises, and splits workout data into features and target.
All column references are imported from ml.constants -- no hardcoded names.
All functions follow immutable patterns: inputs are never mutated.
"""

import pandas as pd

from ml.constants import (
    CSV_PATH,
    FEATURES,
    NORMALISATION_DIVISORS,
    TARGET,
)


def load_data(csv_path: str) -> pd.DataFrame:
    """Read the enriched workout CSV and cast the target column to int.

    Args:
        csv_path: Path to the CSV file to load.

    Returns:
        DataFrame with all columns, target cast to integer dtype.
    """
    df = pd.read_csv(csv_path)
    df = df.assign(**{TARGET: df[TARGET].astype(int)})
    return df


def normalise(df: pd.DataFrame) -> pd.DataFrame:
    """Normalise numeric columns by dividing by their configured divisors.

    Passthrough features (already in valid ranges) are left unchanged.
    The input DataFrame is never mutated.

    Args:
        df: Raw DataFrame with all feature columns.

    Returns:
        New DataFrame with normalised values for configured columns.
    """
    result = df.copy()
    for col, divisor in NORMALISATION_DIVISORS.items():
        result[col] = result[col] / divisor
    return result


def split_features_target(
    df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.Series]:
    """Extract feature matrix X and target vector y from a DataFrame.

    Args:
        df: DataFrame containing all feature and target columns.

    Returns:
        Tuple of (X, y) where X has exactly the FEATURES columns
        and y is the TARGET series. Both are copies.
    """
    x = df[list(FEATURES)].copy()
    y = df[TARGET].copy()
    return x, y


def prepare_pipeline(
    csv_path: str,
    normalise_data: bool = True,
) -> tuple[pd.DataFrame, pd.Series]:
    """End-to-end pipeline: load, optionally normalise, then split.

    Args:
        csv_path: Path to the CSV file to load.
        normalise_data: Whether to apply normalisation. Defaults to True.

    Returns:
        Tuple of (X, y) ready for model training.
    """
    df = load_data(csv_path)
    if normalise_data:
        df = normalise(df)
    return split_features_target(df)
