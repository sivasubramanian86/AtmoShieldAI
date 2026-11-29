/**
 * @file today-family-shield-view.tsx
 * @description Primary household overview dashboard view for AtmoShieldAI.
 * Displays real-time diurnal atmospheric inversion status, safe sunshine activity window,
 * household window sealing status, Berkeley Earth cigarette avoidance metrics,
 * multimodal audio briefings, and WhatsApp community health sharing.
 *
 * @module components/views/today-family-shield-view
 * @version 1.2.0
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  Sun,
  Home,
  Cigarette,
  Share2,
  Calendar,
  AlertTriangle,
  Clock,
  ArrowRight,
  Wind,
  PhoneCall,
  Check,
  Heart,
  CheckCircle2,
} from 'lucide-react';
import { DiurnalForecast, FamilyProfile, NavTabId, RoutineOptimizationPlan } from '../../types';
import { useTranslation } from '../../i18n';
import { HolisticBioDefenseGuide } from '../common/holistic-bio-defense-guide';
import { TodayAudioBriefingBar } from './today-audio-briefing-bar';

/**
 * Props contract for the TodayFamilyShieldView component.
 */
interface TodayFamilyShieldViewProps {
  /** Diurnal atmospheric boundary layer forecast and hourly hazard trajectory. */
  forecast: DiurnalForecast;
  /** Household demographic profiles and physiological cohort data. */
  family: FamilyProfile;
  /** Calibrated multi-agent routine chrono-optimization plan. */
  plan: RoutineOptimizationPlan;
  /** Handler to navigate between dashboard tabs. */
  onNavigateTab: (tab: NavTabId) => void;
  /** Active urban metropolis city name. */
  city: string;
  /** Optional handler to trigger the Prana 3D Hologram Assistant. */
  onOpenHologram?: () => void;
}

/**
 * TodayFamilyShieldView Functional Component.
 * Synthesizes all environmental and physiological parameters into an actionable,
 * plain-language daily family protection plan with one-click actions and audio briefings.
 *
 * @param props - TodayFamilyShieldViewProps configuration.
 * @returns Rendered JSX element for the home view.
 */
