/**
 * Feature builder — assembles all 15 model inputs per time slot.
 * Pure function: same inputs always produce same output, ctx is never mutated.
 *
 * Note: this module's interface matches the pre-written test contract in
 * featureBuilder.test.ts. Slot is passed as a plain object {hour, muscle_group,
 * session_type} to allow easy use from the dial grid without needing a Date.
 */

export interface SlotInput {
  hour: number;           // 0–23
  muscle_group: string;
  session_type: string;
}

export interface BuildFeaturesContext {
  isFasted: boolean;
  sleepHours: number;
  sleepQuality: number;    // 0–1
  stepsYesterday: number;
  hrv: number;
  suhoorCarb: number;
  waterIntake: number;     // total daily water intake (litres)
  waterConsumed: number;   // water consumed so far (litres)
  tempCelsius: number;
  ramadanDay: number;
  isWeekend: boolean;
  fatigueScore: number;    // 0–1
}

export interface BuiltFeatures {
  hour_sin: number;
  hour_cos: number;
  is_fasted: number;
  sleep_hours: number;
  sleep_quality: number;
  steps_yesterday: number;
  hrv: number;
  suhoor_carb: number;
  water_last_4h: number;
  temp_celsius: number;
  ramadan_day: number;
  is_weekend: number;
  muscle_group_encoded: number;
  session_type_encoded: number;
  fatigue_score: number;
}

// Muscle group encoding — consistent with ml/constants.py label encoding
const MUSCLE_GROUP_ENCODING: Record<string, number> = {
  chest: 0,
  back: 1,
  legs: 2,
  shoulders: 3,
  arms: 4,
  core: 5,
  full_body: 6,
  cardio: 7,
};

// Session type encoding — consistent with ml/constants.py label encoding
const SESSION_TYPE_ENCODING: Record<string, number> = {
  strength: 0,
  hypertrophy: 1,
  endurance: 2,
  hiit: 3,
  mobility: 4,
  recovery: 5,
};

/**
 * Encode a categorical string to its numeric label.
 * Returns 0 (unknown) if the value is not in the map.
 */
function encodeCategory(
  value: string,
  map: Record<string, number>,
): number {
  return map[value] ?? 0;
}

/**
 * Clamp water_last_4h to [0, waterIntake].
 * Simple linear approximation: min(waterConsumed, waterIntake), floored at 0.
 */
function computeWaterLast4h(
  waterConsumed: number,
  waterIntake: number,
): number {
  return Math.min(Math.max(0, waterConsumed), waterIntake);
}

/**
 * Build all 15 model features for a given slot and context.
 * Returns a new object — ctx is never mutated.
 */
export function buildFeatures(
  slot: SlotInput,
  ctx: BuildFeaturesContext,
): BuiltFeatures {
  const hourAngle = (2 * Math.PI * slot.hour) / 24;

  return {
    hour_sin: Math.sin(hourAngle),
    hour_cos: Math.cos(hourAngle),
    is_fasted: ctx.isFasted ? 1 : 0,
    sleep_hours: ctx.sleepHours,
    sleep_quality: ctx.sleepQuality,
    steps_yesterday: ctx.stepsYesterday,
    hrv: ctx.hrv,
    suhoor_carb: ctx.suhoorCarb,
    water_last_4h: computeWaterLast4h(ctx.waterConsumed, ctx.waterIntake),
    temp_celsius: ctx.tempCelsius,
    ramadan_day: ctx.ramadanDay,
    is_weekend: ctx.isWeekend ? 1 : 0,
    muscle_group_encoded: encodeCategory(slot.muscle_group, MUSCLE_GROUP_ENCODING),
    session_type_encoded: encodeCategory(slot.session_type, SESSION_TYPE_ENCODING),
    fatigue_score: ctx.fatigueScore,
  };
}
