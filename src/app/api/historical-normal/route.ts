import { NextRequest, NextResponse } from 'next/server';
import { getTenYearHistoricalNormal } from '@/services/historical-normal';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const lat = parseFloat(searchParams.get('lat') || '40.7128');
    const lon = parseFloat(searchParams.get('lon') || '-74.0060');
    const currentTemp = parseFloat(searchParams.get('currentTemp') || '20');

    const payload = await getTenYearHistoricalNormal(lat, lon, currentTemp);

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600',
      },
    });
  } catch (err) {
    console.error('Historical Normal route error:', err);
    return NextResponse.json(
      { error: 'Failed to retrieve historical climate baseline.' },
      { status: 500 }
    );
  }
}
