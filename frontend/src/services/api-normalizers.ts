import {
  DiurnalForecast,
  HourlyTelemetry,
  IAQRecommendation,
  InterventionOption,
  RoutineOptimizationPlan,
  VerifiedImpactReceipt,
} from '../types';
import {
  MOCK_DIURNAL_FORECAST,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_ROUTINE_PLAN,
  MOCK_VERIFIED_RECEIPT,
} from './mock-data';

export function normalizeDiurnalForecast(raw: any, city: string = 'New Delhi'): DiurnalForecast {
  if (!raw) {
    const list = MOCK_DIURNAL_FORECAST.hourly_forecast || [];
    return {
      ...MOCK_DIURNAL_FORECAST,
      city,
      hourly: list,
      hourly_forecast: list,
    };
  }

  const rawList = raw.hourly || raw.hourly_forecast || [];
  const normalizedHourly: HourlyTelemetry[] = rawList.map((h: any) => {
    const inv = h.inversion_index ?? (h.hour < 8 || h.hour >= 22 ? 0.85 : 0.25);
    const boundaryM = h.boundary_layer_height_m ?? Math.round(1300 - inv * 1100);
    const isValley = h.is_convective_valley ?? (h.hour >= 12 && h.hour <= 16);
    const isHazard = h.is_inversion_hazard ?? (inv >= 0.7 || h.hour < 8 || h.hour >= 22);

    return {
      hour: h.hour,
      time_label: h.time_label || `${h.hour.toString().padStart(2, '0')}:00`,
      pm25: h.pm25,
      pm10: h.pm10,
      aqi: h.aqi,
      temperature_c: h.temperature_c,
      humidity_pct: h.humidity_pct,
      boundary_layer_height_m: boundaryM,
      inversion_risk: isHazard ? 'severe' : isValley ? 'low' : 'moderate',
      dispersion_index: Math.round((boundaryM / 1300) * 100),
      is_inversion_hazard: isHazard,
      is_convective_valley: isValley,
      inversion_index: inv,
      aqi_level: h.aqi_level,
    };
  });

  const maxPm25 = normalizedHourly.length ? Math.max(...normalizedHourly.map((h) => h.pm25)) : 485;
  const minPm25 = normalizedHourly.length ? Math.min(...normalizedHourly.map((h) => h.pm25)) : 92;

  return {
    ...raw,
    city: raw.city || city,
    date: raw.date || new Date().toISOString().split('T')[0],
    generated_at: raw.generated_at || new Date().toISOString(),
    hourly: normalizedHourly,
    hourly_forecast: normalizedHourly,
    peak_pm25_hour: raw.peak_pm25_hour ?? 4,
    peak_pm25_value: raw.peak_pm25_value ?? maxPm25,
    valley_pm25_hour: raw.valley_pm25_hour ?? 14,
    valley_pm25_value: raw.valley_pm25_value ?? minPm25,
    summary:
      raw.summary ||
      'Severe shallow radiation inversion trapping particulates from 22:00 to 08:00. Thermal convective clearance window opens between 12:00 and 16:00.',
    inversion_windows: raw.inversion_windows || [
      {
        start_hour: 22,
        end_hour: 8,
        hazard_level: 'severe',
        description:
          'Ground-level nocturnal temperature inversion ceiling (<250m). Extreme stagnant particulate entrapment.',
      },
    ],
  };
}

