/**
 * @file header.tsx
 * @description Top navigation bar and command header for AtmoShieldAI.
 * Houses city geolocation selector, real-time AQI badge, language selector (6 languages),
 * light/dark theme toggle, live Google Cloud Run health status, and QA modal trigger.
 *
 * @module components/common/header
 * @version 1.2.0
 */

import React, { useState } from 'react';
import {
  Menu,
  Activity,
  Sun,
  Moon,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  PhoneCall,
  Languages,
  MapPin,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { AtmoShieldApiClient, BackendHealthStatus } from '../../services/api-client';
import { CITIES_CATALOG } from '../../types/cities';
import { useTranslation } from '../../i18n';
import { SupportedLanguage } from '../../i18n/types';

/**
 * Props contract for the Header component.
 */
interface HeaderProps {
  /** Currently selected urban metropolis city name. */
  city: string;
  /** Callback fired when user switches city from dropdown catalog. */
  onCityChange: (city: string) => void;
  /** Current ambient particulate Air Quality Index (AQI). */
  currentAqi: number;
  /** Current ambient PM2.5 concentration in ug/m3. */
  currentPm25: number;
  /** Live Google Cloud Run backend health status and latency telemetry. */
  health: BackendHealthStatus;
  /** Active dark/light theme state boolean. */
  isDark: boolean;
  /** Callback to toggle between light and dark UI themes. */
  onToggleTheme: () => void;
  /** Handler to open the In-App 6-gate QA verification modal. */
  onOpenTestModal: () => void;
  /** Optional handler to toggle mobile slide-over navigation menu. */
  onToggleMobileMenu?: () => void;
  /** Optional handler to trigger the Prana 3D Hologram Assistant. */
  onOpenHologram?: () => void;
}

/**
 * Header Functional Component.
 * Implements the global top bar with accessibility skip links, real-time AQI health metrics,
 * city and language selectors, and live cloud status indicators.
 *
 * @param props - HeaderProps configuration.
 * @returns Rendered JSX element for the application header.
 */
export const Header: React.FC<HeaderProps> = ({
  city,
  onCityChange,
  currentAqi,
  currentPm25,
  health,
  isDark,
  onToggleTheme,
  onOpenTestModal,
  onToggleMobileMenu,
  onOpenHologram,
}) => {
  const { t, language, setLanguage, languages } = useTranslation();
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const handleGpsDetect = () => {
    setGpsNotice(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice('Geolocation is not supported by your browser.');
      return;
    }
    setGpsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const forecast = await AtmoShieldApiClient.getDiurnalForecastByGps(
            pos.coords.latitude,
            pos.coords.longitude
          );
          if (forecast && forecast.city) {
            onCityChange(forecast.city);
          }
        } finally {
          setGpsDetecting(false);
        }
      },
      (err) => {
        setGpsDetecting(false);
        setGpsNotice(`Location detection failed: ${err.message}. Using current city.`);
      },
      { timeout: 8000 }
    );
  };

  const getAqiColor = (aqi: number) => {
    if (aqi <= 50) return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800';
    if (aqi <= 100) return 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800';
    if (aqi <= 200) return 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-800';
    if (aqi <= 300) return 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800';
    return 'text-rose-700 bg-rose-100 dark:bg-rose-950/80 border-rose-400 dark:border-rose-700';
  };

  const getAqiCategory = (aqi: number) => {
    if (aqi <= 50) return t.header.aqiGood || 'Good';
    if (aqi <= 100) return t.header.aqiModerate || 'Moderate';
    if (aqi <= 200) return t.header.aqiPoor || 'Poor';
    if (aqi <= 300) return t.header.aqiVeryPoor || 'Very Poor';
    return t.header.aqiSevere || 'Severe Smog';
  };

  // Group cities by region for neat dropdown display
  const metroCities = CITIES_CATALOG.filter((c) => c.region === 'Metro');
  const ncrNorthCities = CITIES_CATALOG.filter((c) => c.region === 'NCR & North');
  const centralWestCities = CITIES_CATALOG.filter((c) => c.region === 'Central & West');
  const southEastCities = CITIES_CATALOG.filter((c) => c.region === 'South & East');
  const globalCities = CITIES_CATALOG.filter((c) => c.region === 'Global');

  return (
    <header className="border-b border-slate-200 dark:border-smog-800 bg-white/95 dark:bg-smog-900/95 backdrop-blur sticky top-0 z-30 px-4 lg:px-8 py-2.5 transition-colors">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Mobile Toggle + City Selector */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onToggleMobileMenu && (
            <button
              onClick={onToggleMobileMenu}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-smog-800"
              aria-label="Toggle Navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase font-mono hidden md:inline">
              {t.header.locationLabel}
            </span>
            <select
              aria-label={t.header.locationLabel || 'Select City'}
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              className="text-xs font-bold bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 max-w-[170px] sm:max-w-[220px]"
            >
              <optgroup label={t.header.metroGroup || 'Metro Cities'}>
                {metroCities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.header.ncrGroup || 'NCR & North India (Smog Hotspots)'}>
                {ncrNorthCities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.header.westGroup || 'Central & Western Centers'}>
                {centralWestCities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.header.southGroup || 'Southern & Eastern Centers'}>
                {southEastCities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.header.globalGroup || 'Global Comparison Basins'}>
                {globalCities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </optgroup>
            </select>

            {/* GPS Auto-Detect Location Button */}
            <button
              onClick={handleGpsDetect}
              disabled={gpsDetecting}
              aria-label="Detect GPS location"
              className="p-1.5 rounded-xl bg-slate-100 dark:bg-smog-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 border border-slate-300 dark:border-smog-700 transition flex items-center gap-1 text-[11px] font-semibold"
              title="Detect my GPS coordinates & nearest airshed"
            >
              {gpsDetecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-500" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-cyan-500" />
              )}
              <span className="hidden xl:inline">GPS</span>
            </button>
          </div>
        </div>

        {/* Center: Live AQI Badge */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-xl border text-xs font-semibold ${getAqiColor(
              currentAqi
            )}`}
          >
            <Activity aria-hidden="true" className="h-3.5 w-3.5 animate-pulse shrink-0" />
            <span className="font-bold">AQI {currentAqi}</span>
            <span className="hidden sm:inline opacity-80">({getAqiCategory(currentAqi)})</span>
            <span className="border-l border-current/30 pl-2 font-mono text-[11px] hidden md:inline">
              PM2.5: {currentPm25} µg/m³
            </span>
          </div>

          <div
            className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-mono border ${
              health.online
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
            }`}
          >
            {health.online ? (
              <CheckCircle2 aria-hidden="true" className="h-3 w-3 text-emerald-500" />
            ) : (
              <AlertTriangle aria-hidden="true" className="h-3 w-3 text-amber-500" />
            )}
            <span>{health.online ? t.nav.physicistLive : t.nav.simulationMode}</span>
          </div>
        </div>

        {/* Right: Language Selector + Theme Toggle + SOS */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Pan-Indian Language Dropdown */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-xl px-2 py-1">
            <Languages className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
            <select
              aria-label={t.header.selectLanguage || 'Select Language'}
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="text-xs font-bold bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer pr-1"
              title={t.header.selectLanguage}
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code} className="bg-white dark:bg-smog-900 text-slate-900 dark:text-slate-100">
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
          </div>

          {/* Prana 3D Hologram Assistant Trigger */}
          {onOpenHologram && (
            <button
              onClick={onOpenHologram}
              aria-label="Open Prana 3D Hologram Assistant"
              className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 via-indigo-600 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-xl shadow-sm transition active:scale-95 border border-cyan-400/30"
              title="Open Prana 3D Hologram Elder Assistant (Gemini 2.5 Flash Live)"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-200 animate-pulse" />
              <span className="hidden sm:inline">Prana 3D</span>
            </button>
          )}

          {/* QA Gates Audit Button */}
          <button
            onClick={onOpenTestModal}
            className="hidden lg:flex items-center gap-1.5 bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-sm transition active:scale-95"
            title={t.header.auditButton}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t.header.auditButton}</span>
          </button>

          {/* SOS Ambulance */}
          <a
            href="tel:108"
            aria-label={t.header.sosTooltip || 'Emergency Ambulance 108'}
            className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 transition shrink-0"
            title={t.header.sosTooltip}
          >
            <PhoneCall className="h-4 w-4" />
          </a>

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            aria-label={t.header.themeToggle}
            className="p-2 rounded-xl bg-slate-100 dark:bg-smog-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-smog-700 transition shrink-0"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-800" />
            )}
          </button>
        </div>
      </div>
      {gpsNotice && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="mt-2 flex items-center justify-between rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-200"
        >
          <span>{gpsNotice}</span>
          <button
            type="button"
            onClick={() => setGpsNotice(null)}
            className="ml-3 font-bold underline"
            aria-label="Dismiss location notice"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
};
