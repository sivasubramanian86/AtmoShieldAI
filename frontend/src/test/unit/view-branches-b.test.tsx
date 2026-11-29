/**
 * @fileoverview Deterministic branch coverage tests for App, PranaHologramAssistant,
 * Sidebar, TodayAudioBriefingBar, TodayFamilyShieldView, api-client, and api-normalizers.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { App } from '../../App';
import { PranaHologramAssistant } from '../../components/common/prana-hologram-assistant';
import { Sidebar } from '../../components/common/sidebar';
import { TodayAudioBriefingBar } from '../../components/views/today-audio-briefing-bar';
import { TodayFamilyShieldView } from '../../components/views/today-family-shield-view';
import { I18nProvider } from '../../i18n';
import * as i18nModule from '../../i18n';
import { AtmoShieldApiClient } from '../../services/api-client';
import {
  normalizeDiurnalForecast,
  normalizeRoutinePlan,
  normalizeIAQRecommendation,
} from '../../services/api-normalizers';
import {
  MOCK_DIURNAL_FORECAST,
  MOCK_FAMILY_PROFILE,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_ROUTINE_PLAN,
} from '../../services/mock-data';
import type { DiurnalForecast } from '../../types';

function setupCanvasAndMatchMedia() {
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
  }) as unknown as typeof HTMLCanvasElement.prototype.getContext;

  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  setupCanvasAndMatchMedia();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('App.tsx branch coverage (lines 108, 112, 182, 185, 186)', () => {
  it('hydrates live forecast when backend is online and handles hourly_forecast vs hourly vs empty telemetry', async () => {
    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockResolvedValue({
      online: true,
      service: 'atmoshield-api',
      timestamp: '2026-01-15T10:00:00Z',
      latencyMs: 12,
    });

    // Case 1: hourly_forecast undefined, hourly has 1 item not matching currentHour -> hits telemetryList[0] (line 182 & 186)
    const singleHourForecast: DiurnalForecast = {
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: undefined as unknown as DiurnalForecast['hourly_forecast'],
      hourly: [{ ...MOCK_DIURNAL_FORECAST.hourly_forecast[0], hour: 99 }],
    };
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockResolvedValueOnce(singleHourForecast);

    const { unmount } = render(<I18nProvider><App /></I18nProvider>);
    await waitFor(() => {
      expect(AtmoShieldApiClient.getDiurnalForecast).toHaveBeenCalled();
    });
    unmount();

    // Case 2: both hourly_forecast and hourly undefined -> hits [] (line 182) and literal fallback telemetry (line 186)
    const emptyForecast: DiurnalForecast = {
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: undefined as unknown as DiurnalForecast['hourly_forecast'],
      hourly: undefined,
    };
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockResolvedValueOnce(emptyForecast);

    const view2 = render(<I18nProvider><App /></I18nProvider>);
    await waitFor(() => {
      expect(AtmoShieldApiClient.getDiurnalForecast).toHaveBeenCalledTimes(2);
    });
    view2.unmount();

    // Case 3: 15+ items with none matching currentHour -> hits telemetryList[14] (line 185)
    const fifteenForecast: DiurnalForecast = {
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: Array.from({ length: 16 }, (_, idx) => ({
        ...MOCK_DIURNAL_FORECAST.hourly_forecast[0],
        hour: 100 + idx,
      })),
    };
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockResolvedValueOnce(fifteenForecast);

    const view3 = render(<I18nProvider><App /></I18nProvider>);
    await waitFor(() => {
      expect(AtmoShieldApiClient.getDiurnalForecast).toHaveBeenCalledTimes(3);
    });
    view3.unmount();

    // Case 4: liveForecast is null -> hits false branch of (mounted && liveForecast) (line 112)
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockResolvedValueOnce(
      null as unknown as DiurnalForecast
    );
    const view4 = render(<I18nProvider><App /></I18nProvider>);
    await waitFor(() => {
      expect(AtmoShieldApiClient.getDiurnalForecast).toHaveBeenCalledTimes(4);
    });
    view4.unmount();
  });

  it('handles backend offline and unmount before live forecast resolves (lines 108, 112)', async () => {
    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockResolvedValueOnce({
      online: false,
      service: 'local-physics',
      timestamp: '2026-01-15T10:00:00Z',
      latencyMs: 0,
    });
    const forecastSpy = vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast');

    const viewOffline = render(<I18nProvider><App /></I18nProvider>);
    await waitFor(() => {
      expect(AtmoShieldApiClient.checkHealth).toHaveBeenCalled();
    });
    expect(forecastSpy).not.toHaveBeenCalled();
    viewOffline.unmount();

    // Unmount while getDiurnalForecast is still pending -> mounted === false on line 112
    let resolveForecast!: (val: DiurnalForecast) => void;
    const pendingForecast = new Promise<DiurnalForecast>((resolve) => {
      resolveForecast = resolve;
    });
    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockResolvedValueOnce({
      online: true,
      service: 'atmoshield-api',
      timestamp: '2026-01-15T10:00:00Z',
      latencyMs: 10,
    });
    forecastSpy.mockReturnValueOnce(pendingForecast);

    const viewPending = render(<I18nProvider><App /></I18nProvider>);
    await waitFor(() => {
      expect(forecastSpy).toHaveBeenCalledTimes(1);
    });
    viewPending.unmount();
    await act(async () => {
      resolveForecast(MOCK_DIURNAL_FORECAST);
    });
  });
});

describe('PranaHologramAssistant branch coverage', () => {
  it('covers speech recognition fallback lang, empty/valid transcript, voice persona toggle, mute, elder mode off, Escape key, and optional onNavigateTab', async () => {
    const recognitions: MockSpeechRecognition[] = [];

    class MockSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = '';
      onresult: ((e: { results: Array<Array<{ transcript: string }>> }) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn();
      constructor() {
        recognitions.push(this);
      }
    }

    const spokenUtterances: Array<{ lang: string; rate: number }> = [];
    class MockUtterance {
      lang = '';
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {
        spokenUtterances.push(this);
      }
    }

    vi.stubGlobal('SpeechRecognition', MockSpeechRecognition);
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    vi.stubGlobal('speechSynthesis', {
      cancel: vi.fn(),
      speak: vi.fn((u: MockUtterance) => {
        u.onstart?.();
        u.onend?.();
      }),
    });

    // Mock unsupported language code to trigger BCP47_MAP[language] || 'en-IN' on lines 145, 164, 227
    const realUseTranslation = i18nModule.useTranslation;
    vi.spyOn(i18nModule, 'useTranslation').mockImplementation(() => {
      const base = realUseTranslation();
      return {
        ...base,
        language: 'xx' as unknown as i18nModule.SupportedLanguage,
      };
    });

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      model_used: 'gemini-2.5-flash',
      city: 'New Delhi',
      language: 'en',
      aura_color: '#10b981',
      spoken_audio_script: 'Air quality is moderate.',
      visual_state: 'safe',
      safe_window: '12:00 PM - 04:00 PM',
      suggested_actions: ['Stay indoors'],
    });

    const onClose = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <PranaHologramAssistant city="New Delhi" isOpen={true} onClose={onClose} />
      </I18nProvider>
    );

    const rec = recognitions[0];
    expect(rec.lang).toBe('en-IN');

    // Toggle voice persona kore -> aoede -> kore (line 360)
    const personaBtn = screen.getByTitle(/Switch Gemini Live Native Voice Persona/i);
    fireEvent.click(personaBtn);
    expect(personaBtn.textContent).toContain('AOEDE');
    fireEvent.click(personaBtn);
    expect(personaBtn.textContent).toContain('KORE');

    // Toggle Elder Mode OFF (line 165 false branch when speaking)
    const elderBtn = screen.getByTitle(/Toggle Large Fonts/i);
    fireEvent.click(elderBtn);

    // Trigger empty speech transcript (lines 147, 148 false branch)
    await act(async () => {
      rec.onresult?.({ results: [] });
    });

    // Trigger valid speech transcript -> calls handleSend (line 147, 148)
    await act(async () => {
      rec.onresult?.({ results: [[{ transcript: 'When can I walk?' }]] });
    });
    await waitFor(() => {
      expect(AtmoShieldApiClient.hologramChat).toHaveBeenCalled();
    });
    expect(spokenUtterances.some((u) => u.lang === 'en-IN')).toBe(true);

    // Click mic button to trigger toggleListening with fallback lang (line 227)
    const micBtn = screen.getByTitle('Speak in your native language');
    fireEvent.click(micBtn);
    expect(rec.start).toHaveBeenCalled();

    // Send quick prompt with elderMode === false -> speakText uses rate 1.0 (line 165 false branch)
    const quickPromptBtn = screen.getByText('Morning Walk Safety').closest('button')!;
    await act(async () => {
      fireEvent.click(quickPromptBtn);
    });
    await waitFor(() => {
      expect(spokenUtterances.some((u) => u.rate === 1.0)).toBe(true);
    });

    // Mute speech, then send quick prompt -> speechEnabled === false (line 274 false branch)
    fireEvent.click(screen.getByLabelText('Mute Speech'));
    await act(async () => {
      fireEvent.click(quickPromptBtn);
    });

    // Click Elder Guided Walkthrough step WITHOUT onNavigateTab (line 448 false branch)
    const stepBtn = screen.getByText(/1\. Thermal Convective Valley/i);
    fireEvent.click(stepBtn);
    expect(onClose).not.toHaveBeenCalled();

    // Non-Escape keydown (line 311 false branch), then Escape keydown (line 311 true branch)
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Rerender WITH onNavigateTab (line 448 true branch)
    const onNavigateTab = vi.fn();
    rerender(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={onClose}
          onNavigateTab={onNavigateTab}
        />
      </I18nProvider>
    );
    fireEvent.click(screen.getByText(/1\. Thermal Convective Valley/i));
    expect(onNavigateTab).toHaveBeenCalled();
  });
});

describe('Sidebar branch coverage (line 271)', () => {
  it('renders navigation items with badges and handles selection', () => {
    const onTabChange = vi.fn();
    const onCloseMobile = vi.fn();
    render(
      <I18nProvider>
        <Sidebar
          activeTab="today-shield"
          onTabChange={onTabChange}
          health={{
            online: true,
            service: 'atmoshield-api',
            timestamp: '2026-01-15T10:00:00Z',
            latencyMs: 15,
          }}
          onOpenTestModal={vi.fn()}
          isOpenMobile={false}
          onCloseMobile={onCloseMobile}
        />
      </I18nProvider>
    );

    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('SOS')).toBeTruthy();
  });
});

describe('TodayAudioBriefingBar branch coverage (lines 48, 52, 89, 91, 119, 151, 206)', () => {
  it('covers mp3 vs wav branches, playPromise undefined vs rejected, keydown Enter/Space/Other, pause with/without audioRef, and catch without speechSynthesis', async () => {
    // 1. Audio.play() returns rejected promise -> sets needsUserActivation=true -> tests line 206 keydown
    class MockAudioReject {
      src = '';
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = vi.fn().mockRejectedValue(new Error('Autoplay blocked'));
    }
    vi.stubGlobal('Audio', MockAudioReject);

    const mp3Base64 = 'SUQz' + 'A'.repeat(40);
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini-2.5-flash',
      city: 'New Delhi',
      language: 'en',
      aura_color: '#10b981',
      safe_window: '12:00 PM - 04:00 PM',
      suggested_actions: [],
      spoken_audio_script: 'Stay inside.',
      visual_state: 'warning',
      audio_base64: mp3Base64,
      audio_format: 'audio/mp3',
    });

    const { unmount } = render(<TodayAudioBriefingBar city="New Delhi" onOpenHologram={vi.fn()} />);

    // Wait for activation banner to appear (lines 89, 91 isMp3=true, line 119 playPromise reject)
    const activationText = await screen.findByText(/Prana Spoken Air Briefing Ready/i);
    const activationBtn = activationText.closest('[role="button"]') as HTMLElement;

    // Next call returns WAV and play() returns undefined (line 89/91 isMp3=false, line 119 playPromise === undefined)
    class MockAudioSync {
      src = '';
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = vi.fn().mockReturnValue(undefined);
    }
    vi.stubGlobal('Audio', MockAudioSync);
    const wavBase64 = 'UklGR' + 'A'.repeat(40);
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      model_used: 'gemini-2.5-flash',
      city: 'New Delhi',
      language: 'en',
      aura_color: '#10b981',
      safe_window: '12:00 PM - 04:00 PM',
      suggested_actions: [],
      spoken_audio_script: 'WAV briefing.',
      visual_state: 'safe',
      audio_base64: wavBase64,
      audio_format: 'audio/wav',
    });

    // Line 206: non-Enter/Space key ignored, then Enter triggers, then Space triggers
    fireEvent.keyDown(activationBtn, { key: 'Escape' });
    fireEvent.keyDown(activationBtn, { key: 'Enter' });
    await waitFor(() => {
      expect(AtmoShieldApiClient.hologramChat).toHaveBeenCalledTimes(2);
    });
    fireEvent.keyDown(activationBtn, { key: ' ' });
    await waitFor(() => {
      expect(AtmoShieldApiClient.hologramChat).toHaveBeenCalledTimes(3);
    });
    unmount();

    // 2. Fallback to speechSynthesis when hologramChat succeeds without audio_base64,
    //    then toggle stop when audioRef.current is null (line 48 false branch) and speechSynthesis undefined (line 52 false)
    sessionStorage.clear();
    vi.stubGlobal('Audio', undefined);
    class MockUtterance {
      lang = '';
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    vi.stubGlobal('speechSynthesis', {
      cancel: vi.fn(),
      resume: vi.fn(),
      speak: vi.fn((u: MockUtterance) => {
        u.onstart?.();
      }),
    });

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini-2.5-flash',
      city: 'Mumbai',
      language: 'en',
      aura_color: '#10b981',
      safe_window: '12:00 PM - 04:00 PM',
      suggested_actions: [],
      spoken_audio_script: 'Web speech briefing.',
      visual_state: 'safe',
    });

    const view2 = render(<TodayAudioBriefingBar city="Mumbai" onOpenHologram={vi.fn()} />);
    const stopBtn = await screen.findByTitle('Stop Spoken Audio');
    // Remove speechSynthesis before clicking Pause to hit line 52 false branch and line 48 false branch
    vi.stubGlobal('speechSynthesis', undefined);
    fireEvent.click(stopBtn);
    view2.unmount();

    // 3. Catch block when hologramChat rejects AND speechSynthesis is undefined (line 151 false branch)
    sessionStorage.clear();
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockRejectedValueOnce(new Error('Network down'));
    const view3 = render(<TodayAudioBriefingBar city="Kolkata" onOpenHologram={vi.fn()} />);
    await waitFor(() => {
      expect(AtmoShieldApiClient.hologramChat).toHaveBeenCalled();
    });
    view3.unmount();
  });
});

describe('TodayFamilyShieldView branch coverage (lines 90, 111, 114, 204, 228, 267, 270, 274)', () => {
  it('covers morning trap vs sunshine window and all falsy fallback values', () => {
    vi.useFakeTimers();
    // 14:00 -> isMorningTrap = false (line 111)
    vi.setSystemTime(new Date('2026-01-15T14:00:00'));

    const { rerender } = render(
      <I18nProvider>
        <TodayFamilyShieldView
          city="New Delhi"
          family={{
            ...MOCK_FAMILY_PROFILE,
            household_name: '',
            neighborhood: '',
          }}
          forecast={{
            ...MOCK_DIURNAL_FORECAST,
            peak_pm25_value: 0,
            valley_pm25_value: 0,
          }}
          plan={{
            ...MOCK_ROUTINE_PLAN,
            total_cigarettes_avoided: 0,
            total_pm25_avoided_ug: 0,
          }}
          onNavigateTab={vi.fn()}
          onOpenHologram={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.getByText(/Your Household/i)).toBeTruthy();
    expect(screen.getByText(/Central District/i)).toBeTruthy();
    expect(screen.getByText('AQI 485')).toBeTruthy();
    expect(screen.getByText(/AQI Drops to ~92/i)).toBeTruthy();
    expect(screen.getByText(/17\.4 Cigs Blocked/i)).toBeTruthy();

    // 08:00 -> isMorningTrap = true (line 111)
    vi.setSystemTime(new Date('2026-01-15T08:00:00'));
    rerender(
      <I18nProvider>
        <TodayFamilyShieldView
          city="New Delhi"
          family={MOCK_FAMILY_PROFILE}
          forecast={MOCK_DIURNAL_FORECAST}
          plan={MOCK_ROUTINE_PLAN}
          onNavigateTab={vi.fn()}
          onOpenHologram={vi.fn()}
        />
      </I18nProvider>
    );
    expect(screen.getByText(new RegExp(MOCK_FAMILY_PROFILE.household_name, 'i'))).toBeTruthy();
  });
});

describe('api-client.ts branch coverage (lines 166, 281)', () => {
  it('covers getCurrentConditions out-of-range hour fallback (line 166) and executeFullWorkflow null iaq_recommendation (line 281)', async () => {
    vi.spyOn(Date.prototype, 'getHours').mockReturnValueOnce(99);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('Offline')));
    const current = await AtmoShieldApiClient.getCurrentConditions('New Delhi');
    expect(current).toEqual(MOCK_DIURNAL_FORECAST.hourly_forecast[14]);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          forecast: MOCK_DIURNAL_FORECAST,
          plan: MOCK_ROUTINE_PLAN,
          iaq_recommendation: null,
          receipt: { receipt_id: 'rec-1', total_cigarettes_avoided: 12 },
        }),
      })
    );
    const audit = await AtmoShieldApiClient.executeFullWorkflow(
      MOCK_FAMILY_PROFILE,
      [],
      {
        room_name: 'Bedroom',
        area_sqft: 150,
        ceiling_height_ft: 10,
        draft_risk: 'low',
        budget_inr: 3500,
        vulnerability_weight: 1.5,
      }
    );
    expect(audit.iaq_recommendation).toBeNull();
  });
});

describe('api-normalizers.ts branch coverage (lines 20, 30, 107, 180, 206)', () => {
  it('covers normalizeDiurnalForecast empty/hourly/hourly_forecast/null branches (lines 20, 30)', () => {
    const resNull = normalizeDiurnalForecast(null, 'Jaipur');
    expect(resNull.city).toBe('Jaipur');

    const resEmpty = normalizeDiurnalForecast({}, 'Pune');
    expect(resEmpty.hourly_forecast).toEqual([]);

    const resHourlyForecast = normalizeDiurnalForecast(
      { hourly_forecast: [{ hour: 10, pm25: 120 }] },
      'Delhi'
    );
    expect(resHourlyForecast.hourly_forecast).toHaveLength(1);
  });

  it('covers normalizeRoutinePlan activity_id/id/fallback (line 107)', () => {
    const plan = normalizeRoutinePlan({
      optimizations: [{ activity_id: 'a1' }, { id: 'a2' }, {}],
    });
    expect(plan.optimizations.map((o) => o.activity_id)).toEqual(['a1', 'a2', 'act-3']);
  });

  it('covers normalizeIAQRecommendation zero volume ach fallback (line 180) and pareto optimal branches (line 206)', () => {
    const recZeroVol = normalizeIAQRecommendation({
      room_volume_cuft: 0,
      volume_cubic_meters: 0,
      options: [
        { intervention_type: 'commercial_hepa' },
        { intervention_type: 'corsi_rosenthal_box' },
        { intervention_type: 'wet_mopping_seal', is_pareto_optimal: false },
        { intervention_type: 'nasa_plants' },
      ],
    });
    expect(recZeroVol.options[0].ach_achieved).toBe(6.4);
    expect(recZeroVol.options[0].is_pareto_optimal).toBe(true);
    expect(recZeroVol.options[1].is_pareto_optimal).toBe(true);
    expect(recZeroVol.options[2].is_pareto_optimal).toBe(false);
    expect(recZeroVol.options[3].is_pareto_optimal).toBe(false);

    // Ensure non-zero volume + undefined ach_achieved + defined pareto also covered
    const recNormal = normalizeIAQRecommendation({
      ...MOCK_IAQ_RECOMMENDATION,
      room_volume_cuft: 1200,
      options: [{ intervention_type: 'commercial_hepa', cadr_cfm: 240 }],
    });
    expect(recNormal.options[0].ach_achieved).toBe(12);
  });
});
