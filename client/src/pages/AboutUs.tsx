import React from 'react';
import { Award, GraduationCap, Mail, PhoneCall, Users, School, MapPin } from 'lucide-react';
import { useThreatTheme } from '../context/ThreatThemeContext';

const TEAM_MEMBERS = [
  { name: 'Krishnaraj Rotti', role: 'Student Developer & Systems Architect' },
  { name: 'Shrinivas Reddy', role: 'Student Developer & Drought/Agri Modeling' },
  { name: 'Sangamesh Akki', role: 'Student Developer & UI / Disaster Readiness' },
];

export const AboutUs: React.FC = () => {
  const { effectiveThreatLevel } = useThreatTheme();
  const isEmergency = effectiveThreatLevel === 'Emergency';
  const cardClass = isEmergency ? 'emergency-glass' : 'glass-card';

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Hero Header with School Logo */}
      <div className={`${cardClass} rounded-2xl p-5 sm:p-7`}>
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white p-2 shadow-xl shrink-0 flex items-center justify-center overflow-hidden">
            <img
              src="/icons/slide_logo%20(1).png"
              alt="S M Kaluti Composite Sports School Chandargi Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-semibold">
              <School className="w-3.5 h-3.5" />
              <span>S M Kaluti Composite Sports School, Chandargi</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-2">
              About BhumiGuard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
              A student-built, zero-API-key Progressive Web App empowering North Karnataka farmers
              and coastal communities with hyper-local drought analytics, 3D Earth hazard mapping,
              and multilingual offline disaster alerts.
            </p>
          </div>
        </div>
      </div>

      {/* Built By & Guided By */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className={`md:col-span-2 ${cardClass} rounded-2xl p-5`}>
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-white text-base">Built By</h2>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Students of <strong className="text-slate-200">S M Kaluti Composite Sports School, Chandargi</strong>
          </p>

          <div className="grid sm:grid-cols-3 gap-3">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="rounded-xl bg-black/25 border border-white/10 p-3.5"
              >
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center font-bold text-xs text-white mb-2">
                  {member.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
                <div className="font-bold text-sm text-white">{member.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{member.role}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Guided By */}
        <div className={`${cardClass} rounded-2xl p-5 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-5 h-5 text-amber-400" />
              <h2 className="font-bold text-white text-base">Guided By</h2>
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-4">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-6 h-6 text-amber-300 shrink-0" />
                <div>
                  <div className="font-extrabold text-base text-white">Aditya Sindhe</div>
                  <div className="text-xs text-amber-200/90">Project Mentor &amp; Guide</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Chandargi, Karnataka, India</span>
          </div>
        </div>
      </div>

      {/* Contact Us */}
      <div className={`${cardClass} rounded-2xl p-5`}>
        <div className="flex items-center gap-2 mb-3">
          <PhoneCall className="w-5 h-5 text-sky-400" />
          <h2 className="font-bold text-white text-base">Contact Us</h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 mb-4">
          For school exhibition inquiries, farmer feedback, or hardware IoT collaboration, reach out directly:
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          <a
            href="tel:8660223245"
            className="flex items-center justify-between gap-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 p-4 transition"
          >
            <div>
              <div className="text-xs text-emerald-200 font-medium">Direct Helpline / Phone</div>
              <div className="text-xl font-extrabold text-white tracking-wide mt-0.5">
                8660223245
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
          </a>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-black/25 border border-white/10 p-4">
            <div className="min-w-0">
              <div className="text-xs text-slate-400 font-medium">Institution</div>
              <div className="text-sm font-bold text-white mt-0.5 truncate">
                S M Kaluti Composite Sports School
              </div>
              <div className="text-xs text-slate-400">Chandargi • Mentor: Aditya Sindhe</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
