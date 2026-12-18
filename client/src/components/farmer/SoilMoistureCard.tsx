import React from 'react';
import { Layers, ThermometerSun } from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const SoilMoistureCard: React.FC = () => {
  const { weather, effectiveThreatLevel } = useThreatTheme();
  const { t } = useLanguage();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  const topLayer = weather ? Number((weather.current.soilMoisture0To1cm * 100).toFixed(1)) : 14.2;
  const rootLayer = weather ? Number((weather.current.soilMoisture3To9cm * 100).toFixed(1)) : 17.8;
  const soilTemp = weather ? Number(weather.current.soilTemperature0cm.toFixed(1)) : 31.5;

  return (
    <div className={`rounded-2xl p-5 ${isEmergency ? 'emergency-glass' : 'glass-card'}`}>
      <div className="flex items-center gap-2 mb-4">
        <Layers className="w-5 h-5 text-emerald-400" />
        <h3 className="font-bold text-white">{t('farmer.soilMoisture')}</h3>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-xs text-slate-300 mb-1">
            <span>Surface Soil (0–1 cm)</span>
            <span className="font-bold text-sky-300">{topLayer}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 rounded-full transition-all"
              style={{ width: `${Math.min(100, (topLayer / 45) * 100)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-300 mb-1">
            <span>Root Zone (3–9 cm)</span>
            <span className="font-bold text-emerald-300">{rootLayer}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-400 rounded-full transition-all"
              style={{ width: `${Math.min(100, (rootLayer / 45) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-black/25 border border-white/10">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ThermometerSun className="w-4 h-4 text-orange-400" />
            <span>Soil Surface Temperature (0 cm)</span>
          </div>
          <span className="text-base font-bold text-white">{soilTemp}°C</span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {soilTemp >= 38
            ? 'High soil surface heat can scorch young seedlings. Delay dryland sowing until root-zone moisture exceeds 18%.'
            : 'Soil thermal range is favorable for germination and microbial nutrient uptake.'}
        </p>
      </div>
    </div>
  );
};