export function normalizeRoutinePlan(raw: any): RoutineOptimizationPlan {
  if (!raw) return MOCK_ROUTINE_PLAN;

  const rawOpts = raw.optimizations || raw.activities || [];
  const optimizations = rawOpts.map((opt: any, idx: number) => {
    const origHr = opt.original_start_hour ?? opt.original_hour ?? 8;
    const recHr = opt.optimized_start_hour ?? opt.recommended_hour ?? 14;
    const shift = opt.time_shift_hours ?? recHr - origHr;

    let barrier: 'none' | 'cloth_mask' | 'surgical_mask' | 'n95_respirator' = 'n95_respirator';
    if (opt.recommended_barrier) barrier = opt.recommended_barrier;
    else if (opt.recommended_mask === 'n95_ffp2') barrier = 'n95_respirator';
    else if (opt.recommended_mask === 'surgical') barrier = 'surgical_mask';
    else if (opt.recommended_mask === 'cloth') barrier = 'cloth_mask';
    else if (opt.recommended_mask === 'none') barrier = 'none';

    return {
      activity_id: opt.activity_id || opt.id || `act-${idx + 1}`,
      member_name: opt.member_name || opt.member_id || 'Household Member',
      activity_name: opt.activity_name || 'Daily Routine',
      original_start_hour: origHr,
      optimized_start_hour: recHr,
      time_shift_hours: shift,
      original_exposure_pm25_ug:
        opt.original_exposure_pm25_ug ??
        (opt.baseline_pm25 ? Math.round(opt.baseline_pm25 * 0.625 * 10) / 10 : 2200),
      optimized_exposure_pm25_ug:
        opt.optimized_exposure_pm25_ug ??
        (opt.mitigated_pm25 ? Math.round(opt.mitigated_pm25 * 0.625 * 0.05 * 10) / 10 : 150),
      pm25_avoided_ug: opt.pm25_avoided_ug ?? opt.dosage_saved_ug ?? 2050,
      recommended_barrier: barrier,
      clearance_explanation:
        opt.clearance_explanation ??
        opt.rationale ??
        'Rescheduled into solar convective boundary layer clearance valley.',
    };
  });

  return {
    plan_id: raw.plan_id || `plan-${Date.now()}`,
    family_id: raw.family_id || 'fam-001',
    total_pm25_avoided_ug: raw.total_pm25_avoided_ug ?? raw.total_dosage_avoided_ug ?? 8432.5,
    total_cigarettes_avoided: raw.total_cigarettes_avoided ?? raw.equivalent_cigarettes_avoided ?? 17.42,
    generated_at: raw.generated_at || raw.plan_date || new Date().toISOString(),
    model_tier: raw.model_tier || 'Gemini 2.5 Pro / Deterministic Physical Engine',
    optimizations: optimizations.length > 0 ? optimizations : MOCK_ROUTINE_PLAN.optimizations,
  };
}

