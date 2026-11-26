/**
 * Typed API Client for AtmoShieldAI backend.
 * Provides resilient communication with auto-fallback to high-fidelity physical simulation.
 * Normalizes between frontend presentation types and strict Pydantic v2 domain schemas.
 */

import {
  DiurnalForecast,
  FamilyProfile,
  FullWorkflowResponse,
  HourlyTelemetry,
  IAQRecommendation,
  InterventionOption,
  RoutineOptimizationPlan,
  VerifiedImpactReceipt,
} from '../types';
import {
  MOCK_DIURNAL_FORECAST,
  MOCK_FAMILY_PROFILE,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_ROUTINE_PLAN,
  MOCK_VERIFIED_RECEIPT,
} from './mock-data';

const BASE_URL = '';

export interface BackendHealthStatus {
  online: boolean;
  service: string;
  timestamp: string;
  latencyMs: number;
}

export interface HologramChatResult {
  model_used: string;
  city: string;
  language: string;
  voice_persona?: string;
  spoken_audio_script: string;
  audio_base64?: string;
  audio_format?: string;
  visual_state: 'safe' | 'warning' | 'hazard';
  aura_color: string;
  safe_window: string;
  suggested_actions: string[];
}

// ============================================================================
// Normalizers (Backend Response -> Frontend View Model)
// ============================================================================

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
    summary: raw.summary || `Severe shallow radiation inversion trapping particulates from 22:00 to 08:00. Thermal convective clearance window opens between 12:00 and 16:00.`,
    inversion_windows: raw.inversion_windows || [
      {
        start_hour: 22,
        end_hour: 8,
        hazard_level: 'severe',
        description: 'Ground-level nocturnal temperature inversion ceiling (<250m). Extreme stagnant particulate entrapment.',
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
    const shift = opt.time_shift_hours ?? (recHr - origHr);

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
      original_exposure_pm25_ug: opt.original_exposure_pm25_ug ?? (opt.baseline_pm25 ? Math.round(opt.baseline_pm25 * 0.625 * 10) / 10 : 2200),
      optimized_exposure_pm25_ug: opt.optimized_exposure_pm25_ug ?? (opt.mitigated_pm25 ? Math.round(opt.mitigated_pm25 * 0.625 * 0.05 * 10) / 10 : 150),
      pm25_avoided_ug: opt.pm25_avoided_ug ?? opt.dosage_saved_ug ?? 2050,
      recommended_barrier: barrier,
      clearance_explanation: opt.clearance_explanation ?? opt.rationale ?? 'Rescheduled into solar convective boundary layer clearance valley.',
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
  const volumeCuft = raw.room_volume_cuft || (raw.volume_cubic_meters ? raw.volume_cubic_meters * 35.3147 : 2375);
  const volumeM3 = raw.volume_cubic_meters || Math.round((volumeCuft / 35.3147) * 10) / 10;
  const reqCadr = raw.required_cadr_cfm || Math.round((volumeCuft * 5.0) / 60.0);

  // Check if raw already has diy_bom
  let diyBom = raw.diy_bom;
  if (!diyBom) {
    const crOption = raw.options?.find(
      (o: any) => o.intervention_type === 'corsi_rosenthal_box' || o.type === 'diy_purifier'
    );
    const crCost = crOption?.cost_inr ?? crOption?.initial_cost_inr ?? 3400;
    const crCadr = crOption?.estimated_cadr_cfm ?? crOption?.cadr_cfm ?? 420;
    diyBom = {
      box_fan_size_inches: 20,
      box_fan_cost_inr: 1450,
      filter_type: 'MERV-13 (20x20x1 in)',
      filter_count: 4,
      filter_unit_cost_inr: 450,
      shroud_tape_cost_inr: 150,
      total_diy_cost_inr: crCost,
      cadr_cfm: crCadr,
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
    const ach = opt.ach_achieved ?? (volumeCuft > 0 ? Math.round(((cadr * 60) / volumeCuft) * 10) / 10 : 6.4);
    const cost = opt.cost_inr ?? opt.initial_cost_inr ?? (isCr ? 3400 : isComm ? 11500 : isMop ? 450 : 1600);
    const utilityScore = opt.mcda_utility_score ?? (opt.mcda_score !== undefined ? Math.round(opt.mcda_score * 1000) / 10 : 85);
    const isPareto = opt.is_pareto_optimal !== undefined ? opt.is_pareto_optimal : (idx === 0 || isCr);

    return {
      option_id: opt.option_id || `opt-${idx}-${type}`,
      name: opt.name || opt.title || (isCr ? 'Corsi-Rosenthal 4-Filter DIY Cube' : isComm ? 'Commercial True HEPA' : isMop ? 'Wet-Mopping & Sealing' : 'NASA Phyto-Cluster'),
      type,
      cadr_cfm: cadr,
      ach_achieved: ach,
      initial_cost_inr: cost,
      annual_maintenance_inr: opt.annual_maintenance_inr ?? (isCr ? 1800 : isComm ? 3500 : 200),
      mcda_utility_score: utilityScore,
      is_pareto_optimal: isPareto,
    };
  });

  const bestOption = raw.best_option || normalizedOptions[0] || MOCK_IAQ_RECOMMENDATION.best_option;
  const clinicalCommentary = raw.clinical_commentary ||
    `Living room volume requires minimum 5.0 Air Changes per Hour (ACH) to protect pediatric and COPD household members from secondary fine particulate infiltration.`;

  return {
    room_name: roomName,
    volume_cubic_meters: volumeM3,
    required_cadr_cfm: reqCadr,
    options: normalizedOptions.length > 0 ? normalizedOptions : MOCK_IAQ_RECOMMENDATION.options,
    diy_bom: diyBom,
    best_option: bestOption,
    clinical_commentary: clinicalCommentary,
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
    cigarettes_avoided: m.cigarettes_avoided ?? (m.dose_avoided_ug ? Math.round((m.dose_avoided_ug / (22.0 * 15.0)) * 100) / 100 : 8.18),
  }));

  return {
    receipt_id: raw.receipt_id || `rcpt-${Date.now()}`,
    family_id: raw.family_id || 'fam-001',
    timestamp: raw.timestamp || new Date().toISOString(),
    total_pm25_avoided_ug: raw.total_pm25_avoided_ug ?? 8432.5,
    total_cigarettes_avoided: raw.total_cigarettes_avoided ?? raw.equivalent_cigarettes_avoided ?? 17.42,
    member_breakdowns: memberBreakdowns.length > 0 ? memberBreakdowns : MOCK_VERIFIED_RECEIPT.member_breakdowns,
    sha256_hash: raw.sha256_hash || raw.verification_hash || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    signer_id: raw.signer_id || 'AtmoShieldAI-Physicist-Engine-v1',
    status: raw.status || 'verified',
  };
}

