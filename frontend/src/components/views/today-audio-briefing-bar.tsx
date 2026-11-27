import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { AtmoShieldApiClient } from '../../services/api-client';

interface TodayAudioBriefingBarProps {
  city: string;
  onOpenHologram?: () => void;
}

export const TodayAudioBriefingBar: React.FC<TodayAudioBriefingBarProps> = ({
  city,
  onOpenHologram,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [needsUserActivation, setNeedsUserActivation] = useState(false);
  const [activeVoiceEngine, setActiveVoiceEngine] = useState<string>(
    'Gemini 2.5 Flash Live • Vertex AI'
  );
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

    if (userInitiated && typeof Audio !== 'undefined') {
      let audioEl = audioRef.current;
      if (!audioEl) {
        audioEl = new Audio();
        audioRef.current = audioEl;
      }
      audioEl.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      audioEl.play?.().catch(() => {});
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

      if (res.audio_base64 && res.audio_base64.length > 32 && typeof Audio !== 'undefined') {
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
        const playPromise = audio.play?.();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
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

  useEffect(() => {
    let hasAutoPlayed = false;
    try {
      hasAutoPlayed = sessionStorage.getItem('atmoshield_welcome_audio_played') === 'true';
    } catch {}

    if (!hasAutoPlayed) {
      handleToggleDailyAudioBriefing(false);
      const handleFirstInteraction = () => {
        handleToggleDailyAudioBriefing(true);
        window.removeEventListener('pointerdown', handleFirstInteraction);
      };
      window.addEventListener('pointerdown', handleFirstInteraction, { once: true });
      return () => window.removeEventListener('pointerdown', handleFirstInteraction);
    }
  }, [city]);

  return (
    <>
      {needsUserActivation && !isPlayingAudio && (
        <div
          onClick={() => handleToggleDailyAudioBriefing(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleToggleDailyAudioBriefing(true);
            }
          }}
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
                <span className="text-[10px] font-mono bg-white/20 px-2 py-0.5 rounded-full uppercase">
                  Tap to Hear
                </span>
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
                  <span className="text-[10px] font-mono text-emerald-300 font-bold ml-1">
                    AUDIO PLAYING
                  </span>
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
    </>
  );
};
