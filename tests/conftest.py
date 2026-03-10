"""Shared pytest fixtures for the ML test suite.

Provides synthetic training data and temporary directory helpers
used across multiple test modules.
"""

import numpy as np
import pandas as pd
import pytest

from ml.constants import FEATURES


@pytest.fixture
def sample_features() -> pd.DataFrame:
    """Return a DataFrame with 50 rows and 14 columns matching FEATURES.

    Values are generated with a fixed seed for reproducibility.
    """
    rng = np.random.default_rng(42)
    data = {col: rng.random(50) for col in FEATURES}
    return pd.DataFrame(data)


@pytest.fixture
def sample_target() -> pd.Series:
    """Return a Series of 50 binary (0/1) values for classification.

    Generated with the same fixed seed as sample_features.
    """
    rng = np.random.default_rng(42)
    return pd.Series(rng.integers(0, 2, size=50), name="good_workout")


@pytest.fixture
def tmp_model_dir(tmp_path):
    """Return a temporary directory path for saving model files during tests."""
    model_dir = tmp_path / "models"
    model_dir.mkdir()
    return model_dir
