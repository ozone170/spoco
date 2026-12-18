export interface SeismicEvent {
  id: string;
  title: string;
  place: string;
  magnitude: number;
  depthKm: number;
  latitude: number;
  longitude: number;
  timeIso: string;
  tsunamiWarning: boolean;
  indianOceanRelevant: boolean;
  url: string;
}

let seismicCache: { events: SeismicEvent[]; expiresAt: number } | null = null;

function isIndianOceanOrSouthAsia(lat: number, lon: number): boolean {
  return lat >= -25 && lat <= 35 && lon >= 45 && lon <= 105;
}

export async function fetchRecentSeismicEvents(): Promise<SeismicEvent[]> {
  if (seismicCache && seismicCache.expiresAt > Date.now()) {
    return seismicCache.events;
  }

  const end = new Date();
  const start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const url = new URL('https://earthquake.usgs.gov/fdsnws/event/1/query');
  url.searchParams.set('format', 'geojson');
  url.searchParams.set('minmagnitude', '5.0');
  url.searchParams.set('starttime', start.toISOString());
  url.searchParams.set('endtime', end.toISOString());
  url.searchParams.set('limit', '20');
  url.searchParams.set('orderby', 'time');

  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      throw new Error(`USGS HTTP ${res.status}`);
    }
    const json = (await res.json()) as any;
    const features: any[] = json.features || [];

    const events: SeismicEvent[] = features.map((f) => {
      const [lon, lat, depth] = f.geometry?.coordinates || [0, 0, 10];
      const mag = Number(f.properties?.mag ?? 5.0);
      const tsunamiProp = Number(f.properties?.tsunami ?? 0) === 1;
      const indianOceanRelevant = isIndianOceanOrSouthAsia(Number(lat), Number(lon));
      // Only trigger local tsunami emergency if quake is in Indian Ocean / South Asia region
      // or catastrophic (M >= 7.8), so distant M5.x Alaska/Pacific quakes stay informational.
      const tsunamiWarning =
        (indianOceanRelevant && (tsunamiProp || (mag >= 6.5 && Number(depth) < 70))) ||
        mag >= 7.8;

      return {
        id: String(f.id),
        title: String(f.properties?.title || `M ${mag} Earthquake`),
        place: String(f.properties?.place || 'Oceanic / Coastal Region'),
        magnitude: mag,
        depthKm: Number(Number(depth).toFixed(1)),
        latitude: Number(lat),
        longitude: Number(lon),
        timeIso: new Date(Number(f.properties?.time ?? Date.now())).toISOString(),
        tsunamiWarning,
        indianOceanRelevant,
        url: String(f.properties?.url || 'https://earthquake.usgs.gov'),
      };
    });

    seismicCache = { events, expiresAt: Date.now() + 5 * 60 * 1000 };
    return events;
  } catch (err) {
    if (seismicCache) {
      return seismicCache.events;
    }
    console.warn('[USGS] Failed to fetch seismic events:', err);
    return [];
  }
}
