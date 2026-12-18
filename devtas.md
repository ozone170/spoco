# DevTas: Smart Weather, North Karnataka Drought & Disaster Early Warning PWA

## Problem Statement
Communities and farmers face two opposite climate extremes that standard weather apps fail to address:
1. **Slow-Onset Crises (e.g., North Karnataka Drought):** Farmers in drought-prone districts (Vijayapura, Bagalkote, Kalaburagi, Belagavi, Raichur, Gadag, Koppal, Bidar) lack accessible, hyper-local tracking of soil moisture, rainfall deficits, and crop heat stress—leading to failed sowing and severe crop loss.
2. **Sudden-Onset Disasters:** Coastal and rural populations face sudden tsunamis, cyclones, flash floods, heatwaves, and unseasonal hailstorms, where official warnings are often delayed, English-only, or inaccessible when cellular networks fail.

## Solution Overview
A zero-cost, installable **Progressive Web App (PWA)** featuring:
- Interactive **3D Earth Globe** (MapLibre GL JS `projection: 'globe'`)
- **North Karnataka Drought & Farmer Advisory Engine**
- **Real-Time Disaster Early Warning System**
- **Offline Support & Emergency Survival Kit**
- **Multilingual Voice Alerts** (English, Kannada `kn`, Hindi `hi` via `window.speechSynthesis`)
- **Virtual IoT Sensor Feed** (simulated hardware readiness stream)
- **Live Exhibition Simulator** (hidden demo panel via 5x logo click or `Ctrl + Shift + D`)

## Zero-API-Key Architecture
- **Weather, Soil Moisture & Drought Data:** Open-Meteo API (live weather, 7-day forecast, historical archive, `soil_moisture_0_to_1cm`, `soil_moisture_3_to_9cm`, `soil_temperature_0cm`, `et0_fao_evapotranspiration`, 30-day cumulative rainfall, geocoding)
- **3D Earth Globe & Satellite Map:** MapLibre GL JS + ESRI World Imagery + OpenStreetMap label tiles
- **Earthquake / Tsunami Feed:** USGS Earthquake API (magnitude >= 5.0)
- **Live Rain Radar:** RainViewer API
- **Database:** Local SQLite (`better-sqlite3` -> `server/weather.db`) + Frontend `localStorage` / `IndexedDB`
- **Voice Alerts:** Browser Web Speech API (`window.speechSynthesis`)
- **Push Notifications:** `web-push` with auto-generated VAPID keys in `server/.env`

---

## Developer Task Checklist

### Phase 1: Repository Setup, File Structure & Local Database
- [x] Initialize git repository and configure remote `https://github.com/ozone170/weather.git`
- [x] Scaffold monorepo root `package.json` with `concurrently` dev script
- [x] Scaffold `client/` (React + Vite + TypeScript + Tailwind CSS + Recharts + MapLibre GL JS + `lucide-react` + `vite-plugin-pwa`)
- [x] Scaffold `server/` (Node.js + Express + TypeScript + `better-sqlite3` + `node-cron` + `web-push` + `cors` + `dotenv`)
- [x] Initialize SQLite (`server/src/db/database.ts`) with tables:
  - `saved_locations`
  - `weather_logs` (`source_type`: `'api' | 'simulated_sensor'`)
  - `alert_rules`
  - `push_subscriptions`
- [x] Auto-generate VAPID keys on first startup into `server/.env` and expose `GET /api/push/public-key` & `POST /api/push/subscribe`

### Phase 2: Weather, Drought & Seismic Data Engine
- [x] `server/src/services/openMeteo.ts`: Live weather, 7-day forecast, historical forecast/archive comparison, and agricultural soil/ET0 metrics
- [x] `server/src/services/droughtEngine.ts`: Monitoring points for Vijayapura, Bagalkote, Kalaburagi, Belagavi, Raichur, Gadag, Koppal, Bidar; Drought Severity Index (`Normal`, `Mild`, `Moderate`, `Severe`)
- [x] `server/src/services/usgsSeismic.ts`: Poll USGS Earthquake API for recent `M >= 5.0` coastal/oceanic quakes and tsunami risk evaluation
- [x] `server/src/services/threatEngine.ts`: Classify active conditions into `Normal` (Green), `Advisory` (Yellow), `Warning` (Orange), `Emergency` (Red) with clear survival actions
- [x] `server/src/jobs/alertCron.ts`: 15-minute background check cron job
- [x] REST routes:
  - `GET /api/weather/current`
  - `GET /api/weather/forecast`
  - `GET /api/weather/history`
  - `GET /api/drought/north-karnataka`
  - `GET /api/alerts/active`
  - `GET /api/telemetry/stream`
  - `GET /api/push/public-key`, `POST /api/push/subscribe`, `POST /api/push/test`

