import { DiurnalForecast, FamilyProfile, IAQRecommendation, RoutineOptimizationPlan, VerifiedImpactReceipt } from '../types';

export const MOCK_DIURNAL_FORECAST: DiurnalForecast = {
  city: 'New Delhi (NCR)',
  date: '2026-11-21',
  generated_at: '2026-11-21T18:00:00+05:30',
  peak_pm25_hour: 4,
  peak_pm25_value: 485.0,
  valley_pm25_hour: 14,
  valley_pm25_value: 92.5,
  summary: 'Severe shallow radiation inversion trapping particulates from 22:00 to 08:00. Thermal convective clearance window opens between 12:00 and 16:00 as boundary layer elevates to 1,250m.',
  inversion_windows: [
    {
      start_hour: 22,
      end_hour: 8,
      hazard_level: 'severe',
      description: 'Ground-level nocturnal temperature inversion ceiling (<250m). Extreme stagnant particulate entrapment.',
    },
    {
      start_hour: 8,
      end_hour: 11,
      hazard_level: 'moderate',
      description: 'Morning solar transition with gradual boundary layer lift.',
    },
  ],
  hourly_forecast: Array.from({ length: 24 }, (_, h) => {
    // Diurnal curve simulation: high at night/dawn, valley 12-16
    let pm25 = 120;
    let boundaryM = 400;
    let invRisk: 'low' | 'moderate' | 'high' | 'severe' = 'moderate';
    let isHazard = false;
    let isValley = false;

    if (h >= 0 && h <= 6) {
      pm25 = 420 + Math.sin(h) * 65;
      boundaryM = 180 + h * 10;
      invRisk = 'severe';
      isHazard = true;
    } else if (h >= 7 && h <= 10) {
      pm25 = 340 - (h - 7) * 50;
      boundaryM = 300 + (h - 7) * 150;
      invRisk = 'high';
      isHazard = true;
    } else if (h >= 11 && h <= 16) {
      pm25 = 92 + Math.abs(h - 14) * 15;
      boundaryM = 1100 + (4 - Math.abs(h - 14)) * 75;
      invRisk = 'low';
      isValley = true;
    } else if (h >= 17 && h <= 20) {
      pm25 = 180 + (h - 17) * 55;
      boundaryM = 650 - (h - 17) * 110;
      invRisk = 'moderate';
    } else {
      pm25 = 380 + (h - 21) * 35;
      boundaryM = 240 - (h - 21) * 20;
      invRisk = 'severe';
      isHazard = true;
    }

    const aqi = Math.min(500, Math.round(pm25 * 1.05 + 15));

    return {
      hour: h,
      time_label: `${h.toString().padStart(2, '0')}:00`,
      pm25: Math.round(pm25),
      pm10: Math.round(pm25 * 1.6),
      aqi,
      temperature_c: Math.round(18 + Math.sin((h - 9) * 0.25) * 8),
      humidity_pct: Math.round(68 - Math.sin((h - 9) * 0.25) * 25),
      boundary_layer_height_m: Math.round(boundaryM),
      inversion_risk: invRisk,
      dispersion_index: Math.round((boundaryM / 1250) * 100),
      is_inversion_hazard: isHazard,
      is_convective_valley: isValley,
    };
  }),
};

