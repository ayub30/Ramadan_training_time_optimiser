/**
 * Weather service — fetches current ambient temperature from OpenWeatherMap.
 * Throws ServiceError on missing API key or non-2xx responses.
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

export interface WeatherData {
  tempC: number;
}

/**
 * Fetch current temperature in Celsius for the given coordinates.
 * Reads EXPO_PUBLIC_OWM_KEY from environment — throws if not set.
 * Never mutates arguments; returns a new object.
 */
export async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  // Use computed access to prevent babel-preset-expo from inlining the value at build time.
  // Direct process.env.EXPO_PUBLIC_OWM_KEY would be statically replaced with undefined in tests.
  const apiKey = (process.env as Record<string, string | undefined>)['EXPO_PUBLIC_OWM_KEY'];
  if (!apiKey) {
    throw new ServiceError('EXPO_PUBLIC_OWM_KEY not set', 'OWM_KEY_MISSING');
  }

  const url =
    `https://api.openweathermap.org/data/2.5/weather` +
    `?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new ServiceError(
      `Weather fetch failed: ${response.status} ${response.statusText}`,
      'OWM_FETCH_ERROR',
    );
  }

  const json = (await response.json()) as { main: { temp: number } };
  return { tempC: json.main.temp };
}
