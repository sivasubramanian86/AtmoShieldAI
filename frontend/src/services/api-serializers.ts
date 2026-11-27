import { FamilyProfile } from '../types';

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
    if (nameLower.includes('commute') || nameLower.includes('office') || nameLower.includes('travel'))
      activityType = 'commute';
    else if (nameLower.includes('school')) activityType = 'school_run';
    else if (nameLower.includes('grocery') || nameLower.includes('market')) activityType = 'grocery_run';
    else if (nameLower.includes('rest') || nameLower.includes('sleep') || !a.is_outdoor)
      activityType = 'indoor_rest';
    else if (nameLower.includes('window') || nameLower.includes('ventilation'))
      activityType = 'ventilation_window';

    const startHr = a.start_hour ?? a.scheduled_hour ?? 8;
    const durMins = a.duration_minutes ?? (a.duration_hours || 1) * 60;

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
        baseline_pm25: opt.original_exposure_pm25_ug
          ? opt.original_exposure_pm25_ug / 0.625
          : opt.baseline_pm25 ?? 250,
        mitigated_pm25: opt.optimized_exposure_pm25_ug
          ? opt.optimized_exposure_pm25_ug / 0.05
          : opt.mitigated_pm25 ?? 60,
        dosage_saved_ug: opt.pm25_avoided_ug ?? opt.dosage_saved_ug ?? 0,
        rationale:
          opt.clearance_explanation ?? opt.rationale ?? 'Shifted into solar convective clearance valley.',
      };
    }),
  };
}