export const MOCK_FAMILY_PROFILE: FamilyProfile = {
  family_id: 'fam-delhi-001',
  household_name: 'Sharma Household',
  city: 'New Delhi',
  neighborhood: 'Rohini Sector 14',
  vulnerability_summary: {
    pediatric_risk: true,
    geriatric_risk: true,
    clinical_risk: true,
    aggregate_vulnerability_score: 2.35,
    inhalation_multiplier: 1.85,
    primary_concerns: [
      'Aarav (4 yo) has developing pulmonary alveoli with 2.4x higher ventilation per kg.',
      'Ramesh (71 yo) has diagnosed COPD and cardiovascular sensitivity.',
      'High ambient baseline PM2.5 in North-West Delhi.',
    ],
  },
  members: [
    {
      member_id: 'mem-001',
      name: 'Ramesh Sharma',
      age: 71,
      has_asthma: false,
      has_cardiac: true,
      has_copd: true,
      is_pregnant: false,
      daily_inhalation_volume_m3: 13.5,
      vulnerability_factor: 2.8,
    },
    {
      member_id: 'mem-002',
      name: 'Sunita Sharma',
      age: 68,
      has_asthma: false,
      has_cardiac: false,
      has_copd: false,
      is_pregnant: false,
      daily_inhalation_volume_m3: 12.0,
      vulnerability_factor: 1.5,
    },
    {
      member_id: 'mem-003',
      name: 'Vikram Sharma',
      age: 38,
      has_asthma: false,
      has_cardiac: false,
      has_copd: false,
      is_pregnant: false,
      daily_inhalation_volume_m3: 16.5,
      vulnerability_factor: 1.0,
    },
    {
      member_id: 'mem-004',
      name: 'Pooja Sharma',
      age: 35,
      has_asthma: true,
      has_cardiac: false,
      has_copd: false,
      is_pregnant: false,
      daily_inhalation_volume_m3: 14.0,
      vulnerability_factor: 2.2,
    },
    {
      member_id: 'mem-005',
      name: 'Aarav Sharma',
      age: 4,
      has_asthma: false,
      has_cardiac: false,
      has_copd: false,
      is_pregnant: false,
      daily_inhalation_volume_m3: 8.5,
      vulnerability_factor: 2.4,
    },
  ],
};

export const MOCK_ROUTINE_PLAN: RoutineOptimizationPlan = {
  plan_id: 'plan-delhi-7741',
  family_id: 'fam-delhi-001',
  total_pm25_avoided_ug: 8432.5,
  total_cigarettes_avoided: 17.42,
  generated_at: '2026-11-21T18:45:00+05:30',
  model_tier: 'gemini-2.5-pro / Deterministic Physical Engine',
  optimizations: [
    {
      activity_id: 'act-001',
      member_name: 'Ramesh Sharma',
      activity_name: 'Morning Park Walk',
      original_start_hour: 6,
      optimized_start_hour: 13,
      time_shift_hours: 7,
      original_exposure_pm25_ug: 3120.0,
      optimized_exposure_pm25_ug: 412.5,
      pm25_avoided_ug: 2707.5,
      recommended_barrier: 'n95_respirator',
      clearance_explanation: 'Shifted from nocturnal cold ground trap (460 ug/m3) to midday convective clearance valley (98 ug/m3). Added N95 seal for 95% filtration efficiency.',
    },
    {
      activity_id: 'act-002',
      member_name: 'Aarav Sharma',
      activity_name: 'Pre-school Outdoor Play',
      original_start_hour: 9,
      optimized_start_hour: 12,
      time_shift_hours: 3,
      original_exposure_pm25_ug: 1850.0,
      optimized_exposure_pm25_ug: 320.0,
      pm25_avoided_ug: 1530.0,
      recommended_barrier: 'n95_respirator',
      clearance_explanation: 'Morning fumigation peak avoided; shifted to solar expansion window with active vertical dispersion.',
    },
    {
      activity_id: 'act-003',
      member_name: 'Pooja Sharma',
      activity_name: 'Market Grocery Run',
      original_start_hour: 19,
      optimized_start_hour: 15,
      time_shift_hours: -4,
      original_exposure_pm25_ug: 2680.0,
      optimized_exposure_pm25_ug: 590.0,
      pm25_avoided_ug: 2090.0,
      recommended_barrier: 'n95_respirator',
      clearance_explanation: 'Shifted prior to evening rush-hour emissions and thermal inversion entrapment ceiling drop.',
    },
    {
      activity_id: 'act-004',
      member_name: 'Vikram Sharma',
      activity_name: 'Evening Outdoor Jog',
      original_start_hour: 21,
      optimized_start_hour: 14,
      time_shift_hours: -7,
      original_exposure_pm25_ug: 2850.0,
      optimized_exposure_pm25_ug: 745.0,
      pm25_avoided_ug: 2105.0,
      recommended_barrier: 'n95_respirator',
      clearance_explanation: 'Extreme heavy exertion shifted out of severe nocturnal smog lock.',
    },
  ],
};

