"""
ml/generate_data.py — Synthetic Ramadan training data generator.

Generates realistic workout records where:
  - Low water intake      → bad workout
  - Poor sleep            → bad workout
  - Low suhoor carbs      → bad workout (especially later in the day)
  - High fasting hours + no carbs → bad workout
  - Good sleep + hydration + carbs → good workout

Usage:
    python -m ml.generate_data          # writes to data/workout_data_enriched.csv
    python -m ml.generate_data --n 800  # custom row count
"""

from __future__ import annotations

import argparse
import math
import random
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import pandas as pd

RANDOM_SEED = 42
OUTPUT_PATH = "data/workout_data_enriched.csv"
REAL_DATA_PATH = "data/workout_data.csv"

# ---------------------------------------------------------------------------
# Hour-of-day distribution — weights must sum to 1.0
# ---------------------------------------------------------------------------
HOUR_BUCKETS = [
    # (low, high, weight, label)
    (6.0,  9.0,  0.20, "early_morning"),
    (9.0,  12.0, 0.10, "morning"),
    (12.0, 15.0, 0.05, "midday"),
    (15.0, 18.0, 0.15, "afternoon"),
    (18.0, 21.0, 0.30, "evening"),
    (21.0, 24.0, 0.20, "night"),
]


def _sample_hour(rng: random.Random) -> float:
    """Sample a workout hour using realistic bucket weights."""
    weights = [b[2] for b in HOUR_BUCKETS]
    bucket = rng.choices(HOUR_BUCKETS, weights=weights, k=1)[0]
    return round(rng.uniform(bucket[0], bucket[1]), 2)


def _sample_row(rng: random.Random, ramadan_day: int, workout_date: date) -> dict[str, Any]:
    """Generate one synthetic workout record with realistic feature values."""
    is_ramadan = 1 if 1 <= ramadan_day <= 30 else 0
    hour = _sample_hour(rng)

    # Sleep — most people get 5–8h, occasionally less, ~10% severe deprivation (< 3h)
    if rng.random() < 0.10:
        sleep_duration = round(rng.uniform(1.0, 2.9), 2)   # severe deprivation
    else:
        sleep_duration = round(rng.gauss(6.8, 1.0), 2)
        sleep_duration = max(3.0, min(9.5, sleep_duration))

    sleep_debt = round(max(0.0, rng.gauss(0.8, 0.7)), 2)
    sleep_debt = min(sleep_debt, 6.0)

    sleep_consistency = round(rng.uniform(0.3, 1.0), 3)

    # Fasting hours — grows across the day during Ramadan
    # Fajr typically ~5–6am, so fasting hours ≈ workout_hour − 5.5
    if is_ramadan:
        fajr_hour = rng.uniform(4.8, 5.8)
        fasting_hours = round(max(0.0, hour - fajr_hour), 2)
        fasting_hours = min(fasting_hours, 17.0)
    else:
        fasting_hours = round(rng.uniform(0.0, 5.0), 2)

    # Water — 0–1 normalised (1.0 = well-hydrated, ~2L+)
    # Morning slots tend to have lower water (just woke up)
    if hour < 9:
        water_last_4h = round(rng.uniform(0.1, 0.7), 2)
    else:
        water_last_4h = round(rng.uniform(0.2, 1.0), 2)

    # Suhoor carbs — 0–2 scale (0 = none, 2 = large carb meal)
    if is_ramadan:
        # Most people eat suhoor, but some skip or eat poorly
        suhoor_carb = round(rng.choices(
            [rng.uniform(0.0, 0.3), rng.uniform(0.4, 1.0), rng.uniform(1.0, 2.0)],
            weights=[0.15, 0.35, 0.50],
        )[0], 2)
    else:
        suhoor_carb = round(rng.uniform(0.0, 0.5), 2)  # non-Ramadan suhoor rare

    # Steps — accumulate more as day progresses
    steps_total = int(rng.gauss(7000 + hour * 200, 2500))
    steps_total = max(0, min(20000, steps_total))

    steps_last_3h = int(rng.gauss(300 + hour * 50, 500))
    steps_last_3h = max(0, min(6000, steps_last_3h))

    # Temperature — warmer in afternoon
    base_temp = 18 + (hour - 6) * 0.8
    ambient_temp = round(max(5.0, min(42.0, rng.gauss(base_temp, 4.0))), 1)

    # Session duration
    duration_min = round(rng.gauss(50, 15), 1)
    duration_min = max(15.0, min(120.0, duration_min))

    # Cyclic hour encoding
    hour_angle = (2 * math.pi * hour) / 24
    hour_sin = round(math.sin(hour_angle), 4)
    hour_cos = round(math.cos(hour_angle), 4)

    return {
        "date": workout_date.isoformat(),
        "workout_hour": hour,
        "hour_sin": hour_sin,
        "hour_cos": hour_cos,
        "sleep_duration": sleep_duration,
        "sleep_debt": sleep_debt,
        "sleep_consistency": sleep_consistency,
        "fasting_hours": fasting_hours,
        "water_last_4h": water_last_4h,
        "steps_total": steps_total,
        "steps_last_3h": steps_last_3h,
        "suhoor_carb": suhoor_carb,
        "ambient_temp": ambient_temp,
        "ramadan_day": ramadan_day,
        "duration_min": duration_min,
        "is_ramadan": is_ramadan,
        "source": "synthetic",
    }


