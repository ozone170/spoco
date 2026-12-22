export type ThreatLevel = 'Normal' | 'Advisory' | 'Warning' | 'Emergency';
export type DroughtSeverity = 'Normal' | 'Mild' | 'Moderate' | 'Severe';

export interface HourlyAgriPoint {
  time: string;
  temperature: number;
  humidity: number;
  precipitationProbability: number;
  precipitation: number;
  windSpeed: number;
  soilMoisture0To1cm: number;
  soilMoisture3To9cm: number;
  soilTemperature0cm: number;
  et0: number;
}

export interface DailyForecastPoint {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
  precipitationProbMax: number;
  et0: number;
  windSpeedMax: number;
}

export interface WeatherBundle {
  locationName: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  isCachedFallback: boolean;
  current: {
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    precipitation: number;
    weatherCode: number;
    pressure: number;
    windSpeed: number;
    windGusts: number;
    windDirection: number;
    soilMoisture0To1cm: number;
    soilMoisture3To9cm: number;
    soilTemperature0cm: number;
    et0Hourly: number;
  };
  agriSummary: {
    cumulativeRainfall30d: number;
    avgDailyEt0: number;
    daysSinceSignificantRain: number;
  };
  hourlyNext48h: HourlyAgriPoint[];
  dailyForecast7d: DailyForecastPoint[];
  dailyPast30d: DailyForecastPoint[];
}

export interface DistrictDroughtStatus {
  id: string;
  name: string;
  knName: string;
  hiName: string;
  latitude: number;
  longitude: number;
  primaryCrops: string[];
  polygon: number[][][];
  severity: DroughtSeverity;
  droughtScore: number;
  soilMoisturePct: number;
  soilMoistureTopPct: number;
  soilTempC: number;
  rainfall30dMm: number;
  expectedRainfall30dMm: number;
  rainfallDeficitPct: number;
  et0DailyMm: number;
  daysSinceRain: number;
  temperatureC: number;
  irrigationAdvice: string;
  colorHex: string;
}

export interface DroughtResponse {
  updatedAt: string;
  regionalSummary: {
    severeCount: number;
    moderateCount: number;
    mildCount: number;
    normalCount: number;
    avgSoilMoisturePct: number;
    avgDroughtScore: number;
  };
  districts: DistrictDroughtStatus[];
  geojson: {
    type: 'FeatureCollection';
    features: any[];
  };
}

export interface ActiveAlert {
  id: string;
  level: ThreatLevel;
  category: 'tsunami' | 'cyclone' | 'flood' | 'heatwave' | 'hailstorm' | 'drought' | 'seismic';
  title: string;
  summary: string;
  actions: string[];
  region: string;
  issuedAt: string;
}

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

export interface AlertsResponse {
  overallLevel: ThreatLevel;
  alerts: ActiveAlert[];
  seismicEvents: SeismicEvent[];
  evaluatedAt: string;
}

export interface TelemetryReading {
  timestamp: string;
  nodeId: string;
  location: string;
  barometricPressureHpa: number;
  coastalWaterLevelM: number;
  soilMoistureProbePct: number;
  windGustKmh: number;
  batteryPct: number;
  signalDbm: number;
  sourceType: 'simulated_sensor';
}

export interface HistoryComparisonPoint {
  date: string;
  actualTempMax: number | null;
  forecastTempMax: number | null;
  actualTempMin: number | null;
  forecastTempMin: number | null;
  actualPrecip: number | null;
  forecastPrecip: number | null;
}

export interface GeoSearchResult {
  id: number;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export const API_BASE_URL = (
  (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_BASE ||
    (import.meta.env.PROD ||
    (typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app'))
      ? 'https://spoco-weather-server.onrender.com/api'
      : '/api')
  )
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '') + '/api'
);

function saveCache<T>(key: string, data: T): void {
  try {
    localStorage.setItem(
      `bg_cache_${key}`,
      JSON.stringify({ savedAt: Date.now(), data })
    );
    localStorage.setItem('bg_last_sync', String(Date.now()));
  } catch {
    // Ignore storage quota issues
  }
}

function loadCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`bg_cache_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed.data as T;
  } catch {
    return null;
  }
}

export function getLastSyncMinutesAgo(): number {
  try {
    const raw = localStorage.getItem('bg_last_sync');
    if (!raw) return 0;
    const diffMs = Date.now() - Number(raw);
    return Math.max(0, Math.round(diffMs / 60000));
  } catch {
    return 0;
  }
}

async function fetchWithCache<T>(endpointPath: string, cacheKey: string): Promise<{ data: T; fromCache: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}${endpointPath}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as T;
    saveCache(cacheKey, data);
    return { data, fromCache: false };
  } catch (err) {
    const cached = loadCache<T>(cacheKey);
    if (cached) {
      return { data: cached, fromCache: true };
    }
    throw err;
  }
}

export async function getCurrentWeather(lat: number, lon: number, name: string) {
  const qs = `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&name=${encodeURIComponent(name)}`;
  return fetchWithCache<WeatherBundle>(`/weather/current?${qs}`, `weather_${lat.toFixed(1)}_${lon.toFixed(1)}`);
}

export async function getNorthKarnatakaDrought() {
  return fetchWithCache<DroughtResponse>('/drought/north-karnataka', 'nk_drought');
}

export async function getActiveAlerts(lat: number, lon: number, name: string) {
  const qs = `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&name=${encodeURIComponent(name)}`;
  return fetchWithCache<AlertsResponse>(`/alerts/active?${qs}`, 'active_alerts');
}

export async function getTelemetryStream(): Promise<{ latest: TelemetryReading; history: TelemetryReading[] }> {
  const res = await fetch(`${API_BASE_URL}/telemetry/stream`);
  if (!res.ok) throw new Error('Telemetry unavailable');
  return res.json();
}

export async function getHistoryComparison(lat: number, lon: number, start: string, end: string) {
  const qs = `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&start=${start}&end=${end}`;
  const res = await fetch(`${API_BASE_URL}/weather/history?${qs}`);
  if (!res.ok) throw new Error('History unavailable');
  return res.json() as Promise<{
    locationName: string;
    startDate: string;
    endDate: string;
    points: HistoryComparisonPoint[];
  }>;
}

export async function searchLocations(query: string): Promise<GeoSearchResult[]> {
  if (query.trim().length < 2) return [];
  const res = await fetch(`${API_BASE_URL}/weather/geocode?q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) return [];
  const json = await res.json();
  return json.results || [];
}

export async function fetchRainViewerLatestTileUrl(): Promise<string | null> {
  try {
    const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
    if (!res.ok) return null;
    const json = await res.json();
    const host = json.host || 'https://tilecache.rainviewer.com';
    const past = json.radar?.past || [];
    const latest = past[past.length - 1];
    if (!latest?.path) return null;
    return `${host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
  } catch {
    return null;
  }
}
