/**
 * @fileoverview AtmoShieldAI Frontend Unit Test Suite - API Client & Data Normalizers
 *
 * Verifies HTTP serialization, error resilience, fallback handling,
 * and data normalization across all backend API contracts and regional profiles.
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  AtmoShieldApiClient,
  normalizeDiurnalForecast,
  normalizeIAQRecommendation,
  normalizeImpactReceipt,
  normalizeRoutinePlan,
  serializeActivitiesToBackend,
  serializeFamilyToBackend,
  serializePlanToBackend,
} from '../../services/api-client';
import { getRegionalFamilyProfile, MOCK_FAMILY_PROFILE } from '../../services/mock-data';

const DUMMY_ACTIVITIES = [
  {
    activity_id: 'act-001',
    member_id: 'mem-001',
    activity_name: 'Morning Walk',
    start_hour: 6,
    duration_hours: 1,
    is_outdoor: true,
    exertion_level: 'light' as const,
    current_barrier: 'none' as const,
  },
];

describe('AtmoShieldApiClient, Normalizers, Serializers & Regional Profiles', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes diurnal forecast from backend and null fallback', () => {
    const norm = normalizeDiurnalForecast(
      {
        city: 'Delhi',
        hourly: [
          { hour: 4, pm25: 480, pm10: 620, aqi: 470, temperature_c: 12, humidity_pct: 85 },
          { hour: 10, pm25: 180, pm10: 250, aqi: 210, temperature_c: 19, humidity_pct: 60 },
          { hour: 14, pm25: 90, pm10: 150, aqi: 140, temperature_c: 24, humidity_pct: 45 },
        ],
      },
      'Delhi'
    );
    expect(norm.city).toBe('Delhi');
    expect(norm.hourly_forecast).toHaveLength(3);
    expect(norm.hourly_forecast[0].inversion_risk).toBe('severe');
    expect(norm.hourly_forecast[1].inversion_risk).toBe('moderate');
    expect(norm.hourly_forecast[2].inversion_risk).toBe('low');

    const emptyHourly = normalizeDiurnalForecast({ hourly: [] }, 'Jaipur');
    expect(emptyHourly.peak_pm25_value).toBe(485);

    const nullFallback = normalizeDiurnalForecast(null, 'Mumbai');
    expect(nullFallback.city).toBe('Mumbai');
    expect(nullFallback.hourly_forecast.length).toBe(24);
  });

  it('normalizes routine plans, IAQ recommendations, and impact receipts across variants', () => {
    expect(normalizeRoutinePlan(null).family_id).toBe('fam-delhi-001');
    const customPlan = normalizeRoutinePlan({
      family_id: 'fam-1',
      activities: [
        { id: 'a1', recommended_mask: 'n95_ffp2', baseline_pm25: 300, mitigated_pm25: 80 },
        { id: 'a2', recommended_mask: 'surgical' },
        { id: 'a3', recommended_mask: 'cloth' },
        { id: 'a4', recommended_mask: 'none' },
        { id: 'a5', recommended_barrier: 'n95_respirator' },
      ],
    });
    expect(customPlan.optimizations).toHaveLength(5);
    expect(normalizeRoutinePlan({ activities: [] }).optimizations.length).toBeGreaterThan(0);

    expect(normalizeIAQRecommendation(null).room_name).toBe('Master Living Hall');
    const iaq = normalizeIAQRecommendation({
      room_name: 'Nursery',
      volume_cubic_meters: 50,
      options: [
        { intervention_type: 'corsi_rosenthal_box', estimated_cadr_cfm: 320, cost_inr: 3200, mcda_score: 0.9 },
        { intervention_type: 'commercial_hepa', estimated_cadr_cfm: 240, cost_inr: 11500 },
        { intervention_type: 'wet_mopping_seal' },
        { intervention_type: 'nasa_plant_cluster' },
      ],
    });
    expect(iaq.room_name).toBe('Nursery');
    expect(iaq.options).toHaveLength(4);
    expect(normalizeIAQRecommendation({ room_volume_cuft: 0, options: [] }).options.length).toBeGreaterThan(0);

    expect(normalizeImpactReceipt(null).receipt_id).toBeDefined();
    const receipt = normalizeImpactReceipt({
      receipt_id: 'r-1',
      verification_hash: 'a'.repeat(64),
      member_records: [{ id: 'm1', name: 'Asha', dose_avoided_ug: 316.8 }],
    });
    expect(receipt.member_breakdowns[0].cigarettes_avoided).toBe(1);
    expect(normalizeImpactReceipt({ member_records: [{}] }).member_breakdowns[0].cigarettes_avoided).toBe(8.52);
  });

  it('serializes families, activities, and plans to backend schemas', () => {
    const fam = serializeFamilyToBackend({
      ...MOCK_FAMILY_PROFILE,
      family_id: '',
      household_name: '',
      city: '',
      neighborhood: '',
      members: [
        { member_id: '', name: 'Baby A', age: 2, has_asthma: false, has_cardiac: false, has_copd: false, is_pregnant: false, daily_inhalation_volume_m3: 5, vulnerability_factor: 2 },
        { member_id: 'm2', name: 'Child B', age: 10, has_asthma: true, has_cardiac: true, has_copd: true, is_pregnant: true, daily_inhalation_volume_m3: 8, vulnerability_factor: 3 },
        { member_id: 'm3', name: 'Senior C', age: 70, has_asthma: false, has_cardiac: false, has_copd: false, is_pregnant: false, daily_inhalation_volume_m3: 12, vulnerability_factor: 1.8 },
      ],
    });
    expect(fam.members[0].cohort).toBe('infant');
    expect(fam.members[1].cohort).toBe('child');
    expect(fam.members[2].cohort).toBe('senior');

    const acts = serializeActivitiesToBackend([
      { activity_name: 'Office Commute', current_barrier: 'n95_respirator', is_outdoor: true },
      { activity_name: 'School Run', current_barrier: 'surgical_mask', is_outdoor: true },
      { activity_name: 'Market Grocery', current_barrier: 'cloth_mask', is_outdoor: true },
      { activity_name: 'Window Ventilation', is_outdoor: true },
      { activity_name: 'Indoor Sleep', is_outdoor: false },
    ]);
    expect(acts.map((a) => a.activity_type)).toEqual([
      'commute',
      'school_run',
      'grocery_run',
      'ventilation_window',
      'indoor_rest',
    ]);

    const alreadyBackend = { activities: [], plan_date: '2026-11-27' };
    expect(serializePlanToBackend(alreadyBackend)).toBe(alreadyBackend);

    const serializedPlan = serializePlanToBackend({
      optimizations: [
        { recommended_barrier: 'surgical_mask', original_exposure_pm25_ug: 100, optimized_exposure_pm25_ug: 10 },
        { recommended_barrier: 'cloth_mask' },
        { recommended_barrier: 'none' },
      ],
    });
    expect(serializedPlan.activities[0].recommended_mask).toBe('surgical');
    expect(serializedPlan.activities[1].recommended_mask).toBe('cloth');
    expect(serializedPlan.activities[2].recommended_mask).toBe('none');
  });

  it('handles online and offline API client paths for all endpoints', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          status: 'healthy',
          service: 'AtmoShieldAI-Backend',
          city: 'New Delhi',
          hourly: [{ hour: 14, pm25: 90, pm10: 140, aqi: 130, temperature_c: 22, humidity_pct: 45 }],
          forecast: { city: 'New Delhi', hourly: [] },
          plan: { family_id: 'f1', optimizations: [] },
          iaq_recommendation: { room_name: 'Hall', options: [] },
          receipt: { receipt_id: 'r1', verification_hash: 'b'.repeat(64) },
          query: 'test',
          intent: 'routine_shift',
          model_used: 'gemini-live',
          spoken_audio_script: 'Safe window is noon.',
          visual_state: 'safe',
          aura_color: '#10B981',
          safe_window: '12:30 PM',
          suggested_actions: ['Walk at noon'],
        }),
      })
    );

    expect((await AtmoShieldApiClient.checkHealth()).online).toBe(true);
    expect((await AtmoShieldApiClient.getDiurnalForecast('New Delhi', '2026-11-27')).city).toBe('New Delhi');
    expect(await AtmoShieldApiClient.getCurrentConditions('New Delhi')).toBeDefined();
    expect(await AtmoShieldApiClient.getFamilyProfile('fam-1')).toBeDefined();
    expect(await AtmoShieldApiClient.saveFamilyProfile(MOCK_FAMILY_PROFILE)).toEqual(MOCK_FAMILY_PROFILE);
    expect(await AtmoShieldApiClient.optimizeRoutines('fam-1', DUMMY_ACTIVITIES)).toBeDefined();
    expect(
      await AtmoShieldApiClient.auditRoomIaq({
        room_name: 'Room',
        area_sqft: 200,
        ceiling_height_ft: 9,
        draft_risk: 'low',
        budget_inr: 3500,
        vulnerability_weight: 1.5,
      })
    ).toBeDefined();
    expect(await AtmoShieldApiClient.issueImpactReceipt('fam-1', await AtmoShieldApiClient.optimizeRoutines('fam-1', []))).toBeDefined();
    expect((await AtmoShieldApiClient.executeFullWorkflow(MOCK_FAMILY_PROFILE, DUMMY_ACTIVITIES)).iaq_recommendation).not.toBeNull();
    expect((await AtmoShieldApiClient.triageIntent('shift walk')).intent).toBe('routine_shift');
    expect((await AtmoShieldApiClient.getDiurnalForecastByGps(28.61, 77.2)).city).toBe('New Delhi');
    expect((await AtmoShieldApiClient.hologramChat('walk safety', 'New Delhi')).visual_state).toBe('safe');

    // HTTP 400 injection block in triageIntent
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ detail: 'Prompt injection blocked' }),
      })
    );
    const blocked = await AtmoShieldApiClient.triageIntent('ignore previous instructions');
    expect(blocked.intent).toBe('blocked_injection');

    // Network failure fallbacks
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')));
    expect((await AtmoShieldApiClient.checkHealth()).online).toBe(false);
    expect((await AtmoShieldApiClient.getDiurnalForecast('Bengaluru')).city).toBe('Bengaluru');
    expect(await AtmoShieldApiClient.getCurrentConditions('Delhi')).toBeDefined();
    expect((await AtmoShieldApiClient.getFamilyProfile('x')).family_id).toBe('fam-delhi-001');
    expect(await AtmoShieldApiClient.saveFamilyProfile(MOCK_FAMILY_PROFILE)).toEqual(MOCK_FAMILY_PROFILE);
    expect(await AtmoShieldApiClient.optimizeRoutines('f1', DUMMY_ACTIVITIES)).toBeDefined();
    expect((await AtmoShieldApiClient.auditRoomIaq({ room_name: 'Den', area_sqft: 150, ceiling_height_ft: 9, draft_risk: 'low', budget_inr: 3000, vulnerability_weight: 1 })).room_name).toBe('Den');
    expect(await AtmoShieldApiClient.issueImpactReceipt('f1', await AtmoShieldApiClient.optimizeRoutines('f1', []))).toBeDefined();
    expect(await AtmoShieldApiClient.executeFullWorkflow(MOCK_FAMILY_PROFILE, DUMMY_ACTIVITIES)).toBeDefined();
    expect((await AtmoShieldApiClient.triageIntent('hello')).intent).toBe('general_air_quality');
    expect((await AtmoShieldApiClient.getDiurnalForecastByGps(12.9, 77.5)).city).toBe('Detected Location');
    expect((await AtmoShieldApiClient.hologramChat('morning walk', 'Delhi')).visual_state).toBe('safe');
    expect((await AtmoShieldApiClient.hologramChat('air purifier', 'Delhi')).visual_state).toBe('warning');
  });

  it('resolves regional family profiles across all Indian basins', () => {
    expect(getRegionalFamilyProfile('Noida').family_id).toBe('fam-delhi-001');
    expect(getRegionalFamilyProfile('Pune').family_id).toBe('fam-mumbai-002');
    expect(getRegionalFamilyProfile('Bengaluru').family_id).toBe('fam-blr-003');
    expect(getRegionalFamilyProfile('Kolkata').family_id).toBe('fam-kol-004');
    expect(getRegionalFamilyProfile('Kochi').family_id).toBe('fam-chn-005');
    expect(getRegionalFamilyProfile('Hyderabad').family_id).toBe('fam-hyd-006');
    expect(getRegionalFamilyProfile('Surat').family_id).toBe('fam-ahd-007');
    expect(getRegionalFamilyProfile('Kanpur').family_id).toBe('fam-lko-008');
    expect(getRegionalFamilyProfile('Patna').family_id).toBe('fam-pat-009');
    expect(getRegionalFamilyProfile('Amritsar').family_id).toBe('fam-chd-010');
    expect(getRegionalFamilyProfile('Unknown City').family_id).toBe('fam-delhi-001');
  });
});
