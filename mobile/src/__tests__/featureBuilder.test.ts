/**
 * RED tests for featureBuilder utility (REQ-U1).
 * Imports from a path that does not yet exist — all tests must fail with "Cannot find module".
 */
import { buildFeatures } from '../../src/utils/featureBuilder';

const EXPECTED_KEYS = [
  'hour_sin',
  'hour_cos',
  'is_fasted',
  'sleep_hours',
  'sleep_quality',
  'steps_yesterday',
  'hrv',
  'suhoor_carb',
  'water_last_4h',
  'temp_celsius',
  'ramadan_day',
  'is_weekend',
  'muscle_group_encoded',
  'session_type_encoded',
  'fatigue_score',
] as const;

type Features = Record<typeof EXPECTED_KEYS[number], number>;

describe('buildFeatures', () => {
  const baseSlot = { hour: 6, muscle_group: 'chest', session_type: 'strength' };
  const baseCtx = {
    isFasted: true,
    sleepHours: 7.5,
    sleepQuality: 0.8,
    stepsYesterday: 8000,
    hrv: 55,
    suhoorCarb: 60,
    waterIntake: 2.0,
    waterConsumed: 1.5,
    tempCelsius: 22,
    ramadanDay: 15,
    isWeekend: false,
    fatigueScore: 0.3,
  };

  it('returns an object with exactly 15 keys matching the FEATURES tuple order', () => {
    const features: Features = buildFeatures(baseSlot, baseCtx);
    expect(Object.keys(features)).toHaveLength(15);
    EXPECTED_KEYS.forEach((key) => {
      expect(features).toHaveProperty(key);
    });
  });

  it('hour_sin is correct sine of hour angle (hour=6 → sin(2π*6/24))', () => {
    const features: Features = buildFeatures(baseSlot, baseCtx);
    const expected = Math.sin((2 * Math.PI * 6) / 24);
    expect(features.hour_sin).toBeCloseTo(expected, 5);
  });

  it('hour_cos is correct cosine of hour angle (hour=6 → cos(2π*6/24))', () => {
    const features: Features = buildFeatures(baseSlot, baseCtx);
    const expected = Math.cos((2 * Math.PI * 6) / 24);
    expect(features.hour_cos).toBeCloseTo(expected, 5);
  });

  it('water_last_4h is clamped to [0, waterIntake] — does not exceed waterIntake', () => {
    const ctxOverflow = { ...baseCtx, waterConsumed: 5.0, waterIntake: 2.0 };
    const features: Features = buildFeatures(baseSlot, ctxOverflow);
    expect(features.water_last_4h).toBeLessThanOrEqual(ctxOverflow.waterIntake);
    expect(features.water_last_4h).toBeGreaterThanOrEqual(0);
  });

  it('water_last_4h is clamped to 0 when waterConsumed is negative', () => {
    const ctxNeg = { ...baseCtx, waterConsumed: -1.0 };
    const features: Features = buildFeatures(baseSlot, ctxNeg);
    expect(features.water_last_4h).toBe(0);
  });
});
