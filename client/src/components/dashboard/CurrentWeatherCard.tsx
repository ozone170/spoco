import React from 'react';
import {
  CloudRain,
  Droplets,
  Gauge,
  Sun,
  Thermometer,
  Wind,
  CloudLightning,
  Cloud,
} from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';

function describeWmoCode(code: number): { label: string; icon: React.ReactNode } {
  if (code >= 95) {
    return { label: 'Thunderstorm / Hail Risk', icon: <CloudLightning className="w-10 h-10 text-amber-300" /> };
  }
  if (code >= 61 && code <= 82) {
    return { label: 'Rain / Showers', icon: <CloudRain className="w-10 h-10 text-sky-400" /> };
  }
  if (code >= 1 && code <= 48) {
    return { label: 'Partly Cloudy / Haze', icon: <Cloud className="w-10 h-10 text-slate-300" /> };
  }
  return { label: 'Clear Sky', icon: <Sun className="w-10 h-10 text-amber-400" /> };
}

export const CurrentWeatherCard: React.FC = () => {
  const { weather, effectiveThreatLevel, loading } = useThreatTheme();
  const { t } = useLanguage();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  if (loading && !weather) {
    return (
      <div className="glass-card rounded-2xl p-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-700/60 rounded mb-4" />
        <div className="h-20 w-full bg-slate-800/60 rounded" />
      </div>
    );
  }

  if (!weather) return null;

  const wmo = describeWmoCode(weather.current.weatherCode);

  return (
    <div
      className={`rounded-2xl p-5 md:p-6 transition-all ${
        isEmergency
          ? 'emergency-glass'
          : 'glass-card bg-gradient-to-br from-slate-900/90 via-slate-900/75 to-sky-950/50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-sky-300 font-semibold">
            {weather.locationName} ({weather.latitude.toFixed(2)}°, {weather.longitude.toFixed(2)}°)
          </div>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="text-5xl md:text-6xl font-extrabold tracking-tight text-white">
              {Math.round(weather.current.temperature)}°C
            </span>
            <span className="text-sm text-slate-300">{wmo.label}</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {t('weather.feelsLike')}: {weather.current.apparentTemperature.toFixed(1)}°C
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">{wmo.icon}</div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
        <div className="rounded-xl bg-black/25 border border-white/10 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('weather.humidity')}</span>
          </div>
          <div className="text-lg font-bold text-white mt-1">{weather.current.humidity}%</div>
        </div>

        <div className="rounded-xl bg-black/25 border border-white/10 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Wind className="w-3.5 h-3.5 text-teal-400" />
            <span>{t('weather.wind')}</span>
          </div>
          <div className="text-lg font-bold text-white mt-1">
            {Math.round(weather.current.windSpeed)} <span className="text-xs font-normal text-slate-400">km/h</span>
          </div>
          <div className="text-[11px] text-slate-400">Gusts {Math.round(weather.current.windGusts)} km/h</div>
        </div>

        <div className="rounded-xl bg-black/25 border border-white/10 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Gauge className="w-3.5 h-3.5 text-violet-400" />
            <span>{t('weather.pressure')}</span>
          </div>
          <div className="text-lg font-bold text-white mt-1">
            {Math.round(weather.current.pressure)} <span className="text-xs font-normal text-slate-400">hPa</span>
          </div>
        </div>

        <div className="rounded-xl bg-black/25 border border-white/10 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Thermometer className="w-3.5 h-3.5 text-amber-400" />
            <span>Soil (3–9 cm)</span>
          </div>
          <div className="text-lg font-bold text-white mt-1">
            {(weather.current.soilMoisture3To9cm * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400">Temp {weather.current.soilTemperature0cm.toFixed(1)}°C</div>
        </div>
      </div>
    </div>
  );
};
