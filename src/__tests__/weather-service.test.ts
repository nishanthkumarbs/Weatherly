import { describe, it, expect, vi, beforeEach } from 'vitest';
import { serverCache } from '@/services/cache';

describe('getWeatherData', () => {
  beforeEach(() => {
    serverCache.clear();
    vi.resetModules();
  });

  it('falls back gracefully to deterministic mock weather when API keys are absent', async () => {
    vi.doMock('@/services/openweather', () => ({
      fetchOWMOneCall: vi.fn().mockResolvedValue(null),
      reverseGeocode: vi.fn().mockResolvedValue({ name: 'New York', country: 'US', lat: 40.71, lon: -74.01 }),
      fetchOWMAirPollution: vi.fn().mockResolvedValue(null),
    }));
    vi.doMock('@/services/tomorrow', () => ({
      fetchTomorrowNowcast: vi.fn().mockResolvedValue(null),
    }));

    const { getWeatherData } = await import('@/services/weather-service');
    const result = await getWeatherData(40.7128, -74.006, 'New York');

    expect(result.isDemoMode).toBe(true);
    expect(result.location.name).toBe('New York');
    expect(result.hourly).toHaveLength(48);
    expect(result.minutely).toHaveLength(60);
    expect(result.daily.length).toBeGreaterThanOrEqual(7);
  });

  it('aggregates live OpenWeather, Tomorrow.io, and 10-year historical normal data', async () => {
    vi.doMock('@/services/openweather', () => ({
      fetchOWMOneCall: vi.fn().mockResolvedValue({
        current: {
          temp: 22.5,
          feels_like: 23,
          temp_min: 18,
          temp_max: 25,
          humidity: 60,
          pressure: 1015,
          wind_speed: 4,
          wind_deg: 180,
          uvi: 6,
          visibility: 10000,
          dew_point: 14,
          clouds: 20,
          condition: 'Clear',
          description: 'clear sky',
          icon: '01d',
          timestamp: 1700000000,
          sunrise: 1699980000,
          sunset: 1700020000,
        },
        hourly: [
          {
            dt: 1700003600,
            temp: 23,
            feels_like: 23,
            pop: 0.1,
            rain_volume: 0,
            humidity: 58,
            wind_speed: 4,
            wind_deg: 180,
            condition: 'Clear',
            description: 'clear sky',
            icon: '01d',
            uvi: 6,
          },
        ],
        daily: [],
        alerts: [],
      }),
      reverseGeocode: vi.fn().mockResolvedValue({ name: 'London', country: 'GB', lat: 51.5, lon: -0.12 }),
      fetchOWMAirPollution: vi.fn().mockResolvedValue({
        aqi: 32,
        category: 'Good',
        color: '#10b981',
        pm25: 8,
        pm10: 14,
        o3: 25,
        no2: 12,
        co: 0.3,
        so2: 4,
        healthAdvice: 'Clean air.',
      }),
    }));
    vi.doMock('@/services/tomorrow', () => ({
      fetchTomorrowNowcast: vi.fn().mockResolvedValue({
        minutely: [
          {
            time: '12:00',
            timestamp: 1700000000,
            precipitationIntensity: 0,
            precipitationProbability: 5,
            precipitationType: 'none',
          },
        ],
      }),
    }));
    vi.doMock('@/services/historical-normal', () => ({
      getTenYearHistoricalNormal: vi.fn().mockResolvedValue({
        tenYearAvg: 19.5,
        diff: 3.0,
        comparisonText: '3°C warmer than 10-yr usual',
        recordHigh: 29,
        recordLow: 9,
        normalPrecip: 1.8,
        historicalDays: [],
        baselinePeriod: '10-Year Climate Archive (2015–2025)',
      }),
    }));

    const { getWeatherData } = await import('@/services/weather-service');
    const result = await getWeatherData(51.5, -0.12);

    expect(result.isDemoMode).toBe(false);
    expect(result.dataSources.primary).toBe('OpenWeatherMap');
    expect(result.dataSources.nowcasting).toBe('Tomorrow.io');
    expect(result.historical.normalTemp).toBe(19.5);
    expect(result.historical.tempDiff).toBe(3.0);
  });
});
