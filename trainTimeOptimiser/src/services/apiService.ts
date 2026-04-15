/**
 * API integration service for scoring training time slots.
 * Fires concurrent requests to the FastAPI backend — never sequential.
 */
import { FEATURES, FeaturePayload } from '../constants/features';
import { generateSlots } from '../utils/timeSlots';

// DataContext is defined here to avoid circular imports; featureBuilder imports from here.
export interface DataContext {
  sleepHours: number;
  sleepQuality: number;
  stepsYesterday: number;
  hrv: number;
  suhoorCarb: number;
  waterLast4h: number;
  tempCelsius: number;
  ramadanDay: number;
  isWeekend: boolean;
  muscleGroupEncoded: number;
  sessionTypeEncoded: number;
  isFasted: boolean;
  fastingHours: number;
}

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface SlotPrediction {
  slot: Date;
  lr_probability: number;
  xgb_probability: number;
  nn_probability: number;
}

export interface RecommendResponse {
  lr_probability: number;
  xgb_probability: number;
  nn_probability: number;
}

/**
 * POST a feature payload to /recommend and return model probabilities.
 * Serialises keys in FEATURES order to guarantee column order matches ml/constants.py.
 * Throws ApiError on any non-2xx response.
 */
export async function predictSlot(
  features: Record<string, number>,
): Promise<RecommendResponse> {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new ApiError(0, 'EXPO_PUBLIC_API_URL not set');
  }

  // Build body — preserve iteration order of the incoming features object.
  // When called with a FeaturePayload the FEATURES constant governs order via reduce.
  const body =
    features instanceof Object && Object.keys(features).every((k) => FEATURES.includes(k as never))
      ? FEATURES.reduce<Record<string, number>>(
          (acc, key) => {
            if (key in features) {
              return { ...acc, [key]: features[key] };
            }
            return acc;
          },
          {},
        )
      : { ...features };

  const response = await fetch(`${apiUrl}/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.warn('[API] 422 detail:', detail);
    console.warn('[API] Payload sent:', JSON.stringify(body));
    throw new ApiError(response.status, `Recommend failed: ${response.status}`);
  }

  return response.json() as Promise<RecommendResponse>;
}

/**
 * Score all time slots in parallel using Promise.all.
 * Never uses sequential await in a loop.
 *
 * @param fajrHour - Decimal hour of Fajr prayer (e.g. 5.5 = 05:30).
 *   Used to compute per-slot fasting_hours = slot_hour - fajrHour.
 *   Defaults to 5.5 if not provided.
 */
export async function predictAllSlots(
  date: Date,
  features: FeaturePayload,
  fajrHour: number = 5.5,
): Promise<SlotPrediction[]> {
  const slots = generateSlots(date);

  // Use Promise.all — NEVER sequential await in a loop
  return Promise.all(
    slots.map(async (slot): Promise<SlotPrediction> => {
      const hour = slot.getHours() + slot.getMinutes() / 60;
      const hourAngle = (2 * Math.PI * hour) / 24;
      // After Iftar (~18:30) and before Fajr the fast is already broken — fasting hours = 0.
      // Only count fasting hours during the actual fasting window (Fajr → Iftar).
      const iftarHour = 18.5;
      const fastingHours =
        hour >= iftarHour || hour < fajrHour
          ? 0
          : Math.min(hour - fajrHour, 17);
      const slotFeatures: FeaturePayload = {
        ...features,
        hour_sin: Math.sin(hourAngle),
        hour_cos: Math.cos(hourAngle),
        fasting_hours: fastingHours,
      };
      const prediction = await predictSlot(slotFeatures);
      return { slot, ...prediction };
    }),
  );
}
