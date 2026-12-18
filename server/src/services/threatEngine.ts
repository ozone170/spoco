import { WeatherBundle } from './openMeteo';
import { SeismicEvent } from './usgsSeismic';
import { DistrictDroughtStatus } from './droughtEngine';

export type ThreatLevel = 'Normal' | 'Advisory' | 'Warning' | 'Emergency';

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

export interface ThreatAssessment {
  overallLevel: ThreatLevel;
  alerts: ActiveAlert[];
  seismicEvents: SeismicEvent[];
  evaluatedAt: string;
}

const LEVEL_RANK: Record<ThreatLevel, number> = {
  Normal: 0,
  Advisory: 1,
  Warning: 2,
  Emergency: 3,
};

export function evaluateThreatState(
  weather: WeatherBundle,
  seismicEvents: SeismicEvent[],
  droughtDistricts: DistrictDroughtStatus[]
): ThreatAssessment {
  const alerts: ActiveAlert[] = [];
  const nowIso = new Date().toISOString();

  // 1. Tsunami / Major Coastal Seismic Check
  const tsunamiQuake = seismicEvents.find((e) => e.tsunamiWarning);
  if (tsunamiQuake) {
    alerts.push({
      id: `tsunami-${tsunamiQuake.id}`,
      level: 'Emergency',
      category: 'tsunami',
      title: `Tsunami Watch: M${tsunamiQuake.magnitude} Quake near ${tsunamiQuake.place}`,
      summary: `Shallow oceanic earthquake (${tsunamiQuake.depthKm} km depth) detected. Coastal communities should prepare for rapid evacuation.`,
      actions: [
        'Move immediately to higher ground at least 30m above sea level or 3km inland.',
        'Do not wait for official sirens if strong shaking lasts more than 20 seconds.',
        'Keep emergency kit, radio, and drinking water ready; avoid coastal roads.',
      ],
      region: tsunamiQuake.place,
      issuedAt: tsunamiQuake.timeIso,
    });
  } else {
    const regionalQuake = seismicEvents.find((e) => e.indianOceanRelevant && e.magnitude >= 5.5);
    if (regionalQuake) {
      alerts.push({
        id: `seismic-${regionalQuake.id}`,
        level: 'Advisory',
        category: 'seismic',
        title: `Regional Seismic Activity: M${regionalQuake.magnitude}`,
        summary: `Earthquake recorded near ${regionalQuake.place}. No immediate tsunami trigger, monitoring aftershocks.`,
        actions: [
          'Inspect masonry walls and grain storage structures for cracks.',
          'Keep emergency contacts and torch accessible.',
        ],
        region: regionalQuake.place,
        issuedAt: regionalQuake.timeIso,
      });
    }
  }

  // 2. Cyclonic Wind / Storm Check
  if (weather.current.windGusts >= 70 || weather.current.windSpeed >= 58) {
    alerts.push({
      id: 'wind-emergency',
      level: 'Emergency',
      category: 'cyclone',
      title: `Severe Cyclonic Wind Alert (${Math.round(weather.current.windGusts)} km/h gusts)`,
      summary: `Dangerous wind gusts detected around ${weather.locationName}. High risk of downed power lines and structural damage.`,
      actions: [
        'Stay indoors away from windows and tin-sheet roofs.',
        'Secure livestock, loose farm equipment, and disconnect solar inverters if flooded.',
        'Avoid travel until wind speeds drop below 40 km/h.',
      ],
      region: weather.locationName,
      issuedAt: nowIso,
    });
  } else if (weather.current.windGusts >= 45) {
    alerts.push({
      id: 'wind-warning',
      level: 'Warning',
      category: 'cyclone',
      title: `High Wind Warning (${Math.round(weather.current.windGusts)} km/h gusts)`,
      summary: `Strong gusts can damage standing horticulture crops and interfere with spraying.`,
      actions: [
        'Postpone pesticide or foliar spraying immediately.',
        'Provide temporary staking support for banana, grape, and young orchard crops.',
      ],
      region: weather.locationName,
      issuedAt: nowIso,
    });
  }

  // 3. Flash Flood / Unseasonal Hailstorm Check
  const hailOrThunderCodes = new Set([95, 96, 99]);
  const heavyRainToday = weather.dailyForecast7d[0]?.precipitationSum ?? 0;
  if (hailOrThunderCodes.has(weather.current.weatherCode) || heavyRainToday >= 65) {
    alerts.push({
      id: 'storm-warning',
      level: heavyRainToday >= 90 ? 'Emergency' : 'Warning',
      category: hailOrThunderCodes.has(weather.current.weatherCode) ? 'hailstorm' : 'flood',
      title: hailOrThunderCodes.has(weather.current.weatherCode)
        ? 'Thunderstorm & Hailstorm Crop Risk'
        : `Heavy Rainfall / Flash Flood Alert (${heavyRainToday} mm)`,
      summary: `Intense convective weather expected around ${weather.locationName}. Harvested produce in open yards is at high risk.`,
      actions: [
        'Cover harvested grain/pulses immediately with waterproof tarpaulins on raised pallets.',
        'Clear field drainage bunds to prevent root-rot waterlogging.',
        'Avoid low-lying causeways, stream crossings, and open fields during lightning.',
      ],
      region: weather.locationName,
      issuedAt: nowIso,
    });
  }

  // 4. Heatwave Check
  if (weather.current.temperature >= 42 || weather.current.apparentTemperature >= 44) {
    alerts.push({
      id: 'heat-warning',
      level: 'Warning',
      category: 'heatwave',
      title: `Severe Heatwave (${weather.current.temperature.toFixed(1)}°C)`,
      summary: `Dangerous thermal stress between 11:00 AM and 4:00 PM for outdoor agricultural workers and livestock.`,
      actions: [
        'Halt outdoor field labor between 11:00 AM and 4:00 PM; hydrate with ORS/buttermilk.',
        'Shift livestock to shaded ventilated sheds and provide cool drinking water.',
        'Irrigate crops strictly during early dawn or late evening hours.',
      ],
      region: weather.locationName,
      issuedAt: nowIso,
    });
  } else if (weather.current.temperature >= 38) {
    alerts.push({
      id: 'heat-advisory',
      level: 'Advisory',
      category: 'heatwave',
      title: `Elevated Heat Stress (${weather.current.temperature.toFixed(1)}°C)`,
      summary: `High afternoon evapotranspiration accelerating surface soil moisture loss.`,
      actions: [
        'Schedule field work before 10:30 AM and after 4:30 PM.',
        'Increase mulching around vegetable and horticulture beds.',
      ],
      region: weather.locationName,
      issuedAt: nowIso,
    });
  }

  // 5. North Karnataka Drought Check
  const severeDistricts = droughtDistricts.filter((d) => d.severity === 'Severe');
  const moderateDistricts = droughtDistricts.filter((d) => d.severity === 'Moderate');
  if (severeDistricts.length > 0) {
    alerts.push({
      id: 'nk-drought-warning',
      level: 'Warning',
      category: 'drought',
      title: `North Karnataka Severe Drought Alert (${severeDistricts.length} Districts)`,
      summary: `Critical root-zone moisture deficit in ${severeDistricts
        .map((d) => d.name)
        .join(', ')}.`,
      actions: [
        'Switch immediately to precision drip irrigation during dawn/dusk windows.',
        'Delay water-intensive sowing; prioritize drought-hardy millet or pulse varieties.',
        'Apply crop-residue mulching to reduce soil evaporation by up to 35%.',
      ],
      region: 'North Karnataka',
      issuedAt: nowIso,
    });
  } else if (moderateDistricts.length >= 2) {
    alerts.push({
      id: 'nk-drought-advisory',
      level: 'Advisory',
      category: 'drought',
      title: `North Karnataka Moisture Stress Advisory (${moderateDistricts.length} Districts)`,
      summary: `Below-normal 30-day rainfall and elevated ET0 observed in ${moderateDistricts
        .slice(0, 4)
        .map((d) => d.name)
        .join(', ')}.`,
      actions: [
        'Conserve farm-pond reserves and adopt alternate-furrow irrigation.',
        'Avoid mid-day sprinkler irrigation due to high wind/evaporation loss.',
      ],
      region: 'North Karnataka',
      issuedAt: nowIso,
    });
  }

  let overallLevel: ThreatLevel = 'Normal';
  for (const a of alerts) {
    if (LEVEL_RANK[a.level] > LEVEL_RANK[overallLevel]) {
      overallLevel = a.level;
    }
  }

  return {
    overallLevel,
    alerts,
    seismicEvents: seismicEvents.slice(0, 12),
    evaluatedAt: nowIso,
  };
}
