import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import webpush from 'web-push';
import dotenv from 'dotenv';

const SERVER_ROOT = path.resolve(__dirname, '../..');
const ENV_PATH = path.join(SERVER_ROOT, '.env');
const DB_PATH = path.join(SERVER_ROOT, 'weather.db');

dotenv.config({ path: ENV_PATH });

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export function ensureVapidKeys(): VapidConfig {
  let publicKey = process.env.VAPID_PUBLIC_KEY || '';
  let privateKey = process.env.VAPID_PRIVATE_KEY || '';
  const subject = process.env.VAPID_SUBJECT || 'mailto:alerts@bhumiguard.local';

  if (!publicKey || !privateKey) {
    const keys = webpush.generateVAPIDKeys();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
    process.env.VAPID_PUBLIC_KEY = publicKey;
    process.env.VAPID_PRIVATE_KEY = privateKey;
    process.env.VAPID_SUBJECT = subject;

    const existingEnv = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '';
    const filteredLines = existingEnv
      .split(/\r?\n/)
      .filter(
        (line) =>
          line.trim().length > 0 &&
          !line.startsWith('VAPID_PUBLIC_KEY=') &&
          !line.startsWith('VAPID_PRIVATE_KEY=') &&
          !line.startsWith('VAPID_SUBJECT=')
      );

    filteredLines.push(
      `VAPID_PUBLIC_KEY=${publicKey}`,
      `VAPID_PRIVATE_KEY=${privateKey}`,
      `VAPID_SUBJECT=${subject}`
    );

    fs.writeFileSync(ENV_PATH, filteredLines.join('\n') + '\n', 'utf8');
    console.log('[VAPID] Generated new VAPID keys and saved to server/.env');
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  return { publicKey, privateKey, subject };
}

export const db: Database.Database = new Database(DB_PATH);

export function initDatabase(): void {
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      region TEXT,
      country TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      is_default INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS weather_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      location_name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      temperature REAL,
      humidity REAL,
      wind_speed REAL,
      precipitation REAL,
      soil_moisture_0_1cm REAL,
      soil_moisture_3_9cm REAL,
      soil_temperature_0cm REAL,
      et0 REAL,
      pressure REAL,
      source_type TEXT NOT NULL CHECK(source_type IN ('api', 'simulated_sensor')),
      recorded_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS alert_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      metric TEXT NOT NULL,
      threshold REAL NOT NULL,
      severity TEXT NOT NULL,
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const locCount = db.prepare('SELECT COUNT(*) as count FROM saved_locations').get() as {
    count: number;
  };
  if (locCount.count === 0) {
    const insertLoc = db.prepare(
      'INSERT INTO saved_locations (name, region, country, latitude, longitude, is_default) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertLoc.run('Vijayapura', 'North Karnataka', 'India', 16.8302, 75.71, 1);
    insertLoc.run('Bagalkote', 'North Karnataka', 'India', 16.185, 75.696, 0);
    insertLoc.run('Kalaburagi', 'North Karnataka', 'India', 17.3297, 76.8343, 0);
    insertLoc.run('Karwar Coast', 'Coastal Karnataka', 'India', 14.8136, 74.1297, 0);
  }

  const ruleCount = db.prepare('SELECT COUNT(*) as count FROM alert_rules').get() as {
    count: number;
  };
  if (ruleCount.count === 0) {
    const insertRule = db.prepare(
      'INSERT INTO alert_rules (name, metric, threshold, severity, enabled) VALUES (?, ?, ?, ?, ?)'
    );
    insertRule.run('Extreme Heatwave', 'temperature_c', 41, 'Warning', 1);
    insertRule.run('Severe Soil Drought', 'soil_moisture_pct', 14, 'Warning', 1);
    insertRule.run('Cyclonic Wind Gust', 'wind_speed_kmh', 65, 'Emergency', 1);
    insertRule.run('Coastal Tsunami Quake', 'earthquake_magnitude', 6.5, 'Emergency', 1);
  }

  ensureVapidKeys();
  console.log(`[DB] Initialized SQLite database at ${DB_PATH}`);
}
