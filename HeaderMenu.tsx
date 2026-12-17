import React, { useState, useEffect } from 'react';
import {
  Activity,
  Globe,
  PhoneCall,
  FileHeart,
  Stethoscope,
  Camera,
  MessageSquare,
  MapPin,
  Settings,
  Users
} from 'lucide-react';
import { LANGUAGES, type TranslationBundle } from '../i18n/translations.ts';
import type { LangCode, NavTab, PatientContext } from '../types.ts';

interface HeaderMenuProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: TranslationBundle;
  onOpenEmergency: () => void;
  patientId: string;
  familyProfiles: PatientContext['familyProfiles'];
  onSwitchPatient: (id: string) => void;
}

type PrimaryTab = Exclude<NavTab, 'demo'>;

const NAV_ICONS: Record<PrimaryTab, React.ComponentType<{ className?: string }>> = {
  timeline: FileHeart,
  briefing: Stethoscope,
  capture: Camera,
  whatsapp: MessageSquare,
  map: MapPin,
  settings: Settings
};

const NAV_COLOR_CLASSES: Record<PrimaryTab, { base: string; activeRing: string }> = {
  timeline: {
    base: 'bg-teal-400 hover:bg-teal-300 text-slate-950',
    activeRing: 'ring-2 ring-slate-950 ring-offset-2 -translate-y-0.5 shadow-[4px_4px_0px_#0f172a]'
  },
  briefing: {
    base: 'bg-indigo-400 hover:bg-indigo-300 text-slate-950',
    activeRing: 'ring-2 ring-slate-950 ring-offset-2 -translate-y-0.5 shadow-[4px_4px_0px_#0f172a]'
  },
  capture: {
    base: 'bg-amber-300 hover:bg-amber-200 text-slate-950',
    activeRing: 'ring-2 ring-slate-950 ring-offset-2 -translate-y-0.5 shadow-[4px_4px_0px_#0f172a]'
  },
  whatsapp: {
    base: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950',
    activeRing: 'ring-2 ring-slate-950 ring-offset-2 -translate-y-0.5 shadow-[4px_4px_0px_#0f172a]'
  },
  map: {
    base: 'bg-rose-400 hover:bg-rose-300 text-slate-950',
    activeRing: 'ring-2 ring-slate-950 ring-offset-2 -translate-y-0.5 shadow-[4px_4px_0px_#0f172a]'
  },
  settings: {
    base: 'bg-sky-300 hover:bg-sky-200 text-slate-950',
    activeRing: 'ring-2 ring-slate-950 ring-offset-2 -translate-y-0.5 shadow-[4px_4px_0px_#0f172a]'
  }
};

export default function HeaderMenu({
  activeTab,
  setActiveTab,
  lang,
  setLang,
  t,
  onOpenEmergency,
  patientId,
  familyProfiles = [],
  onSwitchPatient
}: HeaderMenuProps) {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: Array<{ id: PrimaryTab; label: string }> = [
    { id: 'timeline', label: t.nav.timeline },
    { id: 'briefing', label: t.nav.briefing },
    { id: 'capture', label: t.nav.capture },
    { id: 'whatsapp', label: t.nav.whatsapp },
    { id: 'map', label: 'Hospital Map & SOS' },
    { id: 'settings', label: t.nav.settings }
  ];

  return (
    <header className="relative lg:sticky lg:top-0 z-40 border-b-2 border-slate-950 bg-[#fff9e6] no-print">
      <div
        className="h-1 bg-gradient-to-r from-pink-500 via-amber-400 to-teal-500 transition-transform duration-150 origin-left"
        style={{ transform: `scaleX(${scrollProgress / 100})` }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-3 sm:px-6">
        {/* Clean, Uncluttered Top Bar: Brand + Family Switcher + Language + SOS 112 */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-2 focus-visible:outline-slate-950 rounded-lg"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-slate-950 bg-pink-400 text-slate-950 shadow-[2px_2px_0px_#0f172a] shrink-0">
                <Activity className="h-4 w-4 text-slate-950" />
              </span>
              <div>
                <span className="block text-base sm:text-xl font-black tracking-tight text-slate-950 leading-none">
                  CareTrail
                </span>
                <span className="hidden sm:block text-[10px] font-bold text-slate-600 mt-0.5">
                  Continuous Care Across Hospitals
                </span>
              </div>
            </button>

            {familyProfiles.length > 0 && (
              <label className="hidden md:flex items-center gap-1.5 rounded-xl border-2 border-slate-950 bg-white px-2.5 py-1.5 shadow-[2px_2px_0px_#0f172a] cursor-pointer">
                <Users className="h-3.5 w-3.5 text-indigo-700 shrink-0" />
                <select
                  aria-label="Family Health Vault Member"
                  value={patientId}
                  onChange={(e) => onSwitchPatient(e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-slate-950 focus:outline-none cursor-pointer"
                >
                  {familyProfiles.map((fp) => (
                    <option key={fp.id} value={fp.id}>
                      {fp.name} ({fp.relationLabel})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="neo-btn flex items-center gap-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 px-3 py-1.5 cursor-pointer">
              <Globe className="h-3.5 w-3.5 text-slate-950 shrink-0" />
              <select
                aria-label="Language Switcher"
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
                className="bg-transparent text-xs font-extrabold text-slate-950 focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-white text-slate-900 font-semibold">
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onOpenEmergency}
              className="neo-btn inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 sm:px-3.5 py-1.5 text-xs font-extrabold btn-emergency"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>{t.actions.emergency112}</span>
            </button>
          </div>
        </div>

        {/* Breathable, Spacious Primary Navigation Tabs */}
        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-2.5 py-2.5 border-t-2 border-slate-900/15"
        >
          {navItems.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const active = activeTab === item.id;
            const palette = NAV_COLOR_CLASSES[item.id];
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`neo-btn inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 sm:px-4 py-2 text-xs font-black ${
                  palette.base
                } ${active ? palette.activeRing : 'opacity-95 hover:opacity-100'}`}
              >
                <Icon className="h-3.5 w-3.5 text-slate-950 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}


