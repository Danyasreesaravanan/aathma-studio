import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Lock,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import type {
  EmotionAnalysis,
  SceneBeat,
  UILanguage,
  VideoInputPayload,
} from '../../../shared/types';
import type { getI18n } from '../../../shared/i18n';
import { estimateRenderSeconds } from './wizardConstants';

interface Step6SummaryPreviewProps {
  t: ReturnType<typeof getI18n>;
  uiLanguage: UILanguage;
  payload: VideoInputPayload;
  analysis: EmotionAnalysis | null;
  analyzingPreview: boolean;
  onRefreshAnalysis: () => void;
  messageSha256: string;
  isWebCodecsAvailable: boolean;
  sharePassword: string;
  onChangeSharePassword: (pw: string) => void;
  onGeneratePassphrase: () => void;
  submitting: boolean;
  onJumpToStep: (idx: number) => void;
}

const DEFAULT_FALLBACK_BEATS: SceneBeat[] = [
  {
    sceneIndex: 0,
    phase: 'beginning',
    startFraction: 0,
    endFraction: 0.33,
    environment: 'golden_meadow',
    lighting: 'golden_hour',
    cameraShot: 'wide_establishing',
    characterAction: 'walking_in',
    actorRole: 'both',
    expression: 'smiling',
    weatherEffect: 'fireflies',
    transitionIn: 'smooth_dissolve',
    storyCaptionHint: 'Opening scene',
  },
  {
    sceneIndex: 1,
    phase: 'middle',
    startFraction: 0.33,
    endFraction: 0.67,
    environment: 'starry_shoreline',
    lighting: 'candlelight_warm',
    cameraShot: 'medium_two_shot',
    characterAction: 'looking_at_partner',
    actorRole: 'both',
    expression: 'tender_gaze',
    weatherEffect: 'stars_glow',
    transitionIn: 'light_iris_reveal',
    storyCaptionHint: 'Message core',
  },
  {
    sceneIndex: 2,
    phase: 'ending',
    startFraction: 0.67,
    endFraction: 1,
    environment: 'cherry_blossom_breeze',
    lighting: 'neon_twilight_flare',
    cameraShot: 'emotional_closeup',
    characterAction: 'hugging',
    actorRole: 'both',
    expression: 'blissful_closed',
    weatherEffect: 'sakura_petals',
    transitionIn: 'petal_sweep',
    storyCaptionHint: 'Heartfelt finale',
  },
];

