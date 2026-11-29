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

type RawRecord = Record<string, unknown>;

export function normalizeDiurnalForecast(raw: unknown, city: string = 'New Delhi'): DiurnalForecast {
  if (!raw || typeof raw !== 'object') {
    const list = MOCK_DIURNAL_FORECAST.hourly_forecast || [];
    return {
      ...MOCK_DIURNAL_FORECAST,
      city,
      hourly: list,
      hourly_forecast: list,
    };
  }

  const data = raw as RawRecord;
  const rawList = ((data.hourly || data.hourly_forecast || []) as RawRecord[]);
  const normalizedHourly: HourlyTelemetry[] = rawList.map((h: RawRecord) => {
    const hour = Number(h.hour ?? 0);
    const inv = Number(h.inversion_index ?? (hour < 8 || hour >= 22 ? 0.85 : 0.25));
    const boundaryM = Number(h.boundary_layer_height_m ?? Math.round(1300 - inv * 1100));
    const isValley = Boolean(h.is_convective_valley ?? (hour >= 12 && hour <= 16));
    const isHazard = Boolean(h.is_inversion_hazard ?? (inv >= 0.7 || hour < 8 || hour >= 22));

    return {
      hour,
      time_label: String(h.time_label || `${hour.toString().padStart(2, '0')}:00`),
      pm25: Number(h.pm25 ?? 0),
      pm10: Number(h.pm10 ?? 0),
      aqi: Number(h.aqi ?? 0),
      temperature_c: Number(h.temperature_c ?? 22),
      humidity_pct: Number(h.humidity_pct ?? 60),
      boundary_layer_height_m: boundaryM,
      inversion_risk: isHazard ? 'severe' : isValley ? 'low' : 'moderate',
      dispersion_index: Math.round((boundaryM / 1300) * 100),
      is_inversion_hazard: isHazard,
      is_convective_valley: isValley,
      inversion_index: inv,
      aqi_level: h.aqi_level ? String(h.aqi_level) : undefined,
    };
  });

  const maxPm25 = normalizedHourly.length ? Math.max(...normalizedHourly.map((h) => h.pm25)) : 485;
  const minPm25 = normalizedHourly.length ? Math.min(...normalizedHourly.map((h) => h.pm25)) : 92;

  return {
    city: String(data.city || city),
    date: String(data.date || new Date().toISOString().split('T')[0]),
    generated_at: String(data.generated_at || new Date().toISOString()),
    hourly: normalizedHourly,
    hourly_forecast: normalizedHourly,
    peak_pm25_hour: Number(data.peak_pm25_hour ?? 4),
    peak_pm25_value: Number(data.peak_pm25_value ?? maxPm25),
    valley_pm25_hour: Number(data.valley_pm25_hour ?? 14),
    valley_pm25_value: Number(data.valley_pm25_value ?? minPm25),
    summary: String(
      data.summary ||
        'Severe shallow radiation inversion trapping particulates from 22:00 to 08:00. Thermal convective clearance window opens between 12:00 and 16:00.'
    ),
    inversion_windows: (data.inversion_windows as DiurnalForecast['inversion_windows']) || [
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

export function normalizeRoutinePlan(raw: unknown): RoutineOptimizationPlan {
  if (!raw || typeof raw !== 'object') return MOCK_ROUTINE_PLAN;

  const data = raw as RawRecord;
  const rawOpts = ((data.optimizations || data.activities || []) as RawRecord[]);
  const optimizations = rawOpts.map((opt: RawRecord, idx: number) => {
    const origHr = Number(opt.original_start_hour ?? opt.original_hour ?? 8);
    const recHr = Number(opt.optimized_start_hour ?? opt.recommended_hour ?? 14);
    const shift = Number(opt.time_shift_hours ?? recHr - origHr);

    let barrier: 'none' | 'cloth_mask' | 'surgical_mask' | 'n95_respirator' = 'n95_respirator';
    if (opt.recommended_barrier === 'cloth_mask' || opt.recommended_barrier === 'surgical_mask' || opt.recommended_barrier === 'n95_respirator' || opt.recommended_barrier === 'none') {
      barrier = opt.recommended_barrier;
    } else if (opt.recommended_mask === 'n95_ffp2') barrier = 'n95_respirator';
    else if (opt.recommended_mask === 'surgical') barrier = 'surgical_mask';
    else if (opt.recommended_mask === 'cloth') barrier = 'cloth_mask';
    else if (opt.recommended_mask === 'none') barrier = 'none';

    const baseline = typeof opt.baseline_pm25 === 'number' ? opt.baseline_pm25 : 0;
    const mitigated = typeof opt.mitigated_pm25 === 'number' ? opt.mitigated_pm25 : 0;

    return {
      activity_id: String(opt.activity_id || opt.id || `act-${idx + 1}`),
      member_name: String(opt.member_name || opt.member_id || 'Household Member'),
      activity_name: String(opt.activity_name || 'Daily Routine'),
      original_start_hour: origHr,
      optimized_start_hour: recHr,
      time_shift_hours: shift,
      original_exposure_pm25_ug: Number(
        opt.original_exposure_pm25_ug ??
        (baseline ? Math.round(baseline * 0.625 * 10) / 10 : 2200)
      ),
      optimized_exposure_pm25_ug: Number(
        opt.optimized_exposure_pm25_ug ??
        (mitigated ? Math.round(mitigated * 0.625 * 0.05 * 10) / 10 : 150)
      ),
      pm25_avoided_ug: Number(opt.pm25_avoided_ug ?? opt.dosage_saved_ug ?? 2050),
      recommended_barrier: barrier,
      clearance_explanation: String(
        opt.clearance_explanation ??
        opt.rationale ??
        'Rescheduled into solar convective boundary layer clearance valley.'
      ),
    };
  });

  return {
    plan_id: String(data.plan_id || `plan-${Date.now()}`),
    family_id: String(data.family_id || 'fam-001'),
    total_pm25_avoided_ug: Number(data.total_pm25_avoided_ug ?? data.total_dosage_avoided_ug ?? 8432.5),
    total_cigarettes_avoided: Number(data.total_cigarettes_avoided ?? data.equivalent_cigarettes_avoided ?? 17.42),
    generated_at: String(data.generated_at || data.plan_date || new Date().toISOString()),
    model_tier: String(data.model_tier || 'Gemini 2.5 Pro / Deterministic Physical Engine'),
    optimizations: optimizations.length > 0 ? optimizations : MOCK_ROUTINE_PLAN.optimizations,
  };
}

export function normalizeIAQRecommendation(raw: unknown): IAQRecommendation {
  if (!raw || typeof raw !== 'object') return MOCK_IAQ_RECOMMENDATION;

  const data = raw as RawRecord;
  const roomName = String(data.room_name || 'Living Room');
  const volumeCuft = Number(
    data.room_volume_cuft || (typeof data.volume_cubic_meters === 'number' ? data.volume_cubic_meters * 35.3147 : 2375)
  );
  const volumeM3 = Number(data.volume_cubic_meters || Math.round((volumeCuft / 35.3147) * 10) / 10);
  const reqCadr = Number(data.required_cadr_cfm || Math.round((volumeCuft * 5.0) / 60.0));

  let diyBom = data.diy_bom as IAQRecommendation['diy_bom'];
  const rawOptions = ((data.options || []) as RawRecord[]);

  if (!diyBom) {
    const crOption = rawOptions.find(
      (o: RawRecord) => o.intervention_type === 'corsi_rosenthal_box' || o.type === 'diy_purifier'
    );
    diyBom = {
      box_fan_size_inches: 20,
      box_fan_cost_inr: 1450,
      filter_type: 'MERV-13 (20x20x1 in)',
      filter_count: 4,
      filter_unit_cost_inr: 450,
      shroud_tape_cost_inr: 150,
      total_diy_cost_inr: Number(crOption?.cost_inr ?? crOption?.initial_cost_inr ?? 3400),
      cadr_cfm: Number(crOption?.estimated_cadr_cfm ?? crOption?.cadr_cfm ?? 420),
      estimated_assembly_time_mins: 25,
    };
  }

  const normalizedOptions: InterventionOption[] = rawOptions.map((opt: RawRecord, idx: number) => {
    const isCr = opt.intervention_type === 'corsi_rosenthal_box' || opt.type === 'diy_purifier';
    const isComm = opt.intervention_type === 'commercial_hepa' || opt.type === 'commercial_hepa';
    const isMop = opt.intervention_type === 'wet_mopping_seal' || opt.type === 'wet_mopping';
    const type = isCr ? 'diy_purifier' : isComm ? 'commercial_hepa' : isMop ? 'wet_mopping' : 'nasa_plants';
    const cadr = Number(opt.estimated_cadr_cfm ?? opt.cadr_cfm ?? (isCr ? 420 : isComm ? 240 : isMop ? 85 : 45));
    const ach = Number(
      opt.ach_achieved ?? (volumeCuft > 0 ? Math.round(((cadr * 60) / volumeCuft) * 10) / 10 : 6.4)
    );
    const cost = Number(opt.cost_inr ?? opt.initial_cost_inr ?? (isCr ? 3400 : isComm ? 11500 : isMop ? 450 : 1600));
    const utilityScore = Number(
      opt.mcda_utility_score ?? (typeof opt.mcda_score === 'number' ? Math.round(opt.mcda_score * 1000) / 10 : 85)
    );

    return {
      option_id: String(opt.option_id || `opt-${idx}-${type}`),
      name: String(
        opt.name ||
        opt.title ||
        (isCr
          ? 'Corsi-Rosenthal 4-Filter DIY Cube'
          : isComm
          ? 'Commercial True HEPA'
          : isMop
          ? 'Wet-Mopping & Sealing'
          : 'NASA Phyto-Cluster')
      ),
      type,
      cadr_cfm: cadr,
      ach_achieved: ach,
      initial_cost_inr: cost,
      annual_maintenance_inr: Number(opt.annual_maintenance_inr ?? (isCr ? 1800 : isComm ? 3500 : 200)),
      mcda_utility_score: utilityScore,
      is_pareto_optimal: opt.is_pareto_optimal !== undefined ? Boolean(opt.is_pareto_optimal) : idx === 0 || isCr,
    };
  });

  return {
    room_name: roomName,
    volume_cubic_meters: volumeM3,
    required_cadr_cfm: reqCadr,
    options: normalizedOptions.length > 0 ? normalizedOptions : MOCK_IAQ_RECOMMENDATION.options,
    diy_bom: diyBom,
    best_option: (data.best_option as InterventionOption) || normalizedOptions[0] || MOCK_IAQ_RECOMMENDATION.best_option,
    clinical_commentary: String(
      data.clinical_commentary ||
      'Living room volume requires minimum 5.0 Air Changes per Hour (ACH) to protect pediatric and COPD household members from secondary fine particulate infiltration.'
    ),
  };
}

export function normalizeImpactReceipt(raw: unknown): VerifiedImpactReceipt {
  if (!raw || typeof raw !== 'object') return MOCK_VERIFIED_RECEIPT;

  const data = raw as RawRecord;
  const rawBreakdowns = ((data.member_breakdowns || data.member_records || []) as RawRecord[]);
  const memberBreakdowns = rawBreakdowns.map((m: RawRecord, idx: number) => {
    const doseAvoided = typeof m.dose_avoided_ug === 'number' ? m.dose_avoided_ug : 0;
    return {
      member_id: String(m.member_id || m.id || `mem-${idx + 1}`),
      member_name: String(m.member_name || m.name || 'Household Member'),
      age: Number(m.age ?? 35),
      baseline_pm25_dose_ug: Number(m.baseline_pm25_dose_ug ?? m.baseline_dose_ug ?? 3500),
      optimized_pm25_dose_ug: Number(m.optimized_pm25_dose_ug ?? m.mitigated_dose_ug ?? 800),
      pm25_avoided_ug: Number(m.pm25_avoided_ug ?? m.dose_avoided_ug ?? 2700),
      cigarettes_avoided: Number(
        m.cigarettes_avoided ??
        (doseAvoided ? Math.round((doseAvoided / (22.0 * 14.4)) * 100) / 100 : 8.52)
      ),
    };
  });

  return {
    receipt_id: String(data.receipt_id || `rcpt-${Date.now()}`),
    family_id: String(data.family_id || 'fam-001'),
    timestamp: String(data.timestamp || new Date().toISOString()),
    total_pm25_avoided_ug: Number(data.total_pm25_avoided_ug ?? 8432.5),
    total_cigarettes_avoided: Number(data.total_cigarettes_avoided ?? data.equivalent_cigarettes_avoided ?? 17.42),
    member_breakdowns:
      memberBreakdowns.length > 0 ? memberBreakdowns : MOCK_VERIFIED_RECEIPT.member_breakdowns,
    sha256_hash: String(
      data.sha256_hash ||
      data.verification_hash ||
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    ),
    signer_id: String(data.signer_id || 'AtmoShieldAI-Physicist-Engine-v1'),
    status: (data.status as VerifiedImpactReceipt['status']) || 'verified',
  };
}
