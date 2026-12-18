import React, { createContext, useContext, useState } from 'react';
import en from '../locales/en.json';
import kn from '../locales/kn.json';
import hi from '../locales/hi.json';
import { SupportedLang } from '../services/voiceAlert';

const DICTIONARIES: Record<SupportedLang, any> = { en, kn, hi };

interface LanguageContextValue {
  lang: SupportedLang;
  setLang: (lang: SupportedLang) => void;
  t: (path: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolvePath(obj: any, path: string): string | undefined {
  return path.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<SupportedLang>(() => {
    const saved = localStorage.getItem('bg_lang');
    if (saved === 'en' || saved === 'kn' || saved === 'hi') return saved;
    return 'en';
  });

  const setLang = (next: SupportedLang) => {
    setLangState(next);
    localStorage.setItem('bg_lang', next);
  };

  const t = (path: string, vars?: Record<string, string | number>): string => {
    let value = resolvePath(DICTIONARIES[lang], path) ?? resolvePath(DICTIONARIES.en, path) ?? path;
    if (vars && typeof value === 'string') {
      for (const [k, v] of Object.entries(vars)) {
        value = value.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), String(v));
      }
    }
    return value;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
