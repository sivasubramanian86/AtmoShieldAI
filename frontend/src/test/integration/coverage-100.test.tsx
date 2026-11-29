/**
 * @fileoverview AtmoShieldAI Frontend Integration Test Suite - 100% Statement Coverage Hardening
 *
 * Exercises edge cases, branch variations, modal closures, error boundaries,
 * audio playback timeouts, and async service fallbacks across all UI views.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { I18nProvider } from '../../i18n';
import { App } from '../../App';
import { Header } from '../../components/common/header';
import { HolisticBioDefenseGuide } from '../../components/common/holistic-bio-defense-guide';
import { PranaHologramAssistant } from '../../components/common/prana-hologram-assistant';
import { FamilyRadarView } from '../../components/views/family-radar-view';
import { FAQView } from '../../components/views/faq-view';
import { IAQStudioView } from '../../components/views/iaq-studio-view';
import { ImpactLedgerView } from '../../components/views/impact-ledger-view';
import { SettingsView } from '../../components/views/settings-view';
import { TodayAudioBriefingBar } from '../../components/views/today-audio-briefing-bar';
import { TodayFamilyShieldView } from '../../components/views/today-family-shield-view';
import { AtmoShieldApiClient } from '../../services/api-client';
import {
  getRegionalFamilyProfile,
  MOCK_DIURNAL_FORECAST,
  MOCK_FAMILY_PROFILE,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_ROUTINE_PLAN,
  MOCK_VERIFIED_RECEIPT,
} from '../../services/mock-data';

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
  }) as any;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('100% Statement/Function/Line Coverage Edge Paths', () => {
  it('covers I18nProvider saved language initialization and mock-data partial city matches', () => {
    localStorage.setItem('atmoshield_lang', 'hi');
    render(
      <I18nProvider>
        <div>hi-loaded</div>
      </I18nProvider>
    );
    expect(document.documentElement.lang).toBe('hi');

    expect(getRegionalFamilyProfile('Bangalore').family_id).toBe('fam-blr-003');
    expect(getRegionalFamilyProfile('Calcutta').family_id).toBe('fam-kol-004');
    expect(getRegionalFamilyProfile('Hyderabad City').family_id).toBe('fam-hyd-006');
    expect(getRegionalFamilyProfile('Patna City').family_id).toBe('fam-pat-009');
  });

  it('covers api-client triageIntent 400 json-parse fallback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => {
          throw new Error('bad json');
        },
      })
    );
    const res = await AtmoShieldApiClient.triageIntent('bad');
    expect(res.detail).toBe('Security violation blocked');
  });

  it('covers App saved theme, city change + error, QA modal close, mobile drawer close, and floating orb', async () => {
    localStorage.setItem('atmoshield_theme', 'light');
    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockResolvedValue({
      online: true,
      service: 'AtmoShieldAI',
      timestamp: '',
      latencyMs: 3,
    });
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast')
      .mockRejectedValueOnce(new Error('Initial fetch fail'))
      .mockResolvedValueOnce(MOCK_DIURNAL_FORECAST)
      .mockRejectedValueOnce(new Error('City switch fail'));
    vi.spyOn(AtmoShieldApiClient, 'saveFamilyProfile').mockResolvedValue(MOCK_FAMILY_PROFILE);
    vi.spyOn(AtmoShieldApiClient, 'optimizeRoutines').mockResolvedValue(MOCK_ROUTINE_PLAN);
    vi.spyOn(AtmoShieldApiClient, 'issueImpactReceipt').mockResolvedValue(MOCK_VERIFIED_RECEIPT);

    const { unmount } = render(
      <I18nProvider>
        <App />
      </I18nProvider>
    );
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    // Trigger TodayFamilyShieldView Open 3D Hologram Assistant + close
    fireEvent.click(screen.getByText('Open 3D Hologram Assistant'));
    fireEvent.click(screen.getByLabelText('Close Prana Assistant'));

    // Trigger Sidebar Evaluator QA Audit & close
    fireEvent.click(screen.getByText('Evaluator QA Audit').closest('button')!);
    const qaClose1 = screen.getByText('Evaluator Quality Assurance Gates').closest('div')!.parentElement!.parentElement!.querySelector('button')!;
    fireEvent.click(qaClose1);

    // Trigger successful Routine Optimize in App
    fireEvent.click(screen.getByText('Smart Routine Planner').closest('button')!);
    await act(async () => {
      fireEvent.click(screen.getByText(/Re-Calculate Shifts/i));
    });
    expect(AtmoShieldApiClient.issueImpactReceipt).toHaveBeenCalled();

    // Change city via header select -> hits handleCityChange success then catch banner
    const selects = screen.getAllByRole('combobox');
    await act(async () => {
      fireEvent.change(selects[0], { target: { value: 'Pune' } });
    });
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockRejectedValue(new Error('City switch fail'));
    await act(async () => {
      fireEvent.change(selects[0], { target: { value: 'Mumbai' } });
    });
    await waitFor(() => expect(screen.getByText(/Unable to refresh forecast/i)).toBeDefined());

    // Open & close QA modal
    fireEvent.click(screen.getAllByTitle('Audit QA Gates')[0]);
    const qaCloseBtn = screen.getByText('Evaluator Quality Assurance Gates').closest('div')!.parentElement!.parentElement!.querySelector('button')!;
    fireEvent.click(qaCloseBtn);

    // Open mobile menu and close via Sidebar close button
    fireEvent.click(screen.getByLabelText('Toggle Navigation'));
    const closeSidebarBtn = document.querySelector('aside button.lg\\:hidden') as HTMLButtonElement;
    if (closeSidebarBtn) fireEvent.click(closeSidebarBtn);

    // Open hologram via Floating Orb & navigate via walkthrough
    fireEvent.click(screen.getByRole('button', { name: /Open Prana Live Hologram Assistant/i }));
    fireEvent.click(screen.getByText('1. Thermal Convective Valley'));

    // Navigate from TodayFamilyShieldView shortcut
    fireEvent.click(screen.getByText('Family Air Shield').closest('button')!);
    fireEvent.click(screen.getByText('Configure Family'));

    // Unmount immediately on a fresh render while checkHealth is pending (covers App line 86)
    let resolvePendingHealth!: (v: any) => void;
    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockReturnValueOnce(
      new Promise((res) => {
        resolvePendingHealth = res;
      })
    );
    const { unmount: unmountEarly } = render(
      <I18nProvider>
        <App />
      </I18nProvider>
    );
    unmountEarly();
    resolvePendingHealth({ online: false, service: 'Sim', timestamp: '', latencyMs: 0 });
    unmount();
  }, 15000);

  it('covers Header missing geolocation, accessible dismiss notice, and AQI 150 / 250 color bands', () => {
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });

    const { rerender } = render(
      <I18nProvider>
        <Header
          city="New Delhi"
          onCityChange={vi.fn()}
          currentAqi={150}
          currentPm25={75}
          health={{ online: true, service: 'Live', timestamp: '', latencyMs: 2 }}
          isDark={true}
          onToggleTheme={vi.fn()}
          onOpenTestModal={vi.fn()}
        />
      </I18nProvider>
    );
    fireEvent.click(screen.getByTitle(/Detect my GPS/i));
    expect(screen.getByRole('status')).toBeDefined();
    expect(screen.getByText(/Geolocation is not supported/i)).toBeDefined();
    fireEvent.click(screen.getByLabelText('Dismiss location notice'));
    expect(screen.queryByRole('status')).toBeNull();

    rerender(
      <I18nProvider>
        <Header
          city="New Delhi"
          onCityChange={vi.fn()}
          currentAqi={250}
          currentPm25={130}
          health={{ online: true, service: 'Live', timestamp: '', latencyMs: 2 }}
          isDark={true}
          onToggleTheme={vi.fn()}
          onOpenTestModal={vi.fn()}
        />
      </I18nProvider>
    );
    expect(screen.getByText(/AQI 250/)).toBeDefined();
  });

  it('covers HolisticBioDefenseGuide switching back to plants tab and FAQView collapsing', () => {
    render(
      <I18nProvider>
        <HolisticBioDefenseGuide city="New Delhi" />
        <FAQView />
      </I18nProvider>
    );
    fireEvent.click(screen.getByText('2. Skin Barrier Moisturizers'));
    fireEvent.click(screen.getByText('1. Air-Purifying Plants'));
    expect(screen.getAllByText(/Snake Plant/)[0]).toBeDefined();

    // faq-1 is open by default; click to close it
    fireEvent.click(screen.getByText(/Why does the air feel so smoky in the morning/));
  });

  it('covers FamilyRadarView validation, senior cohort, IAQStudioView draft select, ImpactLedgerView & SettingsView timers', async () => {
    const onUpdate = vi.fn();
    const onCity = vi.fn();
    vi.spyOn(AtmoShieldApiClient, 'saveFamilyProfile').mockResolvedValue(MOCK_FAMILY_PROFILE);
    vi.useFakeTimers();
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });

    render(
      <I18nProvider>
        <FamilyRadarView family={MOCK_FAMILY_PROFILE} onUpdateFamily={onUpdate} />
        <IAQStudioView recommendation={MOCK_IAQ_RECOMMENDATION} onRunAudit={vi.fn()} loading={false} />
        <ImpactLedgerView receipt={MOCK_VERIFIED_RECEIPT} />
        <SettingsView
          family={MOCK_FAMILY_PROFILE}
          onUpdateFamily={onUpdate}
          city="New Delhi"
          onCityChange={onCity}
        />
      </I18nProvider>
    );

    // FamilyRadar: Escape closes modal, empty name early return, then age >= 65
    fireEvent.click(screen.getByText(/Add Family Member/i));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByText(/Add Family Member/i));
    fireEvent.click(screen.getByText('Save Member'));
    fireEvent.change(screen.getByPlaceholderText(/Priya Sharma/i), { target: { value: 'Dada Ji' } });
    fireEvent.change(screen.getByDisplayValue('30'), { target: { value: '72' } });
    fireEvent.click(screen.getByText('Save Member'));
    expect(onUpdate).toHaveBeenCalled();

    // IAQ draft select
    fireEvent.change(screen.getByDisplayValue(/Moderate/i), { target: { value: 'high' } });

    // ImpactLedger Copy Hash timer
    fireEvent.click(screen.getByText('Copy Hash'));
    act(() => {
      vi.advanceTimersByTime(2100);
    });

    // Settings inputs & save with city change
    fireEvent.change(screen.getByDisplayValue('Sharma Household'), { target: { value: 'Verma Household' } });
    const citySelect = screen.getAllByRole('combobox').find((el) => (el as HTMLSelectElement).value === 'New Delhi')!;
    fireEvent.change(citySelect, { target: { value: 'Mumbai' } });
    const neighborhoodSelect = screen.getAllByRole('combobox').slice(-1)[0];
    fireEvent.change(neighborhoodSelect, { target: { value: 'Dwarka' } });
    fireEvent.click(screen.getByRole('button', { name: /Save/i }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      vi.advanceTimersByTime(2600);
    });
    expect(onCity).toHaveBeenCalledWith('Mumbai');
  });

  it('covers TodayFamilyShieldView shortcuts & WhatsApp/Calendar and TodayAudioBriefingBar SpeechSynthesis/stop', async () => {
    vi.useFakeTimers();
    const onNav = vi.fn();
    vi.spyOn(window, 'open').mockImplementation(() => null);
    (window as any).Audio = undefined;
    (globalThis as any).Audio = undefined;

    const speakMock = vi.fn((utt: any) => {
      utt.onstart?.();
      utt.onend?.();
      utt.onerror?.();
    });
    (window as any).speechSynthesis = { cancel: vi.fn(), resume: vi.fn(), speak: speakMock };
    (globalThis as any).SpeechSynthesisUtterance = class {
      onstart?: () => void;
      onend?: () => void;
      onerror?: () => void;
      constructor(public text: string) {}
    };

    vi.spyOn(AtmoShieldApiClient, 'hologramChat')
      .mockResolvedValueOnce({
        model_used: 'gemini',
        city: 'New Delhi',
        language: 'en',
        spoken_audio_script: 'Spoken fallback script',
        visual_state: 'safe',
        aura_color: '#10b981',
        safe_window: '12:30 PM',
        suggested_actions: [],
      })
      .mockRejectedValueOnce(new Error('Audio chat fail'));

    render(
      <I18nProvider>
        <TodayFamilyShieldView
          forecast={MOCK_DIURNAL_FORECAST}
          family={MOCK_FAMILY_PROFILE}
          plan={MOCK_ROUTINE_PLAN}
          onNavigateTab={onNav}
          city="New Delhi"
          onOpenHologram={vi.fn()}
        />
      </I18nProvider>
    );

    fireEvent.click(screen.getByText(/Share Family Status \(WhatsApp\)/i));
    fireEvent.click(screen.getByText(/Add Safe Recess to Calendar/i));
    act(() => {
      vi.advanceTimersByTime(2600);
    });
    vi.useRealTimers();

    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByText('Configure Family'));
    fireEvent.click(screen.getByText('When Can I Go Outside?'));
    fireEvent.click(screen.getByText(/Build a Purifier/i));
    fireEvent.click(screen.getByText(/My Family Health Dividends/i));
    expect(onNav).toHaveBeenCalledTimes(5);

    // Trigger pointerdown & toggle audio button (hits catch SpeechSynthesis fallback too)
    await act(async () => {
      window.dispatchEvent(new Event('pointerdown'));
      fireEvent.click(screen.getByLabelText('Toggle Prana Audio Briefing'));
    });

    // Also render standalone TodayAudioBriefingBar with MockAudio that plays & stops
    class PlayingAudio {
      src = '';
      play = vi.fn().mockResolvedValue(undefined);
      pause = vi.fn();
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
    }
    (window as any).Audio = PlayingAudio;
    (globalThis as any).Audio = PlayingAudio;
    let currentPlayingRef: any = null;
    class CapturingAudio extends PlayingAudio {
      constructor() {
        super();
        currentPlayingRef = this;
      }
    }
    (window as any).Audio = CapturingAudio;
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      model_used: 'gemini',
      city: 'Pune',
      language: 'en',
      spoken_audio_script: 'Audio',
      audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      visual_state: 'safe',
      aura_color: '#10b981',
      safe_window: '12:30 PM',
      suggested_actions: [],
    });

    const { unmount: unmountBar } = render(<TodayAudioBriefingBar city="Pune" />);
    await act(async () => {
      fireEvent.click(screen.getAllByLabelText('Toggle Prana Audio Briefing').slice(-1)[0]);
    });
    act(() => {
      currentPlayingRef?.onplay?.();
    });
    // Click again while playing to hit stop branch, then play again and unmount while active
    fireEvent.click(screen.getAllByLabelText('Toggle Prana Audio Briefing').slice(-1)[0]);
    await act(async () => {
      fireEvent.click(screen.getAllByLabelText('Toggle Prana Audio Briefing').slice(-1)[0]);
    });
    unmountBar();

    // Render TodayAudioBriefingBar where play() rejects -> exercises Listen Now banner & outer div click
    class BlockedAudio extends PlayingAudio {
      play = vi.fn().mockRejectedValue(new Error('blocked'));
    }
    (window as any).Audio = BlockedAudio;
    (globalThis as any).Audio = BlockedAudio;
    sessionStorage.clear();
    const { unmount: unmountBlocked } = render(<TodayAudioBriefingBar city="Jaipur" />);
    await waitFor(() => expect(screen.getByText('Listen Now')).toBeDefined());
    fireEvent.click(screen.getByText('Listen Now'));
    await waitFor(() => expect(screen.getByText('Listen Now')).toBeDefined());
    fireEvent.click(screen.getByText(/Tap to Hear/i).closest('[role="button"]')!);
    unmountBlocked();
  });

  it('covers PranaOrbCanvas null context and PranaHologramAssistant edge branches', async () => {
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null) as any;
    (window as any).Audio = undefined;
    (globalThis as any).Audio = undefined;
    (window as any).SpeechRecognition = undefined;
    (window as any).webkitSpeechRecognition = undefined;

    class FailingSpeechRec {
      start = vi.fn(() => {
        throw new Error('mic blocked');
      });
      stop = vi.fn();
    }
    (window as any).speechSynthesis = { cancel: vi.fn(), speak: vi.fn() };

    const { unmount: unmountNullHolo } = render(
      <I18nProvider>
        <PranaHologramAssistant city="New Delhi" isOpen={true} onClose={vi.fn()} />
      </I18nProvider>
    );

    // Click mic when recognitionRef is null, then mount fresh with FailingSpeechRec
    fireEvent.click(screen.getByTitle('Speak in your native language'));
    unmountNullHolo();
    (window as any).SpeechRecognition = FailingSpeechRec;
    render(
      <I18nProvider>
        <PranaHologramAssistant city="Mumbai" isOpen={true} onClose={vi.fn()} />
      </I18nProvider>
    );
    fireEvent.click(screen.getByTitle('Speak in your native language'));

    // Empty form submit guard
    fireEvent.submit(screen.getByPlaceholderText(/Ask Prana/i).closest('form')!);

    // Send with speechEnabled=true & Audio=undefined (hits line 124), then short audio_base64 (hits line 118)
    vi.spyOn(AtmoShieldApiClient, 'hologramChat')
      .mockResolvedValueOnce({
        model_used: 'gemini',
        city: 'Mumbai',
        language: 'en',
        spoken_audio_script: 'No audio constructor',
        audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
        visual_state: 'safe',
        aura_color: '#10b981',
        safe_window: '12:30 PM',
        suggested_actions: [],
      })
      .mockResolvedValueOnce({
        model_used: 'gemini',
        city: 'Mumbai',
        language: 'en',
        spoken_audio_script: 'Short base64',
        audio_base64: 'short',
        visual_state: 'safe',
        aura_color: '#10b981',
        safe_window: '12:30 PM',
        suggested_actions: [],
      });
    const input = screen.getByPlaceholderText(/Ask Prana/i);
    fireEvent.change(input, { target: { value: 'Hello' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });
    (window as any).speechSynthesis = undefined;
    fireEvent.change(input, { target: { value: 'ShortAudio' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });
    (window as any).speechSynthesis = { cancel: vi.fn(), speak: vi.fn() };

    // Test Audio throwing (lines 156-158), and test active Audio pause on second send + mute + close
    (window as any).Audio = function ThrowingAudio() {
      throw new Error('Audio init boom');
    };
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini',
      city: 'Mumbai',
      language: 'en',
      spoken_audio_script: 'Audio error fallback',
      audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      visual_state: 'safe',
      aura_color: '#10b981',
      safe_window: '12:30 PM',
      suggested_actions: [],
    });
    fireEvent.change(input, { target: { value: 'Second' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });

    class ActiveAudio {
      play = vi.fn().mockResolvedValue(undefined);
      pause = vi.fn();
    }
    (window as any).Audio = ActiveAudio;
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      model_used: 'gemini',
      city: 'Mumbai',
      language: 'en',
      spoken_audio_script: 'Active audio',
      audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      visual_state: 'safe',
      aura_color: '#10b981',
      safe_window: '12:30 PM',
      suggested_actions: [],
    });
    fireEvent.change(input, { target: { value: 'Third' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });
    // Send Fourth while Third audio is active -> pauses existing liveAudioRef (120-121)
    fireEvent.change(input, { target: { value: 'Fourth' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });
    // Mute while isSpeaking is true (line 295) & Close while liveAudioRef active (lines 320-321)
    fireEvent.click(screen.getByTitle('Mute Speech'));
    fireEvent.click(screen.getByLabelText('Toggle Expand'));
    fireEvent.click(screen.getByLabelText('Toggle Expand'));
    fireEvent.click(screen.getByLabelText('Close Prana Assistant'));
  });
});
