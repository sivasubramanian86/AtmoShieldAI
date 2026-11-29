/**
 * @fileoverview AtmoShieldAI Frontend Unit Test Suite - Core UI Components
 *
 * Verifies rendering, callbacks, user interactions, and visual states for
 * Header, Sidebar, TabNav, FAQ, Emergency Guide, Settings, and QA Modal.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from '../../i18n';
import { Header } from '../../components/common/header';
import { Sidebar } from '../../components/common/sidebar';
import { TabNav } from '../../components/common/tab-nav';
import { FAQView } from '../../components/views/faq-view';
import { EmergencyGuideView } from '../../components/views/emergency-guide-view';
import { SettingsView } from '../../components/views/settings-view';
import { QATestRunnerModal } from '../../components/views/qa-test-runner-modal';
import { HolisticBioDefenseGuide } from '../../components/common/holistic-bio-defense-guide';
import { TodayFamilyShieldView } from '../../components/views/today-family-shield-view';
import {
  MOCK_FAMILY_PROFILE,
  MOCK_DIURNAL_FORECAST,
  MOCK_ROUTINE_PLAN,
} from '../../services/mock-data';

describe('Frontend UI Views & Common Components Suite', () => {
  it('renders Header with AQI metrics, location selector, and triggers callbacks', () => {
    const handleCityChange = vi.fn();
    const handleToggleTheme = vi.fn();
    const handleOpenTestModal = vi.fn();

    render(
      <I18nProvider>
        <Header
          city="New Delhi"
          onCityChange={handleCityChange}
          currentAqi={485}
          currentPm25={340}
          health={{ online: true, service: 'AtmoShieldAI', timestamp: '', latencyMs: 12 }}
          isDark={true}
          onToggleTheme={handleToggleTheme}
          onOpenTestModal={handleOpenTestModal}
        />
      </I18nProvider>
    );

    expect(screen.getByText(/AQI 485/)).toBeDefined();
    expect(screen.getByText(/PM2.5: 340/)).toBeDefined();

    // Trigger theme toggle
    const themeBtn = screen.getByTitle('Switch to Light Mode');
    fireEvent.click(themeBtn);
    expect(handleToggleTheme).toHaveBeenCalledTimes(1);

    // Trigger QA Audit modal button
    const auditBtns = screen.getAllByTitle('Audit QA Gates');
    fireEvent.click(auditBtns[0]);
    expect(handleOpenTestModal).toHaveBeenCalledTimes(1);
  });

  it('renders Sidebar with full navigation categories and executes onTabChange', () => {
    const handleTabChange = vi.fn();
    const handleOpenTestModal = vi.fn();
    const handleCloseMobile = vi.fn();

    render(
      <I18nProvider>
        <Sidebar
          activeTab="today-shield"
          onTabChange={handleTabChange}
          health={{ online: true, service: 'test', timestamp: '', latencyMs: 5 }}
          onOpenTestModal={handleOpenTestModal}
          isOpenMobile={false}
          onCloseMobile={handleCloseMobile}
        />
      </I18nProvider>
    );

    // Find and click 'When Can I Go Out?'
    const whenToGoOutBtn = screen.getByText('When Can I Go Out?').closest('button');
    expect(whenToGoOutBtn).toBeDefined();
    if (whenToGoOutBtn) {
      fireEvent.click(whenToGoOutBtn);
      expect(handleTabChange).toHaveBeenCalledWith('when-to-go-out');
    }
  });

  it('renders TabNav and switches active tab on click', () => {
    const handleTabChange = vi.fn();

    render(
      <I18nProvider>
        <TabNav activeTab="chronometer" onTabChange={handleTabChange} />
      </I18nProvider>
    );

    expect(screen.getByText('Chronometer')).toBeDefined();
    expect(screen.getByText('Family Radar')).toBeDefined();
    expect(screen.getByText('Routine Shifter')).toBeDefined();
    expect(screen.getByText('IAQ Studio')).toBeDefined();
    expect(screen.getByText('Impact Ledger')).toBeDefined();

    fireEvent.click(screen.getByText('IAQ Studio'));
    expect(handleTabChange).toHaveBeenCalledWith('iaq-studio');
  });

  it('renders FAQView, filters by category, and expands questions', () => {
    render(
      <I18nProvider>
        <FAQView />
      </I18nProvider>
    );

    expect(screen.getAllByText(/Smog FAQs/)[0]).toBeDefined();
    expect(screen.getByRole('button', { name: 'All Questions' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Kids & Students' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Parents & Home' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Elders & Health' })).toBeDefined();

    // Click Kids & Students filter
    fireEvent.click(screen.getByRole('button', { name: 'Kids & Students' }));
    expect(screen.getByText(/Why does the air feel so smoky in the morning/)).toBeDefined();

    // Toggle an accordion item
    const questionBtn = screen.getByText(/Can I just wear a cloth bandana/);
    fireEvent.click(questionBtn);
    expect(screen.getByText(/Cloth masks, dupattas, and scarves do NOT protect/)).toBeDefined();
  });

  it('renders EmergencyGuideView with Code Red banner, 4-step protocol, and mask table', () => {
    render(
      <I18nProvider>
        <EmergencyGuideView />
      </I18nProvider>
    );

    expect(screen.getByText('Code Red Smog Emergency Guide')).toBeDefined();
    expect(screen.getByText('Call Emergency Ambulance: 108')).toBeDefined();
    expect(screen.getByText('The 4-Step Emergency Clean Room Protocol')).toBeDefined();
    expect(screen.getByText('Choose Smallest Bedroom')).toBeDefined();
    expect(screen.getByText('The Truth About Smog Masks: Filtration Comparison')).toBeDefined();
    expect(screen.getByText('Certified N95 / FFP2 / KN95 Respirator')).toBeDefined();
  });

  it('renders SettingsView and updates household profile', async () => {
    const handleUpdateFamily = vi.fn();
    const handleCityChange = vi.fn();

    render(
      <I18nProvider>
        <SettingsView
          family={MOCK_FAMILY_PROFILE}
          onUpdateFamily={handleUpdateFamily}
          city="New Delhi"
          onCityChange={handleCityChange}
        />
      </I18nProvider>
    );

    expect(screen.getAllByText('Household Settings & Preferences')[0]).toBeDefined();
    expect(screen.getByText('City & Neighborhood Profile')).toBeDefined();

    const saveBtn = screen.getByRole('button', { name: /Save/i });
    fireEvent.click(saveBtn);
    const savedMsg = await screen.findByText(/Household Profile Saved!|Settings saved/);
    expect(savedMsg).toBeDefined();
  });

  it('renders QATestRunnerModal and executes all 6 quality gates', async () => {
    const handleClose = vi.fn();

    render(
      <I18nProvider>
        <QATestRunnerModal isOpen={true} onClose={handleClose} />
      </I18nProvider>
    );

    expect(screen.getByText('Evaluator Quality Assurance Gates')).toBeDefined();
    expect(screen.getByText('0 / 6 Gates Verified')).toBeDefined();

    const runBtn = screen.getByText('Run All 6 QA Verification Gates');
    fireEvent.click(runBtn);

    // After async verification completes
    const allPassedIndicator = await screen.findByText(/6 \/ 6 Gates Verified/);
    expect(allPassedIndicator).toBeDefined();

    // Escape closes modal cleanly
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('renders HolisticBioDefenseGuide with phytoremediation plants and dermatological protection', () => {
    render(
      <I18nProvider>
        <HolisticBioDefenseGuide city="New Delhi" />
      </I18nProvider>
    );

    expect(screen.getByText('Natural Air & Holistic Smog Shield')).toBeDefined();
    expect(screen.getByText(/Snake Plant/)).toBeDefined();
    expect(screen.getByText(/Areca Palm/)).toBeDefined();

    // Switch to Dermatology tab
    const dermTab = screen.getByText('2. Skin Barrier Moisturizers');
    fireEvent.click(dermTab);
    expect(screen.getByText('1. Occlusive Ceramide Barrier')).toBeDefined();

    // Switch to Eyes & Nasal tab
    const airwayTab = screen.getByText('3. Eyes & Nasal Saline Rinse');
    fireEvent.click(airwayTab);
    expect(screen.getByText(/Ocular Smog Rinse/)).toBeDefined();
  });

  it('renders TodayFamilyShieldView with Prana Spoken Voice Briefing bar', () => {
    const handleNav = vi.fn();
    const handleOpenHolo = vi.fn();

    render(
      <I18nProvider>
        <TodayFamilyShieldView
          forecast={MOCK_DIURNAL_FORECAST}
          family={MOCK_FAMILY_PROFILE}
          plan={MOCK_ROUTINE_PLAN}
          onNavigateTab={handleNav}
          city="New Delhi"
          onOpenHologram={handleOpenHolo}
        />
      </I18nProvider>
    );

    expect(screen.getByText('Prana Spoken Voice Briefing')).toBeDefined();
    expect(screen.getByText('Natural Air & Holistic Smog Shield')).toBeDefined();
    expect(screen.getByText('Open 3D Hologram Assistant')).toBeDefined();

    fireEvent.click(screen.getByText('Open 3D Hologram Assistant'));
    expect(handleOpenHolo).toHaveBeenCalledTimes(1);
  });
});
