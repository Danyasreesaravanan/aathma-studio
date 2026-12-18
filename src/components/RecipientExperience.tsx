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
    } catch {
      setNotFound(true);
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
      <div className="flex min-h-screen items-center justify-center bg-[#09080f] text-stone-300">
        <div className="animate-pulse text-sm">Loading private experience...</div>
      </div>
    );
  }

  if (notFound || !meta) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09080f] p-4">
        <div className="max-w-md rounded-3xl border border-white/15 bg-[#120f1c] p-8 text-center shadow-2xl">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-rose-400" />
          <h1 className="font-display text-2xl font-bold text-white">{t.recipient.notFoundTitle}</h1>
          <p className="mt-2 text-sm text-stone-400">{t.recipient.notFoundBody}</p>
        </div>
      </div>
    );
  }

  const unlockedGlow =
    stage !== 'gate'
      ? meta.palette === 'midnight_sapphire'
        ? { top: 'from-[#050818] via-[#0d1c3d] to-[#040712]', orbA: 'bg-sky-400/20', orbB: 'bg-indigo-500/20', card: 'border-sky-400/30 shadow-sky-900/40' }
        : meta.palette === 'emerald_mist'
          ? { top: 'from-[#051417] via-[#0d2d30] to-[#040d0f]', orbA: 'bg-emerald-400/20', orbB: 'bg-amber-300/15', card: 'border-emerald-400/30 shadow-emerald-950/40' }
          : meta.palette === 'golden_honey'
            ? { top: 'from-[#140b06] via-[#341c0d] to-[#090503]', orbA: 'bg-amber-400/22', orbB: 'bg-orange-400/18', card: 'border-amber-300/35 shadow-amber-950/40' }
            : meta.palette === 'violet_twilight'
              ? { top: 'from-[#090617] via-[#211240] to-[#06040f]', orbA: 'bg-purple-400/20', orbB: 'bg-pink-400/18', card: 'border-purple-300/30 shadow-purple-950/40' }
              : meta.palette === 'crimson_sunset'
                ? { top: 'from-[#140710] via-[#411224] to-[#090408]', orbA: 'bg-orange-400/22', orbB: 'bg-rose-500/22', card: 'border-rose-300/35 shadow-rose-950/40' }
                : { top: 'from-[#100616] via-[#2b102c] to-[#08040e]', orbA: 'bg-rose-400/22', orbB: 'bg-amber-400/20', card: 'border-amber-300/30 shadow-rose-950/40' }
      : { top: 'from-[#0b0714] via-[#130b20] to-[#07050c]', orbA: 'bg-amber-400/10', orbB: 'bg-rose-500/10', card: 'border-amber-400/25' };

  return (
    <div className={`relative min-h-screen overflow-hidden bg-gradient-to-b ${unlockedGlow.top} text-white transition-colors duration-700`}>
      {/* Ambient floating light orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className={`animate-float-slow absolute left-1/5 top-1/5 h-80 w-80 rounded-full blur-3xl ${unlockedGlow.orbA}`} />
        <div className={`animate-shimmer-pulse absolute bottom-1/5 right-1/5 h-[26rem] w-[26rem] rounded-full blur-3xl ${unlockedGlow.orbB}`} />
        {stage === 'welcome' && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(255,215,150,0.08),transparent_60%)]" />
        )}
      </div>

      {/* Top Language Bar */}
      <div className="relative z-20 flex items-center justify-between px-4 py-4 sm:px-8">
        <div className="flex items-center gap-2 text-xs text-stone-400">
          <Lock className="h-3.5 w-3.5 text-amber-300" />
          <span>{t.recipient.privacyFooter}</span>
        </div>

        <div className="flex items-center rounded-full border border-white/10 bg-black/40 p-0.5 backdrop-blur-md">
          <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-stone-400" />
          <button
            type="button"
            onClick={() => setUiLanguage('en')}
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              uiLanguage === 'en' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setUiLanguage('ta')}
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              uiLanguage === 'ta' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
            }`}
          >
            தமிழ்
          </button>
        </div>
      </div>

      {/* STAGE 1: PASSWORD GATE */}
      {stage === 'gate' && (
        <div className="relative z-10 flex min-h-[82vh] items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#120f1c]/90 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-rose-500 text-stone-950 shadow-lg shadow-amber-500/25">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-center font-display text-3xl font-bold text-white">{t.recipient.gateTitle}</h1>
            <p className="mt-2 text-center text-sm leading-relaxed text-stone-300">{t.recipient.gateSubtitle}</p>

            {unlockError && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-center text-xs text-rose-200">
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
                className="w-full rounded-2xl border border-white/15 bg-black/45 px-4 py-3 text-center text-sm tracking-wider text-white outline-none transition focus:border-amber-400/70"
              />
              <button
                type="submit"
                disabled={unlocking}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 py-3.5 text-sm font-bold text-stone-950 shadow-xl shadow-amber-500/20 transition hover:brightness-105 disabled:opacity-60"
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
          <div className={`w-full max-w-2xl rounded-[2rem] border ${unlockedGlow.card} bg-[#110c1b]/80 p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-12`}>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-4 py-1 text-xs font-medium text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              {meta.occasion}
            </span>

            <p className="mt-6 text-xs uppercase tracking-[0.2em] text-stone-400">
              {t.recipient.welcomeForLabel}
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-6xl">
              {meta.recipientName}
            </h1>

            <p className="mx-auto mt-6 max-w-xl font-display text-xl italic leading-relaxed text-amber-100/95 sm:text-2xl">
              “{meta.welcomeMessage}”
            </p>

            <button
              type="button"
              onClick={handleOpenSurprise}
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 px-9 py-4 text-base font-bold text-stone-950 shadow-2xl shadow-amber-500/30 transition hover:scale-[1.03] hover:brightness-105 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-stone-950" />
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
          <div className="relative flex w-full flex-col overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl">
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
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 p-6 text-center backdrop-blur-sm">
                  <p className="mb-4 max-w-sm text-sm text-stone-200">{t.recipient.autoplayBlockedHint}</p>
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-7 py-3.5 text-sm font-bold text-stone-950 shadow-xl"
                  >
                    <Play className="h-4 w-4 fill-stone-950" />
                    <span>{t.recipient.playNowBtn}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Custom Cinematic Controls Bar */}
            <div className="border-t border-white/10 bg-[#100d18]/95 px-4 py-3 backdrop-blur-md">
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
                className="mb-3 h-1.5 w-full cursor-pointer accent-amber-400"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-stone-950 transition hover:bg-amber-300"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? t.recipient.controls.pause : t.recipient.controls.play}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-stone-200 transition hover:bg-white/15"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.recipient.controls.replay}</span>
                  </button>

                  <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? t.recipient.controls.unmute : t.recipient.controls.mute}
                      className="text-stone-300 hover:text-white"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-4 w-4 text-rose-300" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-amber-300" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      className="w-16 accent-amber-400 sm:w-24"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-stone-200 transition hover:bg-white/15"
                  >
                    {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">
                      {isFullscreen ? t.recipient.controls.exitFullscreen : t.recipient.controls.fullscreen}
                    </span>
                  </button>

                  <a
                    href={getRecipientDownloadUrl(shareSlug)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3.5 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t.recipient.controls.download}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
