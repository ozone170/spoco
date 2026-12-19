import React from 'react';
import {
  LayoutDashboard,
  Globe,
  Sprout,
  History,
  ShieldAlert,
  Info,
  Settings,
  Download,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useThreatTheme } from '../../context/ThreatThemeContext';

export type NavTab = 'dashboard' | 'globe' | 'farmer' | 'history' | 'emergency' | 'about' | 'settings';

interface DesktopSidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onLogoClick: () => void;
  canInstall: boolean;
  onInstallClick: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onSelectTab,
  onLogoClick,
  canInstall,
  onInstallClick,
}) => {
  const { t, lang, setLang } = useLanguage();
  const { effectiveThreatLevel, voiceMuted, toggleVoiceMute, demoScenario } = useThreatTheme();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'globe', label: t('nav.globe'), icon: <Globe className="w-5 h-5" /> },
    { id: 'farmer', label: t('nav.farmer'), icon: <Sprout className="w-5 h-5" /> },
    { id: 'history', label: t('nav.history'), icon: <History className="w-5 h-5" /> },
    { id: 'emergency', label: t('nav.emergency'), icon: <ShieldAlert className="w-5 h-5" /> },
    { id: 'about', label: t('nav.about'), icon: <Info className="w-5 h-5" /> },
    { id: 'settings', label: t('nav.settings'), icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <aside
      className={`hidden md:flex md:flex-col md:w-64 shrink-0 border-r transition-colors duration-300 ${
        isEmergency
          ? 'bg-red-950/90 border-red-700/60'
          : 'bg-slate-900/85 border-slate-800/80 backdrop-blur-xl'
      }`}
    >
      {/* Click logo 5x to reveal Exhibition Demo Simulator */}
      <button
        type="button"
        onClick={onLogoClick}
        title="BhumiGuard Early Warning"
        className="flex items-center gap-3 px-5 py-5 text-left border-b border-white/10 hover:bg-white/5 transition-colors cursor-pointer"
      >
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-lg ${
            isEmergency
              ? 'bg-red-600 text-white animate-pulse'
              : 'bg-gradient-to-br from-sky-500 to-emerald-500 text-white'
          }`}
        >
          BG
        </div>
        <div className="min-w-0">
          <div className="font-bold text-base tracking-tight text-white truncate">
            {t('appName')}
          </div>
          <div className="text-[11px] text-slate-400 truncate">{t('tagline')}</div>
        </div>
      </button>

      {demoScenario !== 'live' && (
        <div className="mx-3 mt-3 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-medium text-center">
          SIMULATION: {demoScenario.replace('_', ' ').toUpperCase()}
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1.5">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? isEmergency
                    ? 'bg-red-600 text-white shadow-lg shadow-red-900/50'
                    : 'bg-sky-500/20 text-sky-300 border border-sky-400/30 shadow-sm'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        {/* Language Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950/60 p-1 rounded-lg border border-white/10">
          {(['en', 'kn', 'hi'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                lang === code
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {code === 'en' ? 'EN' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
            </button>
          ))}
        </div>

        {/* Voice Mute Toggle */}
        <button
          type="button"
          onClick={toggleVoiceMute}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 border border-white/10 transition"
        >
          {voiceMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          <span>{voiceMuted ? 'Voice Alerts Muted' : 'Voice Alerts Active'}</span>
        </button>

        {/* Custom PWA Install Button */}
        {canInstall && (
          <button
            type="button"
            onClick={onInstallClick}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-lg transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t('status.installApp')}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
