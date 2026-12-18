import React from 'react';
import {
  LayoutDashboard,
  Globe,
  Sprout,
  History,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { NavTab } from './DesktopSidebar';

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeTab, onSelectTab }) => {
  const { t } = useLanguage();
  const { effectiveThreatLevel } = useThreatTheme();
  const isEmergency = effectiveThreatLevel === 'Emergency';

  const items: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'globe', label: t('nav.globe'), icon: <Globe className="w-4 h-4" /> },
    { id: 'farmer', label: t('nav.farmer'), icon: <Sprout className="w-4 h-4" /> },
    { id: 'history', label: t('nav.history'), icon: <History className="w-4 h-4" /> },
    { id: 'emergency', label: t('nav.emergency'), icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'about', label: t('nav.about'), icon: <Info className="w-4 h-4" /> },
  ];

  return (
    <nav
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl ${
        isEmergency
          ? 'bg-red-950/95 border-red-700/70'
          : 'bg-slate-950/95 border-slate-800'
      }`}
    >
      <div className="grid grid-cols-6 gap-0.5 px-1 py-1.5">
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-0.5 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? isEmergency
                    ? 'text-white bg-red-600/80'
                    : 'text-sky-400 bg-sky-500/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.icon}
              <span className="mt-0.5 truncate max-w-[52px]">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
