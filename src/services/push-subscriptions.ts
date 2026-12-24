import webpush from 'web-push';

export const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  'BCtXAOZ1zzsCtglD0hxCypmt6kHoOuOOQEA6Hxsd_dDFCPCM7kHS-6lZ3r_uV8NVudPb2-WEZxgx3zdpwFFkTx0';

export const VAPID_PRIVATE_KEY =
  process.env.VAPID_PRIVATE_KEY || '3pRnH3kESN_tnvUJ8L5LuAYWkBIclaGPFoAvdeWRIT4';

export const VAPID_SUBJECT = 'mailto:alerts@weatherly.app';

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

export interface PushSubscriptionItem {
  id: string;
  subscription: webpush.PushSubscription;
  lat?: number;
  lon?: number;
  cityName?: string;
  subscribedAt: string;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

const KV_URL = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;
const KV_KEY = 'weatherly:push_subscriptions';

export function getPushStorageMode(): 'vercel-kv' | 'in-memory' {
  return KV_URL && KV_TOKEN ? 'vercel-kv' : 'in-memory';
}

// In-memory store fallback for local development or when KV is not configured
const globalSubscriptions = globalThis as unknown as {
  __weatherly_push_subs?: PushSubscriptionItem[];
};
if (!globalSubscriptions.__weatherly_push_subs) {
  globalSubscriptions.__weatherly_push_subs = [];
}

export const pushSubscriptions = globalSubscriptions.__weatherly_push_subs;

async function readSubscriptionsStore(): Promise<PushSubscriptionItem[]> {
  if (KV_URL && KV_TOKEN) {
    try {
      const res = await fetch(`${KV_URL}/get/${encodeURIComponent(KV_KEY)}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (typeof json.result === 'string') {
          const parsed = JSON.parse(json.result);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (err) {
      console.warn('KV read failed, using in-memory store:', err);
    }
  }
  return pushSubscriptions;
}

async function writeSubscriptionsStore(items: PushSubscriptionItem[]): Promise<void> {
  globalSubscriptions.__weatherly_push_subs = items;
  if (KV_URL && KV_TOKEN) {
    try {
      await fetch(KV_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', KV_KEY, JSON.stringify(items)]),
      });
    } catch (err) {
      console.warn('KV write failed, kept in-memory:', err);
    }
  }
}

export async function getSubscriptions(): Promise<PushSubscriptionItem[]> {
  return readSubscriptionsStore();
}

export async function addSubscription(
  sub: webpush.PushSubscription,
  lat?: number,
  lon?: number,
  cityName?: string
): Promise<void> {
  const current = [...(await readSubscriptionsStore())];
  const existingIdx = current.findIndex((s) => s.subscription.endpoint === sub.endpoint);
  const item: PushSubscriptionItem = {
    id: `sub_${Date.now()}`,
    subscription: sub,
    lat,
    lon,
    cityName,
    subscribedAt: new Date().toISOString(),
  };

  if (existingIdx !== -1) {
    current[existingIdx] = item;
  } else {
    current.push(item);
  }
  await writeSubscriptionsStore(current);
}

export async function removeSubscription(endpoint: string): Promise<void> {
  const current = await readSubscriptionsStore();
  const filtered = current.filter((s) => s.subscription.endpoint !== endpoint);
  await writeSubscriptionsStore(filtered);
}

export async function sendNotificationToSubscription(
  item: PushSubscriptionItem,
  payload: PushPayload
): Promise<void> {
  try {
    await webpush.sendNotification(item.subscription, JSON.stringify(payload));
  } catch (err: unknown) {
    const statusCode = (err as { statusCode?: number })?.statusCode;
    if (statusCode === 410 || statusCode === 404) {
      await removeSubscription(item.subscription.endpoint);
    }
    throw err;
  }
}

export async function sendNotificationToAll(payload: PushPayload) {
  const current = await readSubscriptionsStore();
  return Promise.allSettled(
    current.map((item) => sendNotificationToSubscription(item, payload))
  );
}
