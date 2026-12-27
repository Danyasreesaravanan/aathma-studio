import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Music,
  Play,
  Scissors,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type {
  CustomMusicConfig,
  EmotionAnalysis,
  MusicTrackId,
  UILanguage,
} from '../../../shared/types';
import { getCustomAssetUrl, uploadCustomMusic } from '../../api/client';
import { MUSIC_CATEGORIES, TRACK_CATEGORY_MAP, type MusicCategoryFilter } from './wizardConstants';

export const DEFAULT_CUSTOM_MUSIC: CustomMusicConfig = {
  mode: 'ai_recommended',
  trimStartSec: 0,
  loopIfShorter: true,
  duckingForNarration: true,
};

interface MusicStudioPanelProps {
  uiLanguage: UILanguage;
  musicConfig: CustomMusicConfig;
  onChangeMusicConfig: (next: CustomMusicConfig) => void;
  musicTrack: MusicTrackId | 'auto';
  onChangeMusicTrack: (v: MusicTrackId | 'auto') => void;
  musicOptions: Array<MusicTrackId | 'auto'>;
  trackLabels: Record<MusicTrackId, string>;
  autoLabel: string;
  previewAnalysis?: EmotionAnalysis | null;
  musicVolume: number;
  onChangeMusicVolume: (v: number) => void;
  musicFadeInSec: number;
  onChangeMusicFadeInSec: (s: number) => void;
  musicFadeOutSec: number;
  onChangeMusicFadeOutSec: (s: number) => void;
  includeSfx: boolean;
  onChangeIncludeSfx: (v: boolean) => void;
  sfxVolume: number;
  onChangeSfxVolume: (v: number) => void;
  playingAiPreview: boolean;
  onToggleAiPreview: () => void;
  videoDurationSec: number;
  narrationEnabled?: boolean;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export const MusicStudioPanel: React.FC<MusicStudioPanelProps> = ({
  uiLanguage,
  musicConfig,
  onChangeMusicConfig,
  musicTrack,
  onChangeMusicTrack,
  musicOptions,
  trackLabels,
  autoLabel,
  previewAnalysis,
  musicVolume,
  onChangeMusicVolume,
  musicFadeInSec,
  onChangeMusicFadeInSec,
  musicFadeOutSec,
  onChangeMusicFadeOutSec,
  includeSfx,
  onChangeIncludeSfx,
  sfxVolume,
  onChangeSfxVolume,
  playingAiPreview,
  onToggleAiPreview,
  videoDurationSec,
  narrationEnabled,
  isAuthenticated = true,
  onRequireAuth,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const [musicCategory, setMusicCategory] = useState<MusicCategoryFilter>('all');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [playingCustom, setPlayingCustom] = useState(false);

  const isCustomMode = musicConfig.mode === 'custom_upload';
  const customUrl = musicConfig.assetKey ? getCustomAssetUrl(musicConfig.assetKey) : null;
  const origDur = musicConfig.originalDurationSec || 30;
  const effectiveTrimEnd = Math.min(
    origDur,
    typeof musicConfig.trimEndSec === 'number' && musicConfig.trimEndSec > musicConfig.trimStartSec + 0.5
      ? musicConfig.trimEndSec
      : origDur
  );

  const filteredMusic = musicOptions.filter((m) => {
    if (m === 'auto' || m === 'none' || musicCategory === 'all') return true;
    return (TRACK_CATEGORY_MAP[m] || []).includes(musicCategory);
  });

  const resolvedTrackLabel =
    isCustomMode && musicConfig.fileName
      ? `Uploaded: ${musicConfig.fileName}`
      : musicTrack === 'auto'
        ? `${autoLabel}${previewAnalysis?.recommendedMusic ? ` (${trackLabels[previewAnalysis.recommendedMusic]})` : ''}`
        : trackLabels[musicTrack];

  useEffect(() => {
    return () => {
      customAudioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (customAudioRef.current) {
      customAudioRef.current.volume = Math.max(0, Math.min(1, musicVolume));
    }
  }, [musicVolume]);

  const stopCustomPreview = () => {
    if (customAudioRef.current) {
      customAudioRef.current.pause();
    }
    setPlayingCustom(false);
  };

  const toggleCustomPreview = () => {
    if (!customUrl) return;
    if (playingCustom) {
      stopCustomPreview();
      return;
    }
    if (!customAudioRef.current) {
      customAudioRef.current = new Audio();
      customAudioRef.current.onended = () => setPlayingCustom(false);
    }
    const aud = customAudioRef.current;
    aud.ontimeupdate = () => {
      if (aud.currentTime >= effectiveTrimEnd) {
        if (musicConfig.loopIfShorter) {
          aud.currentTime = musicConfig.trimStartSec;
        } else {
          stopCustomPreview();
        }
      }
    };
    if (!aud.src.includes(encodeURIComponent(musicConfig.assetKey || ''))) {
      aud.src = customUrl;
    }
    aud.volume = Math.max(0, Math.min(1, musicVolume));
    aud.currentTime = musicConfig.trimStartSec || 0;
    aud.play().catch(() => setPlayingCustom(false));
    setPlayingCustom(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setUploadError(null);
    const validExt = /\.(mp3|wav)$/i.test(file.name) || /^audio\/(mpeg|mp3|wav|x-wav|wave)$/i.test(file.type);
    if (!validExt) {
      setUploadError('Unsupported audio format. Please upload an MP3 or WAV file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('Audio file exceeds the 25 MB upload limit.');
      return;
    }

    stopCustomPreview();
    setUploading(true);
    try {
      const res = await uploadCustomMusic(file);
      onChangeMusicConfig({
        ...DEFAULT_CUSTOM_MUSIC,
        ...musicConfig,
        mode: 'custom_upload',
        assetKey: res.assetKey,
        fileName: res.fileName,
        mimeType: res.mimeType,
        originalDurationSec: res.durationSeconds,
        fileSizeBytes: res.sizeBytes,
        trimStartSec: 0,
        trimEndSec: res.durationSeconds,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Music upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-violet-300 bg-white/85 p-0.5 text-xs font-semibold">
          <button
            type="button"
            data-testid="music-mode-ai"
            onClick={() => {
              stopCustomPreview();
              onChangeMusicConfig({ ...musicConfig, mode: 'ai_recommended' });
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
              !isCustomMode
                ? 'bg-gradient-to-r from-[#6d28d9] to-[#9333ea] text-white shadow-sm'
                : 'text-[#523c78] hover:text-[#261642]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{uiLanguage === 'ta' ? 'AI பரிந்துரை இசை' : 'AI Recommended Music'}</span>
          </button>
          <button
            type="button"
            data-testid="music-mode-custom"
            onClick={() => onChangeMusicConfig({ ...musicConfig, mode: 'custom_upload' })}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
              isCustomMode
                ? 'bg-gradient-to-r from-[#6d28d9] to-[#9333ea] text-white shadow-sm'
                : 'text-[#523c78] hover:text-[#261642]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uiLanguage === 'ta' ? 'என் இசை (MP3 / WAV)' : 'Upload My Own Music'}</span>
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-[11px] font-semibold text-violet-900">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span className="max-w-[230px] truncate">{resolvedTrackLabel}</span>
        </span>
      </div>

      {!isCustomMode ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {MUSIC_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setMusicCategory(cat.id)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  musicCategory === cat.id
                    ? 'border-violet-600 bg-violet-700 text-white'
                    : 'border-violet-200 bg-white text-[#4c3770] hover:border-violet-400'
                }`}
              >
                {uiLanguage === 'ta' ? cat.ta : cat.en}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <select
              value={musicTrack}
              onChange={(e) => onChangeMusicTrack(e.target.value as MusicTrackId | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-2.5 text-sm text-[#261642]"
            >
              {filteredMusic.map((m) => (
                <option key={m} value={m}>
                  {m === 'auto' ? autoLabel : trackLabels[m]}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={musicTrack === 'none'}
              onClick={onToggleAiPreview}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-400 bg-violet-100 px-3.5 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-200 disabled:opacity-40"
            >
              {playingAiPreview ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playingAiPreview ? 'Stop' : 'Preview'}</span>
            </button>
          </div>
          <p className="text-[11px] text-[#6b5392]">
            All AI studio scores are royalty-free procedural stereo compositions synthesized live with zero third-party licensing restrictions.
          </p>
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-violet-300/75 bg-violet-50/70 p-3.5">
          <input
            ref={fileRef}
            type="file"
            accept=".mp3,.wav,audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/wave"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              <div className="font-semibold text-[#261642]">
                {musicConfig.fileName ? musicConfig.fileName : 'Select an MP3 or WAV audio file (up to 25 MB)'}
              </div>
              {musicConfig.originalDurationSec && (
                <div className="text-[11px] text-violet-800">
                  Original Length: {formatMMSS(origDur)} · Selected Clip: {formatMMSS(effectiveTrimEnd - musicConfig.trimStartSec)} · Video Length: {formatMMSS(videoDurationSec)}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#9333ea] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>{customUrl ? 'Replace Audio' : 'Upload MP3 / WAV'}</span>
              </button>
              {customUrl && (
                <>
                  <button
                    type="button"
                    onClick={toggleCustomPreview}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400 bg-white px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-100"
                  >
                    {playingCustom ? <Square className="h-3.5 w-3.5 text-rose-600" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{playingCustom ? 'Stop Preview' : 'Preview Clip'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCustomPreview();
                      onChangeMusicConfig({ ...DEFAULT_CUSTOM_MUSIC, mode: 'ai_recommended' });
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {uploadError}
            </div>
          )}

          {!customUrl && !uploadError && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Upload an MP3 or WAV file from your device before generating. Vidan Studio will never silently swap in an AI track while Upload My Own Music is selected.
            </div>
          )}

          {customUrl && (
            <div className="space-y-3 border-t border-violet-200 pt-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#261642]">
                <Scissors className="h-3.5 w-3.5 text-violet-700" />
                <span>Audio Trim & Duration Fit</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-[11px] font-medium text-[#4c3770]">
                    <span>Start Trim</span>
                    <span className="font-mono text-violet-800">{musicConfig.trimStartSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, origDur - 1)}
                    step={0.5}
                    value={musicConfig.trimStartSec}
                    onChange={(e) => {
                      const nextStart = Number(e.target.value);
                      const nextEnd = Math.max(nextStart + 1, effectiveTrimEnd);
                      onChangeMusicConfig({
                        ...musicConfig,
                        trimStartSec: nextStart,
                        trimEndSec: Math.min(origDur, nextEnd),
                      });
                    }}
                    className="w-full accent-violet-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-medium text-[#4c3770]">
                    <span>End Trim</span>
                    <span className="font-mono text-violet-800">{effectiveTrimEnd.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={Math.min(origDur, musicConfig.trimStartSec + 1)}
                    max={origDur}
                    step={0.5}
                    value={effectiveTrimEnd}
                    onChange={(e) =>
                      onChangeMusicConfig({
                        ...musicConfig,
                        trimEndSec: Math.max(musicConfig.trimStartSec + 1, Number(e.target.value)),
                      })
                    }
                    className="w-full accent-violet-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-[#261642]">
                  <input
                    type="checkbox"
                    checked={musicConfig.loopIfShorter}
                    onChange={(e) => onChangeMusicConfig({ ...musicConfig, loopIfShorter: e.target.checked })}
                    className="h-3.5 w-3.5 accent-violet-600"
                  />
                  <span>Loop smoothly if clip is shorter than video</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[#261642]">
                  <input
                    type="checkbox"
                    checked={musicConfig.duckingForNarration}
                    onChange={(e) =>
                      onChangeMusicConfig({ ...musicConfig, duckingForNarration: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-violet-600"
                  />
                  <span>Auto-duck music under voice narration</span>
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Shared Volume, Fade & SFX Mixing Strip */}
      <div className="grid gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-medium text-[#4c3770]">
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3.5 w-3.5" /> Music Volume
            </span>
            <span className="font-mono text-violet-800">{Math.round(musicVolume * 100)}%</span>
          </label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={!isCustomMode && musicTrack === 'none'}
            value={musicVolume}
            onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
            className="w-full accent-violet-600"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#4c3770]">
            <span>Fade In / Fade Out</span>
            <span className="font-mono text-violet-800">
              {musicFadeInSec.toFixed(1)}s / {musicFadeOutSec.toFixed(1)}s
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="range"
              min={0}
              max={3}
              step={0.2}
              value={musicFadeInSec}
              onChange={(e) => onChangeMusicFadeInSec(Number(e.target.value))}
              aria-label="Music Fade In Seconds"
              className="w-full accent-violet-600"
            />
            <input
              type="range"
              min={0}
              max={4}
              step={0.2}
              value={musicFadeOutSec}
              onChange={(e) => onChangeMusicFadeOutSec(Number(e.target.value))}
              aria-label="Music Fade Out Seconds"
              className="w-full accent-violet-600"
            />
          </div>
        </div>
      </div>

      {!isCustomMode && (
        <div className="flex items-center justify-between rounded-xl border border-violet-200/80 bg-white/75 px-3 py-2">
          <label className="flex items-center gap-2 text-xs text-[#261642]">
            <input
              type="checkbox"
              checked={includeSfx}
              onChange={(e) => onChangeIncludeSfx(e.target.checked)}
              className="h-3.5 w-3.5 accent-violet-600"
            />
            <span>Ambient Chime SFX ({Math.round(sfxVolume * 100)}%)</span>
          </label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={!includeSfx}
            value={sfxVolume}
            onChange={(e) => onChangeSfxVolume(Number(e.target.value))}
            aria-label="SFX Volume"
            className="w-28 accent-violet-600"
          />
        </div>
      )}

      {narrationEnabled && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300/80 bg-emerald-50/90 px-3 py-2 text-[11px] font-medium text-emerald-900">
          <Music className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          <span>
            Voice narration active: updating or replacing music mixes cleanly over vocals and never deletes narration.
          </span>
        </div>
      )}
    </div>
  );
};
