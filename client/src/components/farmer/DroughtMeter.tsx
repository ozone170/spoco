import React from 'react';
import { Droplet, CloudOff, Flame } from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DroughtMeter: React.FC = () => {
  const { weather, drought, effectiveThreatLevel } = useThreatTheme();
  const { t } = useLanguage();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  const soilPct = weather ? Number((weather.current.soilMoisture3To9cm * 100).toFixed(1)) : 18;
  const daysDry = weather?.agriSummary.daysSinceSignificantRain ?? 14;
  const rain30d = weather?.agriSummary.cumulativeRainfall30d ?? 12;
  const et0 = weather?.agriSummary.avgDailyEt0 ?? 4.8;

  const avgDistrictScore = drought?.regionalSummary.avgDroughtScore ?? 45;
  const statusLabel =
    soilPct < 12 ? 'Severe Deficit' : soilPct < 18 ? 'Moderate Stress' : soilPct < 24 ? 'Mild Drying' : 'Optimal';

  const gaugeColor =
    soilPct < 12 ? 'bg-red-500' : soilPct < 18 ? 'bg-orange-500' : soilPct < 24 ? 'bg-amber-400' : 'bg-emerald-500';

  const irrigationRecommendation =
    soilPct < 12
      ? 'Urgent Drip Irrigation: Run drip emitters 5:30–7:30 AM & 6:00–7:30 PM. Apply 5cm crop-residue mulch.'
      : soilPct < 18
      ? 'Controlled Irrigation: Use alternate-furrow or drip cycle every 3 days before 8:00 AM to cut ET₀ loss.'
      : 'Standard Maintenance: Soil root-zone moisture is stable. Monitor next 7-day forecast before irrigating.';

  return (
    <div className={`rounded-2xl p-5 ${isEmergency ? 'emergency-glass' : 'glass-card'}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Droplet className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-white">{t('farmer.droughtMeter')}</h3>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/10 text-amber-200">
          {statusLabel}
        </span>
      </div>

      {/* Visual Moisture Gauge */}
      <div className="mt-2">
        <div className="flex justify-between text-xs text-slate-300 mb-1.5">
          <span>Root-Zone Moisture: <strong>{soilPct}%</strong></span>
          <span>Regional Drought Index: <strong>{avgDistrictScore}/100</strong></span>
        </div>
        <div className="h-3.5 w-full rounded-full bg-slate-800 overflow-hidden border border-white/10">
          <div
            className={`h-full transition-all duration-500 ${gaugeColor}`}
            style={{ width: `${Math.min(100, Math.max(6, (soilPct / 40) * 100))}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
          <span>0% Critical</span>
          <span>15% Stress</span>
          <span>25%+ Healthy</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mt-4">
        <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <CloudOff className="w-3.5 h-3.5 text-orange-400" />
            <span>Dry Streak</span>
          </div>
          <div className="text-base font-bold text-white mt-0.5">{daysDry} days</div>
        </div>

        <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
          <div className="text-[11px] text-slate-400">{t('farmer.rain30d')}</div>
          <div className="text-base font-bold text-sky-300 mt-0.5">{rain30d} mm</div>
        </div>

        <div className="rounded-xl bg-black/25 border border-white/10 p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>ET₀ Loss</span>
          </div>
          <div className="text-base font-bold text-amber-300 mt-0.5">{et0} mm/d</div>
        </div>
      </div>

      <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-100 leading-relaxed">
        <strong>Irrigation Plan:</strong> {irrigationRecommendation}
      </div>
    </div>
  );
};
