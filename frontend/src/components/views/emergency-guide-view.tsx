/**
 * @file emergency-guide-view.tsx
 * @description Code Red Hazardous Smog Emergency Response Guide for AtmoShieldAI.
 * Formulates clinical protocols for severe air pollution spikes (AQI 500+ / Hazardous),
 * providing emergency medical telephone hotlines (108 Ambulance, 102 Helpline),
 * acute respiratory distress triage signs, and household emergency mitigation protocols.
 *
 * @module components/views/emergency-guide-view
 * @version 1.2.0
 */

import React from 'react';
import {
  AlertOctagon,
  PhoneCall,
  ShieldAlert,
  Stethoscope,
  Wind,
  Check,
} from 'lucide-react';
import { useTranslation } from '../../i18n';

/**
 * EmergencyGuideView Functional Component.
 * Presents high-contrast critical medical guidance, telephone escalation triggers,
 * red-flag symptom checklists for asthmatics and elderly citizens, and room-sealing protocols.
 *
 * @returns Rendered JSX element for the Emergency Guide view.
 */
export const EmergencyGuideView: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      {/* Emergency Banner */}
      <div className="bg-gradient-to-r from-rose-100 via-red-50 to-orange-50 dark:from-rose-950/60 dark:via-red-950/40 dark:to-slate-900/60 border border-rose-300 dark:border-rose-500/40 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase bg-rose-200 dark:bg-rose-900/80 text-rose-900 dark:text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-300 dark:border-rose-700 font-bold flex items-center gap-1.5 animate-pulse">
                <AlertOctagon className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                {t.emergency?.codeRedBanner || 'Hazardous Air Alert (AQI 500+)'}
              </span>
              <span className="text-xs text-rose-800 dark:text-rose-200 font-bold">AQI 450 – 600+ Severe Spikes</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              {t.emergency?.title || 'Code Red Smog Emergency Guide'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 max-w-2xl leading-relaxed">
              {t.emergency?.subtitle || 'Immediate medical protocols when outdoor AQI crosses 500+ hazardous levels.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <a
              href="tel:108"
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-lg shadow-rose-600/30 transition active:scale-95"
            >
              <PhoneCall className="h-4 w-4" />
              <span>{t.emergency?.call108 || 'Call Emergency Ambulance: 108'}</span>
            </a>
            <a
              href="tel:112"
              className="flex items-center gap-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold px-4 py-3 rounded-2xl transition"
            >
              <span>National SOS: 112</span>
            </a>
          </div>
        </div>
      </div>

      {/* Red Flag Warning Signs */}
      <div className="bg-white dark:bg-smog-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-6 shadow-sm">
        <h3 className="font-extrabold text-base text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <Stethoscope className="h-5 w-5" />
          {t.emergency?.symptomsTitle || 'When to Rush to the Hospital: Emergency Red Flags'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          If any family member displays these signs during high AQI spikes, do not wait for outdoor air to clear.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/20 space-y-1">
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Respiratory Distress</div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {t.emergency?.symptom1 || 'Severe shortness of breath or inability to speak full sentences'}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/20 space-y-1">
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Cyanosis / Hypoxia</div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {t.emergency?.symptom2 || 'Bluish or grayish tint on lips, tongue, or fingernail beds'}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/20 space-y-1">
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Cardiac Stress</div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {t.emergency?.symptom3 || 'Persistent chest pain, pressure, or irregular rapid heartbeat'}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/20 space-y-1">
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Cognitive Impairment</div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {t.emergency?.symptom4 || 'Sudden confusion, extreme drowsiness, or unresponsiveness in elders/infants'}
            </p>
          </div>
        </div>
      </div>

      {/* 4-Step Clean Air Safe Haven Room Setup */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Wind className="h-5 w-5 text-cyan-500" />
          {t.emergency?.cleanRoomTitle || 'The 4-Step Emergency Clean Room Protocol'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {t.emergency?.cleanRoomDesc || 'When outdoor air exceeds hazardous AQI 500+, isolate your family in a single airtight sanctuary room.'}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-smog-800/40 border border-slate-200 dark:border-smog-700/60 space-y-2">
            <div className="h-7 w-7 rounded-lg bg-cyan-500 text-white font-mono font-bold text-xs flex items-center justify-center">
              1
            </div>
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              {t.emergency?.step1Title || 'Choose Smallest Bedroom'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.emergency?.step1Desc || 'Select an interior bedroom with the fewest exterior-facing windows and doors to minimize outdoor air infiltration.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-smog-800/40 border border-slate-200 dark:border-smog-700/60 space-y-2">
            <div className="h-7 w-7 rounded-lg bg-cyan-500 text-white font-mono font-bold text-xs flex items-center justify-center">
              2
            </div>
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              {t.emergency?.step2Title || 'Seal Outer Drafts'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.emergency?.step2Desc || 'Roll damp towels along door bottoms. Apply foam weatherstrip tape along sliding window gaps.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-smog-800/40 border border-slate-200 dark:border-smog-700/60 space-y-2">
            <div className="h-7 w-7 rounded-lg bg-cyan-500 text-white font-mono font-bold text-xs flex items-center justify-center">
              3
            </div>
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              {t.emergency?.step3Title || 'Power Air Cleaner on High'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.emergency?.step3Desc || 'Run your Corsi-Rosenthal box or HEPA unit on Maximum for 30 minutes to scrub particulates, then set to Medium.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-smog-800/40 border border-slate-200 dark:border-smog-700/60 space-y-2">
            <div className="h-7 w-7 rounded-lg bg-cyan-500 text-white font-mono font-bold text-xs flex items-center justify-center">
              4
            </div>
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              {t.emergency?.step4Title || 'Zero Combustion Rule'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.emergency?.step4Desc || 'Strictly prohibit incense sticks, dhoop, mosquito coils, smoking, or unvented gas cooking inside the safe room.'}
            </p>
          </div>
        </div>
      </div>

      {/* Mask Comparison Matrix */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-teal-500" />
          {t.emergency?.maskTableTitle || 'The Truth About Smog Masks: Filtration Comparison'}
        </h3>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-smog-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3 rounded-l-lg">{t.emergency?.colMaskType || 'Mask Type'}</th>
                <th className="py-2.5 px-3 text-center">{t.emergency?.colProtection || 'PM2.5 Protection'}</th>
                <th className="py-2.5 px-3">{t.emergency?.colLeakage || 'Leakage Risk'}</th>
                <th className="py-2.5 px-3 text-right rounded-r-lg">{t.emergency?.colAdvice || 'Doctor Recommendation'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-smog-800 text-slate-700 dark:text-slate-300">
              <tr className="bg-rose-50/30 dark:bg-rose-950/20">
                <td className="py-3 px-3 font-semibold text-rose-700 dark:text-rose-300">
                  {t.emergency?.maskCloth || 'Cloth Mask / Bandana / Scarf'}
                </td>
                <td className="py-3 px-3 text-center font-mono font-bold text-rose-600">
                  {t.emergency?.maskClothProt || '~15% Only'}
                </td>
                <td className="py-3 px-3 text-rose-600">
                  {t.emergency?.maskClothLeak || 'Extreme (85% soot passes through)'}
                </td>
                <td className="py-3 px-3 text-right text-rose-700 dark:text-rose-300 font-bold">
                  {t.emergency?.maskClothAdv || 'Unsafe for Smog'}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold">
                  {t.emergency?.maskSurgical || 'Standard 3-Ply Surgical Mask'}
                </td>
                <td className="py-3 px-3 text-center font-mono font-bold text-amber-500">
                  {t.emergency?.maskSurgicalProt || '~60%'}
                </td>
                <td className="py-3 px-3 text-slate-500">
                  {t.emergency?.maskSurgicalLeak || 'Moderate (Gaps at cheeks & nose)'}
                </td>
                <td className="py-3 px-3 text-right text-amber-600">
                  {t.emergency?.maskSurgicalAdv || 'Emergency Backup Only'}
                </td>
              </tr>
              <tr className="bg-emerald-50/40 dark:bg-emerald-950/20 font-semibold">
                <td className="py-3 px-3 font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-500" />
                  {t.emergency?.maskN95 || 'Certified N95 / FFP2 / KN95 Respirator'}
                </td>
                <td className="py-3 px-3 text-center font-mono font-black text-emerald-600 dark:text-emerald-400">
                  {t.emergency?.maskN95Prot || '95.0%+'}
                </td>
                <td className="py-3 px-3 text-emerald-700 dark:text-emerald-300">
                  {t.emergency?.maskN95Leak || 'Low (When nose-pin is pinched snugly)'}
                </td>
                <td className="py-3 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                  {t.emergency?.maskN95Adv || 'Gold Standard for Smog'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
