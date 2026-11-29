/**
 * @file prana-hologram-assistant.tsx
 * @description Prana 3D Multilingual Holographic Conversational Health Assistant.
 * Provides real-time speech and text interaction powered by Google Vertex AI Gemini 2.5 Flash
 * and Gemini Audio API, audio-reactive 3D particle orb rendering, elder care presets,
 * and guided atmospheric health steps across 6 Indic languages.
 *
 * @module components/common/prana-hologram-assistant
 * @version 1.2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Send,
  X,
  Maximize2,
  Minimize2,
  HeartHandshake,
  Compass,
  ShieldAlert,
  ChevronRight,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { AtmoShieldApiClient, HologramChatResult } from '../../services/api-client';
import {
  BCP47_MAP,
  ChatMessage,
  PRANA_ELDER_QUICK_PROMPTS,
  PRANA_GUIDED_STEPS,
} from './prana-constants';
import { PranaOrbCanvas } from './prana-orb-canvas';

export { PRANA_ELDER_QUICK_PROMPTS, PRANA_GUIDED_STEPS } from './prana-constants';
export { PranaFloatingOrbButton } from './prana-orb-canvas';

/**
 * Props contract for the PranaHologramAssistant modal component.
 */
interface PranaHologramAssistantProps {
  /** Currently active urban metropolis city context. */
  city: string;
  /** Visibility state boolean indicating whether the modal dialog is open. */
  isOpen: boolean;
  /** Dismissal handler to close the modal dialog. */
  onClose: () => void;
  /** Optional callback to navigate to a target dashboard tab from assistant recommendations. */
  onNavigateTab?: (tabId: string) => void;
}

/**
 * PranaHologramAssistant Functional Component.
 * Implements an accessible, conversational public health AI assistant with audio-reactive
 * 3D canvas visuals, bilingual neural voice output, and elder-friendly simplified prompts.
 *
 * @param props - PranaHologramAssistantProps configuration.
 * @returns Rendered JSX element or null when closed.
 */
interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResultItem[];
}

