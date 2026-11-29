/**
 * @file settings-view.tsx
 * @description Household Profile, City Geolocation, and Notification Settings View.
 * Configures household demographic metadata, housing construction types (air tightness),
 * urban neighborhood sensors, and WhatsApp/SMS alert preferences.
 *
 * @module components/views/settings-view
 * @version 1.2.0
 */

import React, { useState } from 'react';
import { Settings as SettingsIcon, MapPin, Home, Users, Bell, Save, Check } from 'lucide-react';
import { FamilyProfile } from '../../types';
import { AtmoShieldApiClient } from '../../services/api-client';
import { CITIES_CATALOG } from '../../types/cities';
import { useTranslation } from '../../i18n';

/**
 * Props contract for the SettingsView component.
 */
interface SettingsViewProps {
  /** Current family profile state. */
  family: FamilyProfile;
  /** Callback fired to persist updated family profile. */
  onUpdateFamily: (updated: FamilyProfile) => void;
  /** Current city name. */
  city: string;
  /** Callback fired when user switches city location. */
  onCityChange: (newCity: string) => void;
}

/**
 * SettingsView Functional Component.
 * Form controls allowing users to customize household name, urban district neighborhood,
 * dwelling type (apartment vs standalone villa), and notification delivery toggles.
 *
 * @param props - SettingsViewProps configuration.
 * @returns Rendered JSX element for the Settings view.
 */
export const SettingsView: React.FC<SettingsViewProps> = ({
  family,
  onUpdateFamily,
  city,
  onCityChange,
}) => {
  const { t } = useTranslation();
  const [householdName, setHouseholdName] = useState(family.household_name || 'The Sharma Family');
  const [neighborhood, setNeighborhood] = useState(family.neighborhood || 'Anand Vihar');
  const [selectedCity, setSelectedCity] = useState(city);
  const [housingType, setHousingType] = useState('apartment');
  const [whatsappAlerts, setWhatsappAlerts] = useState(true);
  const [morningAlerts, setMorningAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  const neighborhoods = [
    'Anand Vihar',
    'Connaught Place',
    'Rohini',
    'Dwarka',
    'Noida Sector 62',
    'Gurugram Cyber City',
    'Old Delhi / Chandni Chowk',
  ];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCity !== city) {
      onCityChange(selectedCity);
    }
    const updated: FamilyProfile = {
      ...family,
      household_name: householdName,
      neighborhood,
      city: selectedCity,
    };
    onUpdateFamily(updated);
    await AtmoShieldApiClient.saveFamilyProfile(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-100 via-cyan-50 to-slate-100 dark:from-slate-900 dark:via-cyan-950/30 dark:to-slate-900 border border-slate-300 dark:border-smog-800 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono uppercase bg-cyan-100 dark:bg-cyan-900/80 text-cyan-800 dark:text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-300 dark:border-cyan-700 font-bold flex items-center gap-1">
            <SettingsIcon className="h-3.5 w-3.5 text-cyan-500" />
            {t.settings.title}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {family.family_id}
          </span>
        </div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
          {t.settings.title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
          {t.settings.subtitle}
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Location & Housing Envelope */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-cyan-500" />
            City & Neighborhood Profile
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="household-name-input"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Household Surname / Moniker
              </label>
              <input
                id="household-name-input"
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-smog-700 bg-white dark:bg-smog-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="target-city-select"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Target Pilot City
              </label>
              <select
                id="target-city-select"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-smog-700 bg-white dark:bg-smog-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {CITIES_CATALOG.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="neighborhood-select"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Neighborhood / Air Shed
              </label>
              <select
                id="neighborhood-select"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-smog-700 bg-white dark:bg-smog-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {neighborhoods.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Home aria-hidden="true" className="h-4 w-4 text-emerald-500" />
              <span>Residential Envelope Type</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'apartment', label: 'Multi-Storey Apartment', sub: 'Standard window drafts' },
                { id: 'independent', label: 'Independent House / Ground Floor', sub: 'Higher road dust ingress' },
                { id: 'villa', label: 'Villa / Large Envelope', sub: 'Multiple ventilation zones' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  aria-pressed={housingType === opt.id}
                  onClick={() => setHousingType(opt.id)}
                  className={`cursor-pointer p-3 rounded-xl border text-left transition focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    housingType === opt.id
                      ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/30'
                      : 'border-slate-200 dark:border-smog-700 hover:bg-slate-50 dark:hover:bg-smog-800'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">{opt.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section 2: Family Health Members List */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users aria-hidden="true" className="h-4 w-4 text-rose-500" />
              Protected Family Members ({family.members?.length || 4} Members)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(family.members || []).map((m) => (
              <div
                key={m.member_id}
                className="p-3 rounded-xl border border-slate-200 dark:border-smog-800 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">{m.name}</div>
                  <div className="text-[10px] text-slate-400">
                    Age {m.age} • {m.has_asthma ? 'Asthma' : m.has_cardiac ? 'Cardiac/BP' : m.age < 5 ? 'Preschool' : 'Adult'}
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-smog-800 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">
                  {m.vulnerability_factor}x Factor
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Daily Alerts & Notifications */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-500" />
            Family Notification Triggers
          </h3>

          <div className="space-y-2">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-smog-800 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Golden Sun Window Alert (11:30 AM Daily)
                </div>
                <div className="text-[10px] text-slate-400">
                  WhatsApp notification when afternoon clean-air window opens for safe kid playtime.
                </div>
              </div>
              <input
                type="checkbox"
                checked={whatsappAlerts}
                onChange={(e) => setWhatsappAlerts(e.target.checked)}
                className="h-4 w-4 text-cyan-600 rounded focus:ring-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-smog-800 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Morning Severe Smog Lid Alert (06:00 AM)
                </div>
                <div className="text-[10px] text-slate-400">
                  Notification warning grandparents and runners to stay indoors during thermal entrapment.
                </div>
              </div>
              <input
                type="checkbox"
                checked={morningAlerts}
                onChange={(e) => setMorningAlerts(e.target.checked)}
                className="h-4 w-4 text-cyan-600 rounded focus:ring-cyan-500"
              />
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-emerald-600 hover:from-cyan-600 hover:to-emerald-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md transition active:scale-95"
          >
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            <span>{saved ? (t.settings?.savedSuccess || 'Household Profile Saved!') : (t.settings?.saveBtn || 'Save & Sync Settings')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