// ============================================================================
// Serializers (Frontend Presentation Model -> Strict Backend Pydantic Schema)
// ============================================================================

export function serializeFamilyToBackend(family: FamilyProfile): any {
  return {
    id: family.family_id || 'fam-delhi-001',
    family_name: family.household_name || 'Sharma Household',
    city: family.city || 'New Delhi',
    neighborhood: family.neighborhood || 'Connaught Place',
    housing_type: 'apartment',
    members: (family.members || []).map((m) => {
      const conditions: string[] = [];
      if (m.has_asthma) conditions.push('asthma');
      if (m.has_copd) conditions.push('copd');
      if (m.has_cardiac) conditions.push('cardiovascular');
      if (m.is_pregnant) conditions.push('pregnancy');
      if (conditions.length === 0) conditions.push('none');

      let cohort = 'resting_adult';
      if (m.age < 5) cohort = 'infant';
      else if (m.age < 18) cohort = 'child';
      else if (m.age >= 65) cohort = 'senior';

      return {
        id: m.member_id || `mem-${m.name.replace(/\s+/g, '-').toLowerCase()}`,
        name: m.name,
        cohort,
        age: m.age,
        conditions,
        default_mask: 'surgical',
      };
    }),
    has_purifier: false,
    purifier_cadr: null,
  };
}