interface SpeechRecognitionCustomEvent {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionCustomInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionCustomEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech {
  SpeechRecognition?: new () => SpeechRecognitionCustomInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionCustomInstance;
  Audio?: typeof Audio;
}

export const PranaHologramAssistant: React.FC<PranaHologramAssistantProps> = ({
  city,
  isOpen,
  onClose,
  onNavigateTab,
}) => {
  const { language } = useTranslation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [elderMode, setElderMode] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedVoicePersona, setSelectedVoicePersona] = useState<'kore' | 'aoede'>('kore');
  const [activeVoiceEngine, setActiveVoiceEngine] = useState<string>('Gemini Live Native Audio (KORE)');
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [visualState, setVisualState] = useState<'safe' | 'warning' | 'hazard'>('warning');

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionCustomInstance | null>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          sender: 'prana',
          text: `Namaste! Welcome to AtmoShieldAI. 🛡️\n\nI am Prana, your 3D Holographic Clean-Air Assistant powered by Gemini 2.5 Flash Live on Google Cloud Vertex AI.\n\nDuring northern India's winter months in ${city}, nocturnal temperature inversions trap toxic PM2.5 smog near the ground. AtmoShieldAI forecasts exactly when the daytime solar lid opens, and optimizes your family's routines into clean convective air windows.\n\nI am glad to help your family and elders breathe safely. Ask me anything below, or click any prompt to begin!`,
          visualState: 'safe',
          safeWindow: '12:30 PM - 03:45 PM',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }
  }, [city]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    const win = (typeof window !== 'undefined' ? window : {}) as WindowWithSpeech;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = BCP47_MAP[language] || 'en-IN';
      recognition.onresult = (event: SpeechRecognitionCustomEvent) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputText(transcript);
          handleSend(transcript);
        }
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, [language]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*_#]/g, ''));
    utterance.lang = BCP47_MAP[language] || 'en-IN';
    utterance.rate = elderMode ? 0.88 : 1.0;
    utterance.pitch = 1.05;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const playAudioBase64 = (base64Data: string, format: string = 'audio/wav'): boolean => {
    try {
      if (!base64Data || base64Data.trim() === '' || base64Data.length < 32) return false;
      if (liveAudioRef.current) {
        liveAudioRef.current.pause();
        liveAudioRef.current = null;
      }
      const win = (typeof window !== 'undefined' ? window : {}) as WindowWithSpeech;
      const AudioConstructor = win.Audio;
      if (!AudioConstructor) return false;
      const isMp3 =
        format === 'audio/mp3' ||
        base64Data.startsWith('SUQz') ||
        base64Data.startsWith('//NI') ||
        base64Data.startsWith('/+NI');
      const mime = isMp3 ? 'audio/mp3' : 'audio/wav';
      const audio = new AudioConstructor(`data:${mime};base64,${base64Data}`);
      liveAudioRef.current = audio;
      setIsSpeaking(true);
      setActiveVoiceEngine(
        isMp3
          ? 'Prana Neural Voice (Indian English)'
          : `Gemini Live Native Audio (${selectedVoicePersona.toUpperCase()})`
      );
      audio.onended = () => {
        setIsSpeaking(false);
        liveAudioRef.current = null;
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        liveAudioRef.current = null;
      };
      const playPromise = audio.play?.();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setIsSpeaking(false);
          liveAudioRef.current = null;
        });
      }
      return true;
    } catch {
      setIsSpeaking(false);
      liveAudioRef.current = null;
      return false;
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop?.();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = BCP47_MAP[language] || 'en-IN';
        recognitionRef.current.start?.();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const handleSend = async (customQuery?: string) => {
    const q = (customQuery || inputText).trim();
    if (!q || loading) return;

    setInputText('');
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        sender: 'user',
        text: q,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setLoading(true);

    try {
      const result: HologramChatResult = await AtmoShieldApiClient.hologramChat(
        q,
        city,
        elderMode,
        language,
        selectedVoicePersona
      );
      setVisualState(result.visual_state);
      setMessages((prev) => [
        ...prev,
        {
          id: `prana-${Date.now()}`,
          sender: 'prana',
          text: result.spoken_audio_script,
          visualState: result.visual_state,
          safeWindow: result.safe_window,
          suggestedActions: result.suggested_actions,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      if (speechEnabled) {
        const played = result.audio_base64
          ? playAudioBase64(result.audio_base64, result.audio_format || 'audio/wav')
          : false;
        if (!played) speakText(result.spoken_audio_script);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `prana-err-${Date.now()}`,
          sender: 'prana',
          text: `Namaste. In ${city}, the atmospheric inversion layer is active. Keep your windows closed until afternoon, and run your Corsi-Rosenthal filter.`,
          visualState: 'warning',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseAssistant = () => {
    if (liveAudioRef.current) {
      liveAudioRef.current.pause();
      liveAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseAssistant();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prana-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in"
    >
      <div
        className={`bg-slate-900 border border-emerald-500/30 rounded-3xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 w-full ${
          isExpanded ? 'max-w-6xl h-[92vh]' : 'max-w-4xl h-[85vh]'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3
                  id="prana-dialog-title"
                  className="text-base font-bold text-white tracking-wide flex items-center gap-1.5"
                >
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Prana 3D Hologram Live Assistant
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/50">
                  Gemini 2.5 Flash Live • Vertex AI
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Atmospheric Inversion Guidance for {city} • {activeVoiceEngine}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedVoicePersona(selectedVoicePersona === 'kore' ? 'aoede' : 'kore')}
              className="px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition"
              title="Switch Gemini Live Native Voice Persona (Kore / Aoede)"
            >
              <span>🎙️ {selectedVoicePersona.toUpperCase()}</span>
            </button>

            <button
              onClick={() => setElderMode(!elderMode)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                elderMode
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
              title="Toggle Large Fonts & Simplified Spoken Guidance"
            >
              <HeartHandshake className="h-4 w-4 text-emerald-400" />
              <span>Elder Mode: {elderMode ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={() => {
                if (isSpeaking && window.speechSynthesis) window.speechSynthesis.cancel();
                setSpeechEnabled(!speechEnabled);
              }}
              aria-label={speechEnabled ? 'Mute Speech' : 'Enable Speech'}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title={speechEnabled ? 'Mute Speech' : 'Enable Speech'}
            >
              {speechEnabled ? (
                <Volume2 aria-hidden="true" className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX aria-hidden="true" className="h-4 w-4 text-slate-500" />
              )}
            </button>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label="Toggle Expand"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition hidden sm:inline-flex"
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              aria-label="Close Prana Assistant"
              onClick={handleCloseAssistant}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/40 text-slate-300 hover:text-rose-300 border border-slate-700 transition"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="md:col-span-5 p-4 sm:p-6 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between overflow-y-auto">
            <div>
              <PranaOrbCanvas visualState={visualState} />
              <div className="mt-4">
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold tracking-wider">
                  Elder Quick Consult
                </span>
                <div className="grid grid-cols-1 gap-1.5 mt-2">
                  {PRANA_ELDER_QUICK_PROMPTS.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(item.prompt)}
                      className="text-left px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-emerald-950/40 hover:border-emerald-500/50 border border-slate-700/60 text-xs text-slate-200 transition flex items-center gap-2.5 group"
                    >
                      <span className="text-base">{item.icon}</span>
                      <span className="flex-1 font-medium group-hover:text-emerald-300">{item.title}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-emerald-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800/80">
              <span className="text-[11px] font-mono uppercase text-emerald-400 font-bold flex items-center gap-1">
                <Compass className="h-3.5 w-3.5" />
                Elder Guided Walkthrough
              </span>
              <div className="flex flex-wrap gap-1 mt-2">
                {PRANA_GUIDED_STEPS.map((step) => (
                  <button
                    key={step.step}
                    onClick={() => {
                      if (onNavigateTab) {
                        onNavigateTab(step.tabId);
                        onClose();
                      }
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 hover:border-emerald-400 transition"
                  >
                    {step.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col justify-between h-full overflow-hidden p-4 sm:p-5">
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto space-y-3.5 pr-2 custom-scrollbar">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl p-3.5 shadow-md ${
                      msg.sender === 'user'
                        ? 'bg-cyan-600 text-white rounded-br-none'
                        : 'bg-slate-800/90 border border-slate-700 text-slate-100 rounded-bl-none'
                    } ${elderMode ? 'text-sm sm:text-base leading-relaxed' : 'text-xs sm:text-sm'}`}
                  >
                    {msg.sender === 'prana' && (
                      <div className="flex items-center gap-2 mb-1.5 pb-1 border-b border-slate-700/60">
                        <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-[10px] font-mono text-emerald-300 uppercase tracking-wider font-bold">
                          Prana Live
                        </span>
                        {msg.safeWindow && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 ml-auto flex items-center gap-1">
                            <Sun className="h-3 w-3" />
                            Safe Window: {msg.safeWindow}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="whitespace-pre-line">{msg.text}</p>
                    {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-700/60 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          Recommended Actions:
                        </span>
                        {msg.suggestedActions.map((act, idx) => (
                          <div
                            key={idx}
                            className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/40 rounded-lg px-2.5 py-1 flex items-start gap-1.5"
                          >
                            <ShieldAlert className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{act}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 px-1">{msg.timestamp}</span>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700 text-xs text-emerald-300 animate-pulse">
                  <RefreshCw aria-hidden="true" className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Synthesizing live diurnal telemetry & elder safety guidance...</span>
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`p-3 rounded-2xl border transition-all ${
                    isListening
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500 animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                  title="Speak in your native language"
                >
                  {isListening ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </button>
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    elderMode
                      ? 'Ask Prana: "When can grandfather go outside?" or "Is it safe to open windows?"'
                      : 'Ask Prana anything about air quality, inversions, or dosimetry...'
                  }
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || loading}
                  aria-label="Send Message"
                  className="p-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-slate-950 font-bold transition flex items-center justify-center shadow-lg"
                >
                  <Send className="h-5 w-5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
