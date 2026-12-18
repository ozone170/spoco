import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import { HistoryComparisonPoint } from '../../services/api';

interface ForecastComparisonChartProps {
  data: HistoryComparisonPoint[];
}

export const ForecastComparisonChart: React.FC<ForecastComparisonChartProps> = ({ data }) => {
  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-5">
        <h3 className="font-bold text-white mb-1">Max Temperature: Forecast vs. Actual (°C)</h3>
        <p className="text-xs text-slate-400 mb-4">
          Compares historical Open-Meteo model forecasts against ERA5 recorded actuals.
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="°" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: 'rgba(148,163,184,0.25)',
                  borderRadius: '10px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="actualTempMax"
                name="Actual Max (°C)"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="forecastTempMax"
                name="Forecast Max (°C)"
                stroke="#f59e0b"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={{ r: 3 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5">
        <h3 className="font-bold text-white mb-1">Daily Rainfall: Forecast vs. Actual (mm)</h3>
        <p className="text-xs text-slate-400 mb-4">
          Helps farmers evaluate rainfall forecast reliability before sowing or spraying.
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="mm" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: 'rgba(148,163,184,0.25)',
                  borderRadius: '10px',
                }}
              />
              <Legend />
              <Bar dataKey="actualPrecip" name="Actual Rain (mm)" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="forecastPrecip" name="Forecast Rain (mm)" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
