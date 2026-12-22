import { db } from '../db/database';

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
  stale?: boolean;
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

export interface HistoryComparisonPoint {
  date: string;
  actualTempMax: number | null;
  forecastTempMax: number | null;
  actualTempMin: number | null;
  forecastTempMin: number | null;
  actualPrecip: number | null;
  forecastPrecip: number | null;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const weatherCache = new Map<string, { data: WeatherBundle; expiresAt: number }>();
const inFlightWeather = new Map<string, Promise<WeatherBundle>>();
const lastDbLogTime = new Map<string, number>();

function cacheKey(lat: number, lon: number): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

export function buildFallbackWeatherBundle(
  lat: number,
  lon: number,
  locationName: string
): WeatherBundle {
  const now = new Date();
  const hourlyNext48h: HourlyAgriPoint[] = Array.from({ length: 24 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3600 * 1000);
    return {
      time: dt.toISOString().slice(0, 16),
      temperature: 29,
      humidity: 48,
      precipitationProbability: 10,
      precipitation: 0,
      windSpeed: 11,
      soilMoisture0To1cm: 0.16,
      soilMoisture3To9cm: 0.19,
      soilTemperature0cm: 30,
      et0: 0.25,
    };
  });

  const dailyForecast7d: DailyForecastPoint[] = Array.from({ length: 7 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 86400 * 1000);
    return {
      date: dt.toISOString().slice(0, 10),
      weatherCode: 1,
      tempMax: 32,
      tempMin: 20,
      precipitationSum: 0,
      precipitationProbMax: 15,
      et0: 4.5,
      windSpeedMax: 14,
    };
  });

  return {
    locationName,
    latitude: lat,
    longitude: lon,
    fetchedAt: now.toISOString(),
    isCachedFallback: true,
    stale: true,
    current: {
      temperature: 29.0,
      apparentTemperature: 30.2,
      humidity: 48,
      precipitation: 0,
      weatherCode: 1,
      pressure: 1012,
      windSpeed: 11,
      windGusts: 16,
      windDirection: 180,
      soilMoisture0To1cm: 0.16,
      soilMoisture3To9cm: 0.19,
      soilTemperature0cm: 30,
      et0Hourly: 0.25,
    },
    agriSummary: {
      cumulativeRainfall30d: 12.0,
      avgDailyEt0: 4.5,
      daysSinceSignificantRain: 14,
    },
    hourlyNext48h,
    dailyForecast7d,
    dailyPast30d: [],
  };
}

export async function fetchWeatherBundle(
  lat: number,
  lon: number,
  locationName = 'Selected Location'
): Promise<WeatherBundle> {
  const key = cacheKey(lat, lon);
  const cached = weatherCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, locationName, stale: false };
  }

  const existingFlight = inFlightWeather.get(key);
  if (existingFlight) {
    const bundle = await existingFlight;
    return { ...bundle, locationName };
  }

  const task = (async (): Promise<WeatherBundle> => {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', lat.toString());
    url.searchParams.set('longitude', lon.toString());
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_gusts_10m,wind_direction_10m'
    );
    url.searchParams.set(
      'hourly',
      'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_temperature_0cm,et0_fao_evapotranspiration'
    );
    url.searchParams.set(
      'daily',
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max'
    );
    url.searchParams.set('past_days', '30');
    url.searchParams.set('forecast_days', '7');
    url.searchParams.set('timezone', 'auto');

    try {
      const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        console.error(`[Open-Meteo] Forecast HTTP ${res.status} for (${key}): ${body.slice(0, 300)}`);
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }
      const json = (await res.json()) as any;
      const bundle = parseOpenMeteoResponse(json, lat, lon, locationName);

      weatherCache.set(key, { data: bundle, expiresAt: Date.now() + CACHE_TTL_MS });
      maybeLogToDb(bundle);
      return bundle;
    } catch (err: any) {
      console.warn(`[Open-Meteo] Fetch failed for (${key}): ${err?.message || err}`);
      if (cached) {
        return { ...cached.data, locationName, isCachedFallback: true, stale: true };
      }
      return buildFallbackWeatherBundle(lat, lon, locationName);
    } finally {
      inFlightWeather.delete(key);
    }
  })();

  inFlightWeather.set(key, task);
  return task;
}

