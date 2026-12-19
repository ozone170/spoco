import React, { useState } from 'react';
import { Bell, Globe2, MapPin, Volume2, RefreshCw, Smartphone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useThreatTheme } from '../context/ThreatThemeContext';
import { subscribeToPushNotifications, triggerEmergencyPush } from '../services/pushNotifications';

const PRESET_LOCATIONS = [
  { name: 'Vijayapura', latitude: 16.8302, longitude: 75.71 },
  { name: 'Bagalkote', latitude: 16.185, longitude: 75.696 },
  { name: 'Kalaburagi', latitude: 17.3297, longitude: 76.8343 },
  { name: 'Belagavi', latitude: 15.8497, longitude: 74.4977 },
  { name: 'Karwar Coast', latitude: 14.8136, longitude: 74.1297 },
];

interface SettingsProps {
  onInstallClick?: () => void;
  isStandalone?: boolean;
}

export const Settings: React.FC<SettingsProps> = ({ onInstallClick, isStandalone }) => {
  const { lang, setLang } = useLanguage();
  const {
    location,
    setLocation,
    voiceMuted,
    toggleVoiceMute,
    replayVoiceAlert,
    refreshAll,
    lastSyncMins,
  } = useThreatTheme();

  const [pushStatus, setPushStatus] = useState<string>('');

  const handleEnablePush = async () => {
    const ok = await subscribeToPushNotifications();
    setPushStatus(
      ok
        ? 'Push notifications enabled for this browser!'
        : 'Push permission denied or service worker not active yet.'
    );
  };

  const handleTestPush = async () => {
    await triggerEmergencyPush(
      'BhumiGuard Test Alert',
      'Early warning push channel verified for your device.'
    );
    setPushStatus('Test push dispatched.');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-xl font-bold text-white">Settings &amp; Alert Preferences</h1>

      {/* Language Selection */}
      {onInstallClick && !isStandalone && (
        <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 border-emerald-500/30">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-white text-sm">Install BhumiGuard on Mobile</div>
              <div className="text-xs text-slate-400">Add to home screen for offline Emergency Kit &amp; alerts</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onInstallClick}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Install on Mobile
          </button>
        </div>
      )}

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <Globe2 className="w-4 h-4 text-sky-400" />
          <span>Interface &amp; Voice Alert Language</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { code: 'en', label: 'English' },
            { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
            { code: 'hi', label: 'हिन्दी (Hindi)' },
          ].map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLang(item.code as 'en' | 'kn' | 'hi')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                lang === item.code
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-black/25 text-slate-300 border-white/10 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Push & Voice Controls */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <Bell className="w-4 h-4 text-amber-400" />
          <span>Web Push &amp; Voice Readout</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleEnablePush}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            Enable Push Alerts
          </button>
          <button
            type="button"
            onClick={handleTestPush}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
          >
            Send Test Notification
          </button>
          <button
            type="button"
            onClick={replayVoiceAlert}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-xs font-semibold cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Test Voice Readout</span>
          </button>
          <button
            type="button"
            onClick={toggleVoiceMute}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            {voiceMuted ? 'Unmute Voice' : 'Mute Voice'}
          </button>
        </div>
        {pushStatus && <p className="text-xs text-emerald-300">{pushStatus}</p>}
      </div>

      {/* Quick Monitored Locations */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span>Quick Monitoring Stations</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_LOCATIONS.map((loc) => (
            <button
              key={loc.name}
              type="button"
              onClick={() => setLocation(loc)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                location.name === loc.name
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-black/25 border-white/10 text-slate-300 hover:bg-white/5'
              }`}
            >
              {loc.name}
            </button>
          ))}
        </div>
        <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
          <span>Last data sync: {lastSyncMins} mins ago</span>
          <button
            type="button"
            onClick={() => refreshAll()}
            className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Now</span>
          </button>
        </div>
      </div>
    </div>
  );
};
