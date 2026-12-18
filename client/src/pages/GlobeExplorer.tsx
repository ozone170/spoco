import React from 'react';
import { Globe, Activity } from 'lucide-react';
import { EarthGlobe3D } from '../components/globe/EarthGlobe3D';
import { useThreatTheme } from '../context/ThreatThemeContext';

export const GlobeExplorer: React.FC = () => {
  const { alertsData, drought } = useThreatTheme();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-sky-400" />
            <span>3D Earth Globe &amp; North Karnataka Drought Map</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Interactive MapLibre 3D Globe with ESRI Satellite, RainViewer Radar, USGS Seismic &amp; Drought layers
          </p>
        </div>
        {drought && (
          <div className="text-xs text-slate-300 bg-slate-900/70 border border-white/10 px-3 py-1.5 rounded-xl">
            Regional Drought Index: <strong className="text-amber-300">{drought.regionalSummary.avgDroughtScore}/100</strong>
          </div>
        )}
      </div>

      <EarthGlobe3D />

      {/* Recent Seismic Events Feed */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-rose-400" />
          <h3 className="font-bold text-white text-sm">Recent Global Seismic Events (USGS M5.0+)</h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(alertsData?.seismicEvents || []).slice(0, 6).map((ev) => (
            <div
              key={ev.id}
              className={`rounded-xl p-3 border text-xs ${
                ev.tsunamiWarning
                  ? 'bg-red-950/60 border-red-500/50 text-red-100'
                  : 'bg-black/25 border-white/10 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>M {ev.magnitude.toFixed(1)}</span>
                <span className="text-[10px] opacity-75">{ev.depthKm} km depth</span>
              </div>
              <div className="mt-1 truncate text-white">{ev.place}</div>
              <div className="text-[10px] opacity-75 mt-1">
                {new Date(ev.timeIso).toLocaleString()}
              </div>
            </div>
          ))}
          {(!alertsData?.seismicEvents || alertsData.seismicEvents.length === 0) && (
            <div className="text-xs text-slate-400">No recent M5.0+ earthquakes cached yet.</div>
          )}
        </div>
      </div>
    </div>
  );
};
