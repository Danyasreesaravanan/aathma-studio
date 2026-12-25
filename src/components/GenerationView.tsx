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
      <div className="rounded-3xl border border-violet-300/70 bg-white/85 p-6 shadow-2xl shadow-violet-900/10 backdrop-blur-xl sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.progress.originalLockedBadge}
          </span>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs text-[#6b5392] transition hover:text-[#261642]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.progress.cancelOrBack}
          </button>
        </div>

        <h2 className="font-display text-2xl font-bold text-[#261642] sm:text-3xl">
          {job?.status === 'failed' ? t.progress.failedTitle : t.progress.title}
        </h2>
        <p className="mt-1 text-sm text-[#6b5392]">{t.progress.subtitle}</p>

        {job?.status === 'failed' ? (
          <div className="mt-6 rounded-2xl border border-rose-300 bg-rose-50 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <div className="text-sm font-semibold text-rose-900">{t.progress.failedTitle}</div>
                <p className="mt-1 text-xs leading-relaxed text-rose-800">
                  {job.error || 'An error occurred during rendering.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.progress.retryBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBack}
                    className="rounded-xl border border-violet-300 bg-white px-4 py-2 text-xs text-[#432c68] hover:bg-violet-50"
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
                <span className="font-semibold text-violet-700">
                  {job?.stageLabel || t.progress.stages.analyzing}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-violet-300 bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-900">
                    {job?.status || 'queued'}
                  </span>
                  <span className="font-mono text-[#432c68]">{job?.progressPercent ?? 5}%</span>
                </div>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-violet-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6d28d9] via-[#8b5cf6] to-[#d946ef] transition-all duration-500"
                  style={{ width: `${Math.max(4, job?.progressPercent ?? 5)}%` }}
                />
              </div>
              {job?.totalFrames && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6b5392]">
                  <span>
                    {!clientPlan
                      ? 'Server background render continues even if you browse My Videos.'
                      : 'Keep tab open while local WebCodecs finishes.'}
                  </span>
                  <span className="font-mono">
                    Frame {job.currentFrame ?? 0} / {job.totalFrames}
                  </span>
                </div>
              )}
            </div>

            {(clientPlan?.settings.storyboard?.length || 0) > 0 && (
              <div className="rounded-2xl border border-violet-200 bg-white/80 p-3.5">
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-violet-900">
                  <span>Scene-Level Render Progress</span>
                  <span>{clientPlan!.settings.storyboard!.length} Scenes</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {clientPlan!.settings.storyboard!.map((beat, idx) => {
                    const frameFrac =
                      job?.totalFrames && job.totalFrames > 0
                        ? (job.currentFrame ?? 0) / job.totalFrames
                        : (job?.progressPercent ?? 0) / 100;
                    const sceneDone = job?.status === 'completed' || frameFrac >= beat.endFraction - 0.01;
                    const sceneActive =
                      !sceneDone &&
                      frameFrac >= beat.startFraction &&
                      (job?.status === 'rendering_frames' || job?.status === 'encoding_video');
                    return (
                      <div
                        key={beat.sceneIndex}
                        className={`rounded-xl border px-2.5 py-1.5 text-[10px] font-medium ${
                          sceneDone
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : sceneActive
                              ? 'border-violet-500 bg-violet-100 font-bold text-violet-900'
                              : 'border-violet-200 bg-violet-50/40 text-[#7d67a1]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>Scene {idx + 1}</span>
                          <span>{sceneDone ? 'Done' : sceneActive ? 'Active' : 'Queued'}</span>
                        </div>
                        <div className="truncate text-[9px] opacity-80">
                          {beat.characterAction.replace(/_/g, ' ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {pollError && (
              <div className="text-xs text-violet-700">Connection hiccup while polling: {pollError}</div>
            )}

            <div className="space-y-2 rounded-2xl border border-violet-200 bg-[#f6f0fe]/90 p-4">
              {ORDERED_STAGES.map((stageKey, idx) => {
                const isDone = currentStageIdx > idx || job?.status === 'completed';
                const isCurrent = currentStageIdx === idx && job?.status !== 'completed';
                return (
                  <div key={stageKey} className="flex items-center gap-3 text-xs">
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : isCurrent ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-violet-600" />
                    ) : (
                      <div className="h-4 w-4 shrink-0 rounded-full border border-violet-300" />
                    )}
                    <span className={isDone ? 'text-[#2e1c4d]' : isCurrent ? 'font-semibold text-violet-700' : 'text-[#8c78b0]'}>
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
