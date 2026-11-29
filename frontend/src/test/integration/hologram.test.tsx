/**
 * @fileoverview AtmoShieldAI Frontend Integration Test Suite - Prana Hologram & Floating Orb
 *
 * Verifies HTML5 canvas animation loop, state machine transitions,
 * conversational streaming dialogue, and multimodal audio feedback triggers.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { I18nProvider } from '../../i18n';
import {
  PranaHologramAssistant,
  PranaFloatingOrbButton,
} from '../../components/common/prana-hologram-assistant';
import { AtmoShieldApiClient } from '../../services/api-client';

beforeEach(() => {
  vi.restoreAllMocks();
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
  it('renders PranaFloatingOrbButton for safe and hazard states', () => {
    const handleOpen = vi.fn();
    const { rerender } = render(<PranaFloatingOrbButton onOpen={handleOpen} visualState="safe" />);
    const button = screen.getByRole('button', { name: /Open Prana Live Hologram Assistant/i });
    fireEvent.click(button);
    expect(handleOpen).toHaveBeenCalledTimes(1);

    rerender(<PranaFloatingOrbButton onOpen={handleOpen} visualState="hazard" />);
    expect(button.className).toContain('239,68,68');
  });

  it('returns null when closed and exercises controls when open', async () => {
    const handleClose = vi.fn();
    const handleNavigateTab = vi.fn();

    // Setup SpeechRecognition & SpeechSynthesis mocks BEFORE initial render
    let createdRecognition: any = null;
    class MockSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = '';
      onresult: ((e: any) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn();
      constructor() {
        createdRecognition = this;
      }
    }
    (window as any).SpeechRecognition = MockSpeechRecognition;
    const speakMock = vi.fn((utt: any) => {
      utt.onstart?.();
      utt.onend?.();
      utt.onerror?.();
    });
    (window as any).speechSynthesis = {
      cancel: vi.fn(),
      speak: speakMock,
    };
    (globalThis as any).SpeechSynthesisUtterance = class {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      onstart?: () => void;
      onend?: () => void;
      onerror?: () => void;
      constructor(text: string) {
        this.text = text;
      }
    };

    const { rerender } = render(
      <I18nProvider>
        <PranaHologramAssistant city="New Delhi" isOpen={false} onClose={handleClose} />
      </I18nProvider>
    );
    expect(screen.queryByText(/Prana 3D Hologram Live Assistant/i)).toBeNull();

    rerender(
      <I18nProvider>
        <PranaHologramAssistant
          city="New Delhi"
          isOpen={true}
          onClose={handleClose}
          onNavigateTab={handleNavigateTab}
        />
      </I18nProvider>
    );

    // Toggle persona & elder mode & expand & speech mute
    fireEvent.click(screen.getByText(/🎙️ KORE/));
    expect(screen.getByText(/🎙️ AOEDE/)).toBeDefined();

    fireEvent.click(screen.getByText(/Elder Mode: ON/i));
    expect(screen.getByText(/Elder Mode: OFF/i)).toBeDefined();

    fireEvent.click(screen.getByLabelText('Toggle Expand'));
    fireEvent.click(screen.getByTitle('Mute Speech'));
    fireEvent.click(screen.getByTitle('Enable Speech'));

    // Voice listening toggle & callbacks
    const micBtn = screen.getByTitle('Speak in your native language');
    fireEvent.click(micBtn);
    expect(createdRecognition.start).toHaveBeenCalled();
    fireEvent.click(micBtn);
    expect(createdRecognition.stop).toHaveBeenCalled();

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValue({
      model_used: 'gemini-2.5-flash-live',
      city: 'New Delhi',
      language: 'en',
      spoken_audio_script: 'Safe window is 1 PM.',
      visual_state: 'hazard',
      aura_color: '#ef4444',
      safe_window: '1:00 PM - 3:00 PM',
      suggested_actions: ['Stay indoors'],
    });

    await act(async () => {
      createdRecognition.onresult?.({ results: [[{ transcript: 'Is air safe?' }]] });
      createdRecognition.onerror?.();
      createdRecognition.onend?.();
    });
    expect(speakMock).toHaveBeenCalled();

    // Form submit & error fallback
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockRejectedValueOnce(new Error('Network down'));
    const input = screen.getByPlaceholderText(/Ask Prana/i);
    fireEvent.change(input, { target: { value: 'Check inversion lid' } });
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => {
      expect(screen.getByText(/atmospheric inversion layer is active/i)).toBeDefined();
    });

    // Guided walkthrough & close button
    fireEvent.click(screen.getByText('1. Thermal Convective Valley'));
    expect(handleNavigateTab).toHaveBeenCalledWith('chronometer');
    fireEvent.click(screen.getByLabelText('Close Prana Assistant'));
    expect(handleClose).toHaveBeenCalled();
  });

  it('plays WAV and MP3 audio via HTML5 Audio and handles playback errors', async () => {
    const handleClose = vi.fn();
    let lastAudio: any = null;

    class MockAudio {
      src = '';
      play = vi.fn().mockRejectedValue(new Error('Autoplay blocked'));
      pause = vi.fn();
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(src: string) {
        this.src = src;
        lastAudio = this;
      }
    }
    (window as any).Audio = MockAudio;
    (globalThis as any).Audio = MockAudio;

    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini-live',
      city: 'New Delhi',
      language: 'en',
      spoken_audio_script: 'MP3 fallback script',
      audio_base64: 'SUQz' + 'A'.repeat(40),
      audio_format: 'audio/mp3',
      visual_state: 'safe',
      aura_color: '#10b981',
      safe_window: '12:30 PM',
      suggested_actions: [],
    });

    render(
      <I18nProvider>
        <PranaHologramAssistant city="New Delhi" isOpen={true} onClose={handleClose} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByText('Morning Walk Safety'));
    await waitFor(() => {
      expect(lastAudio.src).toContain('data:audio/mp3;base64,SUQz');
    });
    act(() => {
      lastAudio.onended?.();
      lastAudio.onerror?.();
    });

    // Close clears active audio
    vi.spyOn(AtmoShieldApiClient, 'hologramChat').mockResolvedValueOnce({
      model_used: 'gemini-live',
      city: 'New Delhi',
      language: 'en',
      spoken_audio_script: 'WAV script',
      audio_base64: 'UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      visual_state: 'warning',
      aura_color: '#F59E0B',
      safe_window: '12:30 PM',
      suggested_actions: [],
    });
    fireEvent.click(screen.getByText('Smog Lid Opening'));
    await waitFor(() => expect(lastAudio.src).toContain('data:audio/wav;base64'));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByLabelText('Close Prana Assistant'));
    expect(handleClose).toHaveBeenCalledTimes(2);
  });
});
