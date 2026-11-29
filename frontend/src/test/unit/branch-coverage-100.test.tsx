/**
 * @fileoverview Comprehensive branch coverage tests for services, utils, i18n, and common components.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AtmoShieldApiClient } from '../../services/api-client';
import {
  normalizeDiurnalForecast,
  normalizeRoutinePlan,
  normalizeIAQRecommendation,
} from '../../services/api-normalizers';
import {
  serializeFamilyToBackend,
  serializeActivitiesToBackend,
  serializePlanToBackend,
} from '../../services/api-serializers';
import { logger } from '../../utils/logger';
import { I18nProvider, useTranslation } from '../../i18n';
import type { SupportedLanguage } from '../../i18n';
import { ErrorBoundary } from '../../components/common/error-boundary';
import { Sidebar } from '../../components/common/sidebar';
import { Header } from '../../components/common/header';
import { PranaOrbCanvas } from '../../components/common/prana-orb-canvas';
import { ChronometerView } from '../../components/views/chronometer-view';
import { FamilyRadarView } from '../../components/views/family-radar-view';
import { TodayAudioBriefingBar } from '../../components/views/today-audio-briefing-bar';
import { MOCK_FAMILY_PROFILE } from '../../services/mock-data';

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
  }) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Services Branch Coverage', () => {
  it('covers api-client non-ok HTTP responses and fallback branches', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ detail: 'Unavailable' }),
      })
    );

    const h = await AtmoShieldApiClient.checkHealth();
    expect(h.online).toBe(false);

    const df = await AtmoShieldApiClient.getDiurnalForecast('Delhi');
    expect(df.city).toBe('Delhi');

    const cc = await AtmoShieldApiClient.getCurrentConditions('Delhi');
    expect(cc.pm25).toBeGreaterThan(0);

    const fam = await AtmoShieldApiClient.getFamilyProfile('fam-1');
    expect(fam.family_id).toBeTruthy();

    const saved = await AtmoShieldApiClient.saveFamilyProfile(MOCK_FAMILY_PROFILE);
    expect(saved.family_id).toBe(MOCK_FAMILY_PROFILE.family_id);

    const plan = await AtmoShieldApiClient.optimizeRoutines('fam-1', []);
    expect(plan.optimizations.length).toBeGreaterThan(0);

    const iaq = await AtmoShieldApiClient.auditRoomIaq({
      room_name: 'Room',
      area_sqft: 200,
      ceiling_height_ft: 10,
      draft_risk: 'low',
      budget_inr: 3500,
      vulnerability_weight: 1.5,
    });
    expect(iaq.room_name).toBe('Room');

    const receipt = await AtmoShieldApiClient.issueImpactReceipt('fam-1', plan);
    expect(receipt).toBeDefined();

    const chat = await AtmoShieldApiClient.hologramChat('hello', 'Delhi', false, 'en');
    expect(chat).toBeDefined();

    const triage = await AtmoShieldApiClient.triageIntent('hello');
    expect(triage).toBeDefined();

    const gps = await AtmoShieldApiClient.getDiurnalForecastByGps(28.6, 77.2);
    expect(gps.city).toBe('Detected Location');

    const wf = await AtmoShieldApiClient.executeFullWorkflow(MOCK_FAMILY_PROFILE, []);
    expect(wf).toBeTruthy();
  });

  it('covers api-client ok responses with optional fields missing', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: 'ok' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ reply_text: 'ok', visual_state: 'safe', aura_color: '#10B981' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ hourly: [] }),
      });

    vi.stubGlobal('fetch', fetchMock);

    const h = await AtmoShieldApiClient.checkHealth();
    expect(h.service).toBe('AtmoShieldAI');

    const chat = await AtmoShieldApiClient.hologramChat('hi', 'Delhi', false, 'en');
    expect(chat).toBeDefined();

    const gps = await AtmoShieldApiClient.getDiurnalForecastByGps(28.6, 77.2);
    expect(gps.city).toBe('Detected Location');
  });

  it('covers api-normalizers edge branches', () => {
    const df = normalizeDiurnalForecast(
      {
        hourly: [
          {
            // all numeric/optional fields omitted to hit nullish fallbacks
          },
          {
            hour: 10,
            pm25: 100,
            pm10: 150,
            aqi: 180,
            temperature_c: 20,
            humidity_pct: 55,
            aqi_level: 'Moderate',
          },
        ],
      },
      'Delhi'
    );
    expect(df.hourly_forecast[0].pm25).toBe(0);
    expect(df.hourly_forecast[1].aqi_level).toBe('Moderate');

    const plan = normalizeRoutinePlan({
      activities: [
        {
          id: 'a1',
          recommended_mask: 'cloth',
        },
        {
          activity_id: 'a2',
          recommended_mask: 'n95',
        },
      ],
    });
    expect(plan.optimizations[0].recommended_barrier).toBe('cloth_mask');
    expect(plan.optimizations[1].activity_id).toBe('a2');

    const iaqZeroVol = normalizeIAQRecommendation({
      area_sqft: 0,
      ceiling_height_ft: 0,
      options: [
        { type: 'diy_purifier' },
        { intervention_type: 'commercial_hepa' },
        { intervention_type: 'wet_mopping' },
        { intervention_type: 'other_filter' },
      ],
    });
    expect(iaqZeroVol.options[0].ach_achieved).toBe(10.6);
    expect(iaqZeroVol.options.length).toBe(4);
  });

  it('covers api-serializers edge branches', () => {
    const serFam = serializeFamilyToBackend({
      ...MOCK_FAMILY_PROFILE,
      members: undefined as unknown as typeof MOCK_FAMILY_PROFILE.members,
    });
    expect(serFam.members).toEqual([]);

    const serActs = serializeActivitiesToBackend([
      null as unknown as (typeof MOCK_FAMILY_PROFILE)['members'][number] & never,
      {
        activity_id: 'a1',
        member_id: 'm1',
        activity_name: '',
        scheduled_hour: 7,
        duration_minutes: 30,
        is_outdoor: undefined as unknown as boolean,
      },
    ]);
    expect(serActs[0].activity_name).toBe('Daily Task');
    expect(serActs[1].is_outdoor).toBe(true);

    const serEmptyActs = serializeActivitiesToBackend(undefined as unknown as []);
    expect(serEmptyActs).toEqual([]);

    const serPlan = serializePlanToBackend({
      plan_id: 'p1',
      family_id: 'f1',
      generated_at: '2026-01-01',
      optimizations: undefined as unknown as [],
      total_pm25_avoided_ug: 10,
      total_cigarettes_avoided: 1,
    });
    expect(serPlan.activities).toEqual([]);
  });
});

describe('Utils, I18n, and Common Components Branch Coverage', () => {
  it('covers logger non-dev branch', () => {
    const proto = Object.getPrototypeOf(logger) as { isDev: () => boolean };
    const spy = vi.spyOn(proto, 'isDev').mockReturnValue(false);
    logger.info('prod info');
    logger.warn('prod warn');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('covers I18nProvider invalid language guard', () => {
    const Consumer = () => {
      const { language, setLanguage } = useTranslation();
      return (
        <button onClick={() => setLanguage('invalid' as SupportedLanguage)}>
          lang:{language}
        </button>
      );
    };
    render(
      <I18nProvider>
        <Consumer />
      </I18nProvider>
    );
    fireEvent.click(screen.getByText('lang:en'));
    expect(screen.getByText('lang:en')).toBeTruthy();
  });

  it('covers ErrorBoundary fallback message when error.message is empty', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const EmptyThrow = () => {
      throw new Error('');
    };
    render(
      <ErrorBoundary>
        <EmptyThrow />
      </ErrorBoundary>
    );
    expect(screen.getByText('Unexpected application error')).toBeTruthy();
    spy.mockRestore();
  });

  it('covers PranaOrbCanvas unmount when requestAnimationFrame returns 0', () => {
    vi.stubGlobal('requestAnimationFrame', vi.fn().mockReturnValue(0));
    const { unmount } = render(<PranaOrbCanvas visualState="safe" />);
    unmount();
  });

  it('covers Sidebar item badge without badgeColor', () => {
    render(
      <I18nProvider>
        <Sidebar
          activeTab="today-shield"
          onTabChange={vi.fn()}
          isOpenMobile={true}
          onCloseMobile={vi.fn()}
          health={{ online: true, service: 'AtmoShieldAI', latencyMs: 12, timestamp: '2026-11-29T00:00:00Z' }}
          onOpenTestModal={vi.fn()}
        />
      </I18nProvider>
    );
    expect(screen.getAllByText(/Emergency/i).length).toBeGreaterThan(0);
  });

  it('covers Header GPS success without city and loading spinner', async () => {
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecastByGps').mockResolvedValue({
      city: '',
      hourly_forecast: [],
    } as never);
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void) => {
          ok({ coords: { latitude: 28.6, longitude: 77.2 } });
        },
      },
    });
    const onCityChange = vi.fn();
    render(
      <I18nProvider>
        <Header
          city="New Delhi"
          onCityChange={onCityChange}
          currentAqi={150}
          currentPm25={95}
          health={{ online: true, service: 'AtmoShieldAI', latencyMs: 12, timestamp: '2026-11-29T00:00:00Z' }}
          isDark={false}
          onToggleTheme={vi.fn()}
          onOpenTestModal={vi.fn()}
        />
      </I18nProvider>
    );
    const gpsBtn = screen.getByLabelText('Detect GPS location');
    fireEvent.click(gpsBtn);
    expect(onCityChange).not.toHaveBeenCalled();
  });

  it('covers ChronometerView undefined forecast, FamilyRadarView adult age, and audio.play returning undefined', async () => {
    render(
      <I18nProvider>
        <ChronometerView forecast={{ city: 'Delhi' } as unknown as never} />
      </I18nProvider>
    );

    const onUpdateFamily = vi.fn();
    render(
      <I18nProvider>
        <FamilyRadarView family={MOCK_FAMILY_PROFILE} onUpdateFamily={onUpdateFamily} />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /add family member/i }));
    const nameInput = screen.getByPlaceholderText(/e\.g\. Priya Sharma/i);
    fireEvent.change(nameInput, { target: { value: 'Rohan' } });
    const ageInput = screen.getByLabelText(/Age \(years\)/i);
    fireEvent.change(ageInput, { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: /add to radar|save/i }));
    expect(onUpdateFamily).toHaveBeenCalled();

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      spoken_audio_script: 'Briefing',
      hologram_response: 'Briefing',
      visual_state: 'safe',
      aura_color: '#10B981',
      audio_base64: 'UklGR' + 'A'.repeat(40),
      audio_format: 'audio/wav',
      recommended_action: 'Stay safe',
    } as never);
    class SyncAudio {
      src = '';
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = () => undefined as unknown as Promise<void>;
    }
    vi.stubGlobal('Audio', SyncAudio);
    render(
      <I18nProvider>
        <TodayAudioBriefingBar city="Delhi" />
      </I18nProvider>
    );
    const playBtn = screen.getByRole('button', { name: /listen|briefing|audio/i });
    fireEvent.click(playBtn);
    await vi.waitFor(() => expect(AtmoShieldApiClient.hologramChat).toHaveBeenCalled());
  });
});
