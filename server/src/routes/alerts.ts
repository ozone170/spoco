import { Router } from 'express';
import { fetchWeatherBundle } from '../services/openMeteo';
import { fetchRecentSeismicEvents } from '../services/usgsSeismic';
import { getNorthKarnatakaDrought } from '../services/droughtEngine';
import { evaluateThreatState } from '../services/threatEngine';
import { db } from '../db/database';

const router = Router();

router.get('/active', async (req, res) => {
  try {
    const lat = Number.isFinite(Number(req.query.lat)) ? Number(req.query.lat) : 16.8302;
    const lon = Number.isFinite(Number(req.query.lon)) ? Number(req.query.lon) : 75.71;
    const name = typeof req.query.name === 'string' && req.query.name.trim() ? req.query.name.trim() : 'Vijayapura';

    const [weather, seismicEvents, drought] = await Promise.all([
      fetchWeatherBundle(lat, lon, name),
      fetchRecentSeismicEvents(),
      getNorthKarnatakaDrought(),
    ]);

    const assessment = evaluateThreatState(weather, seismicEvents, drought.districts);
    res.json(assessment);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to evaluate active alerts' });
  }
});

router.get('/rules', (_req, res) => {
  const rules = db.prepare('SELECT * FROM alert_rules ORDER BY id ASC').all();
  res.json({ rules });
});

export default router;