function parseOpenMeteoResponse(
  json: any,
  lat: number,
  lon: number,
  locationName: string
): WeatherBundle {
  const cur = json?.current ?? {};
  const hourly = json?.hourly ?? {};
  const daily = json?.daily ?? {};

  const times: string[] = daily.time ?? [];
  const todayStr = new Date().toISOString().slice(0, 10);
  let todayIdx = times.findIndex((d) => d >= todayStr);
  if (todayIdx === -1) {
    todayIdx = Math.max(0, times.length - 7);
  }

  const allDaily: DailyForecastPoint[] = times.map((date: string, i: number) => ({
    date,
    weatherCode: Number(daily.weather_code?.[i] ?? 0),
    tempMax: Number(daily.temperature_2m_max?.[i] ?? 30),
    tempMin: Number(daily.temperature_2m_min?.[i] ?? 20),
    precipitationSum: Number(daily.precipitation_sum?.[i] ?? 0),
    precipitationProbMax: Number(daily.precipitation_probability_max?.[i] ?? 0),
    et0: Number(daily.et0_fao_evapotranspiration?.[i] ?? 4.5),
    windSpeedMax: Number(daily.wind_speed_10m_max?.[i] ?? 10),
  }));

  const dailyPast30d = allDaily.slice(0, todayIdx);
  const dailyForecast7d = allDaily.slice(todayIdx, todayIdx + 7);

  const cumulativeRainfall30d = Number(
    dailyPast30d.reduce((acc, d) => acc + (d.precipitationSum || 0), 0).toFixed(1)
  );
  const avgDailyEt0 =
    dailyPast30d.length > 0
      ? Number(
          (
            dailyPast30d.reduce((acc, d) => acc + (d.et0 || 0), 0) / dailyPast30d.length
          ).toFixed(2)
        )
      : 4.5;

  let daysSinceSignificantRain = dailyPast30d.length;
  for (let i = dailyPast30d.length - 1; i >= 0; i--) {
    if (dailyPast30d[i].precipitationSum >= 2.5) {
      daysSinceSignificantRain = dailyPast30d.length - 1 - i;
      break;
    }
  }

  const hTimes: string[] = hourly.time ?? [];
  const currentIsoHour = (cur.time || new Date().toISOString()).slice(0, 13);
  let startHourIdx = hTimes.findIndex((t) => t.slice(0, 13) >= currentIsoHour);
  if (startHourIdx === -1) {
    startHourIdx = Math.max(0, hTimes.length - 48);
  }

  const hourlyNext48h: HourlyAgriPoint[] = [];
  for (let i = startHourIdx; i < Math.min(hTimes.length, startHourIdx + 48); i++) {
    hourlyNext48h.push({
      time: hTimes[i],
      temperature: Number(hourly.temperature_2m?.[i] ?? cur.temperature_2m ?? 28),
      humidity: Number(hourly.relative_humidity_2m?.[i] ?? cur.relative_humidity_2m ?? 50),
      precipitationProbability: Number(hourly.precipitation_probability?.[i] ?? 0),
      precipitation: Number(hourly.precipitation?.[i] ?? 0),
      windSpeed: Number(hourly.wind_speed_10m?.[i] ?? cur.wind_speed_10m ?? 10),
      soilMoisture0To1cm: Number(hourly.soil_moisture_0_to_1cm?.[i] ?? 0.18),
      soilMoisture3To9cm: Number(hourly.soil_moisture_3_to_9cm?.[i] ?? 0.2),
      soilTemperature0cm: Number(hourly.soil_temperature_0cm?.[i] ?? 29),
      et0: Number(hourly.et0_fao_evapotranspiration?.[i] ?? 0.25),
    });
  }

  const nowHour = hourlyNext48h[0];

  return {
    locationName,
    latitude: lat,
    longitude: lon,
    fetchedAt: new Date().toISOString(),
    isCachedFallback: false,
    stale: false,
    current: {
      temperature: Number(cur.temperature_2m ?? nowHour?.temperature ?? 28),
      apparentTemperature: Number(cur.apparent_temperature ?? cur.temperature_2m ?? 29),
      humidity: Number(cur.relative_humidity_2m ?? nowHour?.humidity ?? 50),
      precipitation: Number(cur.precipitation ?? 0),
      weatherCode: Number(cur.weather_code ?? 0),
      pressure: Number(cur.surface_pressure ?? 1012),
      windSpeed: Number(cur.wind_speed_10m ?? nowHour?.windSpeed ?? 10),
      windGusts: Number(cur.wind_gusts_10m ?? 15),
      windDirection: Number(cur.wind_direction_10m ?? 180),
      soilMoisture0To1cm: nowHour?.soilMoisture0To1cm ?? 0.18,
      soilMoisture3To9cm: nowHour?.soilMoisture3To9cm ?? 0.2,
      soilTemperature0cm: nowHour?.soilTemperature0cm ?? 29,
      et0Hourly: nowHour?.et0 ?? 0.25,
    },
    agriSummary: {
      cumulativeRainfall30d,
      avgDailyEt0,
      daysSinceSignificantRain,
    },
    hourlyNext48h,
    dailyForecast7d,
    dailyPast30d,
  };
}

