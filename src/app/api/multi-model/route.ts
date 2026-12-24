import { NextRequest, NextResponse } from 'next/server';
import { serverCache } from '@/services/cache';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const lat = parseFloat(searchParams.get('lat') || '40.7128');
    const lon = parseFloat(searchParams.get('lon') || '-74.0060');

    const roundedLat = Math.round(lat * 100) / 100;
    const roundedLon = Math.round(lon * 100) / 100;
    const cacheKey = `multi_model_v2_${roundedLat}_${roundedLon}`;

    const cached = serverCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${roundedLat}&longitude=${roundedLon}&hourly=temperature_2m&daily=temperature_2m_max,temperature_2m_min&models=ecmwf_ifs025,gfs_seamless,icon_seamless&forecast_days=7&timezone=auto`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Open-Meteo multi-model returned ${res.status}`);
    }

    const data = await res.json();
    const times: string[] = data.hourly?.time || [];
    const ecmwf: number[] = data.hourly?.temperature_2m_ecmwf_ifs025 || [];
    const gfs: number[] = data.hourly?.temperature_2m_gfs_seamless || [];
    const icon: number[] = data.hourly?.temperature_2m_icon_seamless || [];

    const hours = times.slice(0, 48).map((timeStr, i) => {
      const e = ecmwf[i] ?? 20;
      const g = gfs[i] ?? 20;
      const ic = icon[i] ?? 20;
      const min = Math.round(Math.min(e, g, ic) * 10) / 10;
      const max = Math.round(Math.max(e, g, ic) * 10) / 10;
      const spread = Math.round((max - min) * 10) / 10;
      const avg = Math.round(((e + g + ic) / 3) * 10) / 10;

      let confidence: 'High' | 'Moderate' | 'Fair' = 'High';
      if (spread > 2.5) confidence = 'Fair';
      else if (spread > 1.4) confidence = 'Moderate';

      const d = new Date(timeStr);
      const hourLabel = d.toLocaleTimeString([], { hour: 'numeric', hour12: true });

      return {
        time: hourLabel,
        isoTime: timeStr,
        ecmwf: e,
        gfs: g,
        icon: ic,
        min,
        max,
        spread,
        avg,
        confidence,
      };
    });

    // Weekly 7-day daily ensemble spread (mean daily max across models)
    const dailyTimes: string[] = data.daily?.time || [];
    const dMaxEcmwf: number[] = data.daily?.temperature_2m_max_ecmwf_ifs025 || [];
    const dMaxGfs: number[] = data.daily?.temperature_2m_max_gfs_seamless || [];
    const dMaxIcon: number[] = data.daily?.temperature_2m_max_icon_seamless || [];

    const days = dailyTimes.slice(0, 7).map((dateStr, i) => {
      const e = dMaxEcmwf[i] ?? 22;
      const g = dMaxGfs[i] ?? e;
      const ic = dMaxIcon[i] ?? e;
      const min = Math.round(Math.min(e, g, ic) * 10) / 10;
      const max = Math.round(Math.max(e, g, ic) * 10) / 10;
      const spread = Math.round((max - min) * 10) / 10;
      const avg = Math.round(((e + g + ic) / 3) * 10) / 10;

      let confidence: 'High' | 'Moderate' | 'Fair' = 'High';
      if (spread > 3.0) confidence = 'Fair';
      else if (spread > 1.6) confidence = 'Moderate';

      const d = new Date(`${dateStr}T12:00:00`);
      const label = i === 0 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' });

      return {
        time: label,
        isoTime: dateStr,
        ecmwf: Math.round(e * 10) / 10,
        gfs: Math.round(g * 10) / 10,
        icon: Math.round(ic * 10) / 10,
        min,
        max,
        spread,
        avg,
        confidence,
      };
    });

    const avgSpread = hours.reduce((sum, h) => sum + h.spread, 0) / (hours.length || 1);
    const overallConfidence =
      avgSpread <= 1.5
        ? 'High (90%+ agreement)'
        : avgSpread <= 2.5
        ? 'Moderate (75% agreement)'
        : 'Fair (high variance)';

    const result = {
      hours,
      days,
      models: ['ECMWF IFS (European)', 'GFS (NOAA / US)', 'ICON (German Weather Service)'],
      overallConfidence,
      avgSpread: Math.round(avgSpread * 10) / 10,
    };

    serverCache.set(cacheKey, result, 1800); // 30 min cache

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    console.error('Multi-model API error:', err);
    return NextResponse.json({ error: 'Multi-model fetch failed' }, { status: 500 });
  }
}
