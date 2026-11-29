/**
 * @file App.tsx
 * @description Root Single Page Application (SPA) Component for AtmoShieldAI.
 * Manages global application state (active tab, selected city, dark/light theme,
 * diurnal forecasts, family demographic profiles, routine optimization plans,
 * backend health polling, and live audio/hologram assistants).
 *
 * @module App
 * @version 1.2.0
 */

import React, { useState, useEffect } from 'react';
import { ErrorBoundary } from './components/common/error-boundary';
import { Sidebar } from './components/common/sidebar';
import { Header } from './components/common/header';
import { TodayFamilyShieldView } from './components/views/today-family-shield-view';
import { ChronometerView } from './components/views/chronometer-view';
import { FamilyRadarView } from './components/views/family-radar-view';
import { RoutineShifterView } from './components/views/routine-shifter-view';
import { IAQStudioView } from './components/views/iaq-studio-view';
import { ImpactLedgerView } from './components/views/impact-ledger-view';
import { FAQView } from './components/views/faq-view';
import { EmergencyGuideView } from './components/views/emergency-guide-view';
import { SettingsView } from './components/views/settings-view';
import { QATestRunnerModal } from './components/views/qa-test-runner-modal';
import {
  PranaHologramAssistant,
  PranaFloatingOrbButton,
} from './components/common/prana-hologram-assistant';
import {
  MOCK_DIURNAL_FORECAST,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_ROUTINE_PLAN,
  MOCK_VERIFIED_RECEIPT,
  getRegionalFamilyProfile,
} from './services/mock-data';
import { AtmoShieldApiClient, BackendHealthStatus } from './services/api-client';
import {
  DailyActivity,
  DiurnalForecast,
  FamilyProfile,
  IAQRecommendation,
  NavTabId,
  RoutineOptimizationPlan,
  VerifiedImpactReceipt,
} from './types';

/**
 * App Root Component.
 * Orchestrates navigation, theme persistence, live Cloud Run health synchronization,
 * and renders the active feature view inside the responsive shell layout.
 *
 * @returns Root application JSX element.
 */
