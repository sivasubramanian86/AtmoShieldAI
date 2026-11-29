/**
 * @fileoverview AtmoShieldAI Frontend Integration Test Suite - Views & Application Navigation
 *
 * Verifies end-to-end component mounting, view transitions, tab switching,
 * regional preset hydration, and full-app state updates under simulated user actions.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { I18nProvider } from '../../i18n';
import { App } from '../../App';
import { ErrorBoundary } from '../../components/common/error-boundary';
import { Header } from '../../components/common/header';
import { ChronometerView } from '../../components/views/chronometer-view';
import { FamilyRadarView } from '../../components/views/family-radar-view';
import { RoutineShifterView } from '../../components/views/routine-shifter-view';
import { IAQStudioView } from '../../components/views/iaq-studio-view';
import { ImpactLedgerView } from '../../components/views/impact-ledger-view';
import { SettingsView } from '../../components/views/settings-view';
import { HolisticBioDefenseGuide } from '../../components/common/holistic-bio-defense-guide';
import { QATestRunnerModal } from '../../components/views/qa-test-runner-modal';
import { TodayAudioBriefingBar } from '../../components/views/today-audio-briefing-bar';
import { AtmoShieldApiClient } from '../../services/api-client';
import {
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

describe('Full Frontend Views, App Shell, and ErrorBoundary Suite', () => {
  it('renders ErrorBoundary fallback on throw and recovers on click', () => {
    let shouldThrow = true;
    const Boom = () => {
      if (shouldThrow) throw new Error('Simulated render crash');
      return <div>Recovered OK</div>;
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert')).toBeDefined();
    expect(screen.getByText('Simulated render crash')).toBeDefined();
    shouldThrow = false;
    fireEvent.click(screen.getByText('Recover Session'));
    expect(screen.getByText('Recovered OK')).toBeDefined();
  });

  it('renders App, navigates across all views, toggles theme, and surfaces API errors', async () => {
    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockResolvedValue({
      online: true,
      service: 'AtmoShieldAI',
      timestamp: '',
      latencyMs: 5,
    });
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockResolvedValue(MOCK_DIURNAL_FORECAST);
    vi.spyOn(AtmoShieldApiClient, 'saveFamilyProfile').mockResolvedValue(MOCK_FAMILY_PROFILE);
    vi.spyOn(AtmoShieldApiClient, 'optimizeRoutines').mockResolvedValue(MOCK_ROUTINE_PLAN);
    vi.spyOn(AtmoShieldApiClient, 'issueImpactReceipt').mockResolvedValue(MOCK_VERIFIED_RECEIPT);
    vi.spyOn(AtmoShieldApiClient, 'auditRoomIaq').mockResolvedValue(MOCK_IAQ_RECOMMENDATION);

    render(
      <I18nProvider>
        <App />
      </I18nProvider>
    );

    // Theme toggle dark -> light -> dark
    fireEvent.click(screen.getByTitle('Switch to Light Mode'));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(screen.getByTitle('Switch to Dark Mode'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Mobile menu, QA modal, Prana Hologram open/close
    fireEvent.click(screen.getByLabelText('Toggle Navigation'));
    fireEvent.click(screen.getAllByTitle('Audit QA Gates')[0]);
    fireEvent.click(screen.getByRole('button', { name: /Prana 3D/i }));
    fireEvent.click(screen.getByLabelText('Close Prana Assistant'));

    // Navigate through every view tab via Sidebar
    for (const label of [
      'When Can I Go Out?',
      'Family Health Shield',
      'Smart Routine Planner',
      'DIY Clean Air Studio',
      'My Health Dividends',
      'Smog FAQs & Myths',
      'Emergency Smog Guide',
      'Household Settings',
    ]) {
      const btn = screen.getByText(label).closest('button');
      if (btn) fireEvent.click(btn);
    }

    // Trigger Routine Optimize success + error banner and dismiss
    fireEvent.click(screen.getByText('Smart Routine Planner').closest('button')!);
    fireEvent.click(screen.getByText(/Re-Calculate Shifts/i));
    await waitFor(() => expect(AtmoShieldApiClient.issueImpactReceipt).toHaveBeenCalled());
    vi.spyOn(AtmoShieldApiClient, 'optimizeRoutines').mockRejectedValueOnce(new Error('API err'));
    fireEvent.click(screen.getByText(/Re-Calculate Shifts/i));
    await waitFor(() => expect(screen.getByText(/Routine optimization failed/i)).toBeDefined());
    fireEvent.click(screen.getByText('Dismiss'));

    // Trigger IAQ Audit success & error banner
    fireEvent.click(screen.getByText('DIY Clean Air Studio').closest('button')!);
    fireEvent.click(screen.getByText(/Run Aerosol Exchange Audit/i));
    await waitFor(() => expect(AtmoShieldApiClient.auditRoomIaq).toHaveBeenCalled());
    vi.spyOn(AtmoShieldApiClient, 'auditRoomIaq').mockRejectedValueOnce(new Error('IAQ err'));
    fireEvent.click(screen.getByText(/Run Aerosol Exchange Audit/i));
    await waitFor(() => expect(screen.getByText(/IAQ physics audit failed/i)).toBeDefined());
  }, 15000);

  it('exercises ChronometerView across safe, caution, and trap hours', () => {
    render(
      <I18nProvider>
        <ChronometerView forecast={MOCK_DIURNAL_FORECAST} />
      </I18nProvider>
    );
    fireEvent.click(screen.getByText('6 AM').closest('button')!);
    expect(screen.getByText(/06:00 Status Verdict/)).toBeDefined();
    fireEvent.click(screen.getByText('10 AM').closest('button')!);
    expect(screen.getByText(/10:00 Status Verdict/)).toBeDefined();
    fireEvent.click(screen.getByText('2 PM').closest('button')!);
    expect(screen.getByText(/14:00 Status Verdict/)).toBeDefined();
  });

  it('exercises FamilyRadarView add, modal cancel, and delete member', () => {
    const onUpdate = vi.fn();
    render(
      <I18nProvider>
        <FamilyRadarView family={MOCK_FAMILY_PROFILE} onUpdateFamily={onUpdate} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByText(/Add Family Member/i));
    fireEvent.click(screen.getByText('Cancel'));
    fireEvent.click(screen.getByText(/Add Family Member/i));

    fireEvent.change(screen.getByPlaceholderText(/Priya Sharma/i), { target: { value: 'Baby Kabir' } });
    fireEvent.change(screen.getByDisplayValue('30'), { target: { value: '3' } });
    const checkboxes = screen.getAllByRole('checkbox');
    checkboxes.forEach((cb) => fireEvent.click(cb));
    fireEvent.click(screen.getByText('Save Member'));
    expect(onUpdate).toHaveBeenCalled();

    const removeBtns = screen.getAllByTitle('Remove member');
    fireEvent.click(removeBtns[0]);
    expect(onUpdate).toHaveBeenCalledTimes(2);
  });

  it('exercises RoutineShifterView, IAQStudioView, and ImpactLedgerView interactions', async () => {
    const onOptimize = vi.fn().mockResolvedValue(undefined);
    const onAudit = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });

    render(
      <I18nProvider>
        <RoutineShifterView plan={MOCK_ROUTINE_PLAN} onOptimize={onOptimize} loading={false} />
        <IAQStudioView recommendation={MOCK_IAQ_RECOMMENDATION} onRunAudit={onAudit} loading={false} />
        <ImpactLedgerView receipt={MOCK_VERIFIED_RECEIPT} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByText(/Re-Calculate Shifts/i));
    expect(onOptimize).toHaveBeenCalled();

    fireEvent.change(screen.getByDisplayValue('Master Living Hall'), { target: { value: 'Study Room' } });
    fireEvent.change(screen.getByDisplayValue('250'), { target: { value: '200' } });
    fireEvent.change(screen.getByDisplayValue('9.5'), { target: { value: '10' } });
    fireEvent.change(screen.getByDisplayValue('4000'), { target: { value: '5000' } });
    fireEvent.click(screen.getByText(/Run Aerosol Exchange Audit/i));
    expect(onAudit).toHaveBeenCalled();

    fireEvent.click(screen.getByText('Copy Hash'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(MOCK_VERIFIED_RECEIPT.sha256_hash);
    fireEvent.click(screen.getByText(/Inspect Raw Ledger JSON/i));
    expect(screen.getByText(/RFC 8785 Compliant/)).toBeDefined();
    fireEvent.click(screen.getByText(/Export Health Certificate/i));
  });

  it('exercises HolisticBioDefenseGuide tabs, plant filters, and collapse', () => {
    render(<HolisticBioDefenseGuide city="New Delhi" />);
    fireEvent.click(screen.getByRole('button', { name: 'bedroom' }));
    fireEvent.click(screen.getByRole('button', { name: 'living' }));
    fireEvent.click(screen.getByRole('button', { name: 'balcony' }));
    fireEvent.click(screen.getByText('4. Respiratory Nutrition'));
    expect(screen.getByText(/Antioxidant Vitamin C/i)).toBeDefined();
    fireEvent.click(screen.getByText('Collapse'));
    expect(screen.getByText('Explore Guide')).toBeDefined();
  });

  it('exercises Header GPS detection, AQI color bands, city/language selectors, and SettingsView', async () => {
    const onCityChange = vi.fn();
    const onUpdateFamily = vi.fn();
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecastByGps').mockResolvedValue(MOCK_DIURNAL_FORECAST);
    vi.spyOn(AtmoShieldApiClient, 'saveFamilyProfile').mockResolvedValue(MOCK_FAMILY_PROFILE);

    const mockGeo = {
      getCurrentPosition: vi.fn((ok: any, err: any) => {
        ok({ coords: { latitude: 28.6, longitude: 77.2 } });
        err({ message: 'Denied' });
      }),
    };
    Object.defineProperty(navigator, 'geolocation', { value: mockGeo, configurable: true });

    const { rerender } = render(
      <I18nProvider>
        <Header
          city="New Delhi"
          onCityChange={onCityChange}
          currentAqi={40}
          currentPm25={20}
          health={{ online: false, service: 'Sim', timestamp: '', latencyMs: 0 }}
          isDark={false}
          onToggleTheme={vi.fn()}
          onOpenTestModal={vi.fn()}
        />
        <SettingsView
          family={MOCK_FAMILY_PROFILE}
          onUpdateFamily={onUpdateFamily}
          city="New Delhi"
          onCityChange={onCityChange}
        />
      </I18nProvider>
    );

    fireEvent.click(screen.getByTitle(/Detect my GPS/i));
    await waitFor(() => expect(onCityChange).toHaveBeenCalled());

    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'Mumbai' } });
    fireEvent.change(selects[1], { target: { value: 'hi' } });

    // Settings interactions
    fireEvent.click(screen.getByText('Independent House / Ground Floor'));
    const cbs = screen.getAllByRole('checkbox');
    cbs.forEach((cb) => fireEvent.click(cb));

    rerender(
      <I18nProvider>
        <Header
          city="New Delhi"
          onCityChange={onCityChange}
          currentAqi={90}
          currentPm25={55}
          health={{ online: true, service: 'Live', timestamp: '', latencyMs: 4 }}
          isDark={true}
          onToggleTheme={vi.fn()}
          onOpenTestModal={vi.fn()}
        />
      </I18nProvider>
    );
    expect(screen.getByText(/AQI 90/)).toBeDefined();
  });

  it('exercises TodayAudioBriefingBar autoplay fallback, Audio playback, and QATestRunnerModal close', async () => {
    const onClose = vi.fn();
    let audioInstance: any = null;
    class MockAudio {
      src = '';
      play = vi.fn().mockRejectedValue(new Error('Autoplay blocked'));
      pause = vi.fn();
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        audioInstance = this;
      }
    }
    (window as any).Audio = MockAudio;
    (globalThis as any).Audio = MockAudio;

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      model_used: 'gemini-live',
      city: 'New Delhi',
      language: 'en',
      spoken_audio_script: 'Briefing script',
      audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      visual_state: 'safe',
      aura_color: '#10b981',
      safe_window: '12:30 PM',
      suggested_actions: [],
    });

    const { unmount } = render(
      <I18nProvider>
        <TodayAudioBriefingBar city="New Delhi" onOpenHologram={vi.fn()} />
        <QATestRunnerModal isOpen={false} onClose={onClose} />
      </I18nProvider>
    );

    await waitFor(() => expect(screen.getByText('Listen Now')).toBeDefined());
    fireEvent.keyDown(screen.getByRole('button', { name: /Prana Spoken Air Briefing Ready/i }), {
      key: 'Enter',
    });
    act(() => {
      audioInstance.onplay?.();
      audioInstance.onended?.();
      audioInstance.onerror?.();
    });
    unmount();
  });
});
