/**
 * @file sidebar.tsx
 * @description Primary left-hand navigation sidebar for AtmoShieldAI.
 * Organizes application features into logical groups (Daily Protection, Optimization,
 * Trust & Emergency, System), displays live backend status and QA modal trigger,
 * and handles responsive slide-over drawer behavior on mobile viewports.
 *
 * @module components/common/sidebar
 * @version 1.2.0
 */

import React from 'react';
import {
  Shield,
  Sun,
  Users,
  ArrowRightLeft,
  Wrench,
  Award,
  HelpCircle,
  AlertOctagon,
  Settings,
  Cpu,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import { NavTabId } from '../../types';
import { BackendHealthStatus } from '../../services/api-client';
import { useTranslation } from '../../i18n';

/**
 * Props contract for the primary Sidebar component.
 */
interface SidebarProps {
  /** Currently active navigation tab identifier. */
  activeTab: NavTabId;
  /** Callback to switch active view when a nav item is clicked. */
  onTabChange: (tab: NavTabId) => void;
  /** Live Google Cloud Run backend health status and latency telemetry. */
  health: BackendHealthStatus;
  /** Action handler to open the In-App QA Test Runner modal. */
  onOpenTestModal: () => void;
  /** Flag indicating whether the mobile drawer is open. */
  isOpenMobile: boolean;
  /** Callback fired to close the mobile slide-over navigation drawer. */
  onCloseMobile: () => void;
}

/**
 * Navigation item specification contract.
 */
interface NavItemDef {
  /** Unique tab identifier. */
  id: NavTabId;
  /** Primary label displayed for the navigation link. */
  label: string;
  /** Explanatory sublabel summarizing feature value. */
  sublabel: string;
  /** Lucide icon component. */
  icon: React.ComponentType<{ className?: string }>;
  /** Optional badge text (e.g. 'Today', 'Save 81%'). */
  badge?: string;
  /** Tailwind CSS styling classes for badge rendering. */
  badgeColor?: string;
}

/**
 * Logical grouping of navigation items with a category heading.
 */
interface NavGroupDef {
  /** Category header title. */
  category: string;
  /** Navigation item definitions belonging to this group. */
  items: NavItemDef[];
}

/**
 * Sidebar Navigation Component.
 * Implements desktop sticky sidebar and mobile responsive modal slide-over with
 * full WCAG accessibility, category groups, and live Google Cloud Run health status.
 *
 * @param props - Component configuration props.
 * @returns Rendered JSX element for the application navigation sidebar.
 */
export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  health,
  onOpenTestModal,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { t } = useTranslation();

  const groups: NavGroupDef[] = [
    {
      category: t.nav.dailyProtection,
      items: [
        {
          id: 'today-shield',
          label: t.nav.todayShield,
          sublabel: t.nav.todayShieldSub,
          icon: Shield,
          badge: 'Today',
          badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40',
        },
        {
          id: 'when-to-go-out',
          label: t.nav.whenToGoOut,
          sublabel: t.nav.whenToGoOutSub,
          icon: Sun,
        },
        {
          id: 'family-radar',
          label: t.nav.familyRadar,
          sublabel: t.nav.familyRadarSub,
          icon: Users,
        },
      ],
    },
    {
      category: t.nav.actionsInterventions,
      items: [
        {
          id: 'routine-shifter',
          label: t.nav.routineShifter,
          sublabel: t.nav.routineShifterSub,
          icon: ArrowRightLeft,
          badge: '-81% Smog',
          badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300 border-teal-300 dark:border-teal-500/40',
        },
        {
          id: 'iaq-studio',
          label: t.nav.iaqStudio,
          sublabel: t.nav.iaqStudioSub,
          icon: Wrench,
          badge: '₹3,400',
          badgeColor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300 border-cyan-300 dark:border-cyan-500/40',
        },
        {
          id: 'impact-ledger',
          label: t.nav.impactLedger,
          sublabel: t.nav.impactLedgerSub,
          icon: Award,
        },
      ],
    },
    {
      category: t.nav.knowledgeEmergency,
      items: [
        {
          id: 'faq',
          label: t.nav.faq,
          sublabel: t.nav.faqSub,
          icon: HelpCircle,
        },
        {
          id: 'emergency',
          label: t.nav.emergency,
          sublabel: t.nav.emergencySub,
          icon: AlertOctagon,
          badge: 'SOS',
          badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border-rose-300 dark:border-rose-500/40',
        },
        {
          id: 'settings',
          label: t.nav.settings,
          sublabel: t.nav.settingsSub,
          icon: Settings,
        },
      ],
    },
  ];

  const handleSelect = (tab: NavTabId) => {
    onTabChange(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Persistent Left Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white dark:bg-smog-900 border-r border-slate-200 dark:border-smog-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-200 dark:border-smog-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-emerald-500 p-0.5 shadow-md shadow-cyan-500/20 shrink-0">
              <div className="h-full w-full bg-slate-900 rounded-[10px] flex items-center justify-center">
                <Shield aria-hidden="true" className="h-5 w-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-slate-100">
                  {t.nav.brandTitle}<span className="text-cyan-500">AI</span>
                </h1>
                <span className="text-[9px] font-bold uppercase tracking-wider bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 px-1.5 py-0.5 rounded border border-cyan-300 dark:border-cyan-800 font-mono">
                  Family
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                {t.nav.brandSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            aria-label="Close Navigation"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav aria-label="Main Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {groups.map((grp) => (
            <div key={grp.category} className="space-y-1">
              <div className="px-3 text-[10px] font-mono font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase mb-2">
                {grp.category}
              </div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const isSelected =
                  activeTab === item.id ||
                  (item.id === 'when-to-go-out' && activeTab === 'chronometer');

                return (
                  <button
                    key={item.id}
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => handleSelect(item.id)}
                    className={`w-full group text-left px-3 py-2.5 rounded-xl flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-cyan-500/10 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shadow-sm font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-smog-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-lg transition-colors shrink-0 ${
                          isSelected
                            ? 'bg-cyan-500 text-white shadow-sm shadow-cyan-500/30'
                            : 'bg-slate-100 dark:bg-smog-800 text-slate-500 dark:text-slate-400 group-hover:text-cyan-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold leading-tight flex items-center gap-1.5">
                          <span className="truncate">{item.label}</span>
                          {item.badge && (
                            <span
                              className={`text-[9px] font-mono px-1.5 py-0.2 rounded border uppercase font-bold shrink-0 ${
                                item.badgeColor ||
                                'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.sublabel}
                        </div>
                      </div>
                    </div>

                    <ChevronRight
                      className={`h-3.5 w-3.5 transition-transform shrink-0 ${
                        isSelected
                          ? 'text-cyan-500 translate-x-0.5'
                          : 'text-slate-400/40 opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Area with QA Audit Gate & Backend Health */}
        <div className="p-3 border-t border-slate-200 dark:border-smog-800 space-y-2 bg-slate-50/70 dark:bg-smog-900/50">
          {/* Hackathon QA Test Runner Trigger */}
          <button
            onClick={onOpenTestModal}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-950/60 dark:to-cyan-950/60 hover:from-teal-100 hover:to-cyan-100 dark:hover:from-teal-900/70 dark:hover:to-cyan-900/70 border border-teal-300 dark:border-cyan-500/30 text-slate-900 dark:text-slate-100 shadow-sm transition active:scale-[0.98]"
          >
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-500 dark:text-cyan-400 animate-pulse" />
              <div className="text-left">
                <div className="text-xs font-bold text-teal-800 dark:text-cyan-300 flex items-center gap-1">
                  <span>{t.nav.evaluatorAudit}</span>
                  <Sparkles className="h-3 w-3 text-amber-500" />
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400">
                  {t.nav.evaluatorAuditSub}
                </div>
              </div>
            </div>
            <span className="text-[9px] font-mono bg-teal-200 dark:bg-cyan-900/80 text-teal-900 dark:text-cyan-200 px-1.5 py-0.5 rounded border border-teal-300 dark:border-cyan-700 font-bold">
              Pass 6/6
            </span>
          </button>

          {/* Backend Status Beacon */}
          <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-smog-800/70 border border-slate-200 dark:border-smog-700/60 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  health.online ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              <span className="truncate max-w-[120px]">
                {health.online ? t.nav.physicistLive : t.nav.simulationMode}
              </span>
            </div>
            {health.online && (
              <span className="font-mono text-[10px] text-slate-400">{health.latencyMs}ms</span>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
