/**
 * @fileoverview Deterministic branch coverage tests for 7 view components.
 */

import React from 'react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../i18n';
import { ChronometerView } from '../../components/views/chronometer-view';
import { FamilyRadarView } from '../../components/views/family-radar-view';
import { IAQStudioView } from '../../components/views/iaq-studio-view';
import { ImpactLedgerView } from '../../components/views/impact-ledger-view';
import { QATestRunnerModal } from '../../components/views/qa-test-runner-modal';
import { RoutineShifterView } from '../../components/views/routine-shifter-view';
import { SettingsView } from '../../components/views/settings-view';
import { AtmoShieldApiClient } from '../../services/api-client';
import {
  MOCK_DIURNAL_FORECAST,
  MOCK_FAMILY_PROFILE,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_VERIFIED_RECEIPT,
  MOCK_ROUTINE_PLAN,
} from '../../services/mock-data';
import type {
  DiurnalForecast,
  FamilyProfile,
  IAQRecommendation,
  RoutineOptimizationPlan,
  VerifiedImpactReceipt,
} from '../../types';

const renderWithI18n = (ui: React.ReactElement) =>
  render(<I18nProvider>{ui}</I18nProvider>);

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ChronometerView branch coverage', () => {
  it('initializes selectedHour from system hour when between 12 and 16 and handles caution window (hour 18)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 14, 0, 0));

    renderWithI18n(<ChronometerView forecast={MOCK_DIURNAL_FORECAST} />);
    expect(screen.getByText(/14:00 Status Verdict/i)).toBeInTheDocument();

    // Click 6 PM chip (hour 18 -> neither isSafeWindow nor isMorningTrap -> caution branch lines 217, 229, 244, 252)
    fireEvent.click(screen.getByRole('button', { name: /6 PM/i }));
    expect(screen.getByText(/18:00 Status Verdict/i)).toBeInTheDocument();

    // Click 6 AM chip (hour 6 -> isMorningTrap)
    fireEvent.click(screen.getByRole('button', { name: /6 AM/i }));
    expect(screen.getByText(/06:00 Status Verdict/i)).toBeInTheDocument();
  });

  it('covers forecast.hourly fallback, list[13], list[0], and empty list default object', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 8, 0, 0));

    // Case 1: forecast.hourly used and list[13] fallback when hour 13 not found
    const fourteenItems = Array.from({ length: 14 }, (_, idx) => ({
      ...MOCK_DIURNAL_FORECAST.hourly_forecast[0],
      hour: 99,
      time_label: `IDX-${idx}`,
    }));
    const forecastWithHourly = {
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: undefined,
      hourly: fourteenItems,
    } as unknown as DiurnalForecast;

    const { unmount } = renderWithI18n(<ChronometerView forecast={forecastWithHourly} />);
    expect(screen.getByText(/IDX-13 Status Verdict/i)).toBeInTheDocument();
    unmount();

    // Case 2: list[0] fallback when fewer than 14 items and hour 13 not found
    const oneItem = {
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: [{ ...MOCK_DIURNAL_FORECAST.hourly_forecast[0], hour: 99, time_label: 'ONLY-0' }],
    } as unknown as DiurnalForecast;
    const { unmount: unmount2 } = renderWithI18n(<ChronometerView forecast={oneItem} />);
    expect(screen.getByText(/ONLY-0 Status Verdict/i)).toBeInTheDocument();
    unmount2();

    // Case 3: empty hourly_forecast -> [] -> default fallback object
    const emptyForecast = {
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: [],
    } as unknown as DiurnalForecast;
    renderWithI18n(<ChronometerView forecast={emptyForecast} />);
    expect(screen.getByText(/13:00 Status Verdict/i)).toBeInTheDocument();
  });
});

