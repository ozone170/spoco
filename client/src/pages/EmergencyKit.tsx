import React, { useState } from 'react';
import { PhoneCall, ShieldAlert, HeartPulse, CheckSquare, Square, WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const HELPLINES = [
  { name: 'National Emergency Response', number: '112', note: 'Police, Fire, Disaster Rescue' },
  { name: 'Karnataka State Disaster Helpline', number: '1070', note: '24x7 SDMA Flood / Tsunami Control' },
  { name: 'District Disaster Control Room', number: '1077', note: 'Local Evacuation & Relief Shelters' },
  { name: 'Karnataka Raitha Samparka (Farmer)', number: '1800-425-3553', note: 'Drought Relief, Seeds & Crop Loss' },
  { name: 'Medical Ambulance / Heatstroke', number: '108', note: 'Emergency Medical Transport' },
];

const KIT_ITEMS = [
  'Drinking water (3L per person/day for 3 days) + ORS packets',
  'Waterproof pouch for Aadhaar, land RTC documents & cash',
  'Charged power bank, solar/hand-crank torch & spare batteries',
  'First-aid kit: bandages, antiseptic, fever/diarrhea meds',
  'Dry rations (puffed rice, jaggery, biscuits) & baby supplies',
  'Tarpaulin sheets & rope to protect harvested grain/fodder',
  'Battery FM radio (for offline All India Radio cyclone bulletins)',
];

export const EmergencyKit: React.FC = () => {
  const { t } = useLanguage();
  const [checked, setChecked] = useState<Record<number, boolean>>(() => {
    try {
      const saved = localStorage.getItem('bg_kit_checklist');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleItem = (idx: number) => {
    setChecked((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      localStorage.setItem('bg_kit_checklist', JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-emerald-950/70 to-slate-900 border border-emerald-500/30 p-5">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
          <WifiOff className="w-4 h-4" />
          <span>Offline-Cached Survival Module</span>
        </div>
        <h1 className="text-xl font-bold text-white mt-1">{t('emergency.title')}</h1>
        <p className="text-xs text-slate-300 mt-0.5">{t('emergency.subtitle')}</p>
      </div>

      {/* Emergency Helplines */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <PhoneCall className="w-5 h-5 text-rose-400" />
          <h2 className="font-bold text-white">Critical Emergency Helplines</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {HELPLINES.map((h) => (
            <a
              key={h.number}
              href={`tel:${h.number}`}
              className="rounded-xl bg-black/30 hover:bg-black/45 border border-white/10 p-3.5 transition block"
            >
              <div className="text-xs text-slate-400">{h.name}</div>
              <div className="text-xl font-extrabold text-rose-400 mt-0.5">{h.number}</div>
              <div className="text-[11px] text-slate-300 mt-1">{h.note}</div>
            </a>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Interactive Go-Bag Checklist */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-white">72-Hour Family Survival Checklist</h2>
          </div>
          <div className="space-y-2">
            {KIT_ITEMS.map((item, idx) => {
              const isDone = !!checked[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleItem(idx)}
                  className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                    isDone
                      ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200 line-through'
                      : 'bg-black/25 border-white/10 text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {isDone ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rapid Action & First Aid Protocols */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-sky-400" />
            <h2 className="font-bold text-white">Offline Hazard &amp; First-Aid Protocols</h2>
          </div>

          <div className="rounded-xl bg-red-950/40 border border-red-500/30 p-3 text-xs space-y-1">
            <div className="font-bold text-red-200">Tsunami / Coastal Surge</div>
            <p className="text-slate-200">
              If strong earthquake shaking lasts &gt;20s or ocean recedes abnormally, move immediately to
              elevation &gt;30m or 3km inland. Do NOT return until official All-Clear.
            </p>
          </div>

          <div className="rounded-xl bg-amber-950/40 border border-amber-500/30 p-3 text-xs space-y-1">
            <div className="font-bold text-amber-200">Heatstroke First Aid (North Karnataka Summer)</div>
            <p className="text-slate-200">
              Move person to shade, loosen clothes, apply wet cloths to neck/armpits/groin, fan continuously.
              Give sips of cool water + ORS only if fully conscious. Call 108 immediately.
            </p>
          </div>

          <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-3 text-xs space-y-1">
            <div className="font-bold text-sky-200">Lightning &amp; Unseasonal Hailstorm</div>
            <p className="text-slate-200">
              Never shelter under isolated trees or metal farm sheds. Crouch low in an enclosed hard-top
              vehicle or pucca building; keep away from irrigation pump electrical panels.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
