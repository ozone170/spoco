import React from 'react';
import { SprayCan, CheckCircle, XCircle, SunDim, CloudHail } from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const SprayWindowCard: React.FC = () => {
  const { weather, effectiveThreatLevel } = useThreatTheme();
  const { t } = useLanguage();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  const next12 = (weather?.hourlyNext48h || []).slice(0, 12);
  const safeHours = next12.filter(
    (h) => h.windSpeed < 15 && h.precipitationProbability < 20
  );

  const nowSafe =
    weather !== null &&
    weather.current.windSpeed < 15 &&
    (next12[0]?.precipitationProbability ?? 0) < 20;

  const heatRisk = (weather?.current.temperature ?? 30) >= 38;
  const hailOrRainRisk =
    (weather?.current.weatherCode ?? 0) >= 95 ||
    next12.some((h) => h.precipitationProbability >= 60 || h.precipitation >= 5);

  return (
    <div className={`rounded-2xl p-5 ${isEmergency ? 'emergency-glass' : 'glass-card'}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <SprayCan className="w-5 h-5 text-sky-400" />
          <h3 className="font-bold text-white">{t('farmer.sprayWindow')}</h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
            nowSafe
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
          }`}
        >
          {nowSafe ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
          {nowSafe ? t('farmer.safeSpray') : t('farmer.avoidSpray')}
        </span>
      </div>

      <p className="text-xs text-slate-400 mb-3">
        Rule: Wind speed &lt; 15 km/h and rain probability &lt; 20% to avoid chemical drift or wash-off.
      </p>

      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mb-4">
        {next12.slice(0, 6).map((h) => {
          const ok = h.windSpeed < 15 && h.precipitationProbability < 20;
          const label = new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          return (
            <div
              key={h.time}
              className={`rounded-xl p-2 text-center border text-xs ${
                ok
                  ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-950/40 border-rose-500/30 text-rose-200'
              }`}
            >
              <div className="font-semibold">{label}</div>
              <div className="text-[10px] opacity-80 mt-0.5">{Math.round(h.windSpeed)} km/h</div>
              <div className="text-[10px] opacity-80">{h.precipitationProbability}% rain</div>
            </div>
          );
        })}
      </div>

      <div className="text-xs text-slate-300 mb-4">
        {safeHours.length > 0
          ? `Best upcoming window: ${new Date(safeHours[0].time).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })} (${safeHours.length} safe hours in next 12h)`
          : 'No safe spraying window in the next 12 hours due to high winds or rain probability.'}
      </div>

      {/* Heatwave & Unseasonal Rain Guard */}
      <div className="border-t border-white/10 pt-3 space-y-2">
        <div className="text-xs font-bold text-slate-200">{t('farmer.heatHailGuard')}</div>
        <div className="grid sm:grid-cols-2 gap-2">
          <div
            className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
              heatRisk
                ? 'bg-orange-950/50 border-orange-500/40 text-orange-100'
                : 'bg-black/20 border-white/10 text-slate-300'
            }`}
          >
            <SunDim className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <strong>11 AM–4 PM Heat Guard:</strong>{' '}
              {heatRisk
                ? 'Dangerous heat index! Avoid outdoor fieldwork and keep livestock shaded.'
                : 'Moderate daytime heat; stay hydrated during midday field operations.'}
            </div>
          </div>

          <div
            className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
              hailOrRainRisk
                ? 'bg-rose-950/50 border-rose-500/40 text-rose-100'
                : 'bg-black/20 border-white/10 text-slate-300'
            }`}
          >
            <CloudHail className="w-4 h-4 shrink-0 text-sky-400 mt-0.5" />
            <div>
              <strong>Harvest &amp; Hail Guard:</strong>{' '}
              {hailOrRainRisk
                ? 'Unseasonal storm/hail risk! Cover harvested crops immediately with tarpaulins.'
                : 'Low convective hail risk over the next 12 hours.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
