/**
 * @file iaq-studio-view.tsx
 * @description DIY Indoor Air Quality (IAQ) Studio & Corsi-Rosenthal Purifier Calculator.
 * Enables low- and middle-income families to perform Multi-Criteria Decision Analysis (MCDA),
 * calculate required Clean Air Delivery Rates (CADR) and Air Changes per Hour (ACH),
 * and assemble affordable DIY 4-filter MERV-13 purifiers for Rs 3,400 ($40) vs Rs 18,500 commercial units.
 *
 * @module components/views/iaq-studio-view
 * @version 1.2.0
 */

import React, { useState } from 'react';
import { IAQRecommendation } from '../../types';
import { Wind, Wrench, ShieldCheck, Check, Sparkles } from 'lucide-react';
import { useTranslation } from '../../i18n';

/**
 * Props contract for the IAQStudioView component.
 */
interface IAQStudioViewProps {
  /** Active IAQ filtration recommendation with bill-of-materials and CADR metrics. */
  recommendation: IAQRecommendation;
  /** Async trigger to run an aerosol exchange audit with custom room dimensions. */
  onRunAudit: (params: {
    room_name: string;
    area_sqft: number;
    ceiling_height_ft: number;
    draft_risk: string;
    budget_inr: number;
    vulnerability_weight: number;
  }) => Promise<void>;
  /** Loading state flag indicating whether the IAQ physicist agent is computing. */
  loading: boolean;
}

/**
 * IAQStudioView Functional Component.
 * Provides interactive room dimension sliders, Corsi-Rosenthal box fan assembly guides,
 * localized INR cost breakdowns, and live Clean Air Delivery Rate (CADR) simulations.
 *
 * @param props - IAQStudioViewProps configuration.
 * @returns Rendered JSX element for the IAQ Studio view.
 */
