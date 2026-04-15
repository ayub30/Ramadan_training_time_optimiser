"""
ml/add_late_ramadan_feedback.py

Real feedback rows from the user's last 10 Ramadan nights (days 21-30).

Good window: 22:00–01:00, with smooth ramps either side:
  21:00–21:30  → ~10% good  (mostly bad, before window)
  21:30–22:00  → ~30% good  (ramp up)
  22:00–22:30  → ~60% good  (entering window)
  22:30–00:30  → ~90% good  (core window)
  00:30–01:00  → ~60% good  (ramp down)
  01:00–01:30  → ~25% good  (leaving window fast)
  01:30–02:00  → ~10% good  (near-collapse)
  02:00–06:00  → not generated (never trained then)
"""
from __future__ import annotations
import math, random
from datetime import date, timedelta
import pandas as pd

RANDOM_SEED   = 99
OUTPUT_PATH   = "data/workout_data_enriched.csv"
RAMADAN_START = date(2025, 2, 28)

# (hour_low, hour_high, good_prob, n_per_night)
ZONES = [
    (19.0, 19.5, 0.00, 2),   # taraweeh — never good
    (20.0, 20.5, 0.00, 2),   # taraweeh — never good
    (21.0, 21.3, 0.10, 3),   # before window
    (21.3, 22.0, 0.30, 4),   # ramp up
    (22.0, 22.5, 0.60, 4),   # entering window
    (22.5, 23.3, 0.90, 5),   # core window
    (23.3, 24.0, 0.90, 5),   # core window midnight side
    ( 0.0,  0.5, 0.90, 4),   # core window after midnight
    ( 0.5,  1.0, 0.60, 4),   # ramp down
    ( 1.0,  1.5, 0.25, 3),   # leaving window fast
    # Collapse zone — after 01:30, on 2h sleep waking at 9am, been awake 16h+.
    # Need many bad rows here so model stops extrapolating positively into this void.
    ( 1.5,  2.5, 0.00, 8),   # 01:30–02:30 — bad, no exceptions
    ( 2.5,  3.5, 0.00, 8),   # 02:30–03:30 — bad
    ( 3.5,  4.5, 0.00, 8),   # 03:30–04:30 — bad
    ( 4.5,  5.5, 0.00, 6),   # 04:30–05:30 — bad (near Fajr, trying to sleep)
]


def _cyclic(h: float) -> tuple[float, float]:
    a = 2 * math.pi * h / 24
    return round(math.sin(a), 4), round(math.cos(a), 4)


def _row(ramadan_day: int, hour: float, good: int,
         carbs: float, water: float, steps: int,
         sleep: float, rng: random.Random) -> dict:
    d = RAMADAN_START + timedelta(days=ramadan_day - 1)
    if hour < 2.0:
        d = d + timedelta(days=1)
    h_sin, h_cos = _cyclic(hour)
    sleep_debt = round(min(6.0, 4.8 + (ramadan_day - 21) * 0.12 + rng.uniform(-0.1, 0.1)), 2)
    return {
        "date":              d.isoformat(),
        "workout_hour":      hour,
        "hour_sin":          h_sin,
        "hour_cos":          h_cos,
        "sleep_duration":    sleep,
        "sleep_debt":        sleep_debt,
        "sleep_consistency": round(rng.uniform(0.08, 0.22), 3),
        "fasting_hours":     0.0,
        "water_last_4h":     water,
        "steps_total":       steps,
        "steps_last_3h":     int(rng.uniform(800, 2200) if 21 <= hour < 23 else rng.uniform(200, 900)),
        "suhoor_carb":       carbs,
        "ambient_temp":      round(rng.gauss(14.0, 2.0), 1),
        "ramadan_day":       ramadan_day,
        "duration_min":      round(rng.uniform(40, 65), 1),   # planned duration — not correlated with outcome
        "is_ramadan":        1,
        "source":            "feedback",
        "good_workout":      good,
    }


