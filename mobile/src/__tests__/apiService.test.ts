/**
 * RED tests for apiService (REQ-U5).
 * Imports from a path that does not yet exist.
 */
import { predictSlot } from '../../src/services/apiService';

const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeAll(() => {
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8000';
});

afterAll(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
});

const sampleFeatures = {
  hour_sin: 0.866,
  hour_cos: 0.5,
  is_fasted: 1,
  sleep_hours: 7.5,
  sleep_quality: 0.8,
  steps_yesterday: 8000,
  hrv: 55,
  suhoor_carb: 60,
  water_last_4h: 1.5,
  temp_celsius: 22,
  ramadan_day: 15,
  is_weekend: 0,
  muscle_group_encoded: 1,
  session_type_encoded: 0,
} as const;

describe('predictSlot', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it('calls POST /recommend with all 14 features', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ lr_probability: 0.75, xgb_probability: 0.8 }),
    });

    await predictSlot(sampleFeatures);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toMatch(/\/recommend$/);
    expect(options.method).toBe('POST');
    const body = JSON.parse(options.body);
    expect(Object.keys(body)).toHaveLength(14);
    Object.keys(sampleFeatures).forEach((key) => {
      expect(body).toHaveProperty(key);
    });
  });

  it('returns { lr_probability, xgb_probability } on success', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ lr_probability: 0.75, xgb_probability: 0.8 }),
    });

    const result = await predictSlot(sampleFeatures);
    expect(result).toEqual({ lr_probability: 0.75, xgb_probability: 0.8 });
  });

  it('throws on non-200 response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ detail: 'Internal server error' }),
    });

    await expect(predictSlot(sampleFeatures)).rejects.toThrow();
  });
});
