import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActiveAlert,
  AlertsResponse,
  DroughtResponse,
  getActiveAlerts,
  getCurrentWeather,
  getLastSyncMinutesAgo,
  getNorthKarnatakaDrought,
  ThreatLevel,
  WeatherBundle,
} from '../services/api';
import {
  playEmergencySiren,
  speakAlertMessage,
  stopEmergencySiren,
  stopSpeaking,
  SupportedLang,
} from '../services/voiceAlert';
import { triggerEmergencyPush } from '../services/pushNotifications';
import { useLanguage } from './LanguageContext';

export type DemoScenario = 'live' | 'severe_drought' | 'tsunami' | 'hailstorm';

export interface SelectedLocation {
  name: string;
  latitude: number;
  longitude: number;
}

interface ThreatThemeContextValue {
  location: SelectedLocation;
  setLocation: (loc: SelectedLocation) => void;
  weather: WeatherBundle | null;
  drought: DroughtResponse | null;
  alertsData: AlertsResponse | null;
  effectiveThreatLevel: ThreatLevel;
  effectiveAlerts: ActiveAlert[];
  loading: boolean;
  isOffline: boolean;
  lastSyncMins: number;
  demoScenario: DemoScenario;
  demoPanelOpen: boolean;
  setDemoPanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  triggerDemoScenario: (scenario: DemoScenario) => void;
  resetToLive: () => void;
  refreshAll: () => Promise<void>;
  voiceMuted: boolean;
  toggleVoiceMute: () => void;
  replayVoiceAlert: () => void;
}

const ThreatThemeContext = createContext<ThreatThemeContextValue | null>(null);

const VOICE_SCRIPTS: Record<Exclude<DemoScenario, 'live'>, Record<SupportedLang, string>> = {
  severe_drought: {
    en: 'North Karnataka Severe Drought Advisory. Soil moisture in Vijayapura and Bagalkote has dropped below 10 percent. Switch immediately to dawn drip irrigation and apply crop mulching.',
    kn: 'ಉತ್ತರ ಕರ್ನಾಟಕ ತೀವ್ರ ಬರಗಾಲ ಎಚ್ಚರಿಕೆ. ವಿಜಯಪುರ ಮತ್ತು ಬಾಗಲಕೋಟೆಯಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ ಶೇಕಡಾ 10ಕ್ಕಿಂತ ಕಡಿಮೆಯಾಗಿದೆ. ತಕ್ಷಣವೇ ಬೆಳಗಿನ ಹನಿ ನೀರಾವರಿ ಬಳಸಿ ಮತ್ತು ಬೆಳೆ ರಕ್ಷಣೆ ಮಾಡಿ.',
    hi: 'उत्तर कर्नाटक गंभीर सूखा चेतावनी। विजयपुरा और बागलकोट में मिट्टी की नमी 10 प्रतिशत से कम हो गई है। तुरंत सुबह ड्रिप सिंचाई शुरू करें और फसल की मल्चिंग करें।',
  },
  tsunami: {
    en: 'Red Alert! Tsunami Warning issued following a magnitude 7.4 Indian Ocean earthquake. Move immediately to higher ground away from coastal Karnataka.',
    kn: 'ರೆಡ್ ಅಲರ್ಟ್! ಹಿಂದೂ ಮಹಾಸಾಗರದಲ್ಲಿ 7.4 ತೀವ್ರತೆಯ ಭೂಕಂಪದಿಂದ ಸುನಾಮಿ ಎಚ್ಚರಿಕೆ ನೀಡಲಾಗಿದೆ. ಕರಾವಳಿ ಪ್ರದೇಶದಿಂದ ತಕ್ಷಣ ಎತ್ತರದ ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ತೆರಳಿ.',
    hi: 'रेड अलर्ट! हिंद महासागर में 7.4 तीव्रता के भूकंप के बाद सुनामी चेतावनी जारी की गई है। तुरंत तटीय इलाकों से ऊंचे सुरक्षित स्थान पर जाएं।',
  },
  hailstorm: {
    en: 'Unseasonal Hailstorm and High Wind Warning. Protect harvested grain and pulses with waterproof tarpaulins and halt pesticide spraying immediately.',
    kn: 'ಅಕಾಲಿಕ ಆಲಿಕಲ್ಲು ಮತ್ತು ಬಿರುಗಾಳಿ ಎಚ್ಚರಿಕೆ. ಕೊಯ್ಲು ಮಾಡಿದ ಬೆಳೆಗಳನ್ನು ತಕ್ಷಣ ಟಾರ್ಪಾಲಿನ್‌ನಿಂದ ಮುಚ್ಚಿ ಮತ್ತು ಕೀಟನಾಶಕ ಸಿಂಪಡಣೆ ನಿಲ್ಲಿಸಿ.',
    hi: 'बेमौसम ओलावृष्टि और तेज हवा की चेतावनी। कटी हुई फसलों को तुरंत तिरपाल से ढकें और कीटनाशक छिड़काव रोक दें।',
  },
};

