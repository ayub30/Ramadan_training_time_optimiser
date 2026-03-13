/**
 * Prayer times service — fetches from Aladhan API with MMKV cache (24h TTL).
 * Cache key: prayer-{YYYY-MM-DD}. Falls back to yesterday's cached data if fetch fails.
 * Throws ServiceError if no data is available at all.
 */
import { MMKV } from 'react-native-mmkv';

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

const storage = new MMKV({ id: 'prayer-cache' });

function todayKey(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `prayer-${yyyy}-${mm}-${dd}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `prayer-${yyyy}-${mm}-${dd}`;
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

/**
 * Clear the prayer times cache — intended for testing only.
 * @internal
 */
export function clearCache(): void {
  storage.clearAll();
}

/**
 * Fetch prayer times for given coordinates.
 * Returns cached data if today's key exists in MMKV.
 * Falls back to yesterday's cache on fetch failure.
 * Throws ServiceError if no data source is available.
 */
export async function fetchPrayerTimes(
  lat: number,
  lon: number,
): Promise<PrayerTimes> {
  const key = todayKey();
  const cached = storage.getString(key);
  if (cached) {
    return JSON.parse(cached) as PrayerTimes;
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
    storage.set(key, JSON.stringify(times));
    return times;
  } catch (err) {
    // Fallback: try yesterday's cache
    const fallback = storage.getString(yesterdayKey());
    if (fallback) {
      return JSON.parse(fallback) as PrayerTimes;
    }
    if (err instanceof ServiceError) {
      throw err;
    }
    throw new ServiceError(
      `Prayer times unavailable: ${String(err)}`,
      'ALADHAN_UNAVAILABLE',
    );
  }
}