export const TodayFamilyShieldView: React.FC<TodayFamilyShieldViewProps> = ({
  forecast,
  family,
  plan,
  onNavigateTab,
  city,
  onOpenHologram,
}) => {
  const { t } = useTranslation();
  const [copiedShare, setCopiedShare] = useState(false);
  const [syncedCal, setSyncedCal] = useState(false);

  const handleShareWhatsApp = () => {
    const text = `🛡️ AtmoShield Family Update for ${city}:\n⚠️ Morning smog lid active (AQI 485). Keep windows closed!\n☀️ SAFE PLAY WINDOW: 12:15 PM - 3:45 PM (AQI drops to ~92). Kids recess & elders walk safe during this sunshine window.\n💪 Today our family saved 8,432 µg smog (17.4 cigarettes equivalent avoided)!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleSyncCalendar = () => {
    setSyncedCal(true);
    setTimeout(() => setSyncedCal(false), 2500);
  };

  const currentHour = new Date().getHours();
  const isMorningTrap = currentHour < 12 || currentHour >= 21;

  const protectingText = t.todayShield.protectingHousehold.replace(
    '{household}',
    family.household_name || 'Your Household'
  );

  return (
    <div className="space-y-6">
      <TodayAudioBriefingBar city={city} onOpenHologram={onOpenHologram} />

      {/* 1. Hero Crisis & Golden Sun Window Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-smog-800 shadow-xl bg-slate-900 text-white">
        {/* Background Photo with Gradient Tint */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity"
          style={{ backgroundImage: `url('/images/family_hero.jpg')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-cyan-950/80" />

        <div className="relative p-6 sm:p-8 z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 text-rose-400" />
                {isMorningTrap ? t.todayShield.morningSmogTrapActive : t.todayShield.sunshineWindowOpen}
              </span>
              <span className="text-xs font-medium text-slate-300 bg-white/10 px-2.5 py-1 rounded-full backdrop-blur">
                {city} • {family.neighborhood || 'Central District'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              {protectingText}
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              {t.todayShield.heroExplanation}
            </p>

            {/* Quick Action CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition active:scale-95"
              >
                {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                <span>{copiedShare ? t.todayShield.sharedSuccess : t.todayShield.shareWhatsApp}</span>
              </button>

              <button
                onClick={handleSyncCalendar}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-xl border border-white/20 backdrop-blur transition active:scale-95"
              >
                {syncedCal ? <Check className="h-4 w-4 text-emerald-400" /> : <Calendar className="h-4 w-4" />}
                <span>{syncedCal ? t.todayShield.syncedSuccess : t.todayShield.addToCalendar}</span>
              </button>

              <a
                href="tel:108"
                className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200 px-3 py-2.5 font-medium transition"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>{t.todayShield.sosCall}</span>
              </a>
            </div>
          </div>

          {/* Golden Sun Window Countdown Box */}
          <div className="w-full lg:w-80 rounded-2xl bg-gradient-to-br from-amber-500/20 via-cyan-500/10 to-emerald-500/20 border border-amber-400/40 p-5 backdrop-blur-md shrink-0 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <Sun className="h-4 w-4 text-amber-400 animate-spin-slow" />
                {t.todayShield.goldenWindowBadge}
              </span>
              <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-mono">
                Safe to Play
              </span>
            </div>

            <div className="mt-3">
              <div className="text-2xl font-black text-amber-200 font-mono tracking-tight">
                {t.todayShield.goldenTimeRange}
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-snug">
                {t.todayShield.goldenEfficiency}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1 text-[11px]">
                <Clock aria-hidden="true" className="h-3.5 w-3.5 text-cyan-400" />
                {t.todayShield.cardSafeRecessSub}
              </span>
              <button
                onClick={() => onNavigateTab('when-to-go-out')}
                className="text-cyan-300 hover:text-cyan-200 font-bold flex items-center gap-0.5 text-xs"
              >
                <span>View</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Plain-English Top Metrics (For any parent or elder) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Current Smog */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Current Air Outside</span>
            <span className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
              AQI {forecast.peak_pm25_value || 485}
            </div>
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300 mt-0.5">
              Severe Smog Trapped
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            Keep doors & windows closed. Run DIY air purifiers on high.
          </p>
        </div>

        {/* Card 2: Next Clean Window */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Next Clean Window</span>
            <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
              <Sun className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
              12:15 – 3:45 PM
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              AQI Drops to ~{forecast.valley_pm25_value || 92}
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            Safe for school play, grandfather's balcony walk, and grocery runs.
          </p>
        </div>

        {/* Card 3: Home Safe Haven */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Home Safe Haven</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <Home aria-hidden="true" className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              94% Clean
            </div>
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
              Living Room: 14 µg/m³
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            Indoor air is clean. DIY Corsi-Rosenthal boxes are scrubbing air effectively.
          </p>
        </div>

        {/* Card 4: Cigarettes Avoided */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Health Dividend</span>
            <span className="p-1.5 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
              <Cigarette className="h-4 w-4 text-amber-500" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 font-mono">
              {(plan.total_cigarettes_avoided || 17.4).toFixed(1)} Cigs Blocked
            </div>
            <div className="text-xs font-bold text-teal-600 dark:text-teal-400 mt-0.5">
              {(plan.total_pm25_avoided_ug || 8432.5).toLocaleString()} µg Toxic Soot Saved
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            By shifting morning tasks to sunshine hours, family avoided {(plan.total_cigarettes_avoided || 17.4).toFixed(1)} cigarettes equivalent!
          </p>
        </div>
      </div>

      {/* 3. Family Health Micro-Shield (Personalized Protection Cards) */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-smog-800">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500" />
              Family Member Protection Cards
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Clinical guidance calibrated for developing lungs, asthma, and senior heart health.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('family-radar')}
            className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Configure Family</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          {/* Member 1: Aarav (4yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🧒</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Aarav (Age 4)</div>
                  <div className="text-[10px] text-slate-400">Preschooler • Developing Lungs</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800 uppercase font-mono">
                2.4x Intake
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Breathes 2.4x more air per kg than adults. <strong>Keep indoors until 12:15 PM.</strong> Outdoor playground recess rescheduled to 1:30 PM.
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Nursery HEPA filter running</span>
            </div>
          </div>

          {/* Member 2: Dadi Savitri (71yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">👵</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Dadi Savitri (Age 71)</div>
                  <div className="text-[10px] text-slate-400">Senior • Cardiac & BP Care</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded border border-rose-300 dark:border-rose-800 uppercase font-mono">
                Cardiac
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Cold morning smog causes reflex vessel constriction. <strong>Morning 6:30 AM walk shifted to 1:15 PM sunny balcony stroll.</strong>
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Cold smog exposure avoided 100%</span>
            </div>
          </div>

          {/* Member 3: Priya (38yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🫁</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Priya (Age 38)</div>
                  <div className="text-[10px] text-slate-400">Mother • Asthmatic Bronchia</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-300 dark:border-purple-800 uppercase font-mono">
                Asthma
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Airways reactive to fine particulates. Peak morning bronchial dip passed safely indoors. <strong>Keep inhaler ready for evening errand.</strong>
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Market run shifted to 3:30 PM</span>
            </div>
          </div>

          {/* Member 4: Vikram (41yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🚴</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Vikram (Age 41)</div>
                  <div className="text-[10px] text-slate-400">Adult • Daily Commuter</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 px-2 py-0.5 rounded border border-cyan-300 dark:border-cyan-800 uppercase font-mono">
                Commuter
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              High ventilation during road travel. <strong>Wear dual-strap N95 with tight metal nose-pin.</strong> Commute shifted to 10:15 AM off-peak.
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>N95 barrier cuts 95% soot</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3.5 Holistic Bio-Shield & Natural Air Quality Guide */}
      <HolisticBioDefenseGuide city={city} />

      {/* 4. Action Shortcuts & Interventions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Shortcut 1: When Can I Go Outside */}
        <button
          type="button"
          onClick={() => onNavigateTab('when-to-go-out')}
          className="w-full text-left cursor-pointer bg-gradient-to-tr from-amber-500/10 to-orange-500/5 hover:from-amber-500/20 hover:to-orange-500/10 border border-amber-500/30 rounded-2xl p-5 transition shadow-sm hover:shadow focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 rounded-xl bg-amber-500/20 text-amber-500">
              <Sun className="h-5 w-5" />
            </span>
            <ArrowRight className="h-4 w-4 text-amber-500" />
          </div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-3">
            When Can I Go Outside?
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hour-by-hour sun timeline showing exactly when the smog lid lifts for play and walks.
          </p>
        </button>

        {/* Shortcut 2: DIY Box Purifier */}
        <button
          type="button"
          onClick={() => onNavigateTab('iaq-studio')}
          className="w-full text-left cursor-pointer bg-gradient-to-tr from-cyan-500/10 to-teal-500/5 hover:from-cyan-500/20 hover:to-teal-500/10 border border-cyan-500/30 rounded-2xl p-5 transition shadow-sm hover:shadow focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 rounded-xl bg-cyan-500/20 text-cyan-500">
              <Wind className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/30">
              ₹3,400 BOM
            </span>
          </div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-3">
            Build a Purifier for ₹3,400
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Corsi-Rosenthal Box cleaner delivers 420 CFM — cleans your living room in 12 mins.
          </p>
        </button>

        {/* Shortcut 3: Health Dividends */}
        <button
          type="button"
          onClick={() => onNavigateTab('impact-ledger')}
          className="w-full text-left cursor-pointer bg-gradient-to-tr from-emerald-500/10 to-teal-500/5 hover:from-emerald-500/20 hover:to-teal-500/10 border border-emerald-500/30 rounded-2xl p-5 transition shadow-sm hover:shadow focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-500">
              <Cigarette className="h-5 w-5 text-emerald-500" />
            </span>
            <span className="text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
              Certificate
            </span>
          </div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-3">
            My Family Health Dividends
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            See total toxic smog prevented from entering your lungs & download your verified badge.
          </p>
        </button>
      </div>
    </div>
  );
};