export const ThreatThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang } = useLanguage();

  const [location, setLocationState] = useState<SelectedLocation>(() => {
    try {
      const saved = localStorage.getItem('bg_location');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return { name: 'Vijayapura', latitude: 16.8302, longitude: 75.71 };
  });

  const [liveWeather, setLiveWeather] = useState<WeatherBundle | null>(null);
  const [liveDrought, setLiveDrought] = useState<DroughtResponse | null>(null);
  const [liveAlerts, setLiveAlerts] = useState<AlertsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [lastSyncMins, setLastSyncMins] = useState(getLastSyncMinutesAgo());
  const [demoScenario, setDemoScenario] = useState<DemoScenario>('live');
  const [demoPanelOpen, setDemoPanelOpen] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);

  const setLocation = (loc: SelectedLocation) => {
    setLocationState(loc);
    localStorage.setItem('bg_location', JSON.stringify(loc));
  };

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, dRes, aRes] = await Promise.all([
        getCurrentWeather(location.latitude, location.longitude, location.name),
        getNorthKarnatakaDrought(),
        getActiveAlerts(location.latitude, location.longitude, location.name),
      ]);
      setLiveWeather(wRes.data);
      setLiveDrought(dRes.data);
      setLiveAlerts(aRes.data);
      setIsOffline(!navigator.onLine || wRes.fromCache || dRes.fromCache);
      setLastSyncMins(getLastSyncMinutesAgo());
    } catch {
      setIsOffline(true);
      setLastSyncMins(getLastSyncMinutesAgo());
    } finally {
      setLoading(false);
    }
  }, [location.latitude, location.longitude, location.name]);

  useEffect(() => {
    refreshAll();
    const timer = window.setInterval(refreshAll, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      refreshAll();
    };
    const onOffline = () => {
      setIsOffline(true);
      setLastSyncMins(getLastSyncMinutesAgo());
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshAll]);

  // Keyboard shortcut Ctrl+Shift+D to toggle hidden ExhibitionDemoPanel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDemoPanelOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const weather = useMemo<WeatherBundle | null>(() => {
    if (!liveWeather) return null;
    if (demoScenario === 'severe_drought') {
      return {
        ...liveWeather,
        current: {
          ...liveWeather.current,
          temperature: 42.6,
          apparentTemperature: 44.8,
          humidity: 16,
          precipitation: 0,
          soilMoisture0To1cm: 0.06,
          soilMoisture3To9cm: 0.085,
          soilTemperature0cm: 44.1,
          et0Hourly: 0.62,
        },
        agriSummary: {
          cumulativeRainfall30d: 1.8,
          avgDailyEt0: 7.4,
          daysSinceSignificantRain: 34,
        },
      };
    }
    if (demoScenario === 'hailstorm') {
      return {
        ...liveWeather,
        current: {
          ...liveWeather.current,
          weatherCode: 96,
          windSpeed: 48,
          windGusts: 64,
          precipitation: 18.4,
        },
        hourlyNext48h: liveWeather.hourlyNext48h.map((h, i) =>
          i < 8 ? { ...h, windSpeed: 46, precipitationProbability: 88, precipitation: 9.5 } : h
        ),
      };
    }
    return liveWeather;
  }, [liveWeather, demoScenario]);

  const drought = useMemo<DroughtResponse | null>(() => {
    if (!liveDrought) return null;
    if (demoScenario !== 'severe_drought') return liveDrought;

    const districts = liveDrought.districts.map((d, idx) => {
      const severe = idx < 6;
      const soil = severe ? Number((7.8 + idx * 0.6).toFixed(1)) : 14.4;
      const score = severe ? 86 - idx * 2 : 62;
      return {
        ...d,
        severity: (severe ? 'Severe' : 'Moderate') as 'Severe' | 'Moderate',
        droughtScore: score,
        soilMoisturePct: soil,
        soilMoistureTopPct: Number((soil - 2.4).toFixed(1)),
        rainfall30dMm: severe ? 1.8 : 6.4,
        rainfallDeficitPct: severe ? 94 : 81,
        daysSinceRain: severe ? 34 : 24,
        et0DailyMm: 7.2,
        colorHex: severe ? '#b91c1c' : '#ea580c',
        irrigationAdvice:
          'CRITICAL DROUGHT: Apply dawn drip irrigation (5:30–7:30 AM), deploy crop-residue mulch, and suspend non-essential water draw.',
      };
    });

    return {
      ...liveDrought,
      regionalSummary: {
        severeCount: 6,
        moderateCount: 2,
        mildCount: 0,
        normalCount: 0,
        avgSoilMoisturePct: 10.6,
        avgDroughtScore: 78,
      },
      districts,
      geojson: {
        type: 'FeatureCollection',
        features: districts.map((d) => ({
          type: 'Feature',
          properties: { ...d },
          geometry: { type: 'Polygon', coordinates: d.polygon },
        })),
      },
    };
  }, [liveDrought, demoScenario]);

  const alertsData = useMemo<AlertsResponse | null>(() => {
    if (demoScenario === 'tsunami') {
      return {
        overallLevel: 'Emergency',
        evaluatedAt: new Date().toISOString(),
        seismicEvents: [
          {
            id: 'sim-tsunami-01',
            title: 'M 7.4 - Indian Ocean / Andaman Trench (Simulated)',
            place: '320 km WSW of Andaman Coast',
            magnitude: 7.4,
            depthKm: 18.0,
            latitude: 9.8,
            longitude: 90.4,
            timeIso: new Date().toISOString(),
            tsunamiWarning: true,
            indianOceanRelevant: true,
            url: 'https://earthquake.usgs.gov',
          },
          ...(liveAlerts?.seismicEvents || []),
        ],
        alerts: [
          {
            id: 'sim-tsunami-alert',
            level: 'Emergency',
            category: 'tsunami',
            title: 'TSUNAMI RED ALERT — Coastal Evacuation Ordered',
            summary:
              'Simulated M7.4 shallow oceanic earthquake detected. Surge waves expected along Karnataka & West Coast within 90 minutes.',
            actions: [
              'Move immediately to higher ground >= 30m elevation or 3km inland.',
              'Follow coastal siren & district disaster evacuation corridors.',
              'Carry offline Emergency Kit, drinking water, and critical medicines.',
            ],
            region: 'Coastal Karnataka & Arabian Sea',
            issuedAt: new Date().toISOString(),
          },
        ],
      };
    }

    if (demoScenario === 'severe_drought') {
      return {
        overallLevel: 'Warning',
        evaluatedAt: new Date().toISOString(),
        seismicEvents: liveAlerts?.seismicEvents || [],
        alerts: [
          {
            id: 'sim-drought-alert',
            level: 'Warning',
            category: 'drought',
            title: 'North Karnataka Severe Drought & Heat Advisory',
            summary:
              '6 districts (Vijayapura, Bagalkote, Kalaburagi, Belagavi, Raichur, Gadag) show critical <10% root-zone soil moisture and 34-day rain deficit.',
            actions: [
              'Switch immediately to dawn/dusk drip irrigation schedules.',
              'Apply organic mulch to prevent topsoil baking above 42°C.',
              'Contact Karnataka Raitha Samparka Kendra helpline 1800-425-3553.',
            ],
            region: 'North Karnataka',
            issuedAt: new Date().toISOString(),
          },
        ],
      };
    }

    if (demoScenario === 'hailstorm') {
      return {
        overallLevel: 'Warning',
        evaluatedAt: new Date().toISOString(),
        seismicEvents: liveAlerts?.seismicEvents || [],
        alerts: [
          {
            id: 'sim-hailstorm-alert',
            level: 'Warning',
            category: 'hailstorm',
            title: 'Unseasonal Hailstorm & Squall — Harvest Protection Alert',
            summary:
              'Sudden convective storm cell (64 km/h gusts + hail risk) approaching North Karnataka farmlands.',
            actions: [
              'Cover harvested tur dal, jowar, grapes, and onion stacks with waterproof tarpaulins.',
              'Halt all pesticide/foliar spraying immediately.',
              'Move livestock indoors away from metal sheds and tall trees.',
            ],
            region: location.name,
            issuedAt: new Date().toISOString(),
          },
        ],
      };
    }

    return liveAlerts;
  }, [demoScenario, liveAlerts, location.name]);

  const effectiveThreatLevel: ThreatLevel = alertsData?.overallLevel || 'Normal';
  const effectiveAlerts: ActiveAlert[] = alertsData?.alerts || [];

  const triggerDemoScenario = (scenario: DemoScenario) => {
    stopEmergencySiren();
    stopSpeaking();
    setDemoScenario(scenario);

    if (scenario === 'live') return;

    const spoken = VOICE_SCRIPTS[scenario][lang] || VOICE_SCRIPTS[scenario].en;
    if (scenario === 'tsunami') {
      playEmergencySiren(5000);
      window.setTimeout(() => {
        speakAlertMessage(spoken, lang, voiceMuted);
      }, 900);
      triggerEmergencyPush(
        'RED ALERT: Tsunami Warning',
        'M7.4 Indian Ocean Quake (Simulated) — Move to higher ground immediately!'
      );
    } else if (scenario === 'severe_drought') {
      speakAlertMessage(spoken, lang, voiceMuted);
    } else if (scenario === 'hailstorm') {
      speakAlertMessage(spoken, lang, voiceMuted);
    }
  };

  const resetToLive = () => {
    stopEmergencySiren();
    stopSpeaking();
    setDemoScenario('live');
    refreshAll();
  };

  const toggleVoiceMute = () => {
    setVoiceMuted((prev) => {
      const next = !prev;
      if (next) stopSpeaking();
      return next;
    });
  };

  const replayVoiceAlert = () => {
    if (demoScenario !== 'live') {
      const spoken = VOICE_SCRIPTS[demoScenario][lang] || VOICE_SCRIPTS[demoScenario].en;
      speakAlertMessage(spoken, lang, false);
      return;
    }
    if (effectiveAlerts.length > 0) {
      const top = effectiveAlerts[0];
      speakAlertMessage(`${top.title}. ${top.summary} ${top.actions[0] || ''}`, lang, false);
    } else {
      speakAlertMessage(
        `Weather is currently normal in ${location.name}. Temperature ${Math.round(
          weather?.current.temperature ?? 28
        )} degrees Celsius.`,
        lang,
        false
      );
    }
  };

  return (
    <ThreatThemeContext.Provider
      value={{
        location,
        setLocation,
        weather,
        drought,
        alertsData,
        effectiveThreatLevel,
        effectiveAlerts,
        loading,
        isOffline,
        lastSyncMins,
        demoScenario,
        demoPanelOpen,
        setDemoPanelOpen,
        triggerDemoScenario,
        resetToLive,
        refreshAll,
        voiceMuted,
        toggleVoiceMute,
        replayVoiceAlert,
      }}
    >
      {children}
    </ThreatThemeContext.Provider>
  );
};

export function useThreatTheme(): ThreatThemeContextValue {
  const ctx = useContext(ThreatThemeContext);
  if (!ctx) throw new Error('useThreatTheme must be used within ThreatThemeProvider');
  return ctx;
}
