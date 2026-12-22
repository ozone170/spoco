import { Router } from 'express';
import {
  buildFallbackWeatherBundle,
  fetchHistoricalComparison,
  fetchWeatherBundle,
} from '../services/openMeteo';
import { db } from '../db/database';

const router = Router();

function parseCoords(query: Record<string, any>) {
  const rawLat = Number(query.lat);
  const rawLon = Number(query.lon);
  const lat = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90 ? rawLat : 15.8497;
  const lon = Number.isFinite(rawLon) && rawLon >= -180 && rawLon <= 180 ? rawLon : 74.4977;
  const name =
    typeof query.name === 'string' && query.name.trim() ? query.name.trim() : 'Belagavi';
  return { lat, lon, name };
}

router.get('/current', async (req, res) => {
  const { lat, lon, name } = parseCoords(req.query);
  try {
    const bundle = await fetchWeatherBundle(lat, lon, name);
    res.json(bundle);
  } catch (err: any) {
    console.error('[Route /weather/current] Unexpected error:', err?.message || err);
    res.json(buildFallbackWeatherBundle(lat, lon, name));
  }
});

router.get('/forecast', async (req, res) => {
  const { lat, lon, name } = parseCoords(req.query);
  try {
    const bundle = await fetchWeatherBundle(lat, lon, name);
    res.json({
      locationName: bundle.locationName,
      latitude: bundle.latitude,
      longitude: bundle.longitude,
      fetchedAt: bundle.fetchedAt,
      stale: Boolean(bundle.stale),
      hourlyNext48h: bundle.hourlyNext48h,
      dailyForecast7d: bundle.dailyForecast7d,
    });
  } catch (err: any) {
    console.error('[Route /weather/forecast] Unexpected error:', err?.message || err);
    const fallback = buildFallbackWeatherBundle(lat, lon, name);
    res.json({
      locationName: fallback.locationName,
      latitude: fallback.latitude,
      longitude: fallback.longitude,
      fetchedAt: fallback.fetchedAt,
      stale: true,
      hourlyNext48h: fallback.hourlyNext48h,
      dailyForecast7d: fallback.dailyForecast7d,
    });
  }
});

router.get('/history', async (req, res) => {
  const { lat, lon, name } = parseCoords(req.query);
  const defaultEnd = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const defaultStart = new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const startDate =
    typeof req.query.start === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.start)
      ? req.query.start
      : defaultStart;
  const endDate =
    typeof req.query.end === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.end)
      ? req.query.end
      : defaultEnd;

  try {
    const points = await fetchHistoricalComparison(lat, lon, startDate, endDate);
    res.json({
      locationName: name,
      latitude: lat,
      longitude: lon,
      startDate,
      endDate,
      points,
    });
  } catch (err: any) {
    console.error('[Route /weather/history] Error:', err?.message || err);
    res.json({
      locationName: name,
      latitude: lat,
      longitude: lon,
      startDate,
      endDate,
      stale: true,
      points: [],
    });
  }
});

router.get('/geocode', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2) {
    return res.json({ results: [] });
  }
  try {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', q);
    url.searchParams.set('count', '6');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    const apiRes = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!apiRes.ok) {
      const body = await apiRes.text().catch(() => '');
      console.error(`[Geocoding] HTTP ${apiRes.status}: ${body.slice(0, 200)}`);
      return res.json({ results: [], stale: true });
    }
    const json = (await apiRes.json()) as any;
    const results = (json?.results ?? []).map((r: any) => ({
      id: r.id,
      name: r.name,
      region: r.admin1 || '',
      country: r.country || '',
      latitude: r.latitude,
      longitude: r.longitude,
    }));
    res.json({ results });
  } catch (err: any) {
    console.warn('[Route /weather/geocode] Error:', err?.message || err);
    res.json({ results: [], stale: true });
  }
});

router.get('/locations', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM saved_locations ORDER BY is_default DESC, id ASC').all();
    res.json({ locations: rows });
  } catch (err: any) {
    console.error('[Route /weather/locations GET] Error:', err?.message || err);
    res.json({ locations: [] });
  }
});

router.post('/locations', (req, res) => {
  try {
    const { name, region = '', country = '', latitude, longitude } = req.body || {};
    if (!name || typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ error: 'name, latitude, and longitude are required' });
    }
    const info = db
      .prepare(
        'INSERT INTO saved_locations (name, region, country, latitude, longitude, is_default) VALUES (?, ?, ?, ?, ?, 0)'
      )
      .run(name, region, country, latitude, longitude);
    res.status(201).json({ id: info.lastInsertRowid, name, region, country, latitude, longitude });
  } catch (err: any) {
    console.error('[Route /weather/locations POST] Error:', err?.message || err);
    res.status(500).json({ error: 'Failed to save location' });
  }
});

export default router;
