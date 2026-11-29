import { DailyActivity, FamilyProfile, RoutineOptimizationPlan } from '../types';

export interface SerializedMember {
  id: string;
  name: string;
  cohort: string;
  age: number;
  conditions: string[];
  default_mask: string;
}

export interface SerializedFamily {
  id: string;
  family_name: string;
  city: string;
  neighborhood: string;
  housing_type: string;
  members: SerializedMember[];
  has_purifier: boolean;
  purifier_cadr: number | null;
}

export interface SerializedActivity {
  id: string;
  member_id: string;
  activity_name: string;
  activity_type: string;
  scheduled_hour: number;
  duration_minutes: number;
  is_outdoor: boolean;
  mask_used: string;
}

export interface SerializedPlanActivity {
  id: string;
  member_id: string;
  activity_name: string;
  activity_type: string;
  original_hour: number;
  recommended_hour: number;
  duration_minutes: number;
  recommended_mask: string;
  baseline_pm25: number;
  mitigated_pm25: number;
  dosage_saved_ug: number;
  rationale: string;
}

export interface SerializedPlan {
  family_id: string;
  plan_date: string;
  total_dosage_avoided_ug: number;
  equivalent_cigarettes_avoided: number;
  activities: SerializedPlanActivity[];
}

type RawDict = Record<string, unknown>;

export function serializeFamilyToBackend(family: FamilyProfile): SerializedFamily {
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

export function serializeActivitiesToBackend(activities: unknown[]): SerializedActivity[] {
  return (activities || []).map((aItem, idx) => {
    const a = (aItem && typeof aItem === 'object' ? aItem : {}) as RawDict & Partial<DailyActivity>;
    let maskUsed = 'none';
    if (a.current_barrier === 'n95_respirator' || a.mask_used === 'n95_ffp2') maskUsed = 'n95_ffp2';
    else if (a.current_barrier === 'surgical_mask' || a.mask_used === 'surgical') maskUsed = 'surgical';
    else if (a.current_barrier === 'cloth_mask' || a.mask_used === 'cloth') maskUsed = 'cloth';

    let activityType = 'outdoor_exercise';
    const nameLower = String(a.activity_name || '').toLowerCase();
    if (nameLower.includes('commute') || nameLower.includes('office') || nameLower.includes('travel'))
      activityType = 'commute';
    else if (nameLower.includes('school')) activityType = 'school_run';
    else if (nameLower.includes('grocery') || nameLower.includes('market')) activityType = 'grocery_run';
    else if (nameLower.includes('rest') || nameLower.includes('sleep') || !a.is_outdoor)
      activityType = 'indoor_rest';
    else if (nameLower.includes('window') || nameLower.includes('ventilation'))
      activityType = 'ventilation_window';

    const startHr = Number(a.start_hour ?? a.scheduled_hour ?? 8);
    const durMins = Number(a.duration_minutes ?? (a.duration_hours || 1) * 60);

    return {
      id: String(a.activity_id || a.id || `act-${idx + 1}`),
      member_id: String(a.member_id || 'mem-001'),
      activity_name: String(a.activity_name || 'Daily Task'),
      activity_type: String(a.activity_type || activityType),
      scheduled_hour: startHr,
      duration_minutes: durMins,
      is_outdoor: a.is_outdoor !== undefined ? Boolean(a.is_outdoor) : true,
      mask_used: maskUsed,
    };
  });
}

export function serializePlanToBackend(plan: RoutineOptimizationPlan | RawDict): SerializedPlan {
  const p = plan as RawDict & Partial<RoutineOptimizationPlan>;
  if (p.activities && p.plan_date && !p.optimizations) {
    return p as unknown as SerializedPlan;
  }
  const opts = (p.optimizations || p.activities || []) as RawDict[];
  return {
    family_id: String(p.family_id || 'fam-delhi-001'),
    plan_date: p.generated_at ? String(p.generated_at).split('T')[0] : new Date().toISOString().split('T')[0],
    total_dosage_avoided_ug: Number(p.total_pm25_avoided_ug ?? p.total_dosage_avoided_ug ?? 0),
    equivalent_cigarettes_avoided: Number(p.total_cigarettes_avoided ?? p.equivalent_cigarettes_avoided ?? 0),
    activities: opts.map((optItem: RawDict, idx: number): SerializedPlanActivity => {
      const opt = optItem;
      let mask = 'n95_ffp2';
      if (opt.recommended_barrier === 'surgical_mask' || opt.recommended_mask === 'surgical') mask = 'surgical';
      else if (opt.recommended_barrier === 'cloth_mask' || opt.recommended_mask === 'cloth') mask = 'cloth';
      else if (opt.recommended_barrier === 'none' || opt.recommended_mask === 'none') mask = 'none';

      const origExposure = typeof opt.original_exposure_pm25_ug === 'number' ? opt.original_exposure_pm25_ug : null;
      const optExposure = typeof opt.optimized_exposure_pm25_ug === 'number' ? opt.optimized_exposure_pm25_ug : null;

      return {
        id: String(opt.activity_id || opt.id || `act-${idx + 1}`),
        member_id: String(opt.member_id || 'mem-001'),
        activity_name: String(opt.activity_name || 'Activity'),
        activity_type: String(opt.activity_type || 'outdoor_exercise'),
        original_hour: Number(opt.original_start_hour ?? opt.original_hour ?? 8),
        recommended_hour: Number(opt.optimized_start_hour ?? opt.recommended_hour ?? 14),
        duration_minutes: Number(opt.duration_minutes ?? 60),
        recommended_mask: mask,
        baseline_pm25: origExposure ? origExposure / 0.625 : Number(opt.baseline_pm25 ?? 250),
        mitigated_pm25: optExposure ? optExposure / 0.05 : Number(opt.mitigated_pm25 ?? 60),
        dosage_saved_ug: Number(opt.pm25_avoided_ug ?? opt.dosage_saved_ug ?? 0),
        rationale: String(
          opt.clearance_explanation ?? opt.rationale ?? 'Shifted into solar convective clearance valley.'
        ),
      };
    }),
  };
}
