import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  AtmoShieldApiClient,
  normalizeDiurnalForecast,
} from '../services/api-client';
import { MOCK_FAMILY_PROFILE } from '../services/mock-data';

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

describe('AtmoShieldApiClient & Resilient Physical Fallback Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes raw diurnal forecast data with default city and boundary layer physics', () => {
    const raw = {
      city: 'Delhi',
      hourly: [
        {
          hour: 4,
          pm25: 480,
          pm10: 620,
          aqi: 470,
          temperature_c: 12,
          humidity_pct: 85,
        },
        {
          hour: 14,
          pm25: 90,
          pm10: 150,
          aqi: 140,
          temperature_c: 24,
          humidity_pct: 45,
        },
      ],
    };

    const norm = normalizeDiurnalForecast(raw, 'Delhi');
    expect(norm.city).toBe('Delhi');
    expect(norm.hourly_forecast.length).toBe(2);
    expect(norm.hourly_forecast[0].inversion_risk).toBe('severe');
    expect(norm.hourly_forecast[0].is_inversion_hazard).toBe(true);
    expect(norm.hourly_forecast[1].is_convective_valley).toBe(true);
    expect(norm.peak_pm25_value).toBe(480);
    expect(norm.valley_pm25_value).toBe(90);
  });

  it('handles null raw forecast safely with mock fallback', () => {
    const norm = normalizeDiurnalForecast(null, 'Mumbai');
    expect(norm.city).toBe('Mumbai');
    expect(norm.hourly_forecast.length).toBeGreaterThan(0);
  });

  it('reports backend health status when API is online', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'healthy',
          service: 'AtmoShieldAI-Backend',
          environment: 'test',
        }),
      })
    );

    const health = await AtmoShieldApiClient.checkHealth();
    expect(health.online).toBe(true);
    expect(health.service).toBe('AtmoShieldAI-Backend');
    expect(health.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('gracefully handles offline/network failure in checkHealth without throwing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network connection refused'))
    );

    const health = await AtmoShieldApiClient.checkHealth();
    expect(health.online).toBe(false);
    expect(health.service).toBe('Offline Physical Simulation Engine');
  });

  it('fetches diurnal forecast with fallback on network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('502 Bad Gateway'))
    );

    const forecast = await AtmoShieldApiClient.getDiurnalForecast('Bengaluru');
    expect(forecast).toBeDefined();
    expect(forecast.city).toBe('Bengaluru');
    expect(forecast.hourly_forecast.length).toBe(24);
  });

  it('fetches family profile with fallback on network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network Error'))
    );

    const profile = await AtmoShieldApiClient.getFamilyProfile('fam-123');
    expect(profile.family_id).toBe('fam-delhi-001');
    expect(profile.members.length).toBeGreaterThan(0);
  });

  it('optimizes daily routines with calculated shifts in fallback simulation mode', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Service Unavailable'))
    );

    const plan = await AtmoShieldApiClient.optimizeRoutines(
      MOCK_FAMILY_PROFILE.family_id,
      DUMMY_ACTIVITIES
    );

    expect(plan.plan_id).toBeDefined();
    expect(plan.family_id).toBe(MOCK_FAMILY_PROFILE.family_id);
    expect(plan.total_pm25_avoided_ug).toBeGreaterThan(0);
    expect(plan.total_cigarettes_avoided).toBeGreaterThan(0);
    expect(plan.optimizations.length).toBeGreaterThan(0);
  });

  it('audits room IAQ and calculates Corsi-Rosenthal specifications in fallback mode', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Endpoint down'))
    );

    const rec = await AtmoShieldApiClient.auditRoomIaq({
      room_name: 'Master Bedroom',
      area_sqft: 200,
      ceiling_height_ft: 10,
      draft_risk: 'moderate',
      budget_inr: 5000,
      vulnerability_weight: 1.5,
    });

    expect(rec.room_name).toBe('Master Bedroom');
    expect(rec.required_cadr_cfm).toBeGreaterThan(0);
    expect(rec.options.length).toBeGreaterThan(0);
    const corsi = rec.options.find((i) => i.type === 'diy_purifier');
    expect(corsi).toBeDefined();
    expect(corsi?.initial_cost_inr).toBe(3400);
  });

  it('issues cryptographic impact receipt with verified SHA-256 fingerprint in fallback mode', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Storage unavailable'))
    );

    const plan = await AtmoShieldApiClient.optimizeRoutines(
      MOCK_FAMILY_PROFILE.family_id,
      DUMMY_ACTIVITIES
    );

    const receipt = await AtmoShieldApiClient.issueImpactReceipt(
      MOCK_FAMILY_PROFILE.family_id,
      plan
    );

    expect(receipt.receipt_id).toBeDefined();
    expect(receipt.sha256_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(receipt.total_pm25_avoided_ug).toBeGreaterThan(0);
    expect(receipt.total_cigarettes_avoided).toBeGreaterThan(0);
    expect(receipt.member_breakdowns.length).toBeGreaterThan(0);
  });

  it('executes full multi-agent DAG in simulation fallback mode', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Swarm router offline'))
    );

    const result = await AtmoShieldApiClient.executeFullWorkflow(
      MOCK_FAMILY_PROFILE,
      DUMMY_ACTIVITIES
    );

    expect(result.forecast).toBeDefined();
    expect(result.plan).toBeDefined();
    expect(result.iaq_recommendation).toBeDefined();
    expect(result.receipt).toBeDefined();
    expect(result.receipt.sha256_hash).toMatch(/^[a-f0-9]{64}$/);
  });
});
