/**
 * RED tests for Weather service (REQ-U1).
 * Imports from a path that does not yet exist — tests fail until weather.ts is created.
 */
import { fetchWeather } from '../../src/services/weather';

describe('fetchWeather', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('throws ServiceError when EXPO_PUBLIC_OWM_KEY is not set', async () => {
    delete process.env.EXPO_PUBLIC_OWM_KEY;
    await expect(fetchWeather(51.5, -0.12)).rejects.toThrow('EXPO_PUBLIC_OWM_KEY not set');
  });

  it('returns object with tempC number when API succeeds', async () => {
    process.env.EXPO_PUBLIC_OWM_KEY = 'test-key';
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ main: { temp: 22.5 } }),
    }) as jest.Mock;

    const result = await fetchWeather(51.5, -0.12);
    expect(result).toHaveProperty('tempC');
    expect(result.tempC).toBe(22.5);
  });

  it('throws ServiceError on non-200 response', async () => {
    process.env.EXPO_PUBLIC_OWM_KEY = 'test-key';
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
    }) as jest.Mock;

    await expect(fetchWeather(51.5, -0.12)).rejects.toThrow();
  });

  it('calls OpenWeatherMap API with correct lat/lon and units=metric', async () => {
    process.env.EXPO_PUBLIC_OWM_KEY = 'my-api-key';
    const mockFetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ main: { temp: 15.0 } }),
    });
    global.fetch = mockFetch as jest.Mock;

    await fetchWeather(48.85, 2.35);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('lat=48.85'),
    );
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('units=metric'),
    );
  });
});
