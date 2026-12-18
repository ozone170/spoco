import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Siren,
  Volume2,
  VolumeX,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const ThreatBanner: React.FC = () => {
  const {
    effectiveThreatLevel,
    effectiveAlerts,
    voiceMuted,
    toggleVoiceMute,
    replayVoiceAlert,
    demoScenario,
    resetToLive,
  } = useThreatTheme();
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  const topAlert = effectiveAlerts[0];

  const styleMap = {
    Normal: 'bg-emerald-950/50 border-emerald-500/30 text-emerald-100',
    Advisory: 'bg-amber-950/70 border-amber-400/50 text-amber-100',
    Warning: 'bg-orange-950/80 border-orange-500/60 text-orange-100',
    Emergency: 'bg-red-800/95 border-red-400 text-white animate-emergency-pulse',
  };

  return (
    <div
      className={`w-full rounded-2xl border p-3.5 sm:p-4 transition-all duration-300 ${styleMap[effectiveThreatLevel]}`}
    >
      {/* Top row: status badge + audio controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="shrink-0">
            {effectiveThreatLevel === 'Emergency' ? (
              <Siren className="w-5 h-5 text-white animate-pulse" />
            ) : effectiveThreatLevel === 'Normal' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            )}
          </div>
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-black/35 truncate max-w-[200px] sm:max-w-none">
            {t(`threat.${effectiveThreatLevel}`)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={replayVoiceAlert}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/35 hover:bg-black/50 text-[11px] font-semibold transition cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{t('threat.replayAlert')}</span>
          </button>
          <button
            type="button"
            onClick={toggleVoiceMute}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/35 hover:bg-black/50 text-[11px] font-semibold transition cursor-pointer"
          >
            {voiceMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{voiceMuted ? 'Unmute' : 'Mute'}</span>
          </button>
          {demoScenario !== 'live' && (
            <button
              type="button"
              onClick={resetToLive}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-[11px] font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Live</span>
            </button>
          )}
        </div>
      </div>

      {/* Body: always full-width below the header row so it never squeezes on mobile */}
      <div className="mt-2.5 w-full">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <h2 className="text-sm sm:text-base font-bold leading-snug break-words">
            {topAlert ? topAlert.title : 'No Active Severe Weather or Seismic Threats'}
          </h2>
          {topAlert && (
            <span className="text-[11px] opacity-80 shrink-0">{topAlert.region}</span>
          )}
        </div>

        <p className="text-xs sm:text-sm opacity-90 mt-1 leading-relaxed break-words">
          {topAlert
            ? topAlert.summary
            : 'Live Open-Meteo, North Karnataka Drought, and USGS Seismic monitors are normal.'}
        </p>

        {topAlert && topAlert.actions.length > 0 && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="sm:hidden inline-flex items-center gap-1 text-[11px] font-bold underline underline-offset-2 opacity-95 cursor-pointer"
            >
              {expanded ? (
                <>
                  <span>Hide safety actions</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>View {topAlert.actions.length} safety actions</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            <ul
              className={`${
                expanded ? 'block' : 'hidden sm:block'
              } mt-1.5 space-y-1 text-xs list-disc list-inside opacity-95`}
            >
              {topAlert.actions.slice(0, 3).map((act, idx) => (
                <li key={idx} className="leading-snug">
                  {act}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