export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTabId>('today-shield');
  const [city, setCity] = useState<string>(() => {
    return localStorage.getItem('atmoshield_city') || 'New Delhi';
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('atmoshield_theme');
    if (saved) return saved === 'dark';
    return true; // default to dark mode
  });
  const [isTestModalOpen, setIsTestModalOpen] = useState<boolean>(false);
  const [isHologramOpen, setIsHologramOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Core state
  const [forecast, setForecast] = useState<DiurnalForecast>(MOCK_DIURNAL_FORECAST);
  const [family, setFamily] = useState<FamilyProfile>(() => {
    return getRegionalFamilyProfile(localStorage.getItem('atmoshield_city') || 'New Delhi');
  });
  const [plan, setPlan] = useState<RoutineOptimizationPlan>(MOCK_ROUTINE_PLAN);
  const [iaqRecommendation, setIaqRecommendation] = useState<IAQRecommendation>(MOCK_IAQ_RECOMMENDATION);
  const [receipt, setReceipt] = useState<VerifiedImpactReceipt>(MOCK_VERIFIED_RECEIPT);

  const [health, setHealth] = useState<BackendHealthStatus>({
    online: false,
    service: 'Checking...',
    timestamp: new Date().toISOString(),
    latencyMs: 0,
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Sync dark class on document and persist to localStorage
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('atmoshield_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('atmoshield_theme', 'light');
    }
  }, [isDark]);

  // Initial data load and health check
  useEffect(() => {
    let mounted = true;

    const checkBackend = async () => {
      const status = await AtmoShieldApiClient.checkHealth();
      if (!mounted) return;
      setHealth(status);

      if (status.online) {
        // Hydrate from live backend
        try {
          const liveForecast = await AtmoShieldApiClient.getDiurnalForecast(city);
          if (mounted && liveForecast) setForecast(liveForecast);
        } catch {
          // Keep mock
        }
      }
    };

    checkBackend();
    const timer = setInterval(checkBackend, 15000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [city]);

  // Handle City Change
  const handleCityChange = async (newCity: string) => {
    setErrorBanner(null);
    setCity(newCity);
    localStorage.setItem('atmoshield_city', newCity);
    const regionalFamily = getRegionalFamilyProfile(newCity);
    setFamily(regionalFamily);
    try {
      const updatedForecast = await AtmoShieldApiClient.getDiurnalForecast(newCity);
      setForecast(updatedForecast);
    } catch {
      setErrorBanner(`Unable to refresh forecast for ${newCity}. Retaining local physical model.`);
    }
  };

  // Optimize Routines
  const handleOptimizeRoutines = async (activities: DailyActivity[]) => {
    setLoading(true);
    setErrorBanner(null);
    try {
      await AtmoShieldApiClient.saveFamilyProfile(family);
      const updatedPlan = await AtmoShieldApiClient.optimizeRoutines(family.family_id, activities);
      setPlan(updatedPlan);

      const updatedReceipt = await AtmoShieldApiClient.issueImpactReceipt(family.family_id, updatedPlan);
      setReceipt(updatedReceipt);
    } catch {
      setErrorBanner('Routine optimization failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  // Run IAQ Audit
  const handleRunIAQAudit = async (params: {
    room_name: string;
    area_sqft: number;
    ceiling_height_ft: number;
    draft_risk: string;
    budget_inr: number;
    vulnerability_weight: number;
  }) => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const updatedRec = await AtmoShieldApiClient.auditRoomIaq(params);
      setIaqRecommendation(updatedRec);
    } catch {
      setErrorBanner('IAQ physics audit failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const currentHour = new Date().getHours();
  const telemetryList = forecast?.hourly_forecast || forecast?.hourly || [];
  const currentTelemetry =
    telemetryList.find((h) => h.hour === currentHour) ||
    telemetryList[14] ||
    telemetryList[0] || {
      hour: currentHour,
      time_label: `${currentHour}:00`,
      pm25: 120,
      pm10: 180,
      aqi: 150,
      temperature_c: 20,
      humidity_pct: 60,
      boundary_layer_height_m: 800,
      inversion_risk: 'moderate' as const,
      dispersion_index: 60,
      is_inversion_hazard: false,
      is_convective_valley: true,
    };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-smog-950 text-slate-900 dark:text-slate-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-cyan-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-xl focus:font-bold"
      >
        Skip to main content
      </a>
      {/* Persistent Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        health={health}
        onOpenTestModal={() => setIsTestModalOpen(true)}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area (offset by sidebar on desktop) */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72 transition-all">
        {/* Top Header */}
        <Header
          city={city}
          onCityChange={handleCityChange}
          currentAqi={currentTelemetry.aqi}
          currentPm25={currentTelemetry.pm25}
          health={health}
          isDark={isDark}
          onToggleTheme={() => setIsDark(!isDark)}
          onOpenTestModal={() => setIsTestModalOpen(true)}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onOpenHologram={() => setIsHologramOpen(true)}
        />

        {/* View Routing */}
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            {errorBanner && (
              <div
                role="alert"
                className="mb-4 flex items-center justify-between rounded-xl border border-rose-400/50 bg-rose-950/70 px-4 py-2.5 text-xs text-rose-200"
              >
                <span>{errorBanner}</span>
                <button
                  onClick={() => setErrorBanner(null)}
                  className="font-bold underline ml-4"
                  aria-label="Dismiss error banner"
                >
                  Dismiss
                </button>
              </div>
            )}
            {activeTab === 'today-shield' && (
              <TodayFamilyShieldView
                forecast={forecast}
                family={family}
                plan={plan}
                onNavigateTab={setActiveTab}
                city={city}
                onOpenHologram={() => setIsHologramOpen(true)}
              />
            )}

            {(activeTab === 'when-to-go-out' || activeTab === 'chronometer') && (
              <ChronometerView forecast={forecast} />
            )}

            {activeTab === 'family-radar' && (
              <FamilyRadarView family={family} onUpdateFamily={setFamily} />
            )}

            {activeTab === 'routine-shifter' && (
              <RoutineShifterView
                plan={plan}
                onOptimize={handleOptimizeRoutines}
                loading={loading}
              />
            )}

            {activeTab === 'iaq-studio' && (
              <IAQStudioView
                recommendation={iaqRecommendation}
                onRunAudit={handleRunIAQAudit}
                loading={loading}
              />
            )}

            {activeTab === 'impact-ledger' && <ImpactLedgerView receipt={receipt} />}

            {activeTab === 'faq' && <FAQView />}

            {activeTab === 'emergency' && <EmergencyGuideView />}

            {activeTab === 'settings' && (
              <SettingsView
                family={family}
                onUpdateFamily={setFamily}
                city={city}
                onCityChange={handleCityChange}
              />
            )}
          </ErrorBoundary>
        </main>

        {/* Footer */}
        <footer role="contentinfo" className="border-t border-slate-200 dark:border-smog-800 bg-white dark:bg-smog-900 px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">AtmoShieldAI</span>
              <span>•</span>
              <span>PromptWars Challenge 6: Urban Air Quality Assistant</span>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
              <span>Google Stitch MCP Design</span>
              <span>•</span>
              <span>ICRP 66 Respiratory Model</span>
              <span>•</span>
              <span>Corsi-Rosenthal Physics</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Evaluator QA Test Modal */}
      <QATestRunnerModal isOpen={isTestModalOpen} onClose={() => setIsTestModalOpen(false)} />

      {/* Prana 3D Hologram Assistant & Floating Ambient Orb */}
      <PranaHologramAssistant
        city={city}
        isOpen={isHologramOpen}
        onClose={() => {
          setIsHologramOpen(false);
          try {
            localStorage.setItem('atmoshield_welcome_seen', 'true');
          } catch {
            // Storage unavailable
          }
        }}
        onNavigateTab={(tab) => setActiveTab(tab as NavTabId)}
      />
      <PranaFloatingOrbButton onOpen={() => setIsHologramOpen(true)} />
    </div>
  );
};
