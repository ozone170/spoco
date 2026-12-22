import { Router } from 'express';
import { fetchWeatherBundle } from '../services/openMeteo';
import { fetchRecentSeismicEvents } from '../services/usgsSeismic';
import { getNorthKarnatakaDrought } from '../services/droughtEngine';
import { evaluateThreatState } from '../services/threatEngine';
import { db } from '../db/database';

const router = Router();

router.get('/active', async (req, res) => {
  try {
    const rawLat = Number(req.query.lat);
    const rawLon = Number(req.query.lon);
    const lat = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90 ? rawLat : 15.8497;
    const lon = Number.isFinite(rawLon) && rawLon >= -180 && rawLon <= 180 ? rawLon : 74.4977;
    const name =
      typeof req.query.name === 'string' && req.query.name.trim()
        ? req.query.name.trim()
        : 'Belagavi';

    const [weatherRes, seismicRes, droughtRes] = await Promise.allSettled([
      fetchWeatherBundle(lat, lon, name),
      fetchRecentSeismicEvents(),
      getNorthKarnatakaDrought(),
    ]);

    if (weatherRes.status === 'rejected') {
      console.error('[Route /alerts/active] Weather fetch rejected:', weatherRes.reason);
    }
    if (seismicRes.status === 'rejected') {
      console.error('[Route /alerts/active] Seismic fetch rejected:', seismicRes.reason);
    }
    if (droughtRes.status === 'rejected') {
      console.error('[Route /alerts/active] Drought fetch rejected:', droughtRes.reason);
    }

    const weather = weatherRes.status === 'fulfilled' ? weatherRes.value : null;
    const seismicEvents = seismicRes.status === 'fulfilled' ? seismicRes.value : [];
    const droughtDistricts =
      droughtRes.status === 'fulfilled' ? droughtRes.value?.districts ?? [] : [];

    const assessment = evaluateThreatState(weather, seismicEvents, droughtDistricts);
    res.json(assessment);
  } catch (err: any) {
    console.error('[Route /alerts/active] Unexpected error:', err?.message || err);
    res.json({
      overallLevel: 'Normal',
      level: 'Normal',
      alerts: [],
      seismicEvents: [],
      evaluatedAt: new Date().toISOString(),
    });
  }
});

router.get('/rules', (_req, res) => {
  try {
    const rules = db.prepare('SELECT * FROM alert_rules ORDER BY id ASC').all();
    res.json({ rules });
  } catch (err: any) {
    console.error('[Route /alerts/rules] Error:', err?.message || err);
    res.json({ rules: [] });
  }
});

export default router;
