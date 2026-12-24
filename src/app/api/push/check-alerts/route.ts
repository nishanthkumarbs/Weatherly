import { NextRequest, NextResponse } from 'next/server';
import {
  getSubscriptions,
  getPushStorageMode,
  sendNotificationToSubscription,
  PushSubscriptionItem,
} from '@/services/push-subscriptions';
import { serverCache } from '@/services/cache';

export async function GET(request: NextRequest) {
  try {
    // Protect cron endpoint when CRON_SECRET is configured
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = request.headers.get('authorization');
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const subscribers = await getSubscriptions();
    if (subscribers.length === 0) {
      return NextResponse.json({
        success: true,
        storageMode: getPushStorageMode(),
        message: 'No active subscribers to check',
      });
    }

    // Group subscribers by rounded location to avoid duplicate NWS calls
    const byLocation = new Map<string, { lat: number; lon: number; subs: PushSubscriptionItem[] }>();
    for (const sub of subscribers) {
      const lat = sub.lat ?? 40.7128;
      const lon = sub.lon ?? -74.006;
      const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
      const entry = byLocation.get(key) || { lat, lon, subs: [] };
      entry.subs.push(sub);
      byLocation.set(key, entry);
    }

    let alertsTriggered = 0;

    for (const [locKey, { lat, lon, subs }] of byLocation.entries()) {
      try {
        const nwsUrl = `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`;
        const res = await fetch(nwsUrl, {
          headers: {
            'User-Agent': 'WeatherlyApp (weatherly.app, contact@weatherly.app)',
            Accept: 'application/geo+json',
          },
        });

        if (!res.ok) continue;

        const data = await res.json();
        const features = data.features || [];
        if (features.length === 0) continue;

        const alertId = features[0].id || features[0].properties?.id || features[0].properties?.event;
        const firstAlert = features[0].properties;
        const dedupKey = `nws_sent_${locKey}_${alertId}`;

        // Avoid re-notifying for the same active alert within 6 hours
        if (serverCache.has(dedupKey)) continue;

        const results = await Promise.allSettled(
          subs.map((sub) =>
            sendNotificationToSubscription(sub, {
              title: `NWS Alert: ${firstAlert.event}`,
              body: `${firstAlert.headline || firstAlert.event} for ${sub.cityName || 'your location'}.`,
              url: '/',
            })
          )
        );
        const sent = results.filter((r) => r.status === 'fulfilled').length;
        if (sent > 0) {
          serverCache.set(dedupKey, true, 6 * 3600);
          alertsTriggered += sent;
        }
      } catch (e) {
        console.warn(`Could not check NWS alerts for ${lat},${lon}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      storageMode: getPushStorageMode(),
      subscribersChecked: subscribers.length,
      locationsChecked: byLocation.size,
      alertsTriggered,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Check alerts polling error:', err);
    return NextResponse.json({ error: 'Failed to run alerts check' }, { status: 500 });
  }
}
