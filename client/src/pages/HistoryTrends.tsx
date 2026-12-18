import React, { useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { useThreatTheme } from '../context/ThreatThemeContext';
import { getHistoryComparison, HistoryComparisonPoint } from '../services/api';
import { ForecastComparisonChart } from '../components/history/ForecastComparisonChart';

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const HistoryTrends: React.FC = () => {
  const { location } = useThreatTheme();
  const [startDate, setStartDate] = useState(daysAgoIso(18));
  const [endDate, setEndDate] = useState(daysAgoIso(3));
  const [points, setPoints] = useState<HistoryComparisonPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getHistoryComparison(
        location.latitude,
        location.longitude,
        startDate,
        endDate
      );
      setPoints(res.points);
    } catch (err: any) {
      setError(err?.message || 'Unable to load historical weather comparison');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [location.latitude, location.longitude]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-sky-400" />
            <span>Forecast Accuracy &amp; Weather History ({location.name})</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare historical model forecasts against recorded ERA5 actual weather
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
          />
          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Compare</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {points.length > 0 ? (
        <ForecastComparisonChart data={points} />
      ) : (
        !loading && (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
            Select a historical date range and click Compare to view forecast vs. actual curves.
          </div>
        )
      )}
    </div>
  );
};