def _score_workout(row: dict[str, Any]) -> float:
    """
    Compute a continuous performance score in [0, 1].

    Rules (in plain English):
      - Slept well (>= 7h)          → big boost
      - Slept badly (< 5h)          → big penalty
      - Drank enough water           → boost
      - Barely any water             → big penalty
      - Had good suhoor carbs (Ramadan) → boost
      - No carbs + Ramadan           → big penalty
      - Very high fasting hours      → penalty (depleted)
      - Late night + no carbs        → extra penalty (cumulative depletion)
      - Cool comfortable temperature → small boost
      - Already walked a lot         → small penalty (fatigued)
    """
    # Base starts below 0.5 so "average" inputs produce mixed results.
    # You need good sleep AND hydration AND carbs to reliably score well.
    score = 0.38

    # --- Sleep ---
    sleep = row["sleep_duration"]
    if sleep >= 7.5:
        score += 0.22
    elif sleep >= 7.0:
        score += 0.16
    elif sleep >= 6.0:
        score += 0.08
    elif sleep < 4.5:
        score -= 0.25
    elif sleep < 5.5:
        score -= 0.15

    if row["sleep_debt"] <= 0.5:
        score += 0.04
    elif row["sleep_debt"] >= 3.0:
        score -= 0.08

    if row["sleep_consistency"] >= 0.8:
        score += 0.04
    elif row["sleep_consistency"] < 0.4:
        score -= 0.04

    # --- Hydration ---
    water = row["water_last_4h"]
    if water >= 0.75:
        score += 0.15
    elif water >= 0.5:
        score += 0.07
    elif water < 0.25:
        score -= 0.20
    elif water < 0.40:
        score -= 0.10

    # --- Suhoor carbs (Ramadan only) ---
    if row["is_ramadan"] == 1:
        carbs = row["suhoor_carb"]
        if carbs >= 1.5:
            score += 0.16
        elif carbs >= 0.8:
            score += 0.08
        elif carbs < 0.4:
            score -= 0.22
        elif carbs < 0.8:
            score -= 0.10

    # --- Fasting hours ---
    fasting = row["fasting_hours"]
    if fasting >= 15:
        score -= 0.15
    elif fasting >= 13:
        score -= 0.07
    elif fasting <= 4:
        score += 0.05

    # --- Time of day ---
    hour = row["workout_hour"]
    if 6 <= hour < 9:
        score += 0.08   # fresh, rested
    elif 9 <= hour < 12:
        score += 0.04
    elif 12 <= hour < 15:
        score -= 0.04   # midday heat, Ramadan depletion peaks
    elif hour >= 23:
        score -= 0.12   # very late, high fatigue

    # --- Temperature ---
    temp = row["ambient_temp"]
    if temp >= 35:
        score -= 0.10
    elif temp >= 30:
        score -= 0.05
    elif 14 <= temp <= 22:
        score += 0.04

    # --- Already active (legs tired) ---
    if row["steps_last_3h"] >= 3000:
        score -= 0.05

    # --- Interaction: late night + no Ramadan carbs = cumulative crash ---
    if row["is_ramadan"] == 1 and hour >= 20 and row["suhoor_carb"] < 0.5:
        score -= 0.10

    # --- Interaction: great sleep AND good hydration = synergy ---
    if row["sleep_duration"] >= 7.0 and row["water_last_4h"] >= 0.75:
        score += 0.05

    # --- Severe sleep deprivation collapse window ---
    # With < 3h sleep, waking around 9am, by 2am you've been awake 17h.
    # No nutrition compensates — body is physically shutting down.
    # Good window is 22:00–01:00 (post-Taraweeh prime). Everything else: collapse.
    sleep = row["sleep_duration"]
    if sleep < 3.0:
        if hour >= 1.5 and hour < 21.5:
            score -= 0.55   # daytime + early evening: crashed, nowhere near prime
        elif hour >= 1.5 and hour < 22.0:
            score -= 0.40   # 01:30–22:00: well outside the prime window
        elif hour < 1.5 and hour >= 1.0:
            score -= 0.20   # 01:00–01:30: ramp down from prime
        # 22:00–01:00 left untouched — this is the real prime window on 2h sleep

    return max(0.0, min(1.0, score))


