import React, { useEffect, useRef, useState } from 'react';
import { Search, Navigation, WifiOff, Download, MapPin, Settings as SettingsIcon } from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ThreatThemeProvider, useThreatTheme } from './context/ThreatThemeContext';
import { DesktopSidebar, NavTab } from './components/layout/DesktopSidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { Dashboard } from './pages/Dashboard';
import { GlobeExplorer } from './pages/GlobeExplorer';
import { FarmerHub } from './pages/FarmerHub';
import { HistoryTrends } from './pages/HistoryTrends';
import { EmergencyKit } from './pages/EmergencyKit';
import { AboutUs } from './pages/AboutUs';
import { Settings } from './pages/Settings';
import { ExhibitionDemoPanel } from './components/demo/ExhibitionDemoPanel';
import {
  InstallGuideModal,
  InstallNotificationBanner,
} from './components/pwa/InstallMobilePrompt';
import { GeoSearchResult, searchLocations } from './services/api';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoSearchResult[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [isStandalone, setIsStandalone] = useState(() => {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone)
    );
  });
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() => {
    return localStorage.getItem('bg_install_banner_dismissed') === '1';
  });
  const logoClickCountRef = useRef(0);
  const logoClickTimerRef = useRef<number | null>(null);

  const { t, lang, setLang } = useLanguage();
  const {
    effectiveThreatLevel,
    isOffline,
    lastSyncMins,
    location,
    setLocation,
    setDemoPanelOpen,
  } = useThreatTheme();

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsStandalone(true);
      setInstallPrompt(null);
      setInstallGuideOpen(false);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
      return;
    }
    setInstallGuideOpen(true);
  };

  const handleDismissInstallBanner = () => {
    setInstallBannerDismissed(true);
    localStorage.setItem('bg_install_banner_dismissed', '1');
  };

  const handleLogoClick = () => {
    logoClickCountRef.current += 1;
    if (logoClickTimerRef.current) {
      window.clearTimeout(logoClickTimerRef.current);
    }
    if (logoClickCountRef.current >= 5) {
      logoClickCountRef.current = 0;
      setDemoPanelOpen(true);
      return;
    }
    logoClickTimerRef.current = window.setTimeout(() => {
      logoClickCountRef.current = 0;
    }, 1800);
  };

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        const res = await searchLocations(searchQuery);
        setSearchResults(res);
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleUseMyLocation = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          name: 'My GPS Location',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        });
      },
      () => {
        // Ignore denied geolocation gracefully
      }
    );
  };

  const bgThemeClass =
    effectiveThreatLevel === 'Emergency'
      ? 'bg-gradient-to-br from-red-950 via-rose-950 to-slate-950'
      : effectiveThreatLevel === 'Warning' || effectiveThreatLevel === 'Advisory'
      ? 'bg-gradient-to-br from-slate-950 via-amber-950/35 to-slate-950'
      : 'bg-gradient-to-br from-slate-950 via-sky-950/40 to-slate-950';

  return (
    <div className={`min-h-screen overflow-x-hidden flex ${bgThemeClass} text-slate-100 transition-colors duration-500`}>
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogoClick={handleLogoClick}
        canInstall={!isStandalone}
        onInstallClick={handleInstallClick}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl px-4 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Mobile Logo (5x click for Demo Panel) */}
            <button
              type="button"
              onClick={handleLogoClick}
              className="md:hidden flex items-center gap-2 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center font-bold text-xs text-white">
                BG
              </div>
              <span className="font-bold text-sm text-white">{t('appName')}</span>
            </button>

            {/* City / Village Geocoding Search */}
            <div className="relative order-3 w-full sm:order-none sm:w-auto sm:flex-1 sm:max-w-md">
              <div className="flex items-center gap-2 bg-slate-900/90 border border-white/15 rounded-xl px-3 py-1.5">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('status.searchPlaceholder')}
                  className="bg-transparent text-xs md:text-sm text-white placeholder-slate-400 focus:outline-none w-full"
                />
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  title={t('status.useMyLocation')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span className="hidden sm:inline">{t('status.useMyLocation')}</span>
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden z-50">
                  {searchResults.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setLocation({
                          name: r.name,
                          latitude: r.latitude,
                          longitude: r.longitude,
                        });
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-left text-xs hover:bg-white/10 transition cursor-pointer"
                    >
                      <span className="font-semibold text-white">
                        {r.name}
                        {r.region ? `, ${r.region}` : ''}
                      </span>
                      <span className="text-slate-400">{r.country}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{location.name}</span>
              </div>

              {/* Mobile quick language switch */}
              <div className="flex md:hidden items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-white/10">
                {(['en', 'kn', 'hi'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-1.5 py-1 rounded text-[10px] font-bold ${
                      lang === code ? 'bg-sky-500 text-white' : 'text-slate-400'
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                title={t('nav.settings')}
                className={`md:hidden p-1.5 rounded-lg border ${
                  activeTab === 'settings'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-slate-900 border-white/10 text-slate-300'
                }`}
              >
                <SettingsIcon className="w-4 h-4" />
              </button>

              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install</span>
                </button>
              )}
            </div>
          </div>

          <InstallNotificationBanner
            visible={!isStandalone && !installBannerDismissed}
            hasNativePrompt={!!installPrompt}
            onInstallClick={handleInstallClick}
            onDismiss={handleDismissInstallBanner}
          />

          {isOffline && (
            <div className="max-w-7xl mx-auto mt-2 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-medium">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{t('status.offlineBanner', { mins: lastSyncMins })}</span>
            </div>
          )}
        </header>

        {/* Active Page Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5">
          {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
          {activeTab === 'globe' && <GlobeExplorer />}
          {activeTab === 'farmer' && <FarmerHub />}
          {activeTab === 'history' && <HistoryTrends />}
          {activeTab === 'emergency' && <EmergencyKit />}
          {activeTab === 'about' && <AboutUs />}
          {activeTab === 'settings' && (
            <Settings onInstallClick={handleInstallClick} isStandalone={isStandalone} />
          )}
        </main>
      </div>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      <ExhibitionDemoPanel />
      <InstallGuideModal
        open={installGuideOpen}
        isStandalone={isStandalone}
        hasNativePrompt={!!installPrompt}
        onClose={() => setInstallGuideOpen(false)}
        onTriggerNativeInstall={handleInstallClick}
      />
    </div>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <ThreatThemeProvider>
        <AppShell />
      </ThreatThemeProvider>
    </LanguageProvider>
  );
}

export default App;
