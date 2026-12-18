import React from 'react';
import { Sprout, MapPin } from 'lucide-react';
import { DroughtMeter } from '../components/farmer/DroughtMeter';
import { SoilMoistureCard } from '../components/farmer/SoilMoistureCard';
import { SprayWindowCard } from '../components/farmer/SprayWindowCard';
import { useThreatTheme } from '../context/ThreatThemeContext';
import { useLanguage } from '../context/LanguageContext';

export const FarmerHub: React.FC = () => {
  const { drought, setLocation, location } = useThreatTheme();
  const { t, lang } = useLanguage();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Sprout className="w-5 h-5 text-emerald-400" />
          <span>{t('farmer.title')}</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Monitoring {location.name} • Hyper-local soil moisture, ET₀ water balance, and spray timing
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <DroughtMeter />
        <SoilMoistureCard />
      </div>

      <SprayWindowCard />

      {/* District-by-District North Karnataka Table */}
      {drought && (
        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <h3 className="font-bold text-white mb-3">{t('farmer.districtTable')}</h3>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 pr-3">District</th>
                <th className="py-2 pr-3">Severity</th>
                <th className="py-2 pr-3">Soil Moisture</th>
                <th className="py-2 pr-3">30d Rain</th>
                <th className="py-2 pr-3">Dry Streak</th>
                <th className="py-2 pr-3">Crops</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {drought.districts.map((d) => {
                const displayName =
                  lang === 'kn' ? d.knName : lang === 'hi' ? d.hiName : d.name;
                return (
                  <tr key={d.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-2.5 pr-3 font-semibold text-white">
                      {displayName}
                      <div className="text-[10px] text-slate-400 font-normal">{d.name}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: d.colorHex }}
                      >
                        {d.severity} ({d.droughtScore})
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-emerald-300 font-semibold">
                      {d.soilMoisturePct}%
                    </td>
                    <td className="py-2.5 pr-3 text-sky-300">
                      {d.rainfall30dMm} mm ({d.rainfallDeficitPct}% deficit)
                    </td>
                    <td className="py-2.5 pr-3 text-amber-200">{d.daysSinceRain} days</td>
                    <td className="py-2.5 pr-3 text-slate-300">{d.primaryCrops.slice(0, 2).join(', ')}</td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setLocation({
                            name: d.name,
                            latitude: d.latitude,
                            longitude: d.longitude,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 font-semibold cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Focus</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
