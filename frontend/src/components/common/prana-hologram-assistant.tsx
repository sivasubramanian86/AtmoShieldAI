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
  Activity,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { AtmoShieldApiClient, HologramChatResult } from '../../services/api-client';

interface PranaHologramAssistantProps {
  city: string;
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tabId: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'prana' | 'user';
  text: string;
  visualState?: 'safe' | 'warning' | 'hazard';
  safeWindow?: string;
  suggestedActions?: string[];
  timestamp: string;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  radius: number;
  baseColor: string;
  angleX: number;
  angleY: number;
  speed: number;
  orbitRadius: number;
}

const BCP47_MAP: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
};

export const PRANA_ELDER_QUICK_PROMPTS = [
  {
    icon: '🛡️',
    title: 'What is AtmoShieldAI?',
    prompt: 'What is AtmoShieldAI and how does diurnal temperature inversion protection work?',
  },
  {
    icon: '👴',
    title: 'Morning Walk Safety',
    prompt: 'When is it safe for an elder with heart or lung sensitivity to go for an outdoor walk today?',
  },
  {
    icon: '🌬️',
    title: 'Smog Lid Opening',
    prompt: 'At what time will the thermal inversion lid open and disperse the ground smog today?',
  },
  {
    icon: '📦',
    title: 'Clean Room Protocol',
    prompt: 'How do I set up a low-cost Corsi-Rosenthal clean room in my bedroom with 5 air changes?',
  },
  {
    icon: '🚨',
    title: 'Breathing Emergency',
    prompt: 'What are the immediate clinical red flags and emergency actions for acute breathlessness?',
  },
];

