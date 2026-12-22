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

const SEISMIC_CACHE_TTL_MS = 10 * 60 * 1000;
let seismicCache: { events: SeismicEvent[]; expiresAt: number } | null = null;
let inFlightSeismic: Promise<SeismicEvent[]> | null = null;

function isIndianOceanOrSouthAsia(lat: number, lon: number): boolean {
  return lat >= -25 && lat <= 35 && lon >= 45 && lon <= 105;
}

export async function fetchRecentSeismicEvents(): Promise<SeismicEvent[]> {
  if (seismicCache && seismicCache.expiresAt > Date.now()) {
    return seismicCache.events;
  }

  if (inFlightSeismic) {
    return inFlightSeismic;
  }

  inFlightSeismic = (async (): Promise<SeismicEvent[]> => {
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
        const body = await res.text().catch(() => '');
        console.error(`[USGS] HTTP ${res.status}: ${body.slice(0, 300)}`);
        throw new Error(`USGS HTTP ${res.status}`);
      }
      const json = (await res.json()) as any;
      const features: any[] = json?.features ?? [];

      const events: SeismicEvent[] = features.map((f) => {
        const [lon, lat, depth] = f?.geometry?.coordinates ?? [0, 0, 10];
        const mag = Number(f?.properties?.mag ?? 5.0);
        const tsunamiProp = Number(f?.properties?.tsunami ?? 0) === 1;
        const indianOceanRelevant = isIndianOceanOrSouthAsia(Number(lat), Number(lon));
        const tsunamiWarning =
          (indianOceanRelevant && (tsunamiProp || (mag >= 6.5 && Number(depth) < 70))) ||
          mag >= 7.8;

        return {
          id: String(f?.id ?? Math.random()),
          title: String(f?.properties?.title ?? `M ${mag} Earthquake`),
          place: String(f?.properties?.place ?? 'Oceanic / Coastal Region'),
          magnitude: mag,
          depthKm: Number(Number(depth ?? 10).toFixed(1)),
          latitude: Number(lat ?? 0),
          longitude: Number(lon ?? 0),
          timeIso: new Date(Number(f?.properties?.time ?? Date.now())).toISOString(),
          tsunamiWarning,
          indianOceanRelevant,
          url: String(f?.properties?.url ?? 'https://earthquake.usgs.gov'),
        };
      });

      seismicCache = { events, expiresAt: Date.now() + SEISMIC_CACHE_TTL_MS };
      return events;
    } catch (err: any) {
      console.warn(`[USGS] Failed to fetch seismic events: ${err?.message || err}`);
      if (seismicCache) {
        return seismicCache.events;
      }
      return [];
    } finally {
      inFlightSeismic = null;
    }
  })();

  return inFlightSeismic;
}