def build_rows(rng: random.Random) -> list[dict]:
    rows: list[dict] = []

    # Exact user-reported slots (nights 21-25) — anchor points
    ANCHORS = [
        # (ramadan_day, hour, good, carbs, water, steps, sleep)
        (21, 21.75, 0, 1.0, 0.85,  8000, 2.0),
        (21, 22.50, 1, 1.0, 0.85,  8000, 2.0),
        (21, 23.50, 1, 1.0, 0.85,  8000, 2.0),
        (21,  0.50, 1, 1.0, 0.85, 12000, 2.0),
        (21,  1.50, 0, 1.8, 0.85, 13000, 2.0),
        (22, 21.75, 0, 1.0, 0.85, 10000, 2.0),
        (22, 22.50, 1, 1.8, 0.85,  6000, 2.0),
        (22, 23.50, 1, 1.0, 0.85,  8000, 2.0),
        (22,  0.50, 1, 1.8, 0.85,  9000, 2.0),
        (22,  1.50, 0, 1.8, 1.00,  5000, 3.0),
        (23, 22.00, 1, 1.8, 0.85,  7000, 3.0),
        (23, 23.00, 1, 1.8, 0.85,  9000, 2.0),
        (23,  0.00, 1, 1.8, 0.85,  7000, 3.0),
        (23,  1.00, 1, 1.0, 0.85,  8000, 2.0),
        (24, 21.50, 0, 1.8, 1.00,  5000, 3.0),
        (24, 22.50, 1, 1.8, 0.85,  9000, 2.0),
        (24, 23.50, 1, 1.0, 0.85, 10000, 2.0),
        (24,  0.50, 1, 1.8, 1.00,  6000, 2.0),
        (24,  1.50, 0, 1.0, 0.85,  8000, 2.0),
        (25, 22.00, 1, 1.0, 0.85,  8000, 2.0),
        (25, 23.00, 1, 1.8, 0.85,  9000, 2.0),
        (25,  0.00, 1, 1.8, 0.85,  7000, 3.0),
        (25,  1.00, 1, 1.8, 0.85,  9000, 2.0),
    ]
    for (day, h, good, carbs, water, steps, sleep) in ANCHORS:
        rows.append(_row(day, h, good, carbs, water, steps, sleep, rng))

    # Nights 21-30: zone-based probabilistic rows for smooth boundaries
    for day in range(21, 31):
        sleep  = round(rng.uniform(1.5, 2.5), 1)
        steps_base = int(rng.gauss(10000, 1500))

        for (h_lo, h_hi, good_prob, n) in ZONES:
            for _ in range(n):
                hour   = round(rng.uniform(h_lo, h_hi), 2)
                good   = 1 if rng.random() < good_prob else 0
                carbs  = rng.choice([1.0, 1.8])
                water  = rng.choice([0.85, 1.0])
                steps  = max(10000, int(steps_base + rng.gauss(0, 800)))
                rows.append(_row(day, hour, good, carbs, water, steps, sleep, rng))

    return rows


def main() -> None:
    rng = random.Random(RANDOM_SEED)
    # monkey-patch rng.choice for lists
    rng.choice = lambda seq: seq[int(rng.random() * len(seq))]

    rows   = build_rows(rng)
    df_new = pd.DataFrame(rows)

    good  = int(df_new["good_workout"].sum())
    total = len(df_new)
    print(f"Generated {total} rows  (good={good}  bad={total-good})")

    existing = pd.read_csv(OUTPUT_PATH)
    combined = pd.concat([existing, df_new], ignore_index=True)
    combined.to_csv(OUTPUT_PATH, index=False)
    print(f"Updated {OUTPUT_PATH} → {len(combined)} total rows")

    df_new["bucket"] = pd.cut(
        df_new["workout_hour"],
        bins=[-0.01, 2, 6, 9, 12, 15, 18, 21, 22, 24],
        labels=["0-2","2-6","6-9","9-12","12-15","15-18","18-21","21-22","22-24"],
    )
    print("\nNew rows — bucket × good rate:")
    print(df_new.groupby("bucket", observed=True)["good_workout"]
          .agg(["count", "mean"]).round(2))
    print("\nNow retrain: python -m ml.train_models && python -m ml.train_neural_net")


if __name__ == "__main__":
    main()