function maybeLogToDb(bundle: WeatherBundle): void {
  const key = cacheKey(bundle.latitude, bundle.longitude);
  const last = lastDbLogTime.get(key) || 0;
  if (Date.now() - last < 10 * 60 * 1000) {
    return;
  }
  lastDbLogTime.set(key, Date.now());
  try {
    db.prepare(
      `INSERT INTO weather_logs (
        location_name, latitude, longitude, temperature, humidity, wind_speed,
        precipitation, soil_moisture_0_1cm, soil_moisture_3_9cm, soil_temperature_0cm,
        et0, pressure, source_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'api')`
    ).run(
      bundle.locationName,
      bundle.latitude,
      bundle.longitude,
      bundle.current.temperature,
      bundle.current.humidity,
      bundle.current.windSpeed,
      bundle.current.precipitation,
      bundle.current.soilMoisture0To1cm,
      bundle.current.soilMoisture3To9cm,
      bundle.current.soilTemperature0cm,
      bundle.agriSummary.avgDailyEt0,
      bundle.current.pressure
    );
  } catch (err) {
    console.error('[DB] Failed to insert weather_logs:', err);
  }
}

export async function fetchHistoricalComparison(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string
): Promise<HistoryComparisonPoint[]> {
  const archiveUrl = new URL('https://archive-api.open-meteo.com/v1/archive');
  archiveUrl.searchParams.set('latitude', lat.toString());
  archiveUrl.searchParams.set('longitude', lon.toString());
  archiveUrl.searchParams.set('start_date', startDate);
  archiveUrl.searchParams.set('end_date', endDate);
  archiveUrl.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_sum');
  archiveUrl.searchParams.set('timezone', 'auto');

  const forecastArchiveUrl = new URL('https://historical-forecast-api.open-meteo.com/v1/forecast');
  forecastArchiveUrl.searchParams.set('latitude', lat.toString());
  forecastArchiveUrl.searchParams.set('longitude', lon.toString());
  forecastArchiveUrl.searchParams.set('start_date', startDate);
  forecastArchiveUrl.searchParams.set('end_date', endDate);
  forecastArchiveUrl.searchParams.set(
    'daily',
    'temperature_2m_max,temperature_2m_min,precipitation_sum'
  );
  forecastArchiveUrl.searchParams.set('timezone', 'auto');

  const [actualRes, forecastRes] = await Promise.allSettled([
    fetch(archiveUrl.toString(), { signal: AbortSignal.timeout(8000) }),
    fetch(forecastArchiveUrl.toString(), { signal: AbortSignal.timeout(8000) }),
  ]);

  let actualJson: any = null;
  let forecastJson: any = null;

  if (actualRes.status === 'fulfilled') {
    if (actualRes.value.ok) {
      actualJson = await actualRes.value.json();
    } else {
      const body = await actualRes.value.text().catch(() => '');
      console.error(`[Open-Meteo Archive] HTTP ${actualRes.value.status}: ${body.slice(0, 200)}`);
    }
  }
  if (forecastRes.status === 'fulfilled') {
    if (forecastRes.value.ok) {
      forecastJson = await forecastRes.value.json();
    } else {
      const body = await forecastRes.value.text().catch(() => '');
      console.error(`[Open-Meteo HistForecast] HTTP ${forecastRes.value.status}: ${body.slice(0, 200)}`);
    }
  }

  const dates: string[] = actualJson?.daily?.time ?? forecastJson?.daily?.time ?? [];

  const forecastMap = new Map<string, { max: number | null; min: number | null; precip: number | null }>();
  const fDates: string[] = forecastJson?.daily?.time ?? [];
  fDates.forEach((d, idx) => {
    forecastMap.set(d, {
      max: forecastJson.daily.temperature_2m_max?.[idx] ?? null,
      min: forecastJson.daily.temperature_2m_min?.[idx] ?? null,
      precip: forecastJson.daily.precipitation_sum?.[idx] ?? null,
    });
  });

  const actualMap = new Map<string, { max: number | null; min: number | null; precip: number | null }>();
  const aDates: string[] = actualJson?.daily?.time ?? [];
  aDates.forEach((d, idx) => {
    actualMap.set(d, {
      max: actualJson.daily.temperature_2m_max?.[idx] ?? null,
      min: actualJson.daily.temperature_2m_min?.[idx] ?? null,
      precip: actualJson.daily.precipitation_sum?.[idx] ?? null,
    });
  });

  const uniqueDates = Array.from(new Set([...dates, ...fDates])).sort();

  return uniqueDates.map((date) => {
    const a = actualMap.get(date);
    const f = forecastMap.get(date);
    return {
      date,
      actualTempMax: a?.max ?? null,
      forecastTempMax: f?.max ?? null,
      actualTempMin: a?.min ?? null,
      forecastTempMin: f?.min ?? null,
      actualPrecip: a?.precip ?? null,
      forecastPrecip: f?.precip ?? null,
    };
  });
}
