import { Router } from 'express';
import webpush from 'web-push';
import { db, ensureVapidKeys } from '../db/database';

const router = Router();

export async function broadcastPushNotification(payload: {
  title: string;
  body: string;
  tag?: string;
  url?: string;
}): Promise<{ sent: number; failed: number }> {
  ensureVapidKeys();
  const subs = db.prepare('SELECT id, endpoint, p256dh, auth FROM push_subscriptions').all() as Array<{
    id: number;
    endpoint: string;
    p256dh: string;
    auth: string;
  }>;

  let sent = 0;
  let failed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload)
        );
        sent += 1;
      } catch (err: any) {
        failed += 1;
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(sub.id);
        }
      }
    })
  );

  return { sent, failed };
}

router.get('/public-key', (_req, res) => {
  const { publicKey } = ensureVapidKeys();
  res.json({ publicKey });
});

router.post('/subscribe', (req, res) => {
  const { endpoint, keys } = req.body || {};
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    return res.status(400).json({ error: 'Invalid push subscription object' });
  }

  db.prepare(
    `INSERT INTO push_subscriptions (endpoint, p256dh, auth)
     VALUES (?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`
  ).run(endpoint, keys.p256dh, keys.auth);

  res.status(201).json({ subscribed: true });
});

router.post('/test', async (req, res) => {
  const title =
    typeof req.body?.title === 'string' && req.body.title.trim()
      ? req.body.title.trim()
      : 'BhumiGuard Emergency Alert';
  const body =
    typeof req.body?.body === 'string' && req.body.body.trim()
      ? req.body.body.trim()
      : 'Simulated Tsunami Warning: Move immediately to higher ground!';

  const result = await broadcastPushNotification({
    title,
    body,
    tag: 'bhumiguard-alert',
    url: '/',
  });

  res.json({ ok: true, ...result });
});

export default router;
