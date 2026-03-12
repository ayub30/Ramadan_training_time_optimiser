/**
 * FEATURES tuple mirrors ml/constants.py exactly — same names, same order.
 * Used as the canonical ordered list for building feature payloads.
 */
export const FEATURES = [
  'hour_sin',
  'hour_cos',
  'sleep_duration',
  'sleep_debt',
  'sleep_consistency',
  'steps_total',
  'steps_last_3h',
  'ambient_temp',
  'is_ramadan',
  'ramadan_day',
  'fasting_hours',
  'water_last_4h',
  'suhoor_carb',
  'water_intake',
  'duration_min',
] as const;

export type FeatureKey = (typeof FEATURES)[number];
export type FeaturePayload = Record<FeatureKey, number>;