export const Step6SummaryPreview: React.FC<Step6SummaryPreviewProps> = ({
  t,
  uiLanguage,
  payload,
  analysis,
  analyzingPreview,
  onRefreshAnalysis,
  messageSha256,
  isWebCodecsAvailable,
  sharePassword,
  onChangeSharePassword,
  onGeneratePassphrase,
  submitting,
  onJumpToStep,
}) => {
  const [showPw, setShowPw] = useState(false);
  const [playingPreview, setPlayingPreview] = useState(true);
  const [activeBeatIdx, setActiveBeatIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const beats =
    (payload.optional.customStoryboardOverride && payload.optional.customStoryboardOverride.length > 0
      ? payload.optional.customStoryboardOverride
      : analysis?.storyboard) || DEFAULT_FALLBACK_BEATS;

  const currentBeat = beats[Math.min(activeBeatIdx, beats.length - 1)] || beats[0];
  const durSeconds =
    typeof payload.durationSeconds === 'number'
      ? payload.durationSeconds
      : analysis?.recommendedDurationSeconds || 22;
  const estSeconds = estimateRenderSeconds(payload.quality || 'auto', durSeconds, isWebCodecsAvailable);

  // Interactive real-time canvas storyboard preview across scenes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const tNorm = (Math.sin(tick * 0.025) + 1) * 0.5;

      // Dynamic lavender/cinema gradient keyed to beat environment
      const grad = ctx.createLinearGradient(0, 0, w, h);
      const hueShift = (activeBeatIdx * 28) % 90;
      grad.addColorStop(0, `hsl(${265 + hueShift}, 52%, 14%)`);
      grad.addColorStop(0.55, `hsl(${278 + hueShift}, 46%, 24%)`);
      grad.addColorStop(1, `hsl(${305 + hueShift * 0.4}, 40%, 16%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Ambient animated bokeh / stars / petals
      for (let i = 0; i < 22; i++) {
        const px = ((i * 89 + tick * (0.4 + (i % 3) * 0.3)) % (w + 40)) - 20;
        const py = ((i * 53 + Math.sin(tick * 0.02 + i) * 18) % (h - 20)) + 10;
        const radius = 1.5 + (i % 4) * 1.4;
        ctx.fillStyle =
          currentBeat.weatherEffect === 'sakura_petals'
            ? `rgba(249, 168, 212, ${0.25 + (i % 3) * 0.15})`
            : `rgba(233, 213, 255, ${0.22 + (i % 4) * 0.14})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stylized expressive twin silhouettes representing sender & recipient motion
      const spread = currentBeat.characterAction === 'hugging' ? 14 : currentBeat.characterAction === 'walking_in' ? 68 - tNorm * 34 : 34;
      const cx = w * 0.5;
      const cy = h * 0.56;

      [
        { offsetX: -spread, color: '#ddd6fe', label: 'You' },
        { offsetX: spread, color: '#f5d0fe', label: payload.recipientName || 'Recipient' },
      ].forEach((actor) => {
        ctx.fillStyle = actor.color;
        ctx.beginPath();
        ctx.arc(cx + actor.offsetX, cy - 26, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(cx + actor.offsetX - 13, cy - 12, 26, 38, 10);
        ctx.fill();
      });

      // Exact preserved message overlay snippet
      ctx.fillStyle = 'rgba(18, 9, 34, 0.62)';
      ctx.beginPath();
      ctx.roundRect(22, h - 78, w - 44, 58, 12);
      ctx.fill();

      ctx.fillStyle = '#faf5ff';
      ctx.font = '600 13px Georgia, serif';
      ctx.textAlign = 'center';
      const lines = (payload.originalMessage || '').split('\n').filter(Boolean);
      const previewLine =
        lines[activeBeatIdx % Math.max(1, lines.length)] || payload.originalMessage || 'Your exact message here';
      const trimmed = previewLine.length > 52 ? `${previewLine.slice(0, 49)}…` : previewLine;
      ctx.fillText(trimmed, w / 2, h - 46);

      ctx.fillStyle = '#c4b5fd';
      ctx.font = '500 10px system-ui, sans-serif';
      ctx.fillText(
        `Scene ${activeBeatIdx + 1}/${beats.length} · ${t.environments[currentBeat.environment] || currentBeat.environment} · ${currentBeat.cameraShot.replace(/_/g, ' ')}`,
        w / 2,
        h - 27,
      );

      if (playingPreview) {
        tick += 1;
        if (tick % 160 === 0) {
          setActiveBeatIdx((prev) => (prev + 1) % beats.length);
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [activeBeatIdx, beats.length, currentBeat, payload.originalMessage, payload.recipientName, playingPreview, t.environments]);

  return (
    <div className="space-y-6">
      {/* Interactive Storyboard Preview Canvas (Honest Real-Time Draft Stage) */}
      <section className="rounded-3xl border border-violet-300/75 bg-white/90 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#261642]">
              <Film className="h-4 w-4 text-violet-700" />
              <span>
                {uiLanguage === 'ta'
                  ? 'ஊடாடும் கதை முன்னோட்டம் (480p Live Canvas)'
                  : 'Interactive Storyboard Preview (Live Canvas Stage)'}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#6b5392]">
              Low-res interactive beat preview showing scene pacing, environment mood, and verbatim message placement before final 3D MP4 rendering.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPlayingPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-900 hover:bg-violet-200"
            >
              {playingPreview ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playingPreview ? 'Pause Preview' : 'Play Scenes'}</span>
            </button>
            <button
              type="button"
              disabled={analyzingPreview}
              onClick={onRefreshAnalysis}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-medium text-[#261642] hover:bg-violet-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${analyzingPreview ? 'animate-spin' : ''}`} />
              <span>Refresh AI Plan</span>
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <canvas
              ref={canvasRef}
              width={640}
              height={320}
              className="w-full rounded-2xl border border-violet-300 bg-[#150a26] shadow-inner"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {beats.map((b, idx) => (
                <button
                  key={`${b.sceneIndex}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveBeatIdx(idx);
                    setPlayingPreview(false);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                    idx === activeBeatIdx
                      ? 'border-violet-600 bg-violet-700 text-white'
                      : 'border-violet-200 bg-violet-50 text-[#4c3770]'
                  }`}
                >
                  Scene {idx + 1}: {t.characterActions[b.characterAction] || b.characterAction}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-900">
                Final Creation Checklist
              </h3>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                ₹0 Free Render
              </span>
            </div>

            <dl className="space-y-2 text-xs text-[#261642]">
              <div className="flex justify-between gap-2 border-b border-violet-200/70 pb-1.5">
                <dt className="text-[#6b5392]">Recipient & Bond</dt>
                <dd className="text-right font-semibold">
                  {payload.recipientName || '—'} · {payload.relationship}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-violet-200/70 pb-1.5">
                <dt className="text-[#6b5392]">Format & Quality</dt>
                <dd className="text-right font-semibold">
                  {payload.format === 'auto' ? 'Auto (9:16)' : payload.format} · {payload.quality === 'auto' ? 'Auto HD' : payload.quality} · {durSeconds}s
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-violet-200/70 pb-1.5">
                <dt className="text-[#6b5392]">Scenes Planned</dt>
                <dd className="text-right font-semibold">{beats.length} Scenes (~{estSeconds}s render)</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-violet-200/70 pb-1.5">
                <dt className="text-[#6b5392]">Music & Voice</dt>
                <dd className="text-right font-semibold">
                  {!payload.musicTrack || payload.musicTrack === 'auto'
                    ? 'AI Auto Score'
                    : t.musicTracks[payload.musicTrack]}{' '}
                  · {payload.optional.voiceNarration?.enabled ? 'Voice On' : 'No Voice'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6b5392]">Original Message Lock</dt>
                <dd className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{messageSha256 ? messageSha256.slice(0, 10) : 'Exact Match'}</span>
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-1.5 pt-2">
              <button
                type="button"
                onClick={() => onJumpToStep(0)}
                className="rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-violet-900 hover:bg-violet-100"
              >
                Edit Message
              </button>
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-violet-900 hover:bg-violet-100"
              >
                Edit Characters
              </button>
              <button
                type="button"
                onClick={() => onJumpToStep(3)}
                className="rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-violet-900 hover:bg-violet-100"
              >
                Edit Scenes
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Share Password & Launch Button */}
      <section className="rounded-3xl border border-violet-400/80 bg-gradient-to-br from-violet-100/95 via-purple-50/95 to-white p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <Lock className="h-4 w-4 text-violet-700" />
              <h2 className="text-base font-semibold text-[#261642]">
                {uiLanguage === 'ta'
                  ? 'பகிர்வு கடவுச்சொல் & பாதுகாப்பு பூட்டு'
                  : 'Recipient Share Password & Privacy Lock'}
              </h2>
            </div>
            <p className="mb-3 text-xs text-[#6b5392]">{t.create.sharePasswordHint}</p>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={sharePassword}
                  onChange={(e) => onChangeSharePassword(e.target.value)}
                  minLength={4}
                  required
                  placeholder={`${t.create.sharePasswordLabel} (e.g., moon-bloom)`}
                  className="w-full rounded-xl border border-violet-400/80 bg-white py-2.5 pl-4 pr-10 text-sm text-[#261642] placeholder-[#8a75ad] focus:border-violet-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b5392] hover:text-[#261642]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onGeneratePassphrase();
                  setShowPw(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-400 bg-white px-4 py-2.5 text-xs font-semibold text-violet-900 hover:bg-violet-100"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{t.create.generateSharePassBtn}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col items-stretch sm:items-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-8 py-4 text-sm font-bold text-white shadow-xl shadow-violet-600/25 transition hover:scale-[1.01] hover:brightness-105 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{submitting ? t.create.analyzingLabel : t.create.analyzeAndCreateBtn}</span>
            </button>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#6b5392]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Hashed password-protected share + private My Videos Library
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
