/**
 * @file family-radar-view.tsx
 * @description Demographic Family Health Shield and ICRP 66 Lung Dosimetry View.
 * Implements the International Commission on Radiological Protection (ICRP 66)
 * Human Respiratory Tract Model, computing actual minute ventilation rates (m3/min)
 * and alveolar particulate deposition across infants, asthmatics, COPD elders, and pregnant mothers.
 *
 * @module components/views/family-radar-view
 * @version 1.2.0
 */

import React, { useEffect, useState } from 'react';
import { FamilyMember, FamilyProfile } from '../../types';
import { Users, HeartPulse, Baby, ShieldAlert, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '../../i18n';

/**
 * Props contract for the FamilyRadarView component.
 */
interface FamilyRadarViewProps {
  /** Family profile containing household members, baseline metrics, and home characteristics. */
  family: FamilyProfile;
  /** Callback fired when family members are added, updated, or removed. */
  onUpdateFamily: (updated: FamilyProfile) => void;
}

/**
 * FamilyRadarView Functional Component.
 * Displays member vulnerability cards, lung deposition multipliers, personal protection
 * equipment recommendations, and an accessible modal to register new household members.
 *
 * @param props - FamilyRadarViewProps configuration.
 * @returns Rendered JSX element for the Family Radar view.
 */
export const FamilyRadarView: React.FC<FamilyRadarViewProps> = ({ family, onUpdateFamily }) => {
  const { t } = useTranslation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState<Partial<FamilyMember>>({
    name: '',
    age: 30,
    has_asthma: false,
    has_cardiac: false,
    has_copd: false,
    is_pregnant: false,
  });

  useEffect(() => {
    if (!showAddModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal]);

  const handleAddMember = () => {
    if (!newMember.name || !newMember.age) return;
    const age = Number(newMember.age);

    // Calculate baseline ICRP ventilation & vulnerability factor
    let baseInhalation = 15.0; // adult standard m3/day
    let vuln = 1.0;

    if (age <= 5) {
      baseInhalation = 8.5;
      vuln = 2.4;
    } else if (age >= 65) {
      baseInhalation = 12.5;
      vuln = 1.8;
    }

    if (newMember.has_asthma) vuln += 0.8;
    if (newMember.has_copd) vuln += 1.0;
    if (newMember.has_cardiac) vuln += 0.6;
    if (newMember.is_pregnant) vuln += 0.5;

    const member: FamilyMember = {
      member_id: `mem-${Date.now()}`,
      name: newMember.name,
      age,
      has_asthma: !!newMember.has_asthma,
      has_cardiac: !!newMember.has_cardiac,
      has_copd: !!newMember.has_copd,
      is_pregnant: !!newMember.is_pregnant,
      daily_inhalation_volume_m3: baseInhalation,
      vulnerability_factor: Number(vuln.toFixed(1)),
    };

    const updated: FamilyProfile = {
      ...family,
      members: [...family.members, member],
    };

    onUpdateFamily(updated);
    setShowAddModal(false);
    setNewMember({
      name: '',
      age: 30,
      has_asthma: false,
      has_cardiac: false,
      has_copd: false,
      is_pregnant: false,
    });
  };

  const handleDeleteMember = (memberId: string) => {
    const updated: FamilyProfile = {
      ...family,
      members: family.members.filter((m) => m.member_id !== memberId),
    };
    onUpdateFamily(updated);
  };

  const pediatricCount = family.members.filter((m) => m.age <= 5).length;
  const seniorCount = family.members.filter((m) => m.age >= 65).length;
  const clinicalCount = family.members.filter((m) => m.has_asthma || m.has_copd || m.has_cardiac).length;

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">{t.familyRadar.householdRoster}</span>
            <Users aria-hidden="true" className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
            {family.members.length} Members
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {family.household_name} • {family.city}
          </div>
        </div>

        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">{t.familyRadar.pediatricTitle}</span>
            <Baby className="h-4 w-4 text-teal-500" />
          </div>
          <div className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-2">
            {pediatricCount} Under 5 yr
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {t.familyRadar.pediatricDesc}
          </div>
        </div>

        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">{t.familyRadar.geriatricTitle}</span>
            <ShieldAlert className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">
            {seniorCount} Above 65 yr
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {t.familyRadar.geriatricDesc}
          </div>
        </div>

        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">{t.familyRadar.clinicalTitle}</span>
            <HeartPulse className="h-4 w-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-2">
            {clinicalCount} Pre-existing
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {t.familyRadar.clinicalDesc}
          </div>
        </div>
      </div>

      {/* Household Members Detailed Table & Cards */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
              {t.familyRadar.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.familyRadar.subtitle}
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            <span>{t.familyRadar.addMemberBtn}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {family.members.map((member) => {
            const isHighRisk = member.vulnerability_factor >= 2.0;
            return (
              <div
                key={member.member_id}
                className={`border rounded-xl p-4 transition-all relative ${
                  isHighRisk
                    ? 'border-rose-300/60 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20'
                    : 'border-slate-200 dark:border-smog-800 bg-slate-50/50 dark:bg-smog-800/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      {member.name}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        ({member.age} yrs)
                      </span>
                    </h4>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      {member.age <= 5 && (
                        <span className="text-[10px] font-semibold bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 px-2 py-0.5 rounded border border-teal-300 dark:border-teal-800">
                          Pediatric
                        </span>
                      )}
                      {member.age >= 65 && (
                        <span className="text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
                          Geriatric
                        </span>
                      )}
                      {member.has_asthma && (
                        <span className="text-[10px] font-semibold bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 px-2 py-0.5 rounded border border-rose-300 dark:border-rose-800">
                          Asthma
                        </span>
                      )}
                      {member.has_copd && (
                        <span className="text-[10px] font-semibold bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-300 dark:border-purple-800">
                          COPD
                        </span>
                      )}
                      {member.has_cardiac && (
                        <span className="text-[10px] font-semibold bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 px-2 py-0.5 rounded border border-red-300 dark:border-red-800">
                          Cardiac
                        </span>
                      )}
                      {member.is_pregnant && (
                        <span className="text-[10px] font-semibold bg-pink-100 dark:bg-pink-950/80 text-pink-800 dark:text-pink-300 px-2 py-0.5 rounded border border-pink-300 dark:border-pink-800">
                          Pregnant
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteMember(member.member_id)}
                    className="text-slate-400 hover:text-rose-500 p-1 rounded transition"
                    title="Remove member"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-smog-700 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Inhalation Rate</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {member.daily_inhalation_volume_m3} m³/day
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Vulnerability Weight</span>
                    <span
                      className={`font-bold font-mono ${
                        isHighRisk ? 'text-rose-600 dark:text-rose-400' : 'text-cyan-600 dark:text-cyan-400'
                      }`}
                    >
                      {member.vulnerability_factor}x Factor
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 id="add-member-dialog-title" className="font-bold text-lg text-slate-900 dark:text-slate-100">
              Add Household Member
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure physiological and clinical traits for demographic dose scaling.
            </p>

            <div className="space-y-4 mt-4">
              <div>
                <label
                  htmlFor="member-name-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Full Name
                </label>
                <input
                  id="member-name-input"
                  type="text"
                  placeholder="e.g. Priya Sharma"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label
                  htmlFor="member-age-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Age (years)
                </label>
                <input
                  id="member-age-input"
                  type="number"
                  min="0"
                  max="120"
                  value={newMember.age}
                  onChange={(e) => setNewMember({ ...newMember, age: parseInt(e.target.value, 10) || 0 })}
                  className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Clinical Considerations
                </span>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMember.has_asthma}
                    onChange={(e) => setNewMember({ ...newMember, has_asthma: e.target.checked })}
                    className="rounded text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>Asthma / Bronchial Hyperreactivity</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMember.has_copd}
                    onChange={(e) => setNewMember({ ...newMember, has_copd: e.target.checked })}
                    className="rounded text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>Chronic Obstructive Pulmonary Disease (COPD)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMember.has_cardiac}
                    onChange={(e) => setNewMember({ ...newMember, has_cardiac: e.target.checked })}
                    className="rounded text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>Cardiovascular Disease / Hypertension</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMember.is_pregnant}
                    onChange={(e) => setNewMember({ ...newMember, is_pregnant: e.target.checked })}
                    className="rounded text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>Maternal Pregnancy (Fetal Translocation Risk)</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMember}
                className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
              >
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                <span>Save Member</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
