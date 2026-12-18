# BhumiGuard — Smart Weather, North Karnataka Drought & Disaster Early Warning PWA

An installable, offline-capable **Progressive Web App (PWA)** built for hyper-local drought monitoring in North Karnataka, precision farmer advisories, and real-time multi-hazard disaster early warnings with multilingual voice alerts.

---

## The Problem
1. **Slow-Onset Climate Crises (North Karnataka Drought):** Farmers across drought-prone districts (Vijayapura, Bagalkote, Kalaburagi, Belagavi, Raichur, Gadag, Koppal, and Bidar) lack accessible, hyper-local tracking of root-zone soil moisture, 30-day rainfall deficits, and evapotranspiration ($ET_0$)—leading to failed sowing and severe crop loss.
2. **Sudden-Onset Disasters:** Coastal and rural communities face cyclones, tsunamis, flash floods, heatwaves, and unseasonal hailstorms where official warnings may arrive late, in English only, or fail during cellular blackouts.

## The Solution
**BhumiGuard** combines open meteorological/seismic data feeds with an offline-first PWA, a 3D interactive Earth globe, Kannada/Hindi/English voice alerts, and virtual IoT hardware readiness.

---

## Key Features

### 1. Interactive 3D Earth Globe & Regional Risk Map
- Powered by **MapLibre GL JS** (`projection: 'globe'`) with switchable basemaps:
  - **Carto Voyager 3D Vector Style** & **Carto Voyager Raster Tiles**
  - **ESRI World Imagery Satellite** with Carto labels
- **"Focus: North Karnataka Drought"** one-click camera fly-to button.
- Color-coded interactive GeoJSON district polygons (**Normal**, **Mild**, **Moderate**, **Severe**) with click popups displaying soil moisture, 30-day rain deficit, $ET_0$, dry streak, and irrigation advice.
- Toggleable map overlays:
  - **Drought & Soil Stress**
  - **Live Rain Radar** (RainViewer API)
  - **Seismic / Tsunami Zones** (USGS Earthquake API, `M >= 5.0`)
  - **Safe Shelters & Water Relief Points**

### 2. North Karnataka Farmer & Drought Advisory Hub
- **Drought & Irrigation Meter:** Root-zone moisture gauge, days since significant rain, 30-day cumulative rainfall, $ET_0$ loss, and dawn/dusk drip irrigation plans.
- **Multi-Depth Soil Metrics:** `0–1 cm` surface moisture, `3–9 cm` root-zone moisture, and `0 cm` soil temperature.
- **Pesticide Spraying Window:** Calculates safe hourly windows (`wind < 15 km/h` and `rain probability < 20%`).
- **Heatwave & Unseasonal Rain Guard:** Midday `11 AM–4 PM` heat stress alerts and hail/harvest protection warnings.
- **District Monitoring Table:** Quick-focus monitoring across all 8 North Karnataka districts.

### 3. Real-Time Disaster Early Warning & Dynamic Threat UI
- **Threat Engine:** Evaluates active conditions into `Normal`, `Advisory`, `Warning`, and `Emergency`.
- **Dynamic Theme Switching:** Clean glassmorphism in Normal mode, amber/ochre alert banners for Advisory/Warning, and high-contrast Dark Red Emergency Mode during critical threats.
- **Multilingual Voice Alerts (`en`, `kn`, `hi`):** Uses browser `window.speechSynthesis` to read alerts aloud in **English**, **Kannada (ಕನ್ನಡ)**, and **Hindi (हिन्दी)** with replay and mute controls.
- **Web Push Notifications:** Local VAPID keys auto-generated via `web-push` on first server startup (`server/.env`) plus 15-minute background `node-cron` monitoring.

### 4. Virtual IoT Hardware Telemetry & Forecast History
- **5-Second Live Telemetry Stream:** Simulates barometric pressure (hPa), coastal water level buoy (m), soil moisture probe (%), and wind gusts (km/h), logged periodically to local SQLite (`source_type = 'simulated_sensor'`).
- **Forecast Accuracy & History Trends:** Date-range picker with dual-line Recharts visualizations comparing Open-Meteo historical model forecasts against ERA5 recorded actuals.

### 5. Offline Resilience & Emergency Survival Kit
- Configured with `vite-plugin-pwa` (`display: "standalone"`, Workbox runtime caching, maskable icons, custom `Install App` button, and `"Offline Mode — Last updated X mins ago"` banner).
- **100% Offline Emergency Kit:** Interactive 72-hour family survival checklist, hazard & first-aid protocols, and clickable Karnataka/National emergency helplines (`112`, `1070`, `1077`, `1800-425-3553`, `108`).

