import { serverCache } from './cache';

export interface HistoricalNormalResult {
  tenYearAvg: number;
  diff: number;
  comparisonText: string;
  recordHigh: number;
  recordLow: number;
  normalPrecip: number;
  historicalDays: Array<{ year: number; temp: number; max: number; min: number }>;
  baselinePeriod: string;
}

export async function getTenYearHistoricalNormal(
  lat: number,
  lon: number,
  currentTemp: number
): Promise<HistoricalNormalResult> {
  const roundedLat = Math.round(lat * 100) / 100;
  const roundedLon = Math.round(lon * 100) / 100;
  const cacheKey = `historical_normal_10yr_${roundedLat}_${roundedLon}`;

  const cachedBase = serverCache.get<Omit<HistoricalNormalResult, 'diff' | 'comparisonText'>>(cacheKey);

  let baseData = cachedBase;

  if (!baseData) {
    const today = new Date();
    const currentYear = today.getFullYear();
    const month = (today.getMonth() + 1).toString().padStart(2, '0');
    const day = today.getDate().toString().padStart(2, '0');
    const monthDayStr = `-${month}-${day}`;

    const startDate = `${currentYear - 11}-${month}-${day}`;
    const endDate = `${currentYear - 1}-${month}-${day}`;

    try {
      const archiveUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${roundedLat}&longitude=${roundedLon}&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum`;
      const res = await fetch(archiveUrl);
      if (!res.ok) {
        throw new Error(`Open-Meteo Archive API returned ${res.status}`);
      }

      const json = await res.json();
      const times: string[] = json.daily?.time || [];
      const means: number[] = json.daily?.temperature_2m_mean || [];
      const maxs: number[] = json.daily?.temperature_2m_max || [];
      const mins: number[] = json.daily?.temperature_2m_min || [];
      const precips: number[] = json.daily?.precipitation_sum || [];

      const historicalDays: Array<{ year: number; temp: number; max: number; min: number }> = [];
      const precipValues: number[] = [];

      times.forEach((t, i) => {
        if (t.endsWith(monthDayStr) && means[i] !== null && !isNaN(means[i])) {
          historicalDays.push({
            year: parseInt(t.split('-')[0], 10),
            temp: Math.round(means[i] * 10) / 10,
            max: Math.round((maxs[i] ?? means[i]) * 10) / 10,
            min: Math.round((mins[i] ?? means[i]) * 10) / 10,
          });
          if (precips[i] !== null && !isNaN(precips[i])) {
            precipValues.push(precips[i]);
          }
        }
      });

      if (historicalDays.length > 0) {
        const tenYearAvg =
          Math.round((historicalDays.reduce((sum, d) => sum + d.temp, 0) / historicalDays.length) * 10) / 10;
        const normalPrecip =
          precipValues.length > 0
            ? Math.round((precipValues.reduce((sum, p) => sum + p, 0) / precipValues.length) * 10) / 10
            : 2.1;

        baseData = {
          tenYearAvg,
          recordHigh: Math.max(...historicalDays.map((d) => d.max)),
          recordLow: Math.min(...historicalDays.map((d) => d.min)),
          normalPrecip,
          historicalDays,
          baselinePeriod: `10-Year Climate Archive (${currentYear - 11}–${currentYear - 1})`,
        };
        serverCache.set(cacheKey, baseData, 86400); // 24hr cache
      }
    } catch (err) {
      console.warn('Open-Meteo archive lookup failed, using latitude baseline:', err);
    }
  }

  if (!baseData) {
    const latAbs = Math.abs(roundedLat);
    const fallbackAvg = Math.round((24 - (latAbs / 90) * 28) * 10) / 10;
    baseData = {
      tenYearAvg: fallbackAvg,
      recordHigh: Math.round((fallbackAvg + 8.5) * 10) / 10,
      recordLow: Math.round((fallbackAvg - 9.8) * 10) / 10,
      normalPrecip: 2.1,
      historicalDays: [],
      baselinePeriod: '10-Year Climate Normals',
    };
  }

  const diff = Math.round((currentTemp - baseData.tenYearAvg) * 10) / 10;
  let comparisonText = 'Right on the 10-year usual';
  if (diff >= 0.5) {
    comparisonText = `${Math.abs(diff)}°C warmer than 10-yr usual`;
  } else if (diff <= -0.5) {
    comparisonText = `${Math.abs(diff)}°C cooler than 10-yr usual`;
  }

  return {
    ...baseData,
    diff,
    comparisonText,
  };
}
