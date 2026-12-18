import { Router } from 'express';
import { fetchHistoricalComparison, fetchWeatherBundle } from '../services/openMeteo';
import { db } from '../db/database';

const router = Router();

function parseCoords(query: Record<string, any>) {
  const lat = Number.isFinite(Number(query.lat)) ? Number(query.lat) : 16.8302;
  const lon = Number.isFinite(Number(query.lon)) ? Number(query.lon) : 75.71;
  const name = typeof query.name === 'string' && query.name.trim() ? query.name.trim() : 'Vijayapura';
  return { lat, lon, name };
}

router.get('/current', async (req, res) => {
  try {
    const { lat, lon, name } = parseCoords(req.query);
    const bundle = await fetchWeatherBundle(lat, lon, name);
    res.json(bundle);
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'Failed to fetch current weather' });
  }
});

router.get('/forecast', async (req, res) => {
  try {
    const { lat, lon, name } = parseCoords(req.query);
    const bundle = await fetchWeatherBundle(lat, lon, name);
    res.json({
      locationName: bundle.locationName,
      latitude: bundle.latitude,
      longitude: bundle.longitude,
      fetchedAt: bundle.fetchedAt,
      hourlyNext48h: bundle.hourlyNext48h,
      dailyForecast7d: bundle.dailyForecast7d,
    });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'Failed to fetch forecast' });
  }
});

router.get('/history', async (req, res) => {
  try {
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
    res.status(502).json({ error: err?.message || 'Failed to fetch historical comparison' });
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
    const apiRes = await fetch(url.toString(), { signal: AbortSignal.timeout(7000) });
    if (!apiRes.ok) {
      throw new Error(`Geocoding HTTP ${apiRes.status}`);
    }
    const json = (await apiRes.json()) as any;
    const results = (json.results || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      region: r.admin1 || '',
      country: r.country || '',
      latitude: r.latitude,
      longitude: r.longitude,
    }));
    res.json({ results });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'Geocoding failed', results: [] });
  }
});

router.get('/locations', (_req, res) => {
  const rows = db.prepare('SELECT * FROM saved_locations ORDER BY is_default DESC, id ASC').all();
  res.json({ locations: rows });
});

router.post('/locations', (req, res) => {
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
});

export default router;