### 6. Hidden Exhibition Live Simulator
- Open by **clicking the app logo 5 times** or pressing **`Ctrl + Shift + D`**.
- One-click exhibition triggers:
  - **Simulate North Karnataka Severe Drought**
  - **Simulate Tsunami Warning** (Dark Red Emergency Mode + Siren + Voice Readout + Web Push)
  - **Simulate Unseasonal Hailstorm / Crop Alert**
  - **Reset to Live Data**

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, MapLibre GL JS, Recharts, Lucide Icons, `vite-plugin-pwa` |
| **Backend** | Node.js, Express, TypeScript (`tsx` / `tsc`), `better-sqlite3`, `node-cron`, `web-push` |
| **Open Data APIs** | Open-Meteo (Weather, Soil Moisture, $ET_0$, Archive, Geocoding), USGS Earthquake API, RainViewer API, Carto Voyager & ESRI World Imagery |
| **Storage & Alerts** | Local SQLite (`server/weather.db`), Browser `localStorage`, Web Speech API, Web Audio API |

---

## Project Structure

```text
weather/
├── client/
│   ├── public/
│   │   └── icons/                  # 192x192, 512x512 PWA icons & school logo
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/             # DesktopSidebar.tsx, MobileBottomNav.tsx
│   │   │   ├── dashboard/          # CurrentWeatherCard.tsx, ThreatBanner.tsx, TelemetryChart.tsx
│   │   │   ├── farmer/             # DroughtMeter.tsx, SoilMoistureCard.tsx, SprayWindowCard.tsx
│   │   │   ├── globe/              # EarthGlobe3D.tsx
│   │   │   ├── history/            # ForecastComparisonChart.tsx
│   │   │   └── demo/               # ExhibitionDemoPanel.tsx
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── GlobeExplorer.tsx
│   │   │   ├── FarmerHub.tsx
│   │   │   ├── HistoryTrends.tsx
│   │   │   ├── EmergencyKit.tsx
│   │   │   ├── AboutUs.tsx
│   │   │   └── Settings.tsx
│   │   ├── context/                # ThreatThemeContext.tsx, LanguageContext.tsx
│   │   ├── locales/                # en.json, kn.json, hi.json
│   │   ├── services/               # api.ts, pushNotifications.ts, voiceAlert.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── vite.config.ts
│   └── package.json
├── server/
│   ├── src/
│   │   ├── routes/                 # weather.ts, drought.ts, alerts.ts, telemetry.ts, push.ts
│   │   ├── services/               # openMeteo.ts, droughtEngine.ts, usgsSeismic.ts, threatEngine.ts
│   │   ├── jobs/                   # alertCron.ts
│   │   ├── db/                     # database.ts (SQLite + auto VAPID setup)
│   │   └── index.ts
│   └── package.json
├── devtas.md                       # Complete developer task checklist
└── package.json                    # Monorepo scripts (concurrently)
```

---

## Getting Started

### Prerequisites
- **Node.js** `v18+` (tested on `v22.14.0`) and **npm**

### Installation
```bash
git clone https://github.com/ozone170/weather.git
cd weather
npm install
npm --prefix server install
npm --prefix client install
```

### Run Development Servers
```bash
npm run dev
```
- **Frontend PWA:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (auto-creates `server/weather.db` and `server/.env` VAPID keys on first boot)

### Production Build
```bash
npm run build
npm start
```

---

## Backend REST API Reference

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/health` | `GET` | Service health check |
| `/api/weather/current` | `GET` | Live weather, 7-day forecast, 30-day rainfall, soil moisture, and $ET_0$ |
| `/api/weather/forecast` | `GET` | 48-hour hourly & 7-day daily forecast |
| `/api/weather/history` | `GET` | Historical forecast vs. ERA5 actual comparison |
| `/api/weather/geocode` | `GET` | Open-Meteo city/village search (`?q=...`) |
| `/api/weather/locations` | `GET` / `POST` | Read or save monitored locations in SQLite |
| `/api/drought/north-karnataka` | `GET` | District drought severity index & MapLibre GeoJSON |
| `/api/alerts/active` | `GET` | Active weather, drought & seismic/tsunami threat evaluation |
| `/api/alerts/rules` | `GET` | Configured alert rules from SQLite |
| `/api/telemetry/stream` | `GET` | Virtual IoT sensor telemetry feed (`simulated_sensor`) |
| `/api/push/public-key` | `GET` | Public VAPID key for Web Push subscription |
| `/api/push/subscribe` | `POST` | Register browser push subscription |
| `/api/push/test` | `POST` | Broadcast a test/simulated emergency push notification |

---

## Built By & Credits

- **Built By:**
  - **Krishnaraj Rotti**
  - **Shrinivas Reddy**
  - **Sangamesh Akki**
  - *Students of S M Kaluti Composite Sports School, Chandargi*
- **Guided By:** **Aditya Sindhe**
- **Contact:** **8660223245**