export const MOCK_IAQ_RECOMMENDATION: IAQRecommendation = {
  room_name: 'Master Living Hall',
  volume_cubic_meters: 65.5,
  required_cadr_cfm: 245.0,
  clinical_commentary: 'Living room volume requires minimum 5.0 Air Changes per Hour (ACH) to protect pediatric and COPD household members from secondary fine particulate infiltration.',
  diy_bom: {
    box_fan_size_inches: 20,
    box_fan_cost_inr: 1450,
    filter_type: 'MERV-13 (20x20x1 in)',
    filter_count: 4,
    filter_unit_cost_inr: 450,
    shroud_tape_cost_inr: 150,
    total_diy_cost_inr: 3400,
    cadr_cfm: 420,
    estimated_assembly_time_mins: 25,
  },
  best_option: {
    option_id: 'opt-cr-box',
    name: 'Corsi-Rosenthal 4-Filter DIY Cube',
    type: 'diy_purifier',
    cadr_cfm: 420.0,
    ach_achieved: 6.4,
    initial_cost_inr: 3400.0,
    annual_maintenance_inr: 1800.0,
    mcda_utility_score: 94.6,
    is_pareto_optimal: true,
  },
  options: [
    {
      option_id: 'opt-cr-box',
      name: 'Corsi-Rosenthal 4-Filter DIY Cube',
      type: 'diy_purifier',
      cadr_cfm: 420.0,
      ach_achieved: 6.4,
      initial_cost_inr: 3400.0,
      annual_maintenance_inr: 1800.0,
      mcda_utility_score: 94.6,
      is_pareto_optimal: true,
    },
    {
      option_id: 'opt-comm-hepa',
      name: 'Commercial True HEPA Purifier (H13)',
      type: 'commercial_hepa',
      cadr_cfm: 260.0,
      ach_achieved: 3.9,
      initial_cost_inr: 12500.0,
      annual_maintenance_inr: 3500.0,
      mcda_utility_score: 72.1,
      is_pareto_optimal: false,
    },
    {
      option_id: 'opt-wet-mop',
      name: 'High-Frequency Wet Mopping Protocol',
      type: 'wet_mopping',
      cadr_cfm: 45.0,
      ach_achieved: 0.7,
      initial_cost_inr: 250.0,
      annual_maintenance_inr: 600.0,
      mcda_utility_score: 41.3,
      is_pareto_optimal: false,
    },
    {
      option_id: 'opt-nasa-plants',
      name: 'NASA Botanical Clean Air Bio-Array (Snake + Areca)',
      type: 'nasa_plants',
      cadr_cfm: 20.0,
      ach_achieved: 0.3,
      initial_cost_inr: 1800.0,
      annual_maintenance_inr: 400.0,
      mcda_utility_score: 28.5,
      is_pareto_optimal: false,
    },
  ],
};

export const MOCK_VERIFIED_RECEIPT: VerifiedImpactReceipt = {
  receipt_id: 'rcpt-sha256-delhi-7741',
  family_id: 'fam-delhi-001',
  timestamp: '2026-11-21T18:45:12+05:30',
  total_pm25_avoided_ug: 8432.5,
  total_cigarettes_avoided: 17.42,
  sha256_hash: '9e7b2824cf4dca671c63db76127cb4eb3a1f18549641ab331a720e9851e4d3f2',
  signer_id: 'AtmoShieldAI-LedgerAgent-v1.0.0',
  status: 'verified',
  member_breakdowns: [
    {
      member_id: 'mem-001',
      member_name: 'Ramesh Sharma (COPD, 71)',
      age: 71,
      baseline_pm25_dose_ug: 3120.0,
      optimized_pm25_dose_ug: 412.5,
      pm25_avoided_ug: 2707.5,
      cigarettes_avoided: 5.59,
    },
    {
      member_id: 'mem-005',
      member_name: 'Aarav Sharma (Pediatric, 4)',
      age: 4,
      baseline_pm25_dose_ug: 1850.0,
      optimized_pm25_dose_ug: 320.0,
      pm25_avoided_ug: 1530.0,
      cigarettes_avoided: 3.16,
    },
    {
      member_id: 'mem-004',
      member_name: 'Pooja Sharma (Asthmatic, 35)',
      age: 35,
      baseline_pm25_dose_ug: 2680.0,
      optimized_pm25_dose_ug: 590.0,
      pm25_avoided_ug: 2090.0,
      cigarettes_avoided: 4.32,
    },
    {
      member_id: 'mem-003',
      member_name: 'Vikram Sharma (Adult, 38)',
      age: 38,
      baseline_pm25_dose_ug: 2850.0,
      optimized_pm25_dose_ug: 745.0,
      pm25_avoided_ug: 2105.0,
      cigarettes_avoided: 4.35,
    },
  ],
};
