/**
 * Tests for prayer times service (REQ-U1).
 * Uses MMKV mock for cache and mocks global fetch.
 */
import { fetchPrayerTimes, PrayerTimes, clearCache } from '../../src/services/prayerTimes';

const MOCK_TIMINGS = {
  Fajr: '05:12',
  Dhuhr: '12:30',
  Asr: '15:45',
  Maghrib: '18:20',
  Isha: '19:50',
};

const MOCK_ALADHAN_RESPONSE = {
  data: {
    timings: {
      ...MOCK_TIMINGS,
      Sunrise: '06:30',
      Sunset: '18:15',
    },
  },
};

describe('fetchPrayerTimes', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    clearCache();
  });

  it('returns PrayerTimes with correct keys on successful fetch', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_ALADHAN_RESPONSE,
    }) as jest.Mock;

    const result: PrayerTimes = await fetchPrayerTimes(51.5, -0.12);
    expect(result).toHaveProperty('Fajr');
    expect(result).toHaveProperty('Dhuhr');
    expect(result).toHaveProperty('Asr');
    expect(result).toHaveProperty('Maghrib');
    expect(result).toHaveProperty('Isha');
  });

  it('parses Fajr and Maghrib times correctly', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_ALADHAN_RESPONSE,
    }) as jest.Mock;

    const result = await fetchPrayerTimes(51.5, -0.12);
    expect(result.Fajr).toBe('05:12');
    expect(result.Maghrib).toBe('18:20');
  });

  it('returns cached data on second call without hitting the network', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => MOCK_ALADHAN_RESPONSE,
    });
    global.fetch = mockFetch as jest.Mock;

    // First call — hits network
    await fetchPrayerTimes(51.5, -0.12);
    // Second call — should use cache
    await fetchPrayerTimes(51.5, -0.12);

    // fetch called only once due to MMKV cache
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('throws ServiceError on non-200 response and no cache fallback', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
    }) as jest.Mock;

    await expect(fetchPrayerTimes(0, 0)).rejects.toThrow();
  });
});
