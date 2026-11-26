import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { I18nProvider } from '../i18n';
import {
  PranaHologramAssistant,
  PranaFloatingOrbButton,
} from '../components/common/prana-hologram-assistant';
import { AtmoShieldApiClient } from '../services/api-client';

// Mock canvas getContext
beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    createRadialGradient: vi.fn().mockReturnValue({
      addColorStop: vi.fn(),
    }),
  }) as any;
});

describe('Prana 3D Hologram Assistant Component Suite', () => {
  it('renders PranaFloatingOrbButton and triggers onOpen callback', () => {
    const handleOpen = vi.fn();
    render(<PranaFloatingOrbButton onOpen={handleOpen} />);

    const button = screen.getByRole('button', { name: /Open Prana Live Hologram Assistant/i });
    expect(button).toBeDefined();
    fireEvent.click(button);
    expect(handleOpen).toHaveBeenCalledTimes(1);
  });

  it('renders PranaHologramAssistant when isOpen is true', () => {
    const handleClose = vi.fn();
    const handleNavigateTab = vi.fn();

    render(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
          onNavigateTab={handleNavigateTab}
        />
      </I18nProvider>
    );

    expect(screen.getByText(/Prana 3D Hologram Live Assistant/i)).toBeDefined();
    expect(screen.getByText(/Elder Mode: ON/i)).toBeDefined();
    expect(screen.getByText('Morning Walk Safety')).toBeDefined();
    expect(screen.getByText('Smog Lid Opening')).toBeDefined();
  });

  it('toggles elder mode when clicked', () => {
    const handleClose = vi.fn();

    render(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
        />
      </I18nProvider>
    );

    const elderToggle = screen.getByText(/Elder Mode: ON/i);
    fireEvent.click(elderToggle);
    expect(screen.getByText(/Elder Mode: OFF/i)).toBeDefined();
  });

  it('submits a quick action question and invokes hologramChat API', async () => {
    const handleClose = vi.fn();
    const chatSpy = vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini-2.5-flash-live',
      city: 'New Delhi',
      language: 'en',
      spoken_audio_script: 'Morning walks must be delayed until 12:30 PM due to temperature inversion.',
      visual_state: 'hazard',
      aura_color: '#ef4444',
      safe_window: '12:30 PM - 03:30 PM',
      suggested_actions: ['Delay outdoor walk', 'Run Corsi-Rosenthal box'],
    });

    render(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
        />
      </I18nProvider>
    );

    const morningWalkBtn = screen.getByText('Morning Walk Safety');
    fireEvent.click(morningWalkBtn);

    await waitFor(() => {
      expect(chatSpy).toHaveBeenCalled();
    });
  });

  it('allows clicking guided walkthrough buttons and triggers navigation', () => {
    const handleClose = vi.fn();
    const handleNavigateTab = vi.fn();

    render(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
          onNavigateTab={handleNavigateTab}
        />
      </I18nProvider>
    );

    const step1Btn = screen.getByText('1. Thermal Convective Valley');
    fireEvent.click(step1Btn);
    expect(handleNavigateTab).toHaveBeenCalledWith('chronometer');
    expect(handleClose).toHaveBeenCalled();
  });

  it('toggles voice persona between Kore and Aoede', () => {
    const handleClose = vi.fn();

    render(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
        />
      </I18nProvider>
    );

    const personaBtn = screen.getByText(/🎙️ KORE/);
    expect(personaBtn).toBeDefined();
    fireEvent.click(personaBtn);
    expect(screen.getByText(/🎙️ AOEDE/)).toBeDefined();
  });

  it('plays native audio via HTML5 Audio when audio_base64 is returned', async () => {
    const handleClose = vi.fn();
    const playMock = vi.fn().mockResolvedValue(undefined);
    let capturedSrc = '';

    class MockAudio {
      src = '';
      play = playMock;
      pause = vi.fn();
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(src: string) {
        this.src = src;
        capturedSrc = src;
      }
    }
    (window as any).Audio = MockAudio;
    (globalThis as any).Audio = MockAudio;

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini-live-2.5-flash-native-audio',
      city: 'New Delhi',
      language: 'en',
      spoken_audio_script: 'Grandpa, please stay inside until afternoon convection.',
      audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      visual_state: 'safe',
      aura_color: '#10b981',
      safe_window: '12:30 PM - 03:30 PM',
      suggested_actions: ['Delay outdoor walk'],
    });

    render(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
        />
      </I18nProvider>
    );

    const askBtn = screen.getByText('Morning Walk Safety');
    fireEvent.click(askBtn);

    await waitFor(() => {
      expect(capturedSrc).toBe(
        'data:audio/wav;base64,UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='
      );
      expect(playMock).toHaveBeenCalled();
    });
  });
});