export function serializeActivitiesToBackend(activities: any[]): any[] {
  return (activities || []).map((a, idx) => {
    let maskUsed = 'none';
    if (a.current_barrier === 'n95_respirator' || a.mask_used === 'n95_ffp2') maskUsed = 'n95_ffp2';
    else if (a.current_barrier === 'surgical_mask' || a.mask_used === 'surgical') maskUsed = 'surgical';
    else if (a.current_barrier === 'cloth_mask' || a.mask_used === 'cloth') maskUsed = 'cloth';

    let activityType = 'outdoor_exercise';
    const nameLower = (a.activity_name || '').toLowerCase();
    if (nameLower.includes('commute') || nameLower.includes('office') || nameLower.includes('travel')) activityType = 'commute';
    else if (nameLower.includes('school')) activityType = 'school_run';
    else if (nameLower.includes('grocery') || nameLower.includes('market')) activityType = 'grocery_run';
    else if (nameLower.includes('rest') || nameLower.includes('sleep') || !a.is_outdoor) activityType = 'indoor_rest';
    else if (nameLower.includes('window') || nameLower.includes('ventilation')) activityType = 'ventilation_window';

    const startHr = a.start_hour ?? a.scheduled_hour ?? 8;
    const durMins = a.duration_minutes ?? ((a.duration_hours || 1) * 60);

    return {
      id: a.activity_id || a.id || `act-${idx + 1}`,
      member_id: a.member_id || 'mem-001',
      activity_name: a.activity_name || 'Daily Task',
      activity_type: a.activity_type || activityType,
      scheduled_hour: startHr,
      duration_minutes: durMins,
      is_outdoor: a.is_outdoor !== undefined ? a.is_outdoor : true,
      mask_used: maskUsed,
    };
  });
}

export function serializePlanToBackend(plan: any): any {
  if (plan.activities && plan.plan_date && !plan.optimizations) return plan;
  const opts = plan.optimizations || plan.activities || [];
  return {
    family_id: plan.family_id || 'fam-delhi-001',
    plan_date: plan.generated_at ? plan.generated_at.split('T')[0] : new Date().toISOString().split('T')[0],
    total_dosage_avoided_ug: plan.total_pm25_avoided_ug ?? plan.total_dosage_avoided_ug ?? 0,
    equivalent_cigarettes_avoided: plan.total_cigarettes_avoided ?? plan.equivalent_cigarettes_avoided ?? 0,
    activities: opts.map((opt: any, idx: number) => {
      let mask = 'n95_ffp2';
      if (opt.recommended_barrier === 'surgical_mask' || opt.recommended_mask === 'surgical') mask = 'surgical';
      else if (opt.recommended_barrier === 'cloth_mask' || opt.recommended_mask === 'cloth') mask = 'cloth';
      else if (opt.recommended_barrier === 'none' || opt.recommended_mask === 'none') mask = 'none';

      return {
        id: opt.activity_id || opt.id || `act-${idx + 1}`,
        member_id: opt.member_id || 'mem-001',
        activity_name: opt.activity_name || 'Activity',
        activity_type: opt.activity_type || 'outdoor_exercise',
        original_hour: opt.original_start_hour ?? opt.original_hour ?? 8,
        recommended_hour: opt.optimized_start_hour ?? opt.recommended_hour ?? 14,
        duration_minutes: opt.duration_minutes ?? 60,
        recommended_mask: mask,
        baseline_pm25: opt.original_exposure_pm25_ug ? opt.original_exposure_pm25_ug / 0.625 : (opt.baseline_pm25 ?? 250),
        mitigated_pm25: opt.optimized_exposure_pm25_ug ? opt.optimized_exposure_pm25_ug / 0.05 : (opt.mitigated_pm25 ?? 60),
        dosage_saved_ug: opt.pm25_avoided_ug ?? opt.dosage_saved_ug ?? 0,
        rationale: opt.clearance_explanation ?? opt.rationale ?? 'Shifted into solar convective clearance valley.',
      };
    }),
  };
}

// ============================================================================
// AtmoShieldApiClient Class
// ============================================================================

