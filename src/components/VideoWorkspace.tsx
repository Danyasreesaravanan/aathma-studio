import React, { useState } from 'react';
import {
  ShieldCheck,
  Share2,
  Download,
  RefreshCw,
  Film,
  Sparkles,
  PlusCircle,
  Layers,
} from 'lucide-react';
import type { SceneVisualSettings, SystemCapabilities, UILanguage, VideoRecordDTO } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import {
  activateVideoVersion,
  getHostDownloadUrl,
  getHostStreamUrl,
  getHostThumbUrl,
  prepareClientRegen,
  regenerateVideo,
  type PreparedClientRenderPlan,
} from '../api/client';
import { isBrowserWebCodecsAvailable } from '../utils/clientVideoRenderer';
import { SelectiveEditPanel } from './SelectiveEditPanel';

interface VideoWorkspaceProps {
  video: VideoRecordDTO;
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
  onVideoUpdated: (updated: VideoRecordDTO) => void;
  onRegenStarted: (target: { jobId?: string; clientPlan?: PreparedClientRenderPlan }) => void;
  onOpenShareModal: () => void;
  onOpenLibrary: () => void;
  onCreateNewFresh: () => void;
}

export const VideoWorkspace: React.FC<VideoWorkspaceProps> = ({
  video,
  uiLanguage,
  capabilities,
  onVideoUpdated,
  onRegenStarted,
  onOpenShareModal,
  onOpenLibrary,
  onCreateNewFresh,
}) => {
  const t = getI18n(uiLanguage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = video.activeVersion;

  const handleFullRegen = async () => {
    setError(null);
    setBusy(true);
    try {
      if (isBrowserWebCodecsAvailable()) {
        const plan = await prepareClientRegen(video.id, { mode: 'full' });
        onRegenStarted({ clientPlan: plan });
      } else {
        const res = await regenerateVideo(video.id, { mode: 'full' });
        onRegenStarted({ jobId: res.jobId });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed');
      setBusy(false);
    }
  };

  if (!active) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h2 className="font-display text-2xl font-bold text-[#261642]">
          {video.title || video.recipientName}
        </h2>
        <p className="mt-2 text-sm text-[#6b5392]">
          {video.latestJobError ||
            `Status: ${video.latestJobStatus || 'Draft / Processing'} — no completed version rendered yet.`}
        </p>
        {error && (
          <p className="mt-3 text-xs text-rose-700">{error}</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleFullRegen()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-5 py-2.5 text-sm font-bold text-white shadow-lg disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{t.workspace.fullRegenBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="rounded-xl border border-violet-300 bg-white px-4 py-2.5 text-sm font-medium text-[#261642]"
          >
            {t.workspace.openLibraryBtn}
          </button>
        </div>
      </div>
    );
  }

  const streamUrl = getHostStreamUrl(video.id, active.id);
  const thumbUrl = getHostThumbUrl(video.id, active.id);
  const downloadUrl = getHostDownloadUrl(video.id, active.id);

  const handleSelectiveRegen = async (patch: Partial<SceneVisualSettings>, label?: string) => {
    setError(null);
    setBusy(true);
    try {
      const base = active.settings;
      const visualsChanged =
        (patch.environment !== undefined && patch.environment !== base.environment) ||
        (patch.animationStyle !== undefined && patch.animationStyle !== base.animationStyle) ||
        (patch.palette !== undefined && patch.palette !== base.palette) ||
        (patch.lighting !== undefined && patch.lighting !== base.lighting) ||
        (patch.format !== undefined && patch.format !== base.format) ||
        (patch.quality !== undefined && patch.quality !== base.quality) ||
        (patch.durationSeconds !== undefined && patch.durationSeconds !== base.durationSeconds) ||
        (patch.animationCategory !== undefined && patch.animationCategory !== base.animationCategory) ||
        (patch.characterStyle !== undefined && patch.characterStyle !== base.characterStyle) ||
        (patch.storyStructure !== undefined && patch.storyStructure !== base.storyStructure) ||
        (patch.characterDNA !== undefined && JSON.stringify(patch.characterDNA) !== JSON.stringify(base.characterDNA)) ||
        (patch.typography !== undefined && JSON.stringify(patch.typography) !== JSON.stringify(base.typography)) ||
        (patch.storyboard !== undefined && JSON.stringify(patch.storyboard) !== JSON.stringify(base.storyboard)) ||
        (patch.backgroundConfig !== undefined && JSON.stringify(patch.backgroundConfig || null) !== JSON.stringify(base.backgroundConfig || null));

      if (visualsChanged && isBrowserWebCodecsAvailable()) {
        const plan = await prepareClientRegen(video.id, {
          mode: 'selective',
          settingsPatch: patch,
          versionLabel: label,
        });
        onRegenStarted({ clientPlan: plan });
      } else {
        const res = await regenerateVideo(video.id, {
          mode: 'selective',
          settingsPatch: patch,
          versionLabel: label,
        });
        onRegenStarted({ jobId: res.jobId });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Selective update failed');
      setBusy(false);
    }
  };

  const handleSwitchVersion = async (versionId: string) => {
    try {
      const res = await activateVideoVersion(video.id, versionId);
      onVideoUpdated(res.video);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch version');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header & Top Actions */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#261642]">{t.workspace.previewHeading}</h1>
          <p className="mt-1 text-xs text-[#6b5392]">
            {video.recipientName} · {video.relationship} · {video.occasion}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenShareModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-105"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{t.workspace.shareUrlBtn}</span>
          </button>
          <a
            href={downloadUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-white/80 px-4 py-2 text-xs font-medium text-[#261642] transition hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.workspace.downloadVideoBtn}</span>
          </a>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-white/80 px-4 py-2 text-xs font-medium text-[#3f2964] transition hover:bg-white"
          >
            <Film className="h-3.5 w-3.5" />
            <span>{t.workspace.openLibraryBtn}</span>
          </button>
          <button
            type="button"
            onClick={onCreateNewFresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400 bg-violet-100 px-4 py-2 text-xs font-medium text-violet-900 transition hover:bg-violet-200"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{t.workspace.createAnotherBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Video Player & Original Message Integrity Proof */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-violet-400/60 bg-[#1a102b] shadow-2xl shadow-violet-900/25">
            <div
              data-testid="workspace-player-frame"
              className="relative flex w-full items-center justify-center bg-[#120a21]"
              style={{
                aspectRatio: `${active.width || 16} / ${active.height || 9}`,
                maxHeight: '72vh',
              }}
            >
              <video
                key={active.id}
                src={streamUrl}
                poster={thumbUrl}
                controls
                playsInline
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-violet-200 bg-white/95 px-4 py-2.5 text-[11px] text-[#4c3770]">
              <span>
                {active.versionLabel} · {active.width}×{active.height} · {active.durationSeconds}s ·{' '}
                {(active.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={handleFullRegen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-100 px-3 py-1 text-xs font-medium text-violet-900 transition hover:bg-violet-200 disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{t.workspace.fullRegenBtn}</span>
              </button>
            </div>
          </div>

          {/* Version Switcher */}
          {video.versions.length > 1 && (
            <div className="rounded-2xl border border-violet-300/70 bg-white/80 p-4 backdrop-blur-md">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#261642]">
                <Layers className="h-3.5 w-3.5 text-violet-700" />
                <span>{t.workspace.versionSelectorLabel}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {video.versions.map((ver) => (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => handleSwitchVersion(ver.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs transition ${
                      ver.id === active.id
                        ? 'border-violet-600 bg-violet-600 font-semibold text-white'
                        : 'border-violet-200 bg-white text-[#432c68] hover:bg-violet-50'
                    }`}
                  >
                    {ver.versionLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Original Text Integrity Card */}
          <div className="rounded-3xl border border-emerald-300 bg-emerald-50/85 p-5 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-4 w-4" />
                {t.workspace.integrityVerified}
              </span>
              <span className="font-mono text-[10px] text-emerald-700">
                SHA-256: {active.integrity.originalMessageSha256.slice(0, 16)}…
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#523c78]">{t.workspace.integrityDetail}</p>

            <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-violet-200 bg-white/95 p-4 font-sans text-sm leading-relaxed text-[#261642]">
              {video.originalMessage}
            </pre>

            <div className="mt-3 rounded-xl border border-violet-300 bg-violet-100/75 p-3">
              <div className="text-[11px] font-semibold text-violet-900">{t.workspace.aiClosingNoteTitle}</div>
              <p className="mt-1 font-display text-base italic text-[#321e54]">
                {uiLanguage === 'ta' ? active.analysis.closingLineTa : active.analysis.closingLineEn}
              </p>
            </div>

            {active.integrity.qualityReport && (
              <div className="mt-3 rounded-xl border border-violet-200 bg-white/80 p-3 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-700">
                    Quality Validation: {active.integrity.qualityReport.passed ? 'Passed' : 'Completed with warnings'}
                  </span>
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium text-violet-800">
                    {active.integrity.qualityReport.animationEngineUsed === '3d_webgl_composite'
                      ? 'Three.js 3D WebGL + 2D Cinema'
                      : '2D Illustrated Movie Engine'}
                  </span>
                </div>
                <p className="mt-1 text-[#5d4684]">
                  {active.integrity.qualityReport.framesRendered} frames ·{' '}
                  {active.integrity.qualityReport.nonEmptyMotionVerified ? 'Genuine temporal motion verified' : 'Check motion'} ·{' '}
                  {active.integrity.qualityReport.segmentsRenderedCount} segments intact
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Emotional Reading & Selective Regeneration */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-violet-300/70 bg-white/80 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-700" />
              <h3 className="font-display text-xl font-semibold text-[#261642]">
                {t.workspace.emotionProfileHeading}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-[#4f3875]">
              {uiLanguage === 'ta' ? active.analysis.contextSummaryTa : active.analysis.contextSummaryEn}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-violet-200 bg-[#f6f0fe] p-3">
                <div className="text-[11px] text-[#6b5392]">{t.workspace.detectedEmotionLabel}</div>
                <div className="mt-0.5 font-semibold text-violet-800">
                  {t.emotions[active.analysis.primaryEmotion]}
                </div>
              </div>
              <div className="rounded-xl border border-violet-200 bg-[#f6f0fe] p-3">
                <div className="text-[11px] text-[#6b5392]">{t.workspace.intensityLabel}</div>
                <div className="mt-0.5 font-semibold text-[#261642]">
                  {Math.round(active.analysis.intensity * 100)}%
                </div>
              </div>
              <div className="rounded-xl border border-violet-200 bg-[#f6f0fe] p-3">
                <div className="text-[11px] text-[#6b5392]">{t.workspace.relationshipDynamicLabel}</div>
                <div className="mt-0.5 font-semibold capitalize text-[#261642]">
                  {active.analysis.relationshipDynamic.replace(/_/g, ' ')}
                </div>
              </div>
              <div className="rounded-xl border border-violet-200 bg-[#f6f0fe] p-3">
                <div className="text-[11px] text-[#6b5392]">{t.workspace.arcLabel}</div>
                <div className="mt-0.5 font-semibold capitalize text-[#261642]">
                  {active.analysis.emotionalArc.replace(/_/g, ' ')}
                </div>
              </div>
              <div className="rounded-xl border border-violet-200 bg-[#f6f0fe] p-3 sm:col-span-2">
                <div className="text-[11px] text-[#6b5392]">Story Structure & Creative Direction</div>
                <div className="mt-0.5 font-semibold text-violet-800">
                  {t.storyStructures[active.settings.storyStructure || 'short_film_arc']}
                </div>
                {active.analysis.creativeConceptNote && (
                  <div className="mt-1 text-[11px] text-[#4f3875]">{active.analysis.creativeConceptNote}</div>
                )}
              </div>
            </div>

            {active.settings.storyboard && active.settings.storyboard.length > 0 && (
              <div className="mt-4 border-t border-violet-200 pt-3">
                <div className="mb-2 text-[11px] font-semibold text-violet-800">
                  Directed Multi-Scene Storyboard ({active.settings.storyboard.length} Scenes)
                </div>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {active.settings.storyboard.map((beat) => (
                    <div key={beat.sceneIndex} className="rounded-xl border border-violet-200 bg-[#f6f0fe] p-2 text-[10px]">
                      <div className="flex items-center justify-between font-semibold text-[#261642]">
                        <span className="capitalize">
                          #{beat.sceneIndex + 1} · {beat.phase}
                        </span>
                        <span className="text-violet-700">{beat.characterAction.replace(/_/g, ' ')}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[#6b5392]">
                        {t.environments[beat.environment]} · {t.cameraShots[beat.cameraShot]}
                        {beat.transitionIn ? ` · ${t.transitions[beat.transitionIn]}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <SelectiveEditPanel
            key={active.id}
            currentSettings={active.settings}
            uiLanguage={uiLanguage}
            capabilities={capabilities}
            busy={busy}
            onApplySelective={handleSelectiveRegen}
          />
        </div>
      </div>
    </div>
  );
};