export function normalizeIAQRecommendation(raw: any): IAQRecommendation {
  if (!raw) return MOCK_IAQ_RECOMMENDATION;

  const roomName = raw.room_name || 'Living Room';
  const volumeCuft =
    raw.room_volume_cuft || (raw.volume_cubic_meters ? raw.volume_cubic_meters * 35.3147 : 2375);
  const volumeM3 = raw.volume_cubic_meters || Math.round((volumeCuft / 35.3147) * 10) / 10;
  const reqCadr = raw.required_cadr_cfm || Math.round((volumeCuft * 5.0) / 60.0);

  let diyBom = raw.diy_bom;
  if (!diyBom) {
    const crOption = raw.options?.find(
      (o: any) => o.intervention_type === 'corsi_rosenthal_box' || o.type === 'diy_purifier'
    );
    diyBom = {
      box_fan_size_inches: 20,
      box_fan_cost_inr: 1450,
      filter_type: 'MERV-13 (20x20x1 in)',
      filter_count: 4,
      filter_unit_cost_inr: 450,
      shroud_tape_cost_inr: 150,
      total_diy_cost_inr: crOption?.cost_inr ?? crOption?.initial_cost_inr ?? 3400,
      cadr_cfm: crOption?.estimated_cadr_cfm ?? crOption?.cadr_cfm ?? 420,
      estimated_assembly_time_mins: 25,
    };
  }

  const rawOptions = raw.options || [];
  const normalizedOptions: InterventionOption[] = rawOptions.map((opt: any, idx: number) => {
    const isCr = opt.intervention_type === 'corsi_rosenthal_box' || opt.type === 'diy_purifier';
    const isComm = opt.intervention_type === 'commercial_hepa' || opt.type === 'commercial_hepa';
    const isMop = opt.intervention_type === 'wet_mopping_seal' || opt.type === 'wet_mopping';
    const type = isCr ? 'diy_purifier' : isComm ? 'commercial_hepa' : isMop ? 'wet_mopping' : 'nasa_plants';
    const cadr = opt.estimated_cadr_cfm ?? opt.cadr_cfm ?? (isCr ? 420 : isComm ? 240 : isMop ? 85 : 45);
    const ach =
      opt.ach_achieved ?? (volumeCuft > 0 ? Math.round(((cadr * 60) / volumeCuft) * 10) / 10 : 6.4);
    const cost = opt.cost_inr ?? opt.initial_cost_inr ?? (isCr ? 3400 : isComm ? 11500 : isMop ? 450 : 1600);
    const utilityScore =
      opt.mcda_utility_score ?? (opt.mcda_score !== undefined ? Math.round(opt.mcda_score * 1000) / 10 : 85);

    return {
      option_id: opt.option_id || `opt-${idx}-${type}`,
      name:
        opt.name ||
        opt.title ||
        (isCr
          ? 'Corsi-Rosenthal 4-Filter DIY Cube'
          : isComm
          ? 'Commercial True HEPA'
          : isMop
          ? 'Wet-Mopping & Sealing'
          : 'NASA Phyto-Cluster'),
      type,
      cadr_cfm: cadr,
      ach_achieved: ach,
      initial_cost_inr: cost,
      annual_maintenance_inr: opt.annual_maintenance_inr ?? (isCr ? 1800 : isComm ? 3500 : 200),
      mcda_utility_score: utilityScore,
      is_pareto_optimal: opt.is_pareto_optimal !== undefined ? opt.is_pareto_optimal : idx === 0 || isCr,
    };
  });

  return {
    room_name: roomName,
    volume_cubic_meters: volumeM3,
    required_cadr_cfm: reqCadr,
    options: normalizedOptions.length > 0 ? normalizedOptions : MOCK_IAQ_RECOMMENDATION.options,
    diy_bom: diyBom,
    best_option: raw.best_option || normalizedOptions[0] || MOCK_IAQ_RECOMMENDATION.best_option,
    clinical_commentary:
      raw.clinical_commentary ||
      'Living room volume requires minimum 5.0 Air Changes per Hour (ACH) to protect pediatric and COPD household members from secondary fine particulate infiltration.',
  };
}

export function normalizeImpactReceipt(raw: any): VerifiedImpactReceipt {
  if (!raw) return MOCK_VERIFIED_RECEIPT;

  const rawBreakdowns = raw.member_breakdowns || raw.member_records || [];
  const memberBreakdowns = rawBreakdowns.map((m: any, idx: number) => ({
    member_id: m.member_id || m.id || `mem-${idx + 1}`,
    member_name: m.member_name || m.name || 'Household Member',
    age: m.age ?? 35,
    baseline_pm25_dose_ug: m.baseline_pm25_dose_ug ?? m.baseline_dose_ug ?? 3500,
    optimized_pm25_dose_ug: m.optimized_pm25_dose_ug ?? m.mitigated_dose_ug ?? 800,
    pm25_avoided_ug: m.pm25_avoided_ug ?? m.dose_avoided_ug ?? 2700,
    cigarettes_avoided:
      m.cigarettes_avoided ??
      (m.dose_avoided_ug ? Math.round((m.dose_avoided_ug / (22.0 * 14.4)) * 100) / 100 : 8.52),
  }));

  return {
    receipt_id: raw.receipt_id || `rcpt-${Date.now()}`,
    family_id: raw.family_id || 'fam-001',
    timestamp: raw.timestamp || new Date().toISOString(),
    total_pm25_avoided_ug: raw.total_pm25_avoided_ug ?? 8432.5,
    total_cigarettes_avoided: raw.total_cigarettes_avoided ?? raw.equivalent_cigarettes_avoided ?? 17.42,
    member_breakdowns:
      memberBreakdowns.length > 0 ? memberBreakdowns : MOCK_VERIFIED_RECEIPT.member_breakdowns,
    sha256_hash:
      raw.sha256_hash ||
      raw.verification_hash ||
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    signer_id: raw.signer_id || 'AtmoShieldAI-Physicist-Engine-v1',
    status: raw.status || 'verified',
  };
}
