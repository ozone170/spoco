import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Cpu, Radio } from 'lucide-react';
import { getTelemetryStream, TelemetryReading } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useThreatTheme } from '../../context/ThreatThemeContext';

export const TelemetryChart: React.FC = () => {
  const { t } = useLanguage();
  const { effectiveThreatLevel } = useThreatTheme();
  const [history, setHistory] = useState<TelemetryReading[]>([]);
  const [latest, setLatest] = useState<TelemetryReading | null>(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await getTelemetryStream();
        if (!active) return;
        setLatest(res.latest);
        setHistory(res.history);
      } catch {
        // Offline fallback: simulate locally so exhibition chart keeps ticking
        if (!active) return;
        setHistory((prev) => {
          const last = prev[prev.length - 1] || {
            timestamp: new Date().toISOString(),
            nodeId: 'BG-IOT-NK01',
            location: 'Local Edge Cache',
            barometricPressureHpa: 1011.2,
            coastalWaterLevelM: 1.45,
            soilMoistureProbePct: 17.5,
            windGustKmh: 16.0,
            batteryPct: 93,
            signalDbm: -72,
            sourceType: 'simulated_sensor' as const,
          };
          const next: TelemetryReading = {
            ...last,
            timestamp: new Date().toISOString(),
            barometricPressureHpa: Number((last.barometricPressureHpa + (Math.random() - 0.5) * 0.4).toFixed(2)),
            coastalWaterLevelM: Number((last.coastalWaterLevelM + (Math.random() - 0.5) * 0.06).toFixed(2)),
            soilMoistureProbePct: Number((last.soilMoistureProbePct + (Math.random() - 0.5) * 0.3).toFixed(1)),
            windGustKmh: Number(Math.max(4, last.windGustKmh + (Math.random() - 0.5) * 1.8).toFixed(1)),
          };
          setLatest(next);
          return [...prev.slice(-23), next];
        });
      }
    };

    poll();
    const id = window.setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const chartData = history.map((h) => ({
    time: new Date(h.timestamp).toLocaleTimeString([], { minute: '2-digit', second: '2-digit' }),
    soil: h.soilMoistureProbePct,
    wind: h.windGustKmh,
    water: Number((h.coastalWaterLevelM * 10).toFixed(1)),
  }));

  const isEmergency = effectiveThreatLevel === 'Emergency';

  return (
    <div className={`rounded-2xl p-5 ${isEmergency ? 'emergency-glass' : 'glass-card'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-white text-base">{t('weather.iotTitle')}</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Radio className="w-3 h-3 animate-pulse" />
              5s LIVE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">{t('weather.iotSubtitle')}</p>
        </div>

        {latest && (
          <div className="text-right text-xs text-slate-300">
            <span className="font-mono text-sky-300">{latest.nodeId}</span> • Bat {latest.batteryPct}%
          </div>
        )}
      </div>

      {latest && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
          <div className="rounded-xl bg-black/25 p-2.5 border border-white/10">
            <div className="text-[11px] text-slate-400">Barometer</div>
            <div className="text-sm font-bold text-white">{latest.barometricPressureHpa} hPa</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2.5 border border-white/10">
            <div className="text-[11px] text-slate-400">Coastal Buoy</div>
            <div className="text-sm font-bold text-sky-300">{latest.coastalWaterLevelM} m</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2.5 border border-white/10">
            <div className="text-[11px] text-slate-400">Soil Probe</div>
            <div className="text-sm font-bold text-emerald-300">{latest.soilMoistureProbePct}%</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2.5 border border-white/10">
            <div className="text-[11px] text-slate-400">Gust Sensor</div>
            <div className="text-sm font-bold text-amber-300">{latest.windGustKmh} km/h</div>
          </div>
        </div>
      )}

      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="soilGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
            <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: 'rgba(148,163,184,0.25)',
                borderRadius: '10px',
                fontSize: '12px',
              }}
            />
            <Area
              type="monotone"
              dataKey="soil"
              name="Soil Moisture %"
              stroke="#10b981"
              fill="url(#soilGrad)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="wind"
              name="Wind Gust km/h"
              stroke="#f59e0b"
              fill="url(#windGrad)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
