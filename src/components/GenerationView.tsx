import React, { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, AlertTriangle, RotateCcw, ArrowLeft, CheckCircle2 } from 'lucide-react';
import type { RenderJobStatus, UILanguage, VideoRecordDTO } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import {
  commitClientVideo,
  getRenderJobStatus,
  uploadClientThumb,
  type PreparedClientRenderPlan,
} from '../api/client';
import { renderSceneInBrowser } from '../utils/clientVideoRenderer';

interface GenerationViewProps {
  jobId: string | null;
  clientPlan: PreparedClientRenderPlan | null;
  uiLanguage: UILanguage;
  onCompleted: (videoId: string, committedVideo?: VideoRecordDTO) => void;
  onBack: () => void;
  onRetry?: () => void;
}

const ORDERED_STAGES: Array<RenderJobStatus['status']> = [
  'analyzing',
  'synthesizing_audio',
  'rendering_frames',
  'encoding_video',
  'verifying_integrity',
  'uploading',
  'completed',
];

export const GenerationView: React.FC<GenerationViewProps> = ({
  jobId,
  clientPlan,
  uiLanguage,
  onCompleted,
  onBack,
  onRetry,
}) => {
  const t = getI18n(uiLanguage);
  const [job, setJob] = useState<RenderJobStatus | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);

  // Path A: Server-rendered job polling
  useEffect(() => {
    if (!jobId || clientPlan) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      try {
        const status = await getRenderJobStatus(jobId);
        if (!active) return;
        setJob(status);
        setPollError(null);
        if (status.status === 'completed') {
          setTimeout(() => {
            if (active) onCompleted(status.videoId);
          }, 450);
          return;
        }
        if (status.status === 'failed') {
          return;
        }
        timer = setTimeout(poll, 750);
      } catch (err) {
        if (!active) return;
        setPollError(err instanceof Error ? err.message : 'Unable to check progress');
        timer = setTimeout(poll, 1800);
      }
    };

    poll();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [jobId, clientPlan, onCompleted]);

  // Path B: Browser WebCodecs render + low-RAM server FFmpeg audio muxing
  useEffect(() => {
    if (!clientPlan) return;
    let cancelled = false;

    const run = async () => {
      try {
        setJob({
          jobId: clientPlan.renderToken,
          videoId: clientPlan.videoId,
          status: 'rendering_frames',
          progressPercent: 10,
          stageLabel: t.progress.stages.rendering_frames,
        });

        const rendered = await renderSceneInBrowser({
          input: clientPlan.input,
          analysis: clientPlan.analysis,
          settings: clientPlan.settings,
          segments: clientPlan.segments,
          onProgress: (info) => {
            if (cancelled) return;
            setJob({
              jobId: clientPlan.renderToken,
              videoId: clientPlan.videoId,
              status: 'rendering_frames',
              progressPercent: info.percent,
              stageLabel: info.stageLabel,
              currentFrame: info.currentFrame,
              totalFrames: info.totalFrames,
            });
          },
        });

        if (cancelled) return;
        setJob({
          jobId: clientPlan.renderToken,
          videoId: clientPlan.videoId,
          status: 'uploading',
          progressPercent: 84,
          stageLabel: 'Uploading animated video & muxing stereo soundtrack on server...',
        });

        await uploadClientThumb(clientPlan.renderToken, rendered.thumbJpegBlob);

        if (cancelled) return;
        setJob({
          jobId: clientPlan.renderToken,
          videoId: clientPlan.videoId,
          status: 'verifying_integrity',
          progressPercent: 93,
          stageLabel: t.progress.stages.verifying_integrity,
        });

        const committed = await commitClientVideo(clientPlan.renderToken, rendered.videoMp4Blob, {
          observedSegments: rendered.observedSegments,
          observedEndingMessage: rendered.observedEndingMessage,
          qualityReport: rendered.qualityReport,
        });

        if (cancelled) return;
        setJob({
          jobId: clientPlan.renderToken,
          videoId: clientPlan.videoId,
          status: 'completed',
          progressPercent: 100,
          stageLabel: t.progress.stages.completed,
        });

        setTimeout(() => {
          if (!cancelled) onCompleted(clientPlan.videoId, committed.video);
        }, 350);
      } catch (err) {
        if (cancelled) return;
        setJob({
          jobId: clientPlan.renderToken,
          videoId: clientPlan.videoId,
          status: 'failed',
          progressPercent: 0,
          stageLabel: 'Generation failed',
          error: err instanceof Error ? err.message : 'Browser rendering failed',
          retryable: true,
        });
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [clientPlan, onCompleted, t.progress.stages.completed, t.progress.stages.rendering_frames, t.progress.stages.verifying_integrity]);

  const currentStageIdx = job ? ORDERED_STAGES.indexOf(job.status) : 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-white/15 bg-[#120f1c] p-6 shadow-2xl sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.progress.originalLockedBadge}
          </span>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs text-stone-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.progress.cancelOrBack}
          </button>
        </div>

        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {job?.status === 'failed' ? t.progress.failedTitle : t.progress.title}
        </h2>
        <p className="mt-1 text-sm text-stone-400">{t.progress.subtitle}</p>

        {job?.status === 'failed' ? (
          <div className="mt-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <div className="text-sm font-semibold text-rose-200">{t.progress.failedTitle}</div>
                <p className="mt-1 text-xs leading-relaxed text-rose-200/90">
                  {job.error || 'An error occurred during rendering.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.progress.retryBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBack}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-stone-200 hover:bg-white/10"
                  >
                    {t.progress.cancelOrBack}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-amber-200">
                  {job?.stageLabel || t.progress.stages.analyzing}
                </span>
                <span className="font-mono text-stone-300">{job?.progressPercent ?? 5}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 transition-all duration-500"
                  style={{ width: `${Math.max(4, job?.progressPercent ?? 5)}%` }}
                />
              </div>
              {job?.totalFrames && (
                <div className="mt-1.5 text-right font-mono text-[11px] text-stone-400">
                  Frame {job.currentFrame ?? 0} / {job.totalFrames}
                </div>
              )}
            </div>

            {pollError && (
              <div className="text-xs text-amber-300">Connection hiccup while polling: {pollError}</div>
            )}

            <div className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4">
              {ORDERED_STAGES.map((stageKey, idx) => {
                const isDone = currentStageIdx > idx || job?.status === 'completed';
                const isCurrent = currentStageIdx === idx && job?.status !== 'completed';
                return (
                  <div key={stageKey} className="flex items-center gap-3 text-xs">
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : isCurrent ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-300" />
                    ) : (
                      <div className="h-4 w-4 shrink-0 rounded-full border border-white/20" />
                    )}
                    <span className={isDone ? 'text-stone-200' : isCurrent ? 'font-semibold text-amber-200' : 'text-stone-500'}>
                      {t.progress.stages[stageKey]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
