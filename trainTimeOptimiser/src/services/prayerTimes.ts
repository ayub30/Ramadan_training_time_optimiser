/**
 * Prayer times service — fetches from Aladhan API with MMKV cache (24h TTL).
 * Cache key: prayer-{YYYY-MM-DD}. Falls back to yesterday's cached data if fetch fails.
 * Merges MMKV prayer overrides (prayer-override-{YYYY-MM-DD}) over fetched values.
 * Throws ServiceError if no data is available at all.
 */
/**
 * Prayer times service — fetches from Aladhan API with in-memory cache.
 * Uses a session-scoped Map cache (Expo Go compatible, no native modules).
 * Merges in-memory prayer overrides over fetched values.
 * Throws ServiceError if no data is available at all.
 */

export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

export interface PrayerTimes {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

// In-memory cache — keyed by date string, scoped to app session
const cache = new Map<string, PrayerTimes>();
let todayOverrides: Partial<PrayerTimes> = {};

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parsePrayerTimes(json: {
  data: { timings: Record<string, string> };
}): PrayerTimes {
  const { timings } = json.data;
  return {
    Fajr: timings.Fajr,
    Dhuhr: timings.Dhuhr,
    Asr: timings.Asr,
    Maghrib: timings.Maghrib,
    Isha: timings.Isha,
  };
}

/** Apply in-session prayer time overrides (set by PrayerOverride component). */
export function applyOverrides(overrides: Partial<PrayerTimes>): void {
  todayOverrides = { ...todayOverrides, ...overrides };
}

/** Clear the cache — intended for testing only. @internal */
export function clearCache(): void {
  cache.clear();
  todayOverrides = {};
}

/**
 * Fetch prayer times for given coordinates.
 * Returns in-memory cached data if available for today.
 * Throws ServiceError if fetch fails and no cache exists.
 */
export async function fetchPrayerTimes(
  lat: number,
  lon: number,
): Promise<PrayerTimes> {
  const key = todayKey();
  const cached = cache.get(key);
  if (cached) {
    return { ...cached, ...todayOverrides };
  }

  try {
    const url =
      `https://api.aladhan.com/v1/timings` +
      `?latitude=${lat}&longitude=${lon}&method=2`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new ServiceError(
        `Prayer times fetch failed: ${response.status}`,
        'ALADHAN_FETCH_ERROR',
      );
    }

    const json = (await response.json()) as {
      data: { timings: Record<string, string> };
    };

    const times = parsePrayerTimes(json);
    cache.set(key, times);
    return { ...times, ...todayOverrides };
  } catch (err) {
    if (err instanceof ServiceError) throw err;
    throw new ServiceError(
      `Prayer times unavailable: ${String(err)}`,
      'ALADHAN_UNAVAILABLE',
    );
  }
}
