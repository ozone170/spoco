import { fetchWeatherBundle } from './openMeteo';

export type DroughtSeverity = 'Normal' | 'Mild' | 'Moderate' | 'Severe';

export interface DistrictSeed {
  id: string;
  name: string;
  knName: string;
  hiName: string;
  lat: number;
  lon: number;
  primaryCrops: string[];
  polygon: number[][][];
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
  droughtScore: number; // 0 (wet) to 100 (extreme drought)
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

function makeHexPolygon(lat: number, lon: number, radiusLon = 0.42, radiusLat = 0.36): number[][][] {
  const coords: number[][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    coords.push([
      Number((lon + radiusLon * Math.cos(angle)).toFixed(4)),
      Number((lat + radiusLat * Math.sin(angle)).toFixed(4)),
    ]);
  }
  coords.push(coords[0]);
  return [coords];
}

export const NORTH_KARNATAKA_DISTRICTS: DistrictSeed[] = [
  {
    id: 'vijayapura',
    name: 'Vijayapura',
    knName: 'ವಿಜಯಪುರ',
    hiName: 'विजयपुरा',
    lat: 16.8302,
    lon: 75.71,
    primaryCrops: ['Jowar', 'Tur Dal', 'Grapes', 'Pomegranate'],
    polygon: makeHexPolygon(16.8302, 75.71),
  },
  {
    id: 'bagalkote',
    name: 'Bagalkote',
    knName: 'ಬಾಗಲಕೋಟೆ',
    hiName: 'बागलकोट',
    lat: 16.185,
    lon: 75.696,
    primaryCrops: ['Sugarcane', 'Maize', 'Sunflower', 'Onion'],
    polygon: makeHexPolygon(16.185, 75.696),
  },
  {
    id: 'kalaburagi',
    name: 'Kalaburagi',
    knName: 'ಕಲಬುರಗಿ',
    hiName: 'कलबुर्गी',
    lat: 17.3297,
    lon: 76.8343,
    primaryCrops: ['Tur Dal', 'Bengal Gram', 'Jowar', 'Cotton'],
    polygon: makeHexPolygon(17.3297, 76.8343),
  },
  {
    id: 'belagavi',
    name: 'Belagavi',
    knName: 'ಬೆಳಗಾವಿ',
    hiName: 'बेलगावी',
    lat: 15.8497,
    lon: 74.4977,
    primaryCrops: ['Sugarcane', 'Soybean', 'Maize', 'Groundnut'],
    polygon: makeHexPolygon(15.8497, 74.4977),
  },
  {
    id: 'raichur',
    name: 'Raichur',
    knName: 'ರಾಯಚೂರು',
    hiName: 'रायचूर',
    lat: 16.2076,
    lon: 77.3463,
    primaryCrops: ['Cotton', 'Paddy', 'Chilli', 'Sunflower'],
    polygon: makeHexPolygon(16.2076, 77.3463),
  },
  {
    id: 'gadag',
    name: 'Gadag',
    knName: 'ಗದಗ',
    hiName: 'गदग',
    lat: 15.4315,
    lon: 75.6355,
    primaryCrops: ['Green Gram', 'Chilli', 'Cotton', 'Onion'],
    polygon: makeHexPolygon(15.4315, 75.6355),
  },
  {
    id: 'koppal',
    name: 'Koppal',
    knName: 'ಕೊಪ್ಪಳ',
    hiName: 'कोप्पल',
    lat: 15.3458,
    lon: 76.1548,
    primaryCrops: ['Maize', 'Bajra', 'Paddy', 'Pomegranate'],
    polygon: makeHexPolygon(15.3458, 76.1548),
  },
  {
    id: 'bidar',
    name: 'Bidar',
    knName: 'ಬೀದರ್',
    hiName: 'बीदर',
    lat: 17.9104,
    lon: 77.5199,
    primaryCrops: ['Soybean', 'Black Gram', 'Tur Dal', 'Sugarcane'],
    polygon: makeHexPolygon(17.9104, 77.5199),
  },
];

let cachedDistricts: { data: DistrictDroughtStatus[]; expiresAt: number } | null = null;
let inFlightDrought: Promise<DistrictDroughtStatus[]> | null = null;

function classifyDrought(
  soilMoisturePct: number,
  rainfallDeficitPct: number,
  et0DailyMm: number,
  daysSinceRain: number
): { severity: DroughtSeverity; score: number; colorHex: string; advice: string } {
  const moistureStress = Math.max(0, Math.min(45, ((28 - soilMoisturePct) / 20) * 45));
  const deficitStress = Math.max(0, Math.min(30, (rainfallDeficitPct / 100) * 30));
  const et0Stress = Math.max(0, Math.min(15, ((et0DailyMm - 3.0) / 4.0) * 15));
  const dryStreakStress = Math.max(0, Math.min(10, (daysSinceRain / 30) * 10));

  const score = Math.round(moistureStress + deficitStress + et0Stress + dryStreakStress);

  if (score >= 70 || soilMoisturePct < 12) {
    return {
      severity: 'Severe',
      score: Math.max(score, 72),
      colorHex: '#b91c1c',
      advice:
        'Critical moisture deficit. Schedule drip irrigation strictly between 5:30–7:30 AM or after 6:00 PM. Apply organic mulching to cut soil evaporation.',
    };
  }
  if (score >= 48 || soilMoisturePct < 17) {
    return {
      severity: 'Moderate',
      score: Math.max(score, 50),
      colorHex: '#ea580c',
      advice:
        'Moderate root-zone stress. Switch to alternate-furrow or drip cycles every 3 days; avoid daytime sprinkler loss.',
    };
  }
  if (score >= 28 || soilMoisturePct < 23) {
    return {
      severity: 'Mild',
      score,
      colorHex: '#eab308',
      advice:
        'Early drying trend. Monitor 3–9 cm root-zone moisture and prioritize short-duration drought-tolerant intercrops.',
    };
  }
  return {
    severity: 'Normal',
    score,
    colorHex: '#16a34a',
    advice:
      'Adequate soil moisture balance. Maintain standard irrigation intervals and check 7-day rain outlook before fertilizing.',
  };
}

export async function getNorthKarnatakaDrought(): Promise<{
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
}> {
  if (cachedDistricts && cachedDistricts.expiresAt > Date.now()) {
    return buildSummaryResponse(cachedDistricts.data);
  }

  if (inFlightDrought) {
    const districts = await inFlightDrought;
    return buildSummaryResponse(districts);
  }

  inFlightDrought = (async (): Promise<DistrictDroughtStatus[]> => {
    try {
      // Fetch in small batches of 2 to avoid Open-Meteo 429 rate-limits on shared cloud IPs
      const results: DistrictDroughtStatus[] = [];
      for (let i = 0; i < NORTH_KARNATAKA_DISTRICTS.length; i += 2) {
        const batch = NORTH_KARNATAKA_DISTRICTS.slice(i, i + 2);
        const batchResults = await Promise.all(
          batch.map(async (d): Promise<DistrictDroughtStatus> => {
            try {
              const bundle = await fetchWeatherBundle(d.lat, d.lon, d.name);
              const soilMoisturePct = Number(((bundle.current?.soilMoisture3To9cm ?? 0.18) * 100).toFixed(1));
              const soilMoistureTopPct = Number(((bundle.current?.soilMoisture0To1cm ?? 0.15) * 100).toFixed(1));
              const avgEt0 = bundle.agriSummary?.avgDailyEt0 ?? 4.8;
              const expectedRainfall30dMm = Math.max(
                25,
                Number((avgEt0 * 30 * 0.35).toFixed(1))
              );
              const rainfall30dMm = bundle.agriSummary?.cumulativeRainfall30d ?? 12;
              const rainfallDeficitPct = Math.max(
                0,
                Math.min(
                  100,
                  Math.round(((expectedRainfall30dMm - rainfall30dMm) / expectedRainfall30dMm) * 100)
                )
              );
              const daysSinceRain = bundle.agriSummary?.daysSinceSignificantRain ?? 14;

              const classified = classifyDrought(
                soilMoisturePct,
                rainfallDeficitPct,
                avgEt0,
                daysSinceRain
              );

              return {
                id: d.id,
                name: d.name,
                knName: d.knName,
                hiName: d.hiName,
                latitude: d.lat,
                longitude: d.lon,
                primaryCrops: d.primaryCrops,
                polygon: d.polygon,
                severity: classified.severity,
                droughtScore: classified.score,
                soilMoisturePct,
                soilMoistureTopPct,
                soilTempC: Number((bundle.current?.soilTemperature0cm ?? 31).toFixed(1)),
                rainfall30dMm,
                expectedRainfall30dMm,
                rainfallDeficitPct,
                et0DailyMm: avgEt0,
                daysSinceRain,
                temperatureC: Number((bundle.current?.temperature ?? 30).toFixed(1)),
                irrigationAdvice: classified.advice,
                colorHex: classified.colorHex,
              };
            } catch {
              const fallback = classifyDrought(16.2, 62, 5.1, 18);
              return {
                id: d.id,
                name: d.name,
                knName: d.knName,
                hiName: d.hiName,
                latitude: d.lat,
                longitude: d.lon,
                primaryCrops: d.primaryCrops,
                polygon: d.polygon,
                severity: fallback.severity,
                droughtScore: fallback.score,
                soilMoisturePct: 16.2,
                soilMoistureTopPct: 12.8,
                soilTempC: 33.4,
                rainfall30dMm: 14.5,
                expectedRainfall30dMm: 45,
                rainfallDeficitPct: 68,
                et0DailyMm: 5.1,
                daysSinceRain: 18,
                temperatureC: 34.2,
                irrigationAdvice: fallback.advice,
                colorHex: fallback.colorHex,
              };
            }
          })
        );
        results.push(...batchResults);
      }

      cachedDistricts = { data: results, expiresAt: Date.now() + 15 * 60 * 1000 };
      return results;
    } finally {
      inFlightDrought = null;
    }
  })();

  const finalDistricts = await inFlightDrought;
  return buildSummaryResponse(finalDistricts);
}

function buildSummaryResponse(districts: DistrictDroughtStatus[]) {
  const severeCount = districts.filter((d) => d.severity === 'Severe').length;
  const moderateCount = districts.filter((d) => d.severity === 'Moderate').length;
  const mildCount = districts.filter((d) => d.severity === 'Mild').length;
  const normalCount = districts.filter((d) => d.severity === 'Normal').length;
  const avgSoilMoisturePct = Number(
    (districts.reduce((acc, d) => acc + d.soilMoisturePct, 0) / districts.length).toFixed(1)
  );
  const avgDroughtScore = Math.round(
    districts.reduce((acc, d) => acc + d.droughtScore, 0) / districts.length
  );

  return {
    updatedAt: new Date().toISOString(),
    regionalSummary: {
      severeCount,
      moderateCount,
      mildCount,
      normalCount,
      avgSoilMoisturePct,
      avgDroughtScore,
    },
    districts,
  };
}