def generate(n: int, rng: random.Random) -> pd.DataFrame:
    """Generate n synthetic rows with consistent feature-label relationships."""
    ramadan_start = date(2025, 2, 28)   # Ramadan 2025 ~Mar 1
    records = []

    for i in range(n):
        # Spread dates across a year so ramadan_day varies naturally
        workout_date = ramadan_start - timedelta(days=90) + timedelta(days=int(i * 365 / n))
        delta = (workout_date - ramadan_start).days
        ramadan_day = max(0, min(30, delta + 1)) if 0 <= delta < 30 else 0

        row = _sample_row(rng, ramadan_day, workout_date)
        score = _score_workout(row)

        # Add noise so the boundary isn't perfectly sharp
        noise = rng.gauss(0, 0.06)
        row["good_workout"] = 1 if (score + noise) >= 0.50 else 0
        records.append(row)

    return pd.DataFrame(records)


def load_real_data(path: str) -> pd.DataFrame | None:
    """Load and normalise real workout data to match enriched schema."""
    p = Path(path)
    if not p.exists():
        return None

    df = pd.read_csv(p)

    # Map 'rating' column → 'good_workout' binary if needed
    if "good_workout" not in df.columns and "rating" in df.columns:
        df = df.assign(good_workout=(df["rating"] >= 4).astype(int))

    # Rename 'duration' → 'duration_min' if present
    if "duration" in df.columns and "duration_min" not in df.columns:
        df = df.rename(columns={"duration": "duration_min"})

    if "source" not in df.columns:
        df = df.assign(source="real")

    return df


def main(n: int = 600) -> None:
    rng = random.Random(RANDOM_SEED)
    Path("data").mkdir(exist_ok=True)

    print(f"Generating {n} synthetic rows…")
    synthetic = generate(n, rng)

    real = load_real_data(REAL_DATA_PATH)
    if real is not None:
        print(f"Loaded {len(real)} real rows from {REAL_DATA_PATH}")
        combined_cols = [c for c in synthetic.columns if c in real.columns]
        combined = pd.concat(
            [real[combined_cols], synthetic[combined_cols]],
            ignore_index=True,
        )
    else:
        print(f"No real data found at {REAL_DATA_PATH} — using synthetic only")
        combined = synthetic

    combined.to_csv(OUTPUT_PATH, index=False)
    print(f"Wrote {len(combined)} rows → {OUTPUT_PATH}")

    # Quick label balance check
    label_counts = combined["good_workout"].value_counts()
    print(f"Label balance: good={label_counts.get(1,0)}  bad={label_counts.get(0,0)}")

    # Hour distribution
    combined["hour_bucket"] = pd.cut(
        combined["workout_hour"],
        bins=[0, 9, 12, 15, 18, 21, 24],
        labels=["6-9", "9-12", "12-15", "15-18", "18-21", "21-24"],
    )
    print("\nHour distribution:")
    print(combined.groupby("hour_bucket", observed=True)["good_workout"].agg(["count", "mean"]).round(2))
    print(f"\nNow retrain: python -m ml.train_models")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--n", type=int, default=600, help="Number of synthetic rows")
    args = parser.parse_args()
    main(args.n)