export const PRANA_GUIDED_STEPS = [
  {
    step: 1,
    tabId: 'chronometer',
    title: '1. Thermal Convective Valley',
    description: 'Learn why the afternoon (12:30 PM - 3:30 PM) offers 60% cleaner air than early morning.',
  },
  {
    step: 2,
    tabId: 'family-radar',
    title: '2. Family Respiratory Vulnerability',
    description: 'See personalized ICRP 66 lung minute volume scaling for infants and elders.',
  },
  {
    step: 3,
    tabId: 'routine-shifter',
    title: '3. Routine Chrono-Optimization',
    description: 'Shift outdoor market visits or commutes to avoid peak nocturnal inversion trapping.',
  },
  {
    step: 4,
    tabId: 'iaq-studio',
    title: '4. DIY Corsi-Rosenthal Purifier',
    description: 'Build a 320 CFM MERV-13 air purifier for ₹3,400 with a 15-inch laminar shroud.',
  },
  {
    step: 5,
    tabId: 'impact-ledger',
    title: '5. Cryptographic Health Receipts',
    description: 'Inspect HMAC-SHA256 verified receipts proving avoided particulate mass and cigarettes.',
  },
];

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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize welcome message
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

  // Scroll chat to bottom on new message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // Speech Recognition setup (Web Speech API)
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = BCP47_MAP[language] || 'en-IN';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        handleSend(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  // Text to Speech synthesis helper
  const speakText = (text: string) => {
    if (!speechEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*_#]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = BCP47_MAP[language] || 'en-IN';
    utterance.rate = elderMode ? 0.88 : 1.0; // Slower rate for elders
    utterance.pitch = 1.05;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // Real PCM audio waveform playback for Gemini Live Native Audio (24kHz mono WAV) or resilient MP3
  const playAudioBase64 = (base64Data: string, format: string = 'audio/wav'): boolean => {
    try {
      if (!base64Data || base64Data.trim() === '' || base64Data.length < 32) {
        return false;
      }
      if (liveAudioRef.current) {
        liveAudioRef.current.pause();
        liveAudioRef.current = null;
      }
      const AudioConstructor = (window as any).Audio;
      if (!AudioConstructor) {
        return false;
      }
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
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = BCP47_MAP[language] || 'en-IN';
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  // 3D Canvas Atmospheric Particle Orb Engine
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const numParticles = 120;
    const particles: Particle3D[] = [];

    // Initialize 3D particle sphere
    for (let i = 0; i < numParticles; i++) {
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = 2 * Math.PI * Math.random();
      const radius = 60 + Math.random() * 25;

      particles.push({
        x: radius * Math.sin(theta) * Math.cos(phi),
        y: radius * Math.sin(theta) * Math.sin(phi),
        z: radius * Math.cos(theta),
        radius: 1.5 + Math.random() * 2,
        baseColor: '#10B981',
        angleX: 0.005 + Math.random() * 0.01,
        angleY: 0.008 + Math.random() * 0.01,
        speed: 0.01 + Math.random() * 0.015,
        orbitRadius: radius,
      });
    }

    let rotX = 0;
    let rotY = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      // Color scheme based on visual state
      let orbGlow = 'rgba(16, 185, 129, '; // Emerald
      if (visualState === 'hazard') {
        orbGlow = 'rgba(239, 68, 68, '; // Crimson
      } else if (visualState === 'warning') {
        orbGlow = 'rgba(245, 158, 11, '; // Amber
      }

      // Draw atmospheric glow aura
      const radialGradient = ctx.createRadialGradient(
        centerX,
        centerY,
        15,
        centerX,
        centerY,
        95
      );
      radialGradient.addColorStop(0, orbGlow + '0.45)');
      radialGradient.addColorStop(0.5, orbGlow + '0.18)');
      radialGradient.addColorStop(1, orbGlow + '0.0)');
      ctx.fillStyle = radialGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 95, 0, Math.PI * 2);
      ctx.fill();

      rotX += 0.008;
      rotY += 0.012;

      // Project and draw 3D particles
      particles.forEach((p) => {
        // Rotate in 3D around X & Y axes
        const cosX = Math.cos(rotX);
        const sinX = Math.sin(rotX);
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);

        // Y-axis rotation
        const x1 = p.x * cosY + p.z * sinY;
        const z1 = -p.x * sinY + p.z * cosY;

        // X-axis rotation
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        // Perspective projection
        const fov = 200;
        const scale = fov / (fov + z2 + 100);
        const projX = centerX + x1 * scale;
        const projY = centerY + y2 * scale;
        const alpha = Math.max(0.15, Math.min(0.95, (z2 + 80) / 160));

        ctx.fillStyle = orbGlow + `${alpha})`;
        ctx.beginPath();
        ctx.arc(projX, projY, p.radius * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Central core ring
      ctx.strokeStyle = orbGlow + '0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 28 + Math.sin(rotX * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [visualState]);

  // Handle user submit query
  const handleSend = async (customQuery?: string) => {
    const q = (customQuery || inputText).trim();
    if (!q || loading) return;

    setInputText('');
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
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

      const pranaMsg: ChatMessage = {
        id: `prana-${Date.now()}`,
        sender: 'prana',
        text: result.spoken_audio_script,
        visualState: result.visual_state,
        safeWindow: result.safe_window,
        suggestedActions: result.suggested_actions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, pranaMsg]);

      // Prioritize Gemini Live Native Audio (24kHz WAV); fallback to resilient audio / browser synthesis
      if (speechEnabled) {
        const played = result.audio_base64
          ? playAudioBase64(result.audio_base64, result.audio_format || 'audio/wav')
          : false;
        if (!played) {
          speakText(result.spoken_audio_script);
        }
      }
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `prana-err-${Date.now()}`,
        sender: 'prana',
        text: `Namaste. In ${city}, the atmospheric inversion layer is active. Keep your windows closed until afternoon, and run your Corsi-Rosenthal filter.`,
        visualState: 'warning',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div
        className={`bg-slate-900 border border-emerald-500/30 rounded-3xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 w-full ${
          isExpanded ? 'max-w-6xl h-[92vh]' : 'max-w-4xl h-[85vh]'
        }`}
      >
        {/* Header Bar */}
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
                <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-1.5">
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
            {/* Voice Persona Toggle (Kore / Aoede) */}
            <button
              onClick={() => setSelectedVoicePersona(selectedVoicePersona === 'kore' ? 'aoede' : 'kore')}
              className="px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition"
              title="Switch Gemini Live Native Voice Persona (Kore / Aoede)"
            >
              <span>🎙️ {selectedVoicePersona.toUpperCase()}</span>
            </button>

            {/* Elder Mode Toggle */}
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

            {/* Audio Toggle */}
            <button
              onClick={() => {
                if (isSpeaking && window.speechSynthesis) window.speechSynthesis.cancel();
                setSpeechEnabled(!speechEnabled);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title={speechEnabled ? 'Mute Speech' : 'Enable Speech'}
            >
              {speechEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
            </button>

            {/* Expand / Minimize */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition hidden sm:inline-flex"
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            {/* Close */}
            <button
              onClick={() => {
                if (liveAudioRef.current) {
                  liveAudioRef.current.pause();
                  liveAudioRef.current = null;
                }
                if (typeof window !== 'undefined' && window.speechSynthesis) {
                  window.speechSynthesis.cancel();
                }
                setIsSpeaking(false);
                onClose();
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/40 text-slate-300 hover:text-rose-300 border border-slate-700 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Body: 3D Hologram Orb & Chat */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
          {/* Left Column: 3D Holographic Canvas & Quick Tools */}
          <div className="md:col-span-5 p-4 sm:p-6 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between overflow-y-auto">
            <div>
              {/* 3D Canvas Box */}
              <div className="relative flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-950/70 border border-slate-800 shadow-inner">
                <canvas
                  ref={canvasRef}
                  width={280}
                  height={220}
                  className="cursor-grab active:cursor-grabbing max-w-full drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                />

                {/* Real-time State Badge */}
                <div className="absolute bottom-2 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-xs text-slate-200 backdrop-blur">
                  <Activity
                    className={`h-3.5 w-3.5 ${
                      visualState === 'hazard'
                        ? 'text-rose-400 animate-pulse'
                        : visualState === 'safe'
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {visualState === 'hazard'
                      ? 'Nocturnal Smog Lid (Trapping)'
                      : visualState === 'safe'
                      ? 'Thermal Lift Valley (Clear)'
                      : 'Boundary Layer Transition'}
                  </span>
                </div>
              </div>

              {/* Elder Quick Guidance Prompts */}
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
                      <span className="flex-1 font-medium group-hover:text-emerald-300">
                        {item.title}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-emerald-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Guided Tour Links */}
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

          {/* Right Column: Conversational Chat Interface */}
          <div className="md:col-span-7 flex flex-col justify-between h-full overflow-hidden p-4 sm:p-5">
            {/* Chat Transcript Area */}
            <div
              ref={chatScrollRef}
              className="flex-1 overflow-y-auto space-y-3.5 pr-2 custom-scrollbar"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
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

                    {/* Suggested Action Cards */}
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
                  <RefreshCw className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Synthesizing live diurnal telemetry & elder safety guidance...</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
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

export const PranaFloatingOrbButton: React.FC<{
  onOpen: () => void;
  visualState?: 'safe' | 'warning' | 'hazard';
}> = ({ onOpen, visualState = 'safe' }) => {
  const glowShadow =
    visualState === 'hazard'
      ? 'shadow-[0_0_25px_rgba(239,68,68,0.5)]'
      : 'shadow-[0_0_25px_rgba(16,185,129,0.5)]';

  return (
    <button
      onClick={onOpen}
      className={`fixed bottom-6 right-6 z-40 p-3.5 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 text-slate-950 ${glowShadow} hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5 font-bold group border border-emerald-300/40`}
      aria-label="Open Prana Live Hologram Assistant"
    >
      <div className="relative">
        <Sparkles className="h-5 w-5 animate-spin-slow text-slate-950" />
        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
        </span>
      </div>
      <span className="text-xs tracking-wide hidden sm:inline-block pr-1 text-slate-950">
        Prana Live
      </span>
    </button>
  );
};
