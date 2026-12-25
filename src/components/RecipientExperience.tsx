import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Download,
  Languages,
  AlertCircle,
} from 'lucide-react';
import type { RecipientShareMeta, UILanguage } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { VioletFloralBackdrop, VioletBlossom, LavenderSprig } from './VioletFloralBackdrop';
import {
  getRecipientDownloadUrl,
  getRecipientShareMeta,
  getRecipientVideoStreamUrl,
  unlockRecipientShare,
} from '../api/client';

interface RecipientExperienceProps {
  shareSlug: string;
}

export const RecipientExperience: React.FC<RecipientExperienceProps> = ({ shareSlug }) => {
  const [uiLanguage, setUiLanguage] = useState<UILanguage>('en');
  const [meta, setMeta] = useState<RecipientShareMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [stage, setStage] = useState<'gate' | 'welcome' | 'playing'>('gate');

  // Playback controls state
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const t = getI18n(uiLanguage);

  const fetchMeta = async () => {
    try {
      const m = await getRecipientShareMeta(shareSlug);
      setMeta(m);
      if (m.uiLanguage) setUiLanguage(m.uiLanguage);
      if (m.authenticated) {
        setStage((prev) => (prev === 'playing' ? 'playing' : 'welcome'));
      } else {
        setStage('gate');
      }
      setNotFound(false);
      setUnavailableReason(null);
    } catch (err) {
      setNotFound(true);
      setUnavailableReason(err instanceof Error ? err.message : null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeta();
  }, [shareSlug]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    setUnlocking(true);
    try {
      await unlockRecipientShare(shareSlug, password);
      await fetchMeta();
      setStage('welcome');
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : t.recipient.wrongPasswordError);
    } finally {
      setUnlocking(false);
    }
  };

  const handleOpenSurprise = async () => {
    setStage('playing');
    setAutoplayBlocked(false);

    // Attempt fullscreen gently after user click (where supported & permitted)
    setTimeout(async () => {
      try {
        if (stageContainerRef.current && stageContainerRef.current.requestFullscreen) {
          await stageContainerRef.current.requestFullscreen().catch(() => undefined);
        }
      } catch {
        // Ignore fullscreen rejection gracefully
      }
      const vid = videoRef.current;
      if (vid) {
        vid.volume = volume;
        vid.muted = false;
        try {
          await vid.play();
          setIsPlaying(true);
          setAutoplayBlocked(false);
        } catch {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        }
      }
    }, 60);
  };

  const togglePlayPause = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      try {
        await vid.play();
        setIsPlaying(true);
        setAutoplayBlocked(false);
      } catch {
        setAutoplayBlocked(true);
      }
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleReplay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    try {
      await vid.play();
      setIsPlaying(true);
      setAutoplayBlocked(false);
    } catch {
      setAutoplayBlocked(true);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    const vid = videoRef.current;
    if (vid) {
      vid.volume = val;
      if (val > 0 && vid.muted) {
        vid.muted = false;
        setIsMuted(false);
      }
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageContainerRef.current?.requestFullscreen) {
        await stageContainerRef.current.requestFullscreen();
      }
    } catch {
      // ignore if unsupported
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f4eefe] via-[#eadcfb] to-[#e0cef9] text-[#4c3770]">
        <div className="animate-pulse text-sm font-medium">Loading private experience...</div>
      </div>
    );
  }

  if (notFound || !meta) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f4eefe] via-[#eadcfb] to-[#e0cef9] p-4">
        <VioletFloralBackdrop />
        <div className="relative z-10 max-w-md rounded-3xl border border-violet-300 bg-white/85 p-8 text-center shadow-2xl backdrop-blur-xl">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-rose-600" />
          <h1 className="font-display text-2xl font-bold text-[#261642]">{t.recipient.notFoundTitle}</h1>
          <p className="mt-2 text-sm text-[#5d4684]">{unavailableReason || t.recipient.notFoundBody}</p>
        </div>
      </div>
    );
  }

  const isCinemaPlaying = stage === 'playing';

  return (
    <div
      className={`relative min-h-screen overflow-hidden transition-colors duration-700 ${
        isCinemaPlaying
          ? 'bg-gradient-to-b from-[#1e1233] via-[#150c25] to-[#0e071a] text-white'
          : 'bg-gradient-to-br from-[#f4eefe] via-[#eadcfb] to-[#dfd0f7] text-[#261642]'
      }`}
    >
      {/* Ambient violet botanical flowers */}
      <VioletFloralBackdrop subtle={isCinemaPlaying} />

      {/* Top Language Bar */}
      <div className="relative z-20 flex items-center justify-between px-4 py-4 sm:px-8">
        <div className={`flex items-center gap-2 text-xs ${isCinemaPlaying ? 'text-violet-200' : 'text-[#5d4684]'}`}>
          <Lock className={`h-3.5 w-3.5 ${isCinemaPlaying ? 'text-violet-300' : 'text-violet-700'}`} />
          <span>{t.recipient.privacyFooter}</span>
        </div>

        <div
          className={`flex items-center rounded-full border p-0.5 backdrop-blur-md ${
            isCinemaPlaying
              ? 'border-white/15 bg-[#23153d]/80'
              : 'border-violet-300/80 bg-white/80'
          }`}
        >
          <Languages className={`ml-2 mr-1 h-3.5 w-3.5 ${isCinemaPlaying ? 'text-violet-300' : 'text-violet-600'}`} />
          <button
            type="button"
            onClick={() => setUiLanguage('en')}
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              uiLanguage === 'en'
                ? 'bg-violet-600 text-white'
                : isCinemaPlaying
                  ? 'text-violet-200'
                  : 'text-[#543d78]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setUiLanguage('ta')}
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              uiLanguage === 'ta'
                ? 'bg-violet-600 text-white'
                : isCinemaPlaying
                  ? 'text-violet-200'
                  : 'text-[#543d78]'
            }`}
          >
            தமிழ்
          </button>
        </div>
      </div>

      {/* STAGE 1: PASSWORD GATE */}
      {stage === 'gate' && (
        <div className="relative z-10 flex min-h-[82vh] items-center justify-center p-4">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-violet-300 bg-white/85 p-7 shadow-2xl shadow-violet-900/15 backdrop-blur-xl sm:p-9">
            <div className="pointer-events-none absolute -right-4 -top-4 rotate-12 opacity-65">
              <VioletBlossom className="h-20 w-20" />
            </div>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6d28d9] via-[#8b5cf6] to-[#c084fc] text-white shadow-lg shadow-violet-500/30">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-center font-display text-3xl font-bold text-[#261642]">{t.recipient.gateTitle}</h1>
            <p className="mt-2 text-center text-sm leading-relaxed text-[#543d78]">{t.recipient.gateSubtitle}</p>

            {unlockError && (
              <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-center text-xs text-rose-800">
                {unlockError}
              </div>
            )}

            <form onSubmit={handleUnlock} className="mt-6 space-y-4">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.recipient.passwordPlaceholder}
                className="w-full rounded-2xl border border-violet-300 bg-white px-4 py-3 text-center text-sm tracking-wider text-[#261642] outline-none transition placeholder:text-violet-300 focus:border-violet-600"
              />
              <button
                type="submit"
                disabled={unlocking}
                className="w-full rounded-2xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] py-3.5 text-sm font-bold text-white shadow-xl shadow-violet-500/25 transition hover:brightness-105 disabled:opacity-60"
              >
                {unlocking ? '...' : t.recipient.unlockBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* STAGE 2: PERSONALIZED WELCOME PAGE */}
      {stage === 'welcome' && (
        <div className="relative z-10 flex min-h-[82vh] items-center justify-center p-4">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] border border-violet-300 bg-white/85 p-8 text-center shadow-2xl shadow-violet-900/15 backdrop-blur-2xl sm:p-12">
            <div className="pointer-events-none absolute -left-3 -top-3 -rotate-12 opacity-65">
              <VioletBlossom className="h-24 w-24" />
            </div>
            <div className="pointer-events-none absolute -bottom-3 -right-2 rotate-12 opacity-65">
              <LavenderSprig className="h-28 w-16" />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-300 bg-violet-100 px-4 py-1 text-xs font-medium text-violet-900">
              <Sparkles className="h-3.5 w-3.5 text-violet-700" />
              {meta.occasion}
            </span>

            <p className="mt-6 text-xs uppercase tracking-[0.2em] text-[#755e9e]">
              {t.recipient.welcomeForLabel}
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#261642] sm:text-6xl">
              {meta.recipientName}
            </h1>
            {meta.senderName && (
              <p className="mt-2 text-xs font-semibold tracking-wide text-violet-800">
                From {meta.senderName}
              </p>
            )}

            <p className="mx-auto mt-6 max-w-xl font-display text-xl italic leading-relaxed text-[#4f2885] sm:text-2xl">
              “{meta.welcomeMessage}”
            </p>

            <button
              type="button"
              onClick={handleOpenSurprise}
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-9 py-4 text-base font-bold text-white shadow-2xl shadow-violet-600/30 transition hover:scale-[1.03] hover:brightness-105 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-white" />
              <span>{t.recipient.openSurpriseBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: IMMERSIVE CINEMATIC PLAYBACK */}
      {stage === 'playing' && (
        <div
          ref={stageContainerRef}
          className="relative z-10 mx-auto flex min-h-[86vh] max-w-6xl flex-col items-center justify-center px-4 pb-8"
        >
          <div className="relative flex w-full flex-col overflow-hidden rounded-3xl border border-violet-400/30 bg-[#140b24] shadow-2xl">
            <div className="relative flex items-center justify-center bg-black">
              <video
                ref={videoRef}
                src={getRecipientVideoStreamUrl(shareSlug)}
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                className={`${isFullscreen ? 'max-h-[88vh]' : 'max-h-[75vh]'} w-full bg-black object-contain`}
              />

              {autoplayBlocked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#140b24]/75 p-6 text-center backdrop-blur-sm">
                  <p className="mb-4 max-w-sm text-sm text-violet-100">{t.recipient.autoplayBlockedHint}</p>
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7c3aed] to-[#a855f7] px-7 py-3.5 text-sm font-bold text-white shadow-xl"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>{t.recipient.playNowBtn}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Custom Cinematic Controls Bar */}
            <div className="border-t border-violet-400/20 bg-[#23153d]/95 px-4 py-3 backdrop-blur-md">
              {/* Seek Bar */}
              <input
                type="range"
                min={0}
                max={duration || meta.durationSeconds || 20}
                step={0.1}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTime(val);
                  if (videoRef.current) videoRef.current.currentTime = val;
                }}
                className="mb-3 h-1.5 w-full cursor-pointer accent-violet-400"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-violet-500"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? t.recipient.controls.pause : t.recipient.controls.play}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300/25 bg-white/10 px-3 py-2 text-xs text-violet-100 transition hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.recipient.controls.replay}</span>
                  </button>

                  <div className="flex items-center gap-1.5 rounded-xl border border-violet-300/20 bg-[#170e28] px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? t.recipient.controls.unmute : t.recipient.controls.mute}
                      className="text-violet-200 hover:text-white"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-4 w-4 text-rose-300" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-violet-300" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      className="w-16 accent-violet-400 sm:w-24"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300/25 bg-white/10 px-3 py-2 text-xs text-violet-100 transition hover:bg-white/20"
                  >
                    {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">
                      {isFullscreen ? t.recipient.controls.exitFullscreen : t.recipient.controls.fullscreen}
                    </span>
                  </button>

                  {meta.allowDownload !== false && (
                    <a
                      href={getRecipientDownloadUrl(shareSlug)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/25 px-3.5 py-2 text-xs font-medium text-violet-100 transition hover:bg-violet-500/35"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{t.recipient.controls.download}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Preserved Original Message Card Alongside Playback */}
          {meta.originalMessage && (
            <div className="mt-5 w-full rounded-3xl border border-violet-400/25 bg-[#1e1233]/90 p-5 text-violet-50 shadow-xl backdrop-blur-md">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-medium text-emerald-200">
                  {t.recipient.originalMessageBadge}
                </span>
                {meta.senderName && (
                  <span className="text-xs font-medium text-violet-300">
                    With love from {meta.senderName}
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words font-serif text-sm leading-relaxed text-white sm:text-base">
                {meta.originalMessage}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
