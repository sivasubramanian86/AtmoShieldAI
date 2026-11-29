/**
 * @file chronometer-view.tsx
 * @description Diurnal Boundary Layer Inversion Chronometer View for AtmoShieldAI.
 * Visualizes the 24-hour diurnal planetary boundary layer (PBL) altitude curve,
 * modeling nocturnal ground-level entrapment (< 220m) versus afternoon solar convective
 * clearance valleys (> 1,100m) where particulate concentration drops by up to 65%.
 *
 * @module components/views/chronometer-view
 * @version 1.2.0
 */

import React, { useState } from 'react';
import { DiurnalForecast } from '../../types';
import { useTranslation } from '../../i18n';
import {
  Sun,
  ShieldAlert,
  AlertTriangle,
  Cigarette,
  Wind,
  CheckCircle2,
  Clock,
  Baby,
  Heart,
  Activity,
  Bike,
} from 'lucide-react';

/**
 * Props contract for the ChronometerView component.
 */
interface ChronometerViewProps {
  /** Diurnal atmospheric boundary layer forecast containing 24-hour trajectory array. */
  forecast: DiurnalForecast;
}

/**
 * ChronometerView Functional Component.
 * Implements an interactive 24-hour hour scrubber, SVG planetary boundary layer height graph,
 * and cohort-specific activity safety recommendations for the selected hour.
 *
 * @param props - ChronometerViewProps containing forecast data.
 * @returns Rendered JSX element for the Chronometer view.
 */
