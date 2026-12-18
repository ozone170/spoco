import React from 'react';
import { Calendar, ArrowRight } from 'lucide-react';
import { ThreatBanner } from '../components/dashboard/ThreatBanner';
import { CurrentWeatherCard } from '../components/dashboard/CurrentWeatherCard';
import { TelemetryChart } from '../components/dashboard/TelemetryChart';
import { useThreatTheme } from '../context/ThreatThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { NavTab } from '../components/layout/DesktopSidebar';

interface DashboardProps {
  onNavigate: (tab: NavTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { weather, drought, effectiveThreatLevel } = useThreatTheme();
  const { t } = useLanguage();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  return (
    <div className="space-y-5">
      <ThreatBanner />

      <div className="grid lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-5">
          <CurrentWeatherCard />

          {/* 7-Day Forecast Strip */}
          {weather && (
            <div className={`rounded-2xl p-5 ${isEmergency ? 'emergency-glass' : 'glass-card'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-400" />
                  <h3 className="font-bold text-white text-sm">{t('weather.forecast7d')}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('farmer')}
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                >
                  <span>Farmer Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {weather.dailyForecast7d.map((d) => (
                  <div
                    key={d.date}
                    className="rounded-xl bg-black/25 border border-white/10 p-2.5 text-center"
                  >
                    <div className="text-[11px] text-slate-400 font-medium">
                      {new Date(d.date).toLocaleDateString([], { weekday: 'short', day: 'numeric' })}
                    </div>
                    <div className="text-sm font-bold text-white mt-1">
                      {Math.round(d.tempMax)}° / {Math.round(d.tempMin)}°
                    </div>
                    <div className="text-[11px] text-sky-300 mt-0.5">
                      {d.precipitationSum.toFixed(1)} mm
                    </div>
                    <div className="text-[10px] text-slate-400">
                      ET₀ {d.et0.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-5">
          {/* North Karnataka Drought Summary Widget */}
          {drought && (
            <div className={`rounded-2xl p-5 ${isEmergency ? 'emergency-glass' : 'glass-card'}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-white text-sm">North Karnataka Drought Watch</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('globe')}
                  className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
                >
                  <span>3D Globe</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mb-3">
                <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                  <div className="text-[11px] text-slate-400">Avg Soil Moisture</div>
                  <div className="text-xl font-bold text-amber-300">
                    {drought.regionalSummary.avgSoilMoisturePct}%
                  </div>
                </div>
                <div className="rounded-xl bg-black/25 p-3 border border-white/10">
                  <div className="text-[11px] text-slate-400">Severe / Moderate</div>
                  <div className="text-xl font-bold text-rose-400">
                    {drought.regionalSummary.severeCount} / {drought.regionalSummary.moderateCount}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {drought.districts.slice(0, 4).map((dist) => (
                  <div
                    key={dist.id}
                    className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/20 border border-white/5"
                  >
                    <span className="font-medium text-slate-200">{dist.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">{dist.soilMoisturePct}% moisture</span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: dist.colorHex }}
                      >
                        {dist.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <TelemetryChart />
        </div>
      </div>
    </div>
  );
};
