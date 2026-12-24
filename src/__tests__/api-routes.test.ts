import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

describe('API route handlers', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('GET /api/weather rejects invalid coordinates with 400', async () => {
    const { GET } = await import('@/app/api/weather/route');
    const req = new NextRequest('http://localhost:3000/api/weather?lat=abc&lon=def');
    const res = await GET(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('Invalid');
  });

  it('GET /api/geocoding returns matching fallback cities for static query', async () => {
    const { GET } = await import('@/app/api/geocoding/route');
    const req = new NextRequest('http://localhost:3000/api/geocoding?q=Tokyo');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json)).toBe(true);
    expect(json[0].name.toLowerCase()).toContain('tokyo');
  });

  it('GET /api/historical-normal returns climate baseline payload', async () => {
    vi.doMock('@/services/historical-normal', () => ({
      getTenYearHistoricalNormal: vi.fn().mockResolvedValue({
        tenYearAvg: 21.0,
        diff: 1.5,
        comparisonText: '1.5°C warmer than 10-yr usual',
        recordHigh: 30,
        recordLow: 11,
        normalPrecip: 2.0,
        historicalDays: [],
        baselinePeriod: '10-Year Climate Archive (2015–2025)',
      }),
    }));
    const { GET } = await import('@/app/api/historical-normal/route');
    const req = new NextRequest('http://localhost:3000/api/historical-normal?lat=40.71&lon=-74.01&currentTemp=22.5');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.tenYearAvg).toBe(21.0);
    expect(json.comparisonText).toContain('warmer');
  });

  it('GET /api/multi-model transforms Open-Meteo ensemble into hourly and 7-day spread', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        hourly: {
          time: ['2026-09-10T12:00'],
          temperature_2m_ecmwf_ifs025: [22.0],
          temperature_2m_gfs_seamless: [23.0],
          temperature_2m_icon_seamless: [21.0],
        },
        daily: {
          time: ['2026-09-10'],
          temperature_2m_max_ecmwf_ifs025: [25.0],
          temperature_2m_max_gfs_seamless: [26.0],
          temperature_2m_max_icon_seamless: [24.0],
        },
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const { GET } = await import('@/app/api/multi-model/route');
    const req = new NextRequest('http://localhost:3000/api/multi-model?lat=40.71&lon=-74.01');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.hours[0].min).toBe(21.0);
    expect(json.hours[0].max).toBe(23.0);
    expect(json.hours[0].spread).toBe(2.0);
    expect(json.overallConfidence).toContain('Moderate');

    vi.unstubAllGlobals();
  });
});