### Phase 3: 3D Earth Globe & Regional Risk Visualization
- [x] `client/src/components/globe/EarthGlobe3D.tsx`: MapLibre GL JS `projection: 'globe'` with ESRI World Imagery satellite tiles & OSM labels
- [x] Quick-fly button: `"Focus: North Karnataka Drought"` smoothly zooming into North Karnataka
- [x] Interactive GeoJSON polygons / markers for North Karnataka districts with color-coded Drought Severity (Yellow -> Orange -> Dark Red) and popup stats
- [x] Toggleable layers: Live Rain Radar (RainViewer), Drought & Soil Stress, Seismic/Tsunami Zones, Safe Shelters / Water Relief Points

### Phase 4: Farmer Hub, Voice Alerts & Virtual Hardware
- [x] Responsive layout: `MobileBottomNav.tsx` (`< md`) and `DesktopSidebar.tsx` (`>= md`), geolocation auto-detect + Open-Meteo city search
- [x] `FarmerHub.tsx`:
  - `DroughtMeter.tsx`: Soil moisture gauge, days since last significant rain, drip irrigation advice
  - `SoilMoistureCard.tsx`: Multi-depth soil moisture (`0-1cm`, `3-9cm`), soil temperature, $ET_0$
  - `SprayWindowCard.tsx`: Safe pesticide spraying hours (`wind < 15 km/h` & `rain prob < 20%`)
  - Heatwave & Unseasonal Rain Guard (11 AM–4 PM outdoor warning & hail/harvest alert)
- [x] Multilingual UI (`en.json`, `kn.json`, `hi.json`) + `LanguageContext.tsx`
- [x] `voiceAlert.ts`: `window.speechSynthesis` auto-readout for Red/Emergency alerts with replay & mute controls
- [x] `TelemetryChart.tsx`: Live-updating (every 5s) Virtual IoT Hardware Sensor stream (barometric pressure, coastal water level, soil moisture probe, wind gusts)
- [x] `HistoryTrends.tsx` + `ForecastComparisonChart.tsx`: Date-range picker + dual-line Recharts graph comparing past forecast vs. actual recorded weather

### Phase 5: Dynamic Theming & Exhibition Demo Mode
- [x] `ThreatThemeContext.tsx`: Dynamic themes:
  - Normal: Clean glassmorphism dashboard with weather-reactive gradients
  - Advisory/Warning: High-visibility amber/ochre alert banner
  - Emergency: High-contrast Dark Red Emergency Mode across the entire app
- [x] `ExhibitionDemoPanel.tsx`: Hidden panel toggled by 5x app logo clicks or `Ctrl + Shift + D`:
  - Simulate North Karnataka Severe Drought
  - Simulate Tsunami Warning (Red Alert UI, Web Audio siren + `siren.mp3` fallback, voice readout, Push Notification)
  - Simulate Unseasonal Hailstorm / Crop Alert
  - Reset to Live Data

### Phase 6: PWA, Offline Resilience & Verification
- [x] `vite.config.ts` with `vite-plugin-pwa`, `display: "standalone"`, maskable 192x192 & 512x512 icons in `client/public/icons/`, and Workbox runtime caching
- [x] `EmergencyKit.tsx`: Offline disaster checklists, Karnataka drought & disaster helplines, first-aid steps, emergency contacts
- [x] Custom "Install App" button (`beforeinstallprompt`) + `"Offline Mode — Last updated X mins ago"` indicator
- [x] Production builds (`npm --prefix server run build` & `npm --prefix client run build`) and live REST API route verification
- [ ] Interactive Chrome DevTools UI verification (requires enabling Chrome remote debugging on `chrome://inspect/#remote-debugging`)
