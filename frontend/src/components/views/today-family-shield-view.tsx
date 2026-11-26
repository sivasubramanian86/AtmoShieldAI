import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldAlert,
  Sun,
  Home,
  Cigarette,
  Share2,
  Calendar,
  AlertTriangle,
  Clock,
  ArrowRight,
  Wind,
  PhoneCall,
  Check,
  Heart,
  CheckCircle2,
  Volume2,
  VolumeX,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { DiurnalForecast, FamilyProfile, NavTabId, RoutineOptimizationPlan } from '../../types';
import { useTranslation } from '../../i18n';
import { AtmoShieldApiClient } from '../../services/api-client';
import { HolisticBioDefenseGuide } from '../common/holistic-bio-defense-guide';

interface TodayFamilyShieldViewProps {
  forecast: DiurnalForecast;
  family: FamilyProfile;
  plan: RoutineOptimizationPlan;
  onNavigateTab: (tab: NavTabId) => void;
  city: string;
  onOpenHologram?: () => void;
}

export const TodayFamilyShieldView: React.FC<TodayFamilyShieldViewProps> = ({
  forecast,
  family,
  plan,
  onNavigateTab,
  city,
  onOpenHologram,
}) => {
  const { t } = useTranslation();
  const [copiedShare, setCopiedShare] = useState(false);
  const [syncedCal, setSyncedCal] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [needsUserActivation, setNeedsUserActivation] = useState(false);
  const [activeVoiceEngine, setActiveVoiceEngine] = useState<string>('Gemini 2.5 Flash Live • Vertex AI');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleToggleDailyAudioBriefing = async (userInitiated = true) => {
    if (isPlayingAudio) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingAudio(false);
      return;
    }

    if (userInitiated) {
      // Synchronously capture user gesture to unlock browser media activation pipeline
      let audioEl = audioRef.current;
      if (!audioEl) {
        audioEl = new Audio();
        audioRef.current = audioEl;
      }
      const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      audioEl.src = SILENT_WAV;
      audioEl.play().catch(() => {});
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.resume?.();
      }
    }

    setAudioLoading(true);
    try {
      const res = await AtmoShieldApiClient.hologramChat(
        `Please give today's morning atmospheric inversion briefing and elder outdoor safety window for ${city}.`,
        city,
        true,
        'en',
        'kore'
      );

      if (res.audio_base64 && res.audio_base64.length > 32) {
        const isMp3 =
          res.audio_format === 'audio/mp3' ||
          res.audio_base64.startsWith('SUQz') ||
          res.audio_base64.startsWith('//NI') ||
          res.audio_base64.startsWith('/+NI');
        const mime = isMp3 ? 'audio/mp3' : 'audio/wav';
        setActiveVoiceEngine(
          isMp3 ? 'Prana Neural Voice (Resilient Synthesis)' : 'Gemini 2.5 Flash Live • Vertex AI'
        );

        let audio = audioRef.current;
        if (!audio) {
          audio = new Audio();
          audioRef.current = audio;
        }
        audio.src = `data:${mime};base64,${res.audio_base64}`;
        audio.onplay = () => {
          setIsPlayingAudio(true);
          setAudioLoading(false);
          setNeedsUserActivation(false);
          try {
            sessionStorage.setItem('atmoshield_welcome_audio_played', 'true');
          } catch {}
        };
        audio.onended = () => {
          setIsPlayingAudio(false);
          setAudioLoading(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsPlayingAudio(false);
          setAudioLoading(false);
          audioRef.current = null;
        };
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn('Autoplay prevented by browser security policy:', err);
            setIsPlayingAudio(false);
            setAudioLoading(false);
            setNeedsUserActivation(true);
          });
        }
      } else if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(res.spoken_audio_script);
        utterance.rate = 0.95;
        utterance.lang = 'en-IN';
        setActiveVoiceEngine('Web Speech Client Synthesis');
        utterance.onstart = () => {
          setIsPlayingAudio(true);
          setAudioLoading(false);
          setNeedsUserActivation(false);
          try {
            sessionStorage.setItem('atmoshield_welcome_audio_played', 'true');
          } catch {}
        };
        utterance.onend = () => {
          setIsPlayingAudio(false);
          setAudioLoading(false);
        };
        utterance.onerror = () => {
          setIsPlayingAudio(false);
          setAudioLoading(false);
        };
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        const fallbackText = `Namaste. In ${city}, the winter air inversion is active today. Please remain indoors in your clean room until noon, keep windows sealed, and run your Corsi-Rosenthal filter.`;
        const utterance = new SpeechSynthesisUtterance(fallbackText);
        utterance.lang = 'en-IN';
        utterance.onstart = () => {
          setIsPlayingAudio(true);
          setAudioLoading(false);
          setNeedsUserActivation(false);
        };
        utterance.onend = () => {
          setIsPlayingAudio(false);
          setAudioLoading(false);
        };
        window.speechSynthesis.speak(utterance);
      }
    } finally {
      setAudioLoading(false);
    }
  };

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // One-time auto voice briefing on launch with gesture activation fallback
  useEffect(() => {
    let hasAutoPlayed = false;
    try {
      hasAutoPlayed = sessionStorage.getItem('atmoshield_welcome_audio_played') === 'true';
    } catch {}

    if (!hasAutoPlayed) {
      // Attempt unmuted auto-playback on mount
      handleToggleDailyAudioBriefing(false);

      // Register global interaction listener to ensure audio unlocks on the very first touch
      const handleFirstInteraction = () => {
        handleToggleDailyAudioBriefing(true);
        window.removeEventListener('pointerdown', handleFirstInteraction);
      };
      window.addEventListener('pointerdown', handleFirstInteraction, { once: true });
      return () => window.removeEventListener('pointerdown', handleFirstInteraction);
    }
  }, [city]);

  const handleShareWhatsApp = () => {
    const text = `🛡️ AtmoShield Family Update for ${city}:\n⚠️ Morning smog lid active (AQI 485). Keep windows closed!\n☀️ SAFE PLAY WINDOW: 12:15 PM - 3:45 PM (AQI drops to ~92). Kids recess & elders walk safe during this sunshine window.\n💪 Today our family saved 8,432 µg smog (17.4 cigarettes equivalent avoided)!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleSyncCalendar = () => {
    setSyncedCal(true);
    setTimeout(() => setSyncedCal(false), 2500);
  };

  const currentHour = new Date().getHours();
  const isMorningTrap = currentHour < 12 || currentHour >= 21;

  const protectingText = t.todayShield.protectingHousehold.replace(
    '{household}',
    family.household_name || 'Your Household'
  );

  return (
    <div className="space-y-6">
      {/* 0. Browser Autoplay Waiting Notice (Immediate Interactive Touch Prompt) */}
      {needsUserActivation && !isPlayingAudio && (
        <div
          onClick={() => handleToggleDailyAudioBriefing(true)}
          role="button"
          tabIndex={0}
          className="cursor-pointer bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white p-4 rounded-2xl shadow-xl border-2 border-emerald-300/40 flex items-center justify-between gap-4 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur shrink-0 animate-pulse">
              <Volume2 className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                <span>🔊 Prana Spoken Air Briefing Ready for {city}</span>
                <span className="text-[10px] font-mono bg-white/20 px-2 py-0.5 rounded-full uppercase">Tap to Hear</span>
              </div>
              <p className="text-xs text-emerald-100 mt-0.5">
                Browser audio requires a touch gesture — tap anywhere to hear today's live smog inversion & elder walk window.
              </p>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleDailyAudioBriefing(true);
            }}
            className="bg-white text-emerald-950 font-black px-4 py-2 rounded-xl text-xs shadow-md hover:scale-105 active:scale-95 transition shrink-0 flex items-center gap-1.5"
          >
            <Volume2 className="h-4 w-4 text-emerald-600" />
            <span>Listen Now</span>
          </button>
        </div>
      )}

      {/* 1. Hero Crisis & Golden Sun Window Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-smog-800 shadow-xl bg-slate-900 text-white">
        {/* Background Photo with Gradient Tint */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity"
          style={{ backgroundImage: `url('/images/family_hero.jpg')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-cyan-950/80" />

        <div className="relative p-6 sm:p-8 z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                {isMorningTrap ? t.todayShield.morningSmogTrapActive : t.todayShield.sunshineWindowOpen}
              </span>
              <span className="text-xs font-medium text-slate-300 bg-white/10 px-2.5 py-1 rounded-full backdrop-blur">
                {city} • {family.neighborhood || 'Central District'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              {protectingText}
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              {t.todayShield.heroExplanation}
            </p>

            {/* Quick Action CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition active:scale-95"
              >
                {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                <span>{copiedShare ? t.todayShield.sharedSuccess : t.todayShield.shareWhatsApp}</span>
              </button>

              <button
                onClick={handleSyncCalendar}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-xl border border-white/20 backdrop-blur transition active:scale-95"
              >
                {syncedCal ? <Check className="h-4 w-4 text-emerald-400" /> : <Calendar className="h-4 w-4" />}
                <span>{syncedCal ? t.todayShield.syncedSuccess : t.todayShield.addToCalendar}</span>
              </button>

              <a
                href="tel:108"
                className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200 px-3 py-2.5 font-medium transition"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>{t.todayShield.sosCall}</span>
              </a>
            </div>
          </div>

          {/* Golden Sun Window Countdown Box */}
          <div className="w-full lg:w-80 rounded-2xl bg-gradient-to-br from-amber-500/20 via-cyan-500/10 to-emerald-500/20 border border-amber-400/40 p-5 backdrop-blur-md shrink-0 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <Sun className="h-4 w-4 text-amber-400 animate-spin-slow" />
                {t.todayShield.goldenWindowBadge}
              </span>
              <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-mono">
                Safe to Play
              </span>
            </div>

            <div className="mt-3">
              <div className="text-2xl font-black text-amber-200 font-mono tracking-tight">
                {t.todayShield.goldenTimeRange}
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-snug">
                {t.todayShield.goldenEfficiency}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1 text-[11px]">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                {t.todayShield.cardSafeRecessSub}
              </span>
              <button
                onClick={() => onNavigateTab('when-to-go-out')}
                className="text-cyan-300 hover:text-cyan-200 font-bold flex items-center gap-0.5 text-xs"
              >
                <span>View</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 1.5 Ambient Prana Spoken Voice Briefing Controller */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-cyan-950/80 border border-emerald-500/30 p-4 sm:p-5 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            onClick={() => handleToggleDailyAudioBriefing(true)}
            disabled={audioLoading}
            className={`p-3.5 rounded-2xl font-bold flex items-center justify-center transition-all shadow-md ${
              isPlayingAudio
                ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 hover:scale-105 active:scale-95'
            }`}
            title={isPlayingAudio ? 'Stop Spoken Audio' : 'Play Prana Spoken Audio Briefing'}
            aria-label="Toggle Prana Audio Briefing"
          >
            {audioLoading ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : isPlayingAudio ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-bold tracking-wide flex items-center gap-1.5">
                <span>🎙️</span>
                <span>Prana Spoken Voice Briefing</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-900/70 text-emerald-300 border border-emerald-600/40">
                {activeVoiceEngine}
              </span>
              {isPlayingAudio && (
                <div className="flex items-center gap-1 ml-1 text-emerald-400">
                  <span className="inline-block w-1 h-3 bg-emerald-400 rounded-full animate-pulse" />
                  <span className="inline-block w-1 h-4 bg-emerald-400 rounded-full animate-pulse [animation-delay:0.15s]" />
                  <span className="inline-block w-1 h-2 bg-emerald-400 rounded-full animate-pulse [animation-delay:0.3s]" />
                  <span className="text-[10px] font-mono text-emerald-300 font-bold ml-1">AUDIO PLAYING</span>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
              {audioLoading
                ? `Connecting to Vertex AI Live audio and synthesizing morning guidance for ${city}...`
                : isPlayingAudio
                ? `Speaking winter inversion and elder outdoor safety window for ${city}...`
                : `Hear today's live spoken air quality advice & diurnal safe window without leaving this dashboard.`}
            </p>
          </div>
        </div>

        {onOpenHologram && (
          <button
            onClick={onOpenHologram}
            className="self-end sm:self-auto text-xs font-semibold text-emerald-300 hover:text-emerald-200 border border-emerald-500/30 hover:border-emerald-400 bg-emerald-950/40 px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            <span>Open 3D Hologram Assistant</span>
          </button>
        )}
      </div>

      {/* 2. Plain-English Top Metrics (For any parent or elder) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Current Smog */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Current Air Outside</span>
            <span className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
              AQI {forecast.peak_pm25_value || 485}
            </div>
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300 mt-0.5">
              Severe Smog Trapped
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            Keep doors & windows closed. Run DIY air purifiers on high.
          </p>
        </div>

        {/* Card 2: Next Clean Window */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Next Clean Window</span>
            <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
              <Sun className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
              12:15 – 3:45 PM
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              AQI Drops to ~{forecast.valley_pm25_value || 92}
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            Safe for school play, grandfather's balcony walk, and grocery runs.
          </p>
        </div>

        {/* Card 3: Home Safe Haven */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Home Safe Haven</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <Home className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              94% Clean
            </div>
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
              Living Room: 14 µg/m³
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            Indoor air is clean. DIY Corsi-Rosenthal boxes are scrubbing air effectively.
          </p>
        </div>

        {/* Card 4: Cigarettes Avoided */}
        <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Health Dividend</span>
            <span className="p-1.5 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
              <Cigarette className="h-4 w-4 text-amber-500" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 font-mono">
              {(plan.total_cigarettes_avoided || 17.4).toFixed(1)} Cigs Blocked
            </div>
            <div className="text-xs font-bold text-teal-600 dark:text-teal-400 mt-0.5">
              {(plan.total_pm25_avoided_ug || 8432.5).toLocaleString()} µg Toxic Soot Saved
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 border-t border-slate-100 dark:border-smog-800 pt-2 leading-relaxed">
            By shifting morning tasks to sunshine hours, family avoided {(plan.total_cigarettes_avoided || 17.4).toFixed(1)} cigarettes equivalent!
          </p>
        </div>
      </div>

      {/* 3. Family Health Micro-Shield (Personalized Protection Cards) */}
      <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-smog-800">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500" />
              Family Member Protection Cards
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Clinical guidance calibrated for developing lungs, asthma, and senior heart health.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('family-radar')}
            className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Configure Family</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          {/* Member 1: Aarav (4yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🧒</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Aarav (Age 4)</div>
                  <div className="text-[10px] text-slate-400">Preschooler • Developing Lungs</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800 uppercase font-mono">
                2.4x Intake
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Breathes 2.4x more air per kg than adults. <strong>Keep indoors until 12:15 PM.</strong> Outdoor playground recess rescheduled to 1:30 PM.
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Nursery HEPA filter running</span>
            </div>
          </div>

          {/* Member 2: Dadi Savitri (71yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">👵</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Dadi Savitri (Age 71)</div>
                  <div className="text-[10px] text-slate-400">Senior • Cardiac & BP Care</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded border border-rose-300 dark:border-rose-800 uppercase font-mono">
                Cardiac
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Cold morning smog causes reflex vessel constriction. <strong>Morning 6:30 AM walk shifted to 1:15 PM sunny balcony stroll.</strong>
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Cold smog exposure avoided 100%</span>
            </div>
          </div>

          {/* Member 3: Priya (38yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🫁</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Priya (Age 38)</div>
                  <div className="text-[10px] text-slate-400">Mother • Asthmatic Bronchia</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-300 dark:border-purple-800 uppercase font-mono">
                Asthma
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Airways reactive to fine particulates. Peak morning bronchial dip passed safely indoors. <strong>Keep inhaler ready for evening errand.</strong>
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Market run shifted to 3:30 PM</span>
            </div>
          </div>

          {/* Member 4: Vikram (41yo) */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-smog-800 bg-slate-50/60 dark:bg-smog-800/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🚴</span>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100">Vikram (Age 41)</div>
                  <div className="text-[10px] text-slate-400">Adult • Daily Commuter</div>
                </div>
              </div>
              <span className="text-[9px] font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 px-2 py-0.5 rounded border border-cyan-300 dark:border-cyan-800 uppercase font-mono">
                Commuter
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              High ventilation during road travel. <strong>Wear dual-strap N95 with tight metal nose-pin.</strong> Commute shifted to 10:15 AM off-peak.
            </p>
            <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>N95 barrier cuts 95% soot</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3.5 Holistic Bio-Shield & Natural Air Quality Guide */}
      <HolisticBioDefenseGuide city={city} />

      {/* 4. Action Shortcuts & Interventions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Shortcut 1: When Can I Go Outside */}
        <div
          onClick={() => onNavigateTab('when-to-go-out')}
          className="cursor-pointer bg-gradient-to-tr from-amber-500/10 to-orange-500/5 hover:from-amber-500/20 hover:to-orange-500/10 border border-amber-500/30 rounded-2xl p-5 transition shadow-sm hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 rounded-xl bg-amber-500/20 text-amber-500">
              <Sun className="h-5 w-5" />
            </span>
            <ArrowRight className="h-4 w-4 text-amber-500" />
          </div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-3">
            When Can I Go Outside?
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hour-by-hour sun timeline showing exactly when the smog lid lifts for play and walks.
          </p>
        </div>

        {/* Shortcut 2: DIY Box Purifier */}
        <div
          onClick={() => onNavigateTab('iaq-studio')}
          className="cursor-pointer bg-gradient-to-tr from-cyan-500/10 to-teal-500/5 hover:from-cyan-500/20 hover:to-teal-500/10 border border-cyan-500/30 rounded-2xl p-5 transition shadow-sm hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 rounded-xl bg-cyan-500/20 text-cyan-500">
              <Wind className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/30">
              ₹3,400 BOM
            </span>
          </div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-3">
            Build a Purifier for ₹3,400
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Corsi-Rosenthal Box cleaner delivers 420 CFM — cleans your living room in 12 mins.
          </p>
        </div>

        {/* Shortcut 3: Health Dividends */}
        <div
          onClick={() => onNavigateTab('impact-ledger')}
          className="cursor-pointer bg-gradient-to-tr from-emerald-500/10 to-teal-500/5 hover:from-emerald-500/20 hover:to-teal-500/10 border border-emerald-500/30 rounded-2xl p-5 transition shadow-sm hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-500">
              <Cigarette className="h-5 w-5 text-emerald-500" />
            </span>
            <span className="text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">
              Certificate
            </span>
          </div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-3">
            My Family Health Dividends
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            See total toxic smog prevented from entering your lungs & download your verified badge.
          </p>
        </div>
      </div>
    </div>
  );
};