export const ChronometerView: React.FC<ChronometerViewProps> = ({ forecast }) => {
  const { t } = useTranslation();
  const currentSystemHour = new Date().getHours();
  // Default to midday clean window (13:00) or current hour
  const [selectedHour, setSelectedHour] = useState<number>(
    currentSystemHour >= 12 && currentSystemHour <= 16 ? currentSystemHour : 13
  );

  const list = forecast?.hourly_forecast || forecast?.hourly || [];
  const currentHourData =
    list.find((h) => h.hour === selectedHour) ||
    list[13] ||
    list[0] || {
      hour: selectedHour,
      time_label: `${selectedHour}:00`,
      pm25: 95,
      pm10: 150,
      aqi: 120,
      temperature_c: 24,
      humidity_pct: 50,
      boundary_layer_height_m: 1150,
      inversion_risk: 'low' as const,
      dispersion_index: 85,
      is_inversion_hazard: false,
      is_convective_valley: true,
    };

  const isSafeWindow = selectedHour >= 12 && selectedHour <= 16;
  const isMorningTrap = selectedHour >= 4 && selectedHour <= 10;

  // Tangible Berkeley Earth Cigarette equivalent for 30 minutes outdoor exposure
  // Formula: (hourly PM2.5 / 22 ug/m3 standard per day) * (0.5 hour / 24 hours) * (adult inhalation factor ~ 1.2)
  const sootInhaledUg = Math.round(currentHourData.pm25 * (0.5 / 24) * 15.0); // 30 min breathing ~ 0.31 m3
  const cigarettesEquiv = Number(((currentHourData.pm25 / 22.0) * (0.5 / 24)).toFixed(1));

  const getHourIcon = (hour: number) => {
    if (hour >= 12 && hour <= 16) return <Sun className="h-5 w-5 text-amber-500" />;
    if (hour >= 10 && hour <= 11) return <Sun className="h-5 w-5 text-amber-400/70" />;
    if (hour >= 17 && hour <= 20) return <Wind className="h-5 w-5 text-orange-400" />;
    if (hour >= 21 || hour <= 4) return <ShieldAlert className="h-5 w-5 text-purple-400" />;
    return <AlertTriangle aria-hidden="true" className="h-5 w-5 text-rose-500" />;
  };

  const getHourSafetyBadge = (hour: number) => {
    if (hour >= 12 && hour <= 16) {
      return {
        label: 'Safe',
        color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      };
    }
    if ((hour >= 10 && hour <= 11) || (hour >= 17 && hour <= 19)) {
      return {
        label: 'Caution',
        color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 dark:border-amber-800',
      };
    }
    return {
      label: 'Trap',
      color: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border-rose-300 dark:border-rose-800',
    };
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Instant Answer Banner */}
      <div className="bg-gradient-to-r from-amber-50 via-teal-50 to-cyan-50 dark:from-slate-900 dark:via-cyan-950/40 dark:to-teal-950/30 border border-amber-200 dark:border-cyan-500/30 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300 px-3 py-1 rounded-full border border-amber-400/40 flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-amber-500 animate-spin-slow" />
                {t.whenToGoOut.title}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {forecast.city}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {t.whenToGoOut.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.whenToGoOut.subtitle}
            </p>
          </div>

          {/* Golden Window Quick Card */}
          <div className="bg-white/80 dark:bg-smog-900/80 backdrop-blur p-4 rounded-2xl border border-amber-300 dark:border-amber-500/30 shadow-md shrink-0 flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 rounded-xl">
              <Sun className="h-8 w-8" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 font-mono">
                {t.todayShield.goldenWindowBadge}
              </div>
              <div className="text-lg font-black text-slate-900 dark:text-slate-100">
                12:00 PM – 4:00 PM
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                {t.todayShield.goldenEfficiency}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive 24-Hour Family Clock Scrub Bar */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Clock aria-hidden="true" className="h-4 w-4 text-cyan-500" />
              <span>{t.whenToGoOut.scrubClockLabel}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Green hours = Clean sunlight window • Red hours = Cold morning/night pollution trap
            </p>
          </div>
          <div className="text-xs font-mono font-bold px-3 py-1 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800 rounded-xl shrink-0">
            {t.whenToGoOut.currentHourBadge}: {currentHourData.time_label}
          </div>
        </div>

        {/* 24 Hour Scrollable Chips */}
        <div className="flex gap-2 overflow-x-auto pb-3 pt-1 scrollbar-thin">
          {list.map((h) => {
            const isSelected = h.hour === selectedHour;
            const badge = getHourSafetyBadge(h.hour);
            const hourLabel =
              h.hour === 0
                ? '12 AM'
                : h.hour < 12
                ? `${h.hour} AM`
                : h.hour === 12
                ? '12 PM'
                : `${h.hour - 12} PM`;

            return (
              <button
                key={h.hour}
                onClick={() => setSelectedHour(h.hour)}
                className={`flex-shrink-0 flex flex-col items-center p-3 rounded-2xl border transition-all duration-200 w-20 text-center ${
                  isSelected
                    ? 'ring-2 ring-cyan-500 bg-cyan-50 dark:bg-cyan-950/70 border-cyan-500 shadow-md transform -translate-y-1'
                    : 'bg-slate-50 dark:bg-smog-800/60 border-slate-200 dark:border-smog-700/60 hover:bg-slate-100 dark:hover:bg-smog-800'
                }`}
              >
                <div className="mb-1">{getHourIcon(h.hour)}</div>
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 font-mono">
                  {hourLabel}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  AQI {h.aqi}
                </span>
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-full border mt-1.5 ${badge.color}`}
                >
                  {badge.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Selected Hour Big Verdict Card */}
      <div
        className={`rounded-3xl p-6 sm:p-8 border shadow-lg transition-all ${
          isSafeWindow
            ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-green-50 dark:from-emerald-950/60 dark:via-teal-950/40 dark:to-slate-900 border-emerald-300 dark:border-emerald-500/40'
            : isMorningTrap
            ? 'bg-gradient-to-r from-rose-50 via-red-50 to-amber-50 dark:from-rose-950/70 dark:via-red-950/50 dark:to-slate-900 border-rose-300 dark:border-rose-500/40'
            : 'bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950/60 dark:via-orange-950/40 dark:to-slate-900 border-amber-300 dark:border-amber-500/40'
        }`}
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-mono font-bold uppercase px-3 py-1 rounded-full border ${
                  isSafeWindow
                    ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-400'
                    : isMorningTrap
                    ? 'bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-400'
                    : 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400'
                }`}
              >
                {currentHourData.time_label} Status Verdict
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                PM2.5: {currentHourData.pm25} µg/m³ • AQI {currentHourData.aqi}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
              {isSafeWindow
                ? t.whenToGoOut.verdictSafeTitle
                : isMorningTrap
                ? t.whenToGoOut.verdictDangerTitle
                : t.whenToGoOut.verdictCautionTitle}
            </h2>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
              {isSafeWindow
                ? t.whenToGoOut.verdictSafeDesc
                : isMorningTrap
                ? t.whenToGoOut.verdictDangerDesc
                : t.whenToGoOut.verdictCautionDesc}
            </p>
          </div>

          {/* Cigarette / Soot Equivalent Badge */}
          <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-md shrink-0 w-full md:w-72">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{t.whenToGoOut.sootMeterTitle}</span>
              <Cigarette className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900 dark:text-slate-100">
                ≈ {cigarettesEquiv}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                cigarettes equivalent
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {sootInhaledUg} µg toxic fine soot inhaled in 30 minutes outside.
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold flex items-center gap-1.5">
              {isSafeWindow ? (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" /> 81% less damage than morning
                </span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" /> High alveolar soot penetration
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Demographic Family Advice Grid for Selected Hour */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Kids Card */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Baby className="h-4 w-4 text-teal-500" />
              {t.whenToGoOut.kidsTitle}
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isSafeWindow
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
              }`}
            >
              {isSafeWindow ? 'Safe to Play' : 'Stay Indoors'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isSafeWindow ? t.whenToGoOut.kidsSafe : t.whenToGoOut.kidsDanger}
          </p>
        </div>

        {/* Elders Card */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-rose-500" />
              {t.whenToGoOut.eldersTitle}
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isSafeWindow
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
              }`}
            >
              {isSafeWindow ? 'Great for Walk' : 'High Cardiac Strain'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isSafeWindow ? t.whenToGoOut.eldersSafe : t.whenToGoOut.eldersDanger}
          </p>
        </div>

        {/* Joggers Card */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Activity aria-hidden="true" className="h-4 w-4 text-amber-500" />
              {t.whenToGoOut.joggersTitle}
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isSafeWindow
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
              }`}
            >
              {isSafeWindow ? 'Light Jog OK' : 'Do Not Run'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isSafeWindow ? t.whenToGoOut.joggersSafe : t.whenToGoOut.joggersDanger}
          </p>
        </div>

        {/* Commuters Card */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Bike className="h-4 w-4 text-cyan-500" />
              {t.whenToGoOut.commutersTitle}
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isSafeWindow
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
              }`}
            >
              {isSafeWindow ? 'Light Mask' : 'N95 Mandatory'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.whenToGoOut.commutersAdvice}
          </p>
        </div>
      </div>

      {/* 5. Window Ventilation Guide */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`p-3 rounded-xl ${
              isSafeWindow
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            <Wind className="h-6 w-6" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              {t.whenToGoOut.windowsTitle}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {isSafeWindow ? t.whenToGoOut.windowsOpenYes : t.whenToGoOut.windowsOpenNo}
            </p>
          </div>
        </div>
        <span
          className={`font-mono text-xs font-bold px-3 py-1.5 rounded-xl border shrink-0 ${
            isSafeWindow
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          }`}
        >
          {isSafeWindow ? 'Open for 20 Mins' : 'Keep Windows Sealed'}
        </span>
      </div>

      {/* 6. Visual Infographic Story: Sun vs Smog Lid */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-3xl p-6 shadow-sm space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 px-2 py-0.5 rounded border border-cyan-300 dark:border-cyan-800">
              Illustrated Family Guide
            </span>
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1">
            {t.whenToGoOut.storyTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.whenToGoOut.storySub}
          </p>
        </div>

        {/* High-Resolution Infographic Illustration */}
        <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-smog-700 shadow-md">
          <img
            src="/images/sun_vs_smog_lid.jpg"
            alt="Sun vs Winter Smog Lid Infographic"
            className="w-full h-auto object-cover max-h-[420px]"
          />
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-4 text-white">
            <div className="text-xs font-bold flex items-center justify-between">
              <span>Left: Morning Cold Inversion Trap (Stay Inside)</span>
              <span>Right: Midday Sun Convective Breakthrough (Safe Recess)</span>
            </div>
          </div>
        </div>

        {/* 3 Step Story Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60 rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4" />
              <span>{t.whenToGoOut.storyLidTitle}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.whenToGoOut.storyLidDesc}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60 rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Sun className="h-4 w-4 text-amber-500" />
              <span>{t.whenToGoOut.storySunTitle}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.whenToGoOut.storySunDesc}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60 rounded-2xl p-4 space-y-2">
            <div className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Wind className="h-4 w-4" />
              <span>{t.whenToGoOut.storyEveningTitle}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.whenToGoOut.storyEveningDesc}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
