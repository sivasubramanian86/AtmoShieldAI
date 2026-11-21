/**
 * Core domain types for AtmoShieldAI frontend.
 * Matches backend Pydantic v2 domain schemas exactly.
 */

export type NavTabId =
  | 'today-shield'
  | 'when-to-go-out'
  | 'family-radar'
  | 'routine-shifter'
  | 'iaq-studio'
  | 'impact-ledger'
  | 'faq'
  | 'emergency'
  | 'settings'
  | 'chronometer';

export interface HourlyTelemetry {
  hour: number;
  time_label: string;
  pm25: number;
  pm10: number;
  aqi: number;
  temperature_c: number;
  humidity_pct: number;
  boundary_layer_height_m: number;
  inversion_risk: 'low' | 'moderate' | 'high' | 'severe';
  dispersion_index: number;
  is_inversion_hazard: boolean;
  is_convective_valley: boolean;
  inversion_index?: number;
  aqi_level?: string;
}

export interface InversionWindow {
  start_hour: number;
  end_hour: number;
  hazard_level: 'moderate' | 'high' | 'severe';
  description: string;
}

export interface DiurnalForecast {
  city: string;
  date: string;
  generated_at?: string;
  hourly_forecast: HourlyTelemetry[];
  hourly?: HourlyTelemetry[];
  inversion_windows?: InversionWindow[];
  safe_ventilation_windows?: [number, number][];
  peak_smog_hours?: number[];
  average_pm25?: number;
  peak_pm25_hour: number;
  peak_pm25_value: number;
  valley_pm25_hour: number;
  valley_pm25_value: number;
  summary: string;
}

export interface VulnerabilityAssessment {
  pediatric_risk: boolean;
  geriatric_risk: boolean;
  clinical_risk: boolean;
  aggregate_vulnerability_score: number;
  inhalation_multiplier: number;
  primary_concerns: string[];
}

export interface FamilyMember {
  member_id: string;
  name: string;
  age: number;
  has_asthma: boolean;
  has_cardiac: boolean;
  has_copd: boolean;
  is_pregnant: boolean;
  daily_inhalation_volume_m3: number;
  vulnerability_factor: number;
}

export interface FamilyProfile {
  family_id: string;
  household_name: string;
  city: string;
  neighborhood: string;
  members: FamilyMember[];
  vulnerability_summary?: VulnerabilityAssessment;
}

export interface DailyActivity {
  activity_id: string;
  member_id: string;
  activity_name: string;
  start_hour: number;
  duration_hours: number;
  is_outdoor: boolean;
  exertion_level: 'light' | 'moderate' | 'heavy';
  current_barrier: 'none' | 'cloth_mask' | 'surgical_mask' | 'n95_respirator';
}

export interface ActivityOptimization {
  activity_id: string;
  member_name: string;
  activity_name: string;
  original_start_hour: number;
  optimized_start_hour: number;
  time_shift_hours: number;
  original_exposure_pm25_ug: number;
  optimized_exposure_pm25_ug: number;
  pm25_avoided_ug: number;
  recommended_barrier: 'none' | 'cloth_mask' | 'surgical_mask' | 'n95_respirator';
  clearance_explanation: string;
}

export interface RoutineOptimizationPlan {
  plan_id: string;
  family_id: string;
  optimizations: ActivityOptimization[];
  total_pm25_avoided_ug: number;
  total_cigarettes_avoided: number;
  generated_at: string;
  model_tier: string;
}

export interface CorsiRosenthalBOM {
  box_fan_size_inches: number;
  box_fan_cost_inr: number;
  filter_type: string;
  filter_count: number;
  filter_unit_cost_inr: number;
  shroud_tape_cost_inr: number;
  total_diy_cost_inr: number;
  cadr_cfm: number;
  estimated_assembly_time_mins: number;
}

export interface InterventionOption {
  option_id: string;
  name: string;
  type: 'diy_purifier' | 'commercial_hepa' | 'wet_mopping' | 'nasa_plants';
  cadr_cfm: number;
  ach_achieved: number;
  initial_cost_inr: number;
  annual_maintenance_inr: number;
  mcda_utility_score: number;
  is_pareto_optimal: boolean;
}

export interface IAQRecommendation {
  room_name: string;
  volume_cubic_meters: number;
  required_cadr_cfm: number;
  options: InterventionOption[];
  diy_bom: CorsiRosenthalBOM;
  best_option: InterventionOption;
  clinical_commentary: string;
}

export interface MemberDosageDetail {
  member_id: string;
  member_name: string;
  age: number;
  baseline_pm25_dose_ug: number;
  optimized_pm25_dose_ug: number;
  pm25_avoided_ug: number;
  cigarettes_avoided: number;
}

export interface VerifiedImpactReceipt {
  receipt_id: string;
  family_id: string;
  timestamp: string;
  total_pm25_avoided_ug: number;
  total_cigarettes_avoided: number;
  member_breakdowns: MemberDosageDetail[];
  sha256_hash: string;
  signer_id: string;
  status: 'verified' | 'unverified';
}

export interface FullWorkflowResponse {
  forecast: DiurnalForecast;
  plan: RoutineOptimizationPlan;
  iaq_recommendation: IAQRecommendation | null;
  receipt: VerifiedImpactReceipt;
}
