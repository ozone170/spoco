import { Router } from 'express';
import { getNorthKarnatakaDrought } from '../services/droughtEngine';

const router = Router();

router.get('/north-karnataka', async (_req, res) => {
  try {
    const data = await getNorthKarnatakaDrought();
    const geojson = {
      type: 'FeatureCollection',
      features: data.districts.map((d) => ({
        type: 'Feature',
        properties: {
          id: d.id,
          name: d.name,
          knName: d.knName,
          hiName: d.hiName,
          severity: d.severity,
          droughtScore: d.droughtScore,
          soilMoisturePct: d.soilMoisturePct,
          rainfall30dMm: d.rainfall30dMm,
          rainfallDeficitPct: d.rainfallDeficitPct,
          et0DailyMm: d.et0DailyMm,
          daysSinceRain: d.daysSinceRain,
          colorHex: d.colorHex,
          irrigationAdvice: d.irrigationAdvice,
        },
        geometry: {
          type: 'Polygon',
          coordinates: d.polygon,
        },
      })),
    };
    res.json({ ...data, geojson });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to compute drought status' });
  }
});

export default router;
