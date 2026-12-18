import { Router } from 'express';
import { db } from '../db/database';

const router = Router();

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

const telemetryHistory: TelemetryReading[] = [];

let state = {
  pressure: 1011.4,
  waterLevel: 1.42,
  soilMoisture: 17.8,
  windGust: 16.4,
  tick: 0,
};

function generateNextReading(): TelemetryReading {
  state.tick += 1;
  // Gentle bounded random walk simulating real hardware ADC readings
  const jitter = (scale: number) => (Math.random() - 0.5) * scale;
  state.pressure = Number(Math.max(985, Math.min(1025, state.pressure + jitter(0.6))).toFixed(2));
  state.waterLevel = Number(Math.max(0.4, Math.min(4.8, state.waterLevel + jitter(0.08))).toFixed(2));
  state.soilMoisture = Number(Math.max(6, Math.min(45, state.soilMoisture + jitter(0.35))).toFixed(1));
  state.windGust = Number(Math.max(4, Math.min(85, state.windGust + jitter(2.4))).toFixed(1));

  const reading: TelemetryReading = {
    timestamp: new Date().toISOString(),
    nodeId: 'BG-IOT-NK01',
    location: 'Vijayapura Agri-Node + Karwar Buoy',
    barometricPressureHpa: state.pressure,
    coastalWaterLevelM: state.waterLevel,
    soilMoistureProbePct: state.soilMoisture,
    windGustKmh: state.windGust,
    batteryPct: 94,
    signalDbm: -71,
    sourceType: 'simulated_sensor',
  };

  telemetryHistory.push(reading);
  if (telemetryHistory.length > 30) {
    telemetryHistory.shift();
  }

  // Persist every 6th tick (~30s) to SQLite to keep DB lean
  if (state.tick % 6 === 1) {
    try {
      db.prepare(
        `INSERT INTO weather_logs (
          location_name, latitude, longitude, wind_speed, soil_moisture_0_1cm,
          pressure, source_type
        ) VALUES (?, ?, ?, ?, ?, ?, 'simulated_sensor')`
      ).run(
        reading.location,
        16.8302,
        75.71,
        reading.windGustKmh,
        Number((reading.soilMoistureProbePct / 100).toFixed(3)),
        reading.barometricPressureHpa
      );
    } catch {
      // Non-fatal
    }
  }

  return reading;
}

// Seed initial 8 points so chart renders immediately on first load
for (let i = 0; i < 8; i++) {
  const r = generateNextReading();
  r.timestamp = new Date(Date.now() - (8 - i) * 5000).toISOString();
}

router.get('/stream', (_req, res) => {
  const latest = generateNextReading();
  res.json({
    latest,
    history: telemetryHistory,
  });
});

export default router;
