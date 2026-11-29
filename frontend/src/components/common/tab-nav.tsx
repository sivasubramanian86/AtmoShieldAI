/**
 * @file tab-nav.tsx
 * @description Horizontal secondary tab navigation bar for AtmoShieldAI.
 * Renders interactive category tabs for Chronometer, Family Radar, Routine Shifter,
 * IAQ Studio, and Impact Ledger with responsive labels, icons, and i18n support.
 *
 * @module components/common/tab-nav
 * @version 1.2.0
 */

import React from 'react';
import { Clock, Users, ArrowRightLeft, Wind, Award } from 'lucide-react';
import { useTranslation } from '../../i18n';

/**
 * Identifier union for the secondary navigable tabs.
 */
export type NavTabId = 'chronometer' | 'family-radar' | 'routine-shifter' | 'iaq-studio' | 'impact-ledger';

/**
 * Props contract for the TabNav component.
 */
interface TabNavProps {
  /** Currently active tab identifier. */
  activeTab: NavTabId;
  /** Callback fired when user activates a tab. */
  onTabChange: (tab: NavTabId) => void;
}

/**
 * Tab item definition for internal rendering.
 */
interface TabItem {
  /** Target tab identifier. */
  id: NavTabId;
  /** Primary label displayed on the tab. */
  label: string;
  /** Secondary subtitle describing tab functionality. */
  sublabel: string;
  /** Icon component associated with the tab. */
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * TabNav Functional Component.
 * Provides a responsive horizontal sub-navigation bar with glassmorphic styling,
 * high-contrast active states, and localized text.
 *
 * @param props - TabNavProps containing activeTab and onTabChange callback.
 * @returns Rendered JSX navigation element.
 */
export const TabNav: React.FC<TabNavProps> = ({ activeTab, onTabChange }) => {
  const { t } = useTranslation();

  const tabs: TabItem[] = [
    {
      id: 'chronometer',
      label: t.tabNav?.chronometerLabel || 'Chronometer',
      sublabel: t.tabNav?.chronometerSub || 'Diurnal 24h & Inversion Curve',
      icon: Clock,
    },
    {
      id: 'family-radar',
      label: t.tabNav?.familyRadarLabel || 'Family Radar',
      sublabel: t.tabNav?.familyRadarSub || 'Demographics & Inhalation',
      icon: Users,
    },
    {
      id: 'routine-shifter',
      label: t.tabNav?.routineShifterLabel || 'Routine Shifter',
      sublabel: t.tabNav?.routineShifterSub || 'Clean-Air Valley Scheduling',
      icon: ArrowRightLeft,
    },
    {
      id: 'iaq-studio',
      label: t.tabNav?.iaqStudioLabel || 'IAQ Studio',
      sublabel: t.tabNav?.iaqStudioSub || 'Corsi-Rosenthal Box Purifier',
      icon: Wind,
    },
    {
      id: 'impact-ledger',
      label: t.tabNav?.impactLedgerLabel || 'Impact Ledger',
      sublabel: t.tabNav?.impactLedgerSub || 'SHA-256 Receipt & Cigarettes',
      icon: Award,
    },
  ];

  return (
    <nav
      aria-label="Secondary feature views"
      className="border-b border-slate-200 dark:border-smog-800 bg-slate-100/60 dark:bg-smog-900/60 backdrop-blur px-4 lg:px-8 py-2"
    >
      <div className="max-w-7xl mx-auto flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              aria-selected={isActive}
              role="tab"
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-left transition whitespace-nowrap ${
                isActive
                  ? 'bg-white dark:bg-smog-800 text-cyan-600 dark:text-cyan-400 shadow-sm border border-slate-200 dark:border-smog-700 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-smog-800/50'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg ${
                  isActive
                    ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400'
                    : 'bg-slate-200/70 dark:bg-smog-700/60 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold leading-tight">{tab.label}</div>
                <div className="text-[10px] opacity-75 font-normal leading-none mt-0.5 hidden md:block">
                  {tab.sublabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
