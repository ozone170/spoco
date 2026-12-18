import React from 'react';
import { X, Flame, Waves, CloudHail, RotateCcw, Sparkles } from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const ExhibitionDemoPanel: React.FC = () => {
  const { demoPanelOpen, setDemoPanelOpen, demoScenario, triggerDemoScenario, resetToLive } =
    useThreatTheme();
  const { t } = useLanguage();

  if (!demoPanelOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">{t('demo.title')}</h2>
          </div>
          <button
            type="button"
            onClick={() => setDemoPanelOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Hidden exhibition control panel (Shortcut: <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">Ctrl + Shift + D</kbd> or click logo 5x).
          Triggers live UI themes, 3D globe overlays, voice alerts, siren, and Web Push.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              triggerDemoScenario('severe_drought');
              setDemoPanelOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm font-semibold transition cursor-pointer ${
              demoScenario === 'severe_drought'
                ? 'bg-orange-600 text-white border-orange-400'
                : 'bg-orange-950/50 hover:bg-orange-900/60 text-orange-100 border-orange-500/40'
            }`}
          >
            <Flame className="w-5 h-5 text-orange-300 shrink-0" />
            <div>
              <div>{t('demo.droughtBtn')}</div>
              <div className="text-[11px] opacity-80 font-normal">
                Drops North Karnataka soil moisture &lt;10%, updates 3D Globe, speaks farmer advisory
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerDemoScenario('tsunami');
              setDemoPanelOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm font-semibold transition cursor-pointer ${
              demoScenario === 'tsunami'
                ? 'bg-red-600 text-white border-red-300'
                : 'bg-red-950/60 hover:bg-red-900/70 text-red-100 border-red-500/50'
            }`}
          >
            <Waves className="w-5 h-5 text-red-300 shrink-0" />
            <div>
              <div>{t('demo.tsunamiBtn')}</div>
              <div className="text-[11px] opacity-80 font-normal">
                Switches to Dark Red Emergency Mode, plays siren, speaks alert, sends Web Push
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerDemoScenario('hailstorm');
              setDemoPanelOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm font-semibold transition cursor-pointer ${
              demoScenario === 'hailstorm'
                ? 'bg-amber-600 text-white border-amber-300'
                : 'bg-amber-950/50 hover:bg-amber-900/60 text-amber-100 border-amber-500/40'
            }`}
          >
            <CloudHail className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div>{t('demo.hailBtn')}</div>
              <div className="text-[11px] opacity-80 font-normal">
                Triggers harvest tarpaulin protection &amp; halts pesticide spraying window
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetToLive();
              setDemoPanelOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('demo.resetBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