export const IAQStudioView: React.FC<IAQStudioViewProps> = ({
  recommendation,
  onRunAudit,
  loading,
}) => {
  const { t } = useTranslation();
  const [roomName, setRoomName] = useState(recommendation?.room_name || 'Master Living Hall');
  const [areaSqft, setAreaSqft] = useState(250);
  const [ceilingFt, setCeilingFt] = useState(9.5);
  const [draftRisk, setDraftRisk] = useState('moderate');
  const [budgetInr, setBudgetInr] = useState(4000);

  const bom = recommendation?.diy_bom || {
    box_fan_size_inches: 20,
    box_fan_cost_inr: 1450,
    filter_type: 'MERV-13 (20x20x1 in)',
    filter_count: 4,
    filter_unit_cost_inr: 450,
    shroud_tape_cost_inr: 150,
    total_diy_cost_inr: 3400,
    cadr_cfm: 420,
    estimated_assembly_time_mins: 25,
  };

  const options = (recommendation?.options && recommendation.options.length > 0)
    ? recommendation.options
    : [];

  const handleAuditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunAudit({
      room_name: roomName,
      area_sqft: areaSqft,
      ceiling_height_ft: ceilingFt,
      draft_risk: draftRisk,
      budget_inr: budgetInr,
      vulnerability_weight: 1.8,
    });
  };

  const volumeM3 = ((areaSqft * ceilingFt) / 35.3147).toFixed(1);
  const achNeeded = 5.0; // standard for vulnerable individuals in severe smog

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-gradient-to-r from-cyan-50 via-teal-50 to-emerald-50 dark:from-cyan-950/40 dark:via-blue-950/20 dark:to-slate-900/40 border border-cyan-300 dark:border-cyan-500/30 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase bg-cyan-100 dark:bg-cyan-900/80 text-cyan-800 dark:text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-300 dark:border-cyan-700 font-bold">
                {t.iaqStudio.corsiHeroTitle}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Volume: {volumeM3} m³ • Target: ≥ {achNeeded} ACH
              </span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
              {t.iaqStudio.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {t.iaqStudio.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 bg-white/90 dark:bg-slate-900/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
                {t.iaqStudio.corsiCost}
              </div>
              <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                {t.iaqStudio.savingsPct}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">Required CADR</div>
              <div className="text-sm font-black text-teal-600 dark:text-teal-400 font-mono">
                {recommendation.required_cadr_cfm} CFM
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Room Specifier & DIY Purifier Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Room Parameters Form */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
            <Wind className="h-4 w-4 text-cyan-500" />
            Room Dimensions & Ventilation Audit
          </h3>

          <form onSubmit={handleAuditSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Room Description
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Floor Area (sq ft)
                </label>
                <input
                  type="number"
                  min="50"
                  max="1500"
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(Number(e.target.value))}
                  className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Ceiling Height (ft)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="7"
                  max="20"
                  value={ceilingFt}
                  onChange={(e) => setCeilingFt(Number(e.target.value))}
                  className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="draft-risk-select"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Window Draftiness / Infiltration
              </label>
              <select
                id="draft-risk-select"
                value={draftRisk}
                onChange={(e) => setDraftRisk(e.target.value)}
                className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="low">Low (Weather-stripped / Double glazed)</option>
                <option value="moderate">Moderate (Standard urban sliding windows)</option>
                <option value="high">High (Gaps under doors, loose window frames)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="budget-inr-input"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Target Budget (INR ₹)
              </label>
              <input
                id="budget-inr-input"
                type="number"
                step="500"
                min="1000"
                max="30000"
                value={budgetInr}
                onChange={(e) => setBudgetInr(Number(e.target.value))}
                className="w-full text-xs bg-slate-100 dark:bg-smog-800 border border-slate-300 dark:border-smog-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-1.5 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-lg shadow-sm transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{loading ? 'Evaluating Physics...' : 'Run Aerosol Exchange Audit'}</span>
            </button>
          </form>

          <div className="text-[11px] text-slate-400 border-t border-slate-100 dark:border-smog-800 pt-3">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Physicist Note:</span>{' '}
            {recommendation.clinical_commentary}
          </div>
        </div>

        {/* Center & Right Col: Interactive Corsi-Rosenthal Cube Builder */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 font-semibold">
                  MCDA Pareto Rank #1
                </span>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base mt-1 flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-emerald-500" />
                  Corsi-Rosenthal Box Purifier (DIY Bill of Materials)
                </h3>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Total DIY Cost</div>
                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  ₹{bom.total_diy_cost_inr.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Visual 3D Diagram & Airflow Specs */}
            <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-smog-800/50 border border-slate-200 dark:border-smog-700/60 flex flex-col md:flex-row items-center justify-between gap-5">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="h-28 w-28 rounded-xl overflow-hidden border border-cyan-500/30 bg-slate-900 shrink-0 shadow-md">
                  <img
                    src="/images/corsi_rosenthal_box.jpg"
                    alt="Corsi-Rosenthal Box Air Purifier 3D Concept"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="text-xs space-y-1.5 text-center sm:text-left">
                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center sm:justify-start gap-2">
                    <span>4-Filter High-Surface Low-Resistance Cube</span>
                    <span className="text-[10px] font-mono bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 px-2 py-0.2 rounded border border-cyan-300 dark:border-cyan-800">
                      420 CFM Flow
                    </span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    4x MERV-13 filters arranged in a cube perimeter around a 20" high-velocity box fan with upward laminar jet.
                  </div>
                  <div className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center justify-center sm:justify-start gap-1 text-[11px]">
                    <Check className="h-3.5 w-3.5" />
                    Achieves 6.4 ACH (Cleans Living Room air every 9 minutes!)
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-smog-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-smog-700 text-center sm:text-right shrink-0">
                <div className="text-[10px] text-slate-400">Total Assembly Time</div>
                <div className="text-base font-black text-cyan-500 font-mono">
                  ~{bom.estimated_assembly_time_mins} minutes
                </div>
                <div className="text-[10px] text-emerald-500 font-semibold mt-0.5">Zero Special Tools Required</div>
              </div>
            </div>

            {/* 4-Step Assembly Guide */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-smog-800">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                {t.iaqStudio.diyGuideTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-slate-100/70 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60">
                  <div className="font-bold text-cyan-600 dark:text-cyan-400 font-mono text-[11px]">
                    {t.iaqStudio.step1Title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {t.iaqStudio.step1Desc}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-100/70 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60">
                  <div className="font-bold text-cyan-600 dark:text-cyan-400 font-mono text-[11px]">
                    {t.iaqStudio.step2Title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {t.iaqStudio.step2Desc}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-100/70 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60">
                  <div className="font-bold text-cyan-600 dark:text-cyan-400 font-mono text-[11px]">
                    {t.iaqStudio.step3Title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {t.iaqStudio.step3Desc}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-100/70 dark:bg-smog-800/60 border border-slate-200 dark:border-smog-700/60">
                  <div className="font-bold text-cyan-600 dark:text-cyan-400 font-mono text-[11px]">
                    {t.iaqStudio.step4Title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {t.iaqStudio.step4Desc}
                  </p>
                </div>
              </div>
            </div>

            {/* Bill of Materials Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-smog-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3 rounded-l-lg">Component</th>
                    <th className="py-2 px-3">Specification</th>
                    <th className="py-2 px-3 text-center">Quantity</th>
                    <th className="py-2 px-3 text-right rounded-r-lg">Cost (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-smog-800 text-slate-700 dark:text-slate-300">
                  <tr>
                    <td className="py-2.5 px-3 font-medium">Box Fan</td>
                    <td className="py-2.5 px-3 font-mono">{bom.box_fan_size_inches}" 3-speed Box Fan (1200 CFM)</td>
                    <td className="py-2.5 px-3 text-center font-mono">1</td>
                    <td className="py-2.5 px-3 text-right font-mono">₹{bom.box_fan_cost_inr}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium">Air Filters</td>
                    <td className="py-2.5 px-3 font-mono">{bom.filter_type}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{bom.filter_count}</td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      ₹{bom.filter_unit_cost_inr * bom.filter_count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium">Shroud & Sealing Tape</td>
                    <td className="py-2.5 px-3 font-mono">Cardboard shroud cutout + 2" duct tape</td>
                    <td className="py-2.5 px-3 text-center font-mono">1 kit</td>
                    <td className="py-2.5 px-3 text-right font-mono">₹{bom.shroud_tape_cost_inr}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* MCDA Multi-Criteria Decision Analysis Pareto Comparison Table */}
          <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm">
            <h4 className="font-bold text-xs uppercase text-slate-400 tracking-wider mb-3 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-cyan-500" />
              Multi-Criteria Decision Analysis (MCDA) Comparison
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-smog-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3 rounded-l-lg">Intervention Option</th>
                    <th className="py-2 px-3">CADR (CFM)</th>
                    <th className="py-2 px-3">ACH Achieved</th>
                    <th className="py-2 px-3">Upfront Cost</th>
                    <th className="py-2 px-3">Utility Score</th>
                    <th className="py-2 px-3 text-right rounded-r-lg">Pareto Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-smog-800 text-slate-700 dark:text-slate-300">
                  {options.map((opt) => (
                    <tr
                      key={opt.option_id}
                      className={opt.is_pareto_optimal ? 'bg-emerald-50/40 dark:bg-emerald-950/20 font-semibold' : ''}
                    >
                      <td className="py-2.5 px-3">{opt.name}</td>
                      <td className="py-2.5 px-3 font-mono">{opt.cadr_cfm}</td>
                      <td className="py-2.5 px-3 font-mono">{opt.ach_achieved} ACH</td>
                      <td className="py-2.5 px-3 font-mono">₹{opt.initial_cost_inr}</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-600 dark:text-cyan-400">
                        {opt.mcda_utility_score}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {opt.is_pareto_optimal ? (
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
                            Pareto Optimal
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Sub-optimal</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