describe('FamilyRadarView branch coverage', () => {
  it('handles Escape vs non-Escape keys, pregnant badge, age fallback to 0, and senior >= 65 addition', () => {
    const onUpdateFamily = vi.fn();
    const familyWithPregnant: FamilyProfile = {
      ...MOCK_FAMILY_PROFILE,
      members: [
        {
          ...MOCK_FAMILY_PROFILE.members[0],
          is_pregnant: true,
        },
      ],
    };

    renderWithI18n(
      <FamilyRadarView family={familyWithPregnant} onUpdateFamily={onUpdateFamily} />
    );

    // Line 242: Pregnant badge
    expect(screen.getByText('Pregnant')).toBeInTheDocument();

    // Open modal
    fireEvent.click(screen.getByRole('button', { name: /Add Family Member/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Line 50 false branch: non-Escape key keeps modal open
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Line 329: parseInt('', 10) || 0 fallback
    const ageInput = screen.getByLabelText(/Age \(years\)/i);
    fireEvent.change(ageInput, { target: { value: '' } });
    expect((ageInput as HTMLInputElement).value).toBe('0');

    // Fill name and age >= 65 (line 67)
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Dadi Ji' } });
    fireEvent.change(ageInput, { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Member/i }));

    expect(onUpdateFamily).toHaveBeenCalledTimes(1);
    const updated = onUpdateFamily.mock.calls[0][0] as FamilyProfile;
    const added = updated.members[updated.members.length - 1];
    expect(added.age).toBe(70);
    expect(added.daily_inhalation_volume_m3).toBe(12.5);

    // Re-open modal and press Escape (line 50 true branch)
    fireEvent.click(screen.getByRole('button', { name: /Add Family Member/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('IAQStudioView branch coverage', () => {
  it('uses fallback room_name, diy_bom, and empty options when recommendation is empty', () => {
    const onRunAudit = vi.fn().mockResolvedValue(undefined);
    const emptyRec = {
      room_name: '',
      options: [],
    } as unknown as IAQRecommendation;

    renderWithI18n(
      <IAQStudioView recommendation={emptyRec} onRunAudit={onRunAudit} loading={false} />
    );

    const roomInput = screen.getByDisplayValue('Master Living Hall');
    expect(roomInput).toBeInTheDocument();
    expect(screen.getByText(/MERV-13 \(20x20x1 in\)/i)).toBeInTheDocument();
  });

  it('uses provided options when non-empty', () => {
    const onRunAudit = vi.fn().mockResolvedValue(undefined);
    renderWithI18n(
      <IAQStudioView
        recommendation={MOCK_IAQ_RECOMMENDATION}
        onRunAudit={onRunAudit}
        loading={false}
      />
    );
    expect(screen.getByText(MOCK_IAQ_RECOMMENDATION.options[0].name)).toBeInTheDocument();
  });
});

describe('ImpactLedgerView branch coverage', () => {
  it('covers fallback values for missing receipt metrics, sha256_hash, member_breakdowns, and receipt_id', () => {
    const partialReceipt = {
      ...MOCK_VERIFIED_RECEIPT,
      receipt_id: '',
      total_pm25_avoided_ug: undefined,
      total_cigarettes_avoided: undefined,
      sha256_hash: '',
      member_breakdowns: undefined,
    } as unknown as VerifiedImpactReceipt;

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderWithI18n(<ImpactLedgerView receipt={partialReceipt} />);

    // Lines 38 & 39 fallbacks
    expect(screen.getByText(/8,432\.5 µg/i)).toBeInTheDocument();
    expect(screen.getByText(/17\.42 Cigs/i)).toBeInTheDocument();

    // Line 53 fallback ('verified')
    fireEvent.click(screen.getByRole('button', { name: /Export Health Certificate/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});

describe('QATestRunnerModal branch coverage', () => {
  it('handles Escape vs non-Escape keydown and failed PBL / ICRP branches when running tests', async () => {
    const onClose = vi.fn();

    vi.spyOn(AtmoShieldApiClient, 'checkHealth').mockResolvedValue({
      online: true,
      service: 'atmoshield-test',
      timestamp: '2026-01-15T10:00:00Z',
      latencyMs: 12,
    });
    vi.spyOn(AtmoShieldApiClient, 'getDiurnalForecast').mockResolvedValue({
      ...MOCK_DIURNAL_FORECAST,
      hourly_forecast: [
        {
          ...MOCK_DIURNAL_FORECAST.hourly_forecast[0],
          hour: 14,
          pm25: 180,
          boundary_layer_height_m: 300, // < 800 triggers line 133 'failed'
        },
      ],
    });
    vi.spyOn(AtmoShieldApiClient, 'triageIntent').mockResolvedValue({
      query: 'malicious',
      intent: 'blocked',
      detail: 'Blocked test',
    });
    vi.spyOn(AtmoShieldApiClient, 'executeFullWorkflow').mockResolvedValue({
      forecast: MOCK_DIURNAL_FORECAST,
      plan: MOCK_ROUTINE_PLAN,
      iaq_recommendation: MOCK_IAQ_RECOMMENDATION,
      receipt: MOCK_VERIFIED_RECEIPT,
    });

    // Force Math.abs to return 1 once so line 146 takes 'failed' branch
    const origAbs = Math.abs;
    let absCalls = 0;
    vi.spyOn(Math, 'abs').mockImplementation((n: number) => {
      absCalls += 1;
      if (absCalls === 1) return 1;
      return origAbs(n);
    });

    renderWithI18n(<QATestRunnerModal isOpen={true} onClose={onClose} />);

    // Line 99 false branch
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(onClose).not.toHaveBeenCalled();

    // Run all tests
    const runBtn = screen.getByRole('button', { name: /Run All/i });
    fireEvent.click(runBtn);

    await waitFor(() => {
      expect(screen.getByText(/4 \/ 6 Gates Verified/i)).toBeInTheDocument();
    });

    // Line 99 true branch
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('RoutineShifterView branch coverage', () => {
  it('covers fallback values when plan fields are undefined or null', () => {
    const onOptimize = vi.fn().mockResolvedValue(undefined);
    renderWithI18n(
      <RoutineShifterView
        plan={null as unknown as RoutineOptimizationPlan}
        onOptimize={onOptimize}
        loading={false}
      />
    );

    expect(screen.getByText('#plan-delhi-7741')).toBeInTheDocument();
    expect(screen.getByText(/8,432\.5 µg PM2\.5/i)).toBeInTheDocument();
    expect(screen.getByText(/17\.42/)).toBeInTheDocument();
  });
});

describe('SettingsView branch coverage', () => {
  it('covers fallback household_name, neighborhood, and members when empty/undefined', () => {
    const onUpdateFamily = vi.fn();
    const onCityChange = vi.fn();
    const sparseFamily = {
      family_id: 'fam-sparse',
      household_name: '',
      city: 'New Delhi',
      neighborhood: '',
      members: undefined,
    } as unknown as FamilyProfile;

    renderWithI18n(
      <SettingsView
        family={sparseFamily}
        onUpdateFamily={onUpdateFamily}
        city="New Delhi"
        onCityChange={onCityChange}
      />
    );

    expect(screen.getByDisplayValue('The Sharma Family')).toBeInTheDocument();
    expect(screen.getByText(/Protected Family Members \(4 Members\)/i)).toBeInTheDocument();
  });
});