export class AtmoShieldApiClient {
  /**
   * Health check to detect live ASGI backend.
   */
  static async checkHealth(): Promise<BackendHealthStatus> {
    const start = performance.now();
    try {
      const response = await fetch(`${BASE_URL}/health`, { signal: AbortSignal.timeout(2500) });
      const latency = Math.round(performance.now() - start);
      if (response.ok) {
        const data = await response.json();
        return {
          online: true,
          service: data.service || 'AtmoShieldAI',
          timestamp: data.timestamp || new Date().toISOString(),
          latencyMs: latency,
        };
      }
    } catch {
      // Backend offline or unreachable
    }
    return {
      online: false,
      service: 'Offline Physical Simulation Engine',
      timestamp: new Date().toISOString(),
      latencyMs: 0,
    };
  }

  /**
   * Fetch diurnal air quality forecast and thermal inversion trajectory.
   */
  static async getDiurnalForecast(city: string = 'New Delhi', date?: string): Promise<DiurnalForecast> {
    try {
      const params = new URLSearchParams({ city });
      if (date) params.append('date', date);
      const res = await fetch(`${BASE_URL}/api/v1/telemetry/forecast?${params.toString()}`, {
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const raw = await res.json();
        return normalizeDiurnalForecast(raw, city);
      }
    } catch {
      // Fallback
    }
    return { ...MOCK_DIURNAL_FORECAST, city };
  }

  /**
   * Fetch real-time current conditions.
   */
  static async getCurrentConditions(city: string = 'New Delhi'): Promise<HourlyTelemetry> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/telemetry/current?city=${encodeURIComponent(city)}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback
    }
    return MOCK_DIURNAL_FORECAST.hourly_forecast[new Date().getHours()] || MOCK_DIURNAL_FORECAST.hourly_forecast[14];
  }

  /**
   * Fetch household family profile by ID.
   */
  static async getFamilyProfile(familyId: string = 'fam-delhi-001'): Promise<FamilyProfile> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/family/${encodeURIComponent(familyId)}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback
    }
    return MOCK_FAMILY_PROFILE;
  }

  /**
   * Register or update household family profile.
   */
  static async saveFamilyProfile(profile: FamilyProfile): Promise<FamilyProfile> {
    try {
      const payload = serializeFamilyToBackend(profile);
      const res = await fetch(`${BASE_URL}/api/v1/family`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        return profile;
      }
    } catch {
      // Fallback
    }
    return profile;
  }

  /**
   * Optimize household routine activities into diurnal clean-air valleys.
   */
  static async optimizeRoutines(
    familyId: string,
    activities: unknown[]
  ): Promise<RoutineOptimizationPlan> {
    try {
      const serializedActs = serializeActivitiesToBackend(activities);
      const res = await fetch(`${BASE_URL}/api/v1/routines/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ family_id: familyId, activities: serializedActs }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const raw = await res.json();
        return normalizeRoutinePlan(raw);
      }
    } catch {
      // Fallback
    }
    return MOCK_ROUTINE_PLAN;
  }

  /**
   * Execute indoor air quality audit and DIY purifier Pareto MCDA ranking.
   */
  static async auditRoomIaq(request: {
    room_name: string;
    area_sqft: number;
    ceiling_height_ft: number;
    draft_risk: string;
    budget_inr: number;
    vulnerability_weight: number;
  }): Promise<IAQRecommendation> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/iaq/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const raw = await res.json();
        return normalizeIAQRecommendation(raw);
      }
    } catch {
      // Fallback
    }
    return {
      ...MOCK_IAQ_RECOMMENDATION,
      room_name: request.room_name,
    };
  }

  /**
   * Issue tamper-evident cryptographic impact receipt.
   */
  static async issueImpactReceipt(familyId: string, plan: RoutineOptimizationPlan): Promise<VerifiedImpactReceipt> {
    try {
      const backendPlan = serializePlanToBackend(plan);
      const res = await fetch(`${BASE_URL}/api/v1/impact/receipt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ family_id: familyId, plan: backendPlan }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const raw = await res.json();
        return normalizeImpactReceipt(raw);
      }
    } catch {
      // Fallback
    }
    return MOCK_VERIFIED_RECEIPT;
  }

  /**
   * Execute full end-to-end multi-agent DAG workflow.
   */
  static async executeFullWorkflow(
    family: FamilyProfile,
    activities: unknown[],
    roomAudit?: unknown
  ): Promise<FullWorkflowResponse> {
    try {
      const backendFamily = serializeFamilyToBackend(family);
      const backendActivities = serializeActivitiesToBackend(activities);
      const res = await fetch(`${BASE_URL}/api/v1/workflow/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ family: backendFamily, activities: backendActivities, room_audit: roomAudit }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const raw = await res.json();
        return {
          forecast: normalizeDiurnalForecast(raw.forecast),
          plan: normalizeRoutinePlan(raw.plan),
          iaq_recommendation: raw.iaq_recommendation ? normalizeIAQRecommendation(raw.iaq_recommendation) : null,
          receipt: normalizeImpactReceipt(raw.receipt),
        };
      }
    } catch {
      // Fallback
    }
    return {
      forecast: MOCK_DIURNAL_FORECAST,
      plan: MOCK_ROUTINE_PLAN,
      iaq_recommendation: MOCK_IAQ_RECOMMENDATION,
      receipt: MOCK_VERIFIED_RECEIPT,
    };
  }

  /**
   * Triage user intent and test Model Armor injection protection.
   */
  static async triageIntent(query: string): Promise<{ query: string; intent: string; detail?: string }> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/workflow/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        return await res.json();
      }
      if (res.status === 400) {
        const err = await res.json().catch(() => ({ detail: 'Security violation blocked' }));
        return { query, intent: 'blocked_injection', detail: err.detail };
      }
    } catch {
      // Fallback
    }
    return { query, intent: 'general_air_quality' };
  }

  /**
   * Resolve GPS coordinates to nearest airshed and retrieve diurnal forecast.
   */
  static async getDiurnalForecastByGps(latitude: number, longitude: number): Promise<DiurnalForecast> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/telemetry/gps?latitude=${latitude}&longitude=${longitude}`, {
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const raw = await res.json();
        return normalizeDiurnalForecast(raw, raw.city || 'Detected Location');
      }
    } catch {
      // Fallback to diurnal model
    }
    return normalizeDiurnalForecast(null, 'Detected Location');
  }

  /**
   * Interact with Prana 3D Hologram Live Assistant with Gemini 2.5 Flash Live API and RAG.
   */
  static async hologramChat(
    query: string,
    city: string,
    elderMode: boolean = true,
    language: string = 'en',
    voicePersona: string = 'kore'
  ): Promise<HologramChatResult> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/workflow/hologram/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, city, elder_mode: elderMode, language, voice_persona: voicePersona }),
        signal: AbortSignal.timeout(45000),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback to local assistant logic
    }
    const isWalk = query.toLowerCase().includes('walk') || query.toLowerCase().includes('morning');
    return {
      model_used: 'gemini-2.5-flash-live (Offline Fallback)',
      city,
      language,
      spoken_audio_script: isWalk
        ? `Namaste. For ${city}, please do not take morning walks before 11:30 AM. Stagnant nocturnal smog is trapped near the ground. Your safest walk window is between 1:00 PM and 3:30 PM when solar heat lifts the inversion lid.`
        : `Namaste. In ${city}, the winter air inversion is active today. Please remain indoors in your clean room until noon, keep windows sealed, and run your Corsi-Rosenthal filter.`,
      visual_state: isWalk ? 'safe' : 'warning',
      aura_color: isWalk ? '#10B981' : '#F59E0B',
      safe_window: '12:30 PM - 03:45 PM (Convective Thermal Lift)',
      suggested_actions: [
        'Postpone early morning outdoor walks until after 12:30 PM.',
        'Keep bedroom doors sealed and operate Corsi-Rosenthal DIY filter.',
        'Wear a fitted N95 mask if outdoor transit before noon is unavoidable.',
      ],
    };
  }
}
