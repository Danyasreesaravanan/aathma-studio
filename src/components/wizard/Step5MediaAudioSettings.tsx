import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Film,
  Mic,
  Music,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type {
  AnimationCategory,
  AnimationStyle,
  CharacterVisualStyle,
  ColorPaletteId,
  DurationPreset,
  EmotionAnalysis,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  PlatformPresetId,
  SystemCapabilities,
  TypographyAnimation,
  TypographyColorTheme,
  TypographyFontStyle,
  TypographySizeScale,
  UILanguage,
  VideoFormat,
  VideoQuality,
  VisualEnvironment,
  VoiceNarrationConfig,
} from '../../../shared/types';
import type { getI18n } from '../../../shared/i18n';
import {
  estimateRenderSeconds,
  MUSIC_CATEGORIES,
  PLATFORM_PRESETS,
  STYLE_VISUAL_META,
  TRACK_CATEGORY_MAP,
  type MusicCategoryFilter,
} from './wizardConstants';

interface Step5MediaAudioSettingsProps {
  t: ReturnType<typeof getI18n>;
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
  isWebCodecsAvailable: boolean;
  previewAnalysis: EmotionAnalysis | null;
  originalMessage: string;
  platformPreset: PlatformPresetId;
  onSelectPlatformPreset: (preset: PlatformPresetId) => void;
  format: VideoFormat | 'auto';
  onChangeFormat: (v: VideoFormat | 'auto') => void;
  quality: VideoQuality | 'auto';
  onChangeQuality: (v: VideoQuality | 'auto') => void;
  durationPreset: DurationPreset;
  onChangeDurationPreset: (p: DurationPreset) => void;
  durationMode: 'auto' | 'manual';
  onChangeDurationMode: (m: 'auto' | 'manual') => void;
  manualDuration: number;
  onChangeManualDuration: (s: number) => void;
  preferredAnimationCategory: AnimationCategory | 'auto';
  onChangePreferredAnimationCategory: (v: AnimationCategory | 'auto') => void;
  animationCategoryOptions: Array<AnimationCategory | 'auto'>;
  preferredCharacterStyle: CharacterVisualStyle | 'auto';
  onChangePreferredCharacterStyle: (v: CharacterVisualStyle | 'auto') => void;
  characterStyleOptions: Array<CharacterVisualStyle | 'auto'>;
  preferredStoryStructure: NarrativeStoryStructure | 'auto';
  onChangePreferredStoryStructure: (v: NarrativeStoryStructure | 'auto') => void;
  storyStructureOptions: Array<NarrativeStoryStructure | 'auto'>;
  preferredEnvironment: VisualEnvironment | 'auto';
  onChangePreferredEnvironment: (v: VisualEnvironment | 'auto') => void;
  environmentOptions: Array<VisualEnvironment | 'auto'>;
  preferredVisualStyle: AnimationStyle | 'auto';
  onChangePreferredVisualStyle: (v: AnimationStyle | 'auto') => void;
  styleOptions: Array<AnimationStyle | 'auto'>;
  preferredPalette: ColorPaletteId | 'auto';
  onChangePreferredPalette: (v: ColorPaletteId | 'auto') => void;
  paletteOptions: Array<ColorPaletteId | 'auto'>;
  preferredLighting: LightingMood | 'auto';
  onChangePreferredLighting: (v: LightingMood | 'auto') => void;
  lightingOptions: Array<LightingMood | 'auto'>;
  preferredFontStyle: TypographyFontStyle | 'auto';
  onChangePreferredFontStyle: (v: TypographyFontStyle | 'auto') => void;
  fontStyleOptions: TypographyFontStyle[];
  preferredFontSizeScale: TypographySizeScale;
  onChangePreferredFontSizeScale: (v: TypographySizeScale) => void;
  fontSizeOptions: TypographySizeScale[];
  preferredTextColor: TypographyColorTheme;
  onChangePreferredTextColor: (v: TypographyColorTheme) => void;
  textColorOptions: TypographyColorTheme[];
  preferredTextAnimation: TypographyAnimation;
  onChangePreferredTextAnimation: (v: TypographyAnimation) => void;
  textAnimationOptions: TypographyAnimation[];
  musicTrack: MusicTrackId | 'auto';
  onChangeMusicTrack: (v: MusicTrackId | 'auto') => void;
  musicOptions: Array<MusicTrackId | 'auto'>;
  musicVolume: number;
  onChangeMusicVolume: (v: number) => void;
  musicFadeInSec: number;
  onChangeMusicFadeInSec: (v: number) => void;
  musicFadeOutSec: number;
  onChangeMusicFadeOutSec: (v: number) => void;
  includeSfx: boolean;
  onChangeIncludeSfx: (v: boolean) => void;
  sfxVolume: number;
  onChangeSfxVolume: (v: number) => void;
  playingAudio: boolean;
  onToggleAudioPreview: () => void;
  voiceNarration: VoiceNarrationConfig;
  onChangeVoiceNarration: (v: VoiceNarrationConfig) => void;
  onResetMediaSection: () => void;
}

export const Step5MediaAudioSettings: React.FC<Step5MediaAudioSettingsProps> = ({
  t,
  uiLanguage,
  capabilities,
  isWebCodecsAvailable,
  previewAnalysis,
  originalMessage,
  platformPreset,
  onSelectPlatformPreset,
  format,
  onChangeFormat,
  quality,
  onChangeQuality,
  durationPreset,
  onChangeDurationPreset,
  durationMode,
  onChangeDurationMode,
  manualDuration,
  onChangeManualDuration,
  preferredAnimationCategory,
  onChangePreferredAnimationCategory,
  animationCategoryOptions,
  preferredCharacterStyle,
  onChangePreferredCharacterStyle,
  characterStyleOptions,
  preferredStoryStructure,
  onChangePreferredStoryStructure,
  storyStructureOptions,
  preferredEnvironment,
  onChangePreferredEnvironment,
  environmentOptions,
  preferredVisualStyle,
  onChangePreferredVisualStyle,
  styleOptions,
  preferredPalette,
  onChangePreferredPalette,
  paletteOptions,
  preferredLighting,
  onChangePreferredLighting,
  lightingOptions,
  preferredFontStyle,
  onChangePreferredFontStyle,
  fontStyleOptions,
  preferredFontSizeScale,
  onChangePreferredFontSizeScale,
  fontSizeOptions,
  preferredTextColor,
  onChangePreferredTextColor,
  textColorOptions,
  preferredTextAnimation,
  onChangePreferredTextAnimation,
  textAnimationOptions,
  musicTrack,
  onChangeMusicTrack,
  musicOptions,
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
  playingAudio,
  onToggleAudioPreview,
  voiceNarration,
  onChangeVoiceNarration,
  onResetMediaSection,
}) => {
  const [musicCategory, setMusicCategory] = useState<MusicCategoryFilter>('all');
  const [speakingBrowserPreview, setSpeakingBrowserPreview] = useState(false);

  const effectiveDuration =
    durationMode === 'manual'
      ? manualDuration
      : previewAnalysis?.recommendedDurationSeconds || 22;
  const estSeconds = estimateRenderSeconds(quality, effectiveDuration, isWebCodecsAvailable);
  const q4kInfo = capabilities?.supportedQualities?.find((q) => q.quality === '4k');
  const supports4k = Boolean(q4kInfo?.available);
  const maxQualityNote = capabilities?.supportedQualities
    ?.filter((q) => q.available)
    .map((q) => q.quality)
    .join(', ') || '720p, 1080p';

  const filteredMusic = musicOptions.filter((m) => {
    if (m === 'auto' || m === 'none') return true;
    if (musicCategory === 'all') return true;
    return (TRACK_CATEGORY_MAP[m] || []).includes(musicCategory);
  });

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleBrowserSpeechPreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (speakingBrowserPreview) {
      window.speechSynthesis.cancel();
      setSpeakingBrowserPreview(false);
      return;
    }
    const text =
      voiceNarration.narrationSource === 'custom_script' && voiceNarration.customScript?.trim()
        ? voiceNarration.customScript.trim()
        : originalMessage.trim() || 'This message carries a quiet moment made just for you.';

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const hasTamilChars = /[\u0B80-\u0BFF]/.test(text);
    const langCode =
      voiceNarration.language === 'ta' || (uiLanguage === 'ta' && hasTamilChars)
        ? 'ta-IN'
        : 'en-US';
    utter.lang = langCode;
    utter.rate = voiceNarration.speed;
    utter.volume = Math.max(0.1, Math.min(1, voiceNarration.volume));
    utter.pitch = voiceNarration.gender === 'female' ? 1.12 : 0.92;
    utter.onend = () => setSpeakingBrowserPreview(false);
    utter.onerror = () => setSpeakingBrowserPreview(false);
    setSpeakingBrowserPreview(true);
    window.speechSynthesis.speak(utter);
  };

  const supportedFormats = capabilities?.supportedFormats || ['9:16', '16:9', '1:1', '4:5'];

  return (
    <div className="space-y-6">
      {/* BLOCK A: Visual Style, Direction & Typography */}
      <section className="rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-700" />
            <h2 className="text-base font-semibold text-[#261642]">
              {uiLanguage === 'ta' ? 'காட்சிப் பாணி & எழுத்து வடிவம்' : 'Animation Style, Direction & Typography'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetMediaSection}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#4a3470] hover:bg-violet-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Media & Audio</span>
          </button>
        </div>

        {/* Visual Style Preview Cards */}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#4c3770]">
              {t.create.preferredStyleLabel} ({styleOptions.length - 1} Presets + Auto)
            </label>
            <span className="text-[11px] text-[#6b5392]">
              Preview & pick visual treatment
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {styleOptions.map((st) => {
              const selected = preferredVisualStyle === st;
              const meta = st === 'auto' ? null : STYLE_VISUAL_META[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangePreferredVisualStyle(st)}
                  className={`flex flex-col rounded-2xl border p-2.5 text-left transition ${
                    selected
                      ? 'border-violet-600 bg-violet-50 ring-2 ring-violet-500/20'
                      : 'border-violet-200 bg-white/80 hover:border-violet-400'
                  }`}
                >
                  <div
                    className={`mb-2 h-6 w-full rounded-lg bg-gradient-to-r ${
                      meta ? meta.swatch : 'from-violet-600 via-purple-400 to-fuchsia-400'
                    }`}
                  />
                  <span className="text-xs font-bold text-[#261642]">
                    {st === 'auto' ? t.create.autoRecommended : t.styles[st]}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#6b5392]">
                    {st === 'auto'
                      ? uiLanguage === 'ta'
                        ? 'AI பொருத்தமான பாணியைத் தேர்ந்தெடுக்கும்'
                        : 'AI picks ideal visual look'
                      : uiLanguage === 'ta'
                        ? meta?.taHint
                        : meta?.enHint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Core Direction Controls */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Animation Category</label>
            <select
              value={preferredAnimationCategory}
              onChange={(e) => onChangePreferredAnimationCategory(e.target.value as AnimationCategory | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            >
              {animationCategoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'auto' ? t.create.autoRecommended : t.animationCategories[c]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Character Visual Look</label>
            <select
              value={preferredCharacterStyle}
              onChange={(e) => onChangePreferredCharacterStyle(e.target.value as CharacterVisualStyle | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            >
              {characterStyleOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'auto' ? t.create.autoRecommended : t.characterStyles[c]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Story Structure</label>
            <select
              value={preferredStoryStructure}
              onChange={(e) => onChangePreferredStoryStructure(e.target.value as NarrativeStoryStructure | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            >
              {storyStructureOptions.map((s) => (
                <option key={s} value={s}>
                  {s === 'auto' ? t.create.autoRecommended : t.storyStructures[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Environment World</label>
            <select
              value={preferredEnvironment}
              onChange={(e) => onChangePreferredEnvironment(e.target.value as VisualEnvironment | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            >
              {environmentOptions.map((env) => (
                <option key={env} value={env}>
                  {env === 'auto' ? t.create.autoRecommended : t.environments[env]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Color Palette</label>
            <select
              value={preferredPalette}
              onChange={(e) => onChangePreferredPalette(e.target.value as ColorPaletteId | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            >
              {paletteOptions.map((pal) => (
                <option key={pal} value={pal}>
                  {pal === 'auto' ? t.create.autoRecommended : t.palettes[pal]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Lighting Mood</label>
            <select
              value={preferredLighting}
              onChange={(e) => onChangePreferredLighting(e.target.value as LightingMood | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            >
              {lightingOptions.map((l) => (
                <option key={l} value={l}>
                  {l === 'auto' ? t.create.autoRecommended : t.lightings[l]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message Typography Controls */}
        <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50/70 p-4">
          <p className="mb-3 text-xs font-semibold text-[#261642]">
            Message Typography & Reveal Animation (Always readable — never edits your text)
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#523c78]">Font Style</label>
              <select
                value={preferredFontStyle}
                onChange={(e) => onChangePreferredFontStyle(e.target.value as TypographyFontStyle | 'auto')}
                className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-1.5 text-xs text-[#261642]"
              >
                <option value="auto">{t.create.autoRecommended}</option>
                {fontStyleOptions.map((fs) => (
                  <option key={fs} value={fs}>
                    {t.fontStyles[fs]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#523c78]">Font Size</label>
              <select
                value={preferredFontSizeScale}
                onChange={(e) => onChangePreferredFontSizeScale(e.target.value as TypographySizeScale)}
                className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-1.5 text-xs text-[#261642]"
              >
                {fontSizeOptions.map((sz) => (
                  <option key={sz} value={sz}>
                    {t.fontSizes[sz]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#523c78]">Text Color</label>
              <select
                value={preferredTextColor}
                onChange={(e) => onChangePreferredTextColor(e.target.value as TypographyColorTheme)}
                className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-1.5 text-xs text-[#261642]"
              >
                {textColorOptions.map((tc) => (
                  <option key={tc} value={tc}>
                    {t.textColors[tc]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#523c78]">Text Animation</label>
              <select
                value={preferredTextAnimation}
                onChange={(e) => onChangePreferredTextAnimation(e.target.value as TypographyAnimation)}
                className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-1.5 text-xs text-[#261642]"
              >
                {textAnimationOptions.map((ta) => (
                  <option key={ta} value={ta}>
                    {t.textAnimations[ta]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* BLOCK B: Format, Platform Presets, Quality & Duration */}
      <section className="rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-violet-700" />
            <h2 className="text-base font-semibold text-[#261642]">{t.create.settingsHeading}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
              Cost: ₹0 (Free Pipeline)
            </span>
            <span className="rounded-full border border-violet-300 bg-violet-50 px-2.5 py-0.5 font-medium text-violet-900">
              Est. Render: ~{estSeconds}s
            </span>
          </div>
        </div>

        {/* Platform Presets */}
        <div className="mb-5">
          <label className="mb-2 block text-xs font-semibold text-[#4c3770]">
            Platform Presets (Quick Format & Duration)
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {PLATFORM_PRESETS.map((preset) => {
              const active = platformPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPlatformPreset(preset.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                    active
                      ? 'border-violet-600 bg-violet-700 text-white shadow-sm'
                      : 'border-violet-200 bg-white text-[#261642] hover:border-violet-400'
                  }`}
                >
                  <div className="font-bold">
                    {uiLanguage === 'ta' ? preset.taLabel : preset.enLabel}
                  </div>
                  <div className={`mt-0.5 text-[10px] ${active ? 'text-violet-100' : 'text-[#6b5392]'}`}>
                    {uiLanguage === 'ta' ? preset.hintTa : preset.hintEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#4c3770]">
              {t.create.formatLabel}
            </label>
            <select
              value={format}
              onChange={(e) => onChangeFormat(e.target.value as VideoFormat | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2.5 text-sm text-[#261642]"
            >
              <option value="auto">{t.create.autoRecommended} (9:16 Reels/Status)</option>
              {supportedFormats.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt} {fmt === '9:16' ? '— Portrait / Reels' : fmt === '16:9' ? '— Landscape / YouTube' : fmt === '4:5' ? '— Vertical Feed / FB' : '— Square'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#4c3770]">
              {t.create.qualityLabel}
            </label>
            <select
              value={quality}
              onChange={(e) => onChangeQuality(e.target.value as VideoQuality | 'auto')}
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2.5 text-sm text-[#261642]"
            >
              <option value="auto">{t.create.autoRecommended}</option>
              <option value="720p">720p HD (Fast)</option>
              <option value="1080p">1080p Full HD</option>
              <option value="4k" disabled={!supports4k}>
                {supports4k ? '4K Ultra HD' : '4K UHD (Host Hardware Restricted)'}
              </option>
            </select>
            {!supports4k && (
              <p className="mt-1 text-[10px] text-[#6b5392]">
                Available MP4 resolutions on this server: {maxQualityNote}.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#4c3770]">
              {t.create.durationLabel}
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {(['auto', 'short', 'medium', 'long', 'custom'] as DurationPreset[]).map((dp) => (
                <button
                  key={dp}
                  type="button"
                  onClick={() => {
                    onChangeDurationPreset(dp);
                    if (dp === 'auto') {
                      onChangeDurationMode('auto');
                    } else if (dp === 'short') {
                      onChangeDurationMode('manual');
                      onChangeManualDuration(15);
                    } else if (dp === 'medium') {
                      onChangeDurationMode('manual');
                      onChangeManualDuration(24);
                    } else if (dp === 'long') {
                      onChangeDurationMode('manual');
                      onChangeManualDuration(42);
                    } else {
                      onChangeDurationMode('manual');
                    }
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium capitalize ${
                    durationPreset === dp
                      ? 'border-violet-600 bg-violet-700 text-white'
                      : 'border-violet-200 bg-white text-[#4c3770]'
                  }`}
                >
                  {dp === 'short' ? 'Short (15s)' : dp === 'medium' ? 'Medium (24s)' : dp === 'long' ? 'Long (42s)' : dp === 'custom' ? 'Custom' : 'AI Auto'}
                </button>
              ))}
            </div>
            {durationMode === 'manual' && (
              <div className="rounded-xl border border-violet-300/80 bg-violet-50/70 px-3 py-2">
                <div className="flex justify-between text-[11px] text-violet-900">
                  <span>Exact Duration</span>
                  <span className="font-mono font-bold">{manualDuration}s</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={1}
                  value={manualDuration}
                  onChange={(e) => {
                    onChangeDurationPreset('custom');
                    onChangeManualDuration(Number(e.target.value));
                  }}
                  className="mt-1 w-full accent-violet-600"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BLOCK C: Background Music & SFX */}
      <section className="rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="mb-4 flex items-center gap-2">
          <Music className="h-4 w-4 text-violet-700" />
          <h2 className="text-base font-semibold text-[#261642]">
            {uiLanguage === 'ta' ? 'பின்னணி இசை & ஒலி அமைப்பு' : 'Background Music, Fade & Sound Effects'}
          </h2>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-3 flex flex-wrap gap-1.5">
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="mb-1.5 block text-xs font-medium text-[#4c3770]">
              {t.create.musicLabel}
            </label>
            <div className="flex gap-2">
              <select
                value={musicTrack}
                onChange={(e) => onChangeMusicTrack(e.target.value as MusicTrackId | 'auto')}
                className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-2 text-sm text-[#261642]"
              >
                {filteredMusic.map((m) => (
                  <option key={m} value={m}>
                    {m === 'auto' ? t.create.autoRecommended : t.musicTracks[m]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={musicTrack === 'none'}
                onClick={onToggleAudioPreview}
                title={t.workspace.testAudioBtn}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-400 bg-violet-100 px-3 py-2 text-xs font-medium text-violet-900 hover:bg-violet-200 disabled:opacity-40"
              >
                {playingAudio ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playingAudio ? t.workspace.stopAudioBtn : t.workspace.testAudioBtn}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#4c3770]">
              <span className="inline-flex items-center gap-1">
                <Volume2 className="h-3.5 w-3.5" /> {t.create.volumeLabel}
              </span>
              <span className="font-mono text-violet-800">{Math.round(musicVolume * 100)}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              disabled={musicTrack === 'none'}
              value={musicVolume}
              onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
              className="mt-2 w-full accent-violet-600"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#4c3770]">
              <span>Fade In / Fade Out</span>
              <span className="font-mono text-violet-800">{musicFadeInSec.toFixed(1)}s / {musicFadeOutSec.toFixed(1)}s</span>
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
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-[#261642]">
                <input
                  type="checkbox"
                  checked={includeSfx}
                  onChange={(e) => onChangeIncludeSfx(e.target.checked)}
                  className="h-3.5 w-3.5 accent-violet-600"
                />
                <span>Ambient SFX ({Math.round(sfxVolume * 100)}%)</span>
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
                className="w-24 accent-violet-600"
              />
            </div>
          </div>
        </div>
      </section>

      {/* BLOCK D: Voice Narration & Honest Server TTS Status */}
      <section className="rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-violet-700" />
            <h2 className="text-base font-semibold text-[#261642]">
              {uiLanguage === 'ta' ? 'குரல் வாசிப்பு & உதடு அசைவு (Voice & Lip Sync)' : 'Voice Narration & Lip Sync'}
            </h2>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-900">
            <input
              type="checkbox"
              checked={voiceNarration.enabled}
              onChange={(e) =>
                onChangeVoiceNarration({ ...voiceNarration, enabled: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-violet-700"
            />
            <span>{voiceNarration.enabled ? 'Narration Enabled' : 'Enable Narration'}</span>
          </label>
        </div>

        {/* Honest Server Availability Banner */}
        <div
          className={`mb-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
            capabilities?.voiceTts?.serverSynthesisAvailable
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50/90 text-amber-950'
          }`}
        >
          {capabilities?.voiceTts?.serverSynthesisAvailable ? (
            <Film className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          )}
          <div>
            {capabilities?.voiceTts?.serverSynthesisAvailable ? (
              <p>
                <strong>Server MP4 Narration Active ({capabilities.voiceTts.providerLabel}):</strong>{' '}
                {capabilities.voiceTts.note}
              </p>
            ) : (
              <p>
                <strong>Honest Capability Notice:</strong>{' '}
                {capabilities?.voiceTts?.note ||
                  'No external free-tier neural TTS key (AZURE_SPEECH_KEY) or offline Piper voice binary (PIPER_BIN) is configured on the server yet. Exported MP4s will keep clean synthesized music/SFX without fake robotic audio, while Live Browser Voice Preview works below via your device speech engine.'}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Voice Language</label>
            <select
              value={voiceNarration.language}
              onChange={(e) =>
                onChangeVoiceNarration({
                  ...voiceNarration,
                  language: e.target.value as VoiceNarrationConfig['language'],
                })
              }
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-2 text-xs text-[#261642]"
            >
              <option value="en">English (Warm Studio Voice)</option>
              <option value="ta">Tamil / தமிழ்</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Voice Gender</label>
            <select
              value={voiceNarration.gender}
              onChange={(e) =>
                onChangeVoiceNarration({
                  ...voiceNarration,
                  gender: e.target.value as VoiceNarrationConfig['gender'],
                })
              }
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-2 text-xs text-[#261642]"
            >
              <option value="female">Female Voice</option>
              <option value="male">Male Voice</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Voice Tone</label>
            <select
              value={voiceNarration.tone}
              onChange={(e) =>
                onChangeVoiceNarration({
                  ...voiceNarration,
                  tone: e.target.value as VoiceNarrationConfig['tone'],
                })
              }
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-2 text-xs text-[#261642]"
            >
              <option value="warm">Warm & Heartfelt</option>
              <option value="gentle">Gentle & Soothing</option>
              <option value="romantic">Romantic Soft</option>
              <option value="inspirational">Inspirational Uplifting</option>
              <option value="calm">Calm Reflective</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">Narration Source</label>
            <select
              value={voiceNarration.narrationSource}
              onChange={(e) =>
                onChangeVoiceNarration({
                  ...voiceNarration,
                  narrationSource: e.target.value as VoiceNarrationConfig['narrationSource'],
                })
              }
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3 py-2 text-xs text-[#261642]"
            >
              <option value="dialogues_only">Scene Dialogues (or Message Preview)</option>
              <option value="custom_script">Custom Spoken Script</option>
              <option value="browser_preview">Browser Preview Only</option>
            </select>
          </div>
        </div>

        {voiceNarration.narrationSource === 'custom_script' && (
          <div className="mt-3">
            <label className="mb-1 block text-xs font-medium text-[#4c3770]">
              Custom Voice Script / Character Dialogue (Separated from Original Message)
            </label>
            <textarea
              rows={2}
              value={voiceNarration.customScript || ''}
              onChange={(e) =>
                onChangeVoiceNarration({ ...voiceNarration, customScript: e.target.value })
              }
              placeholder="Write optional spoken lines without altering your main preserved message..."
              className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-xs text-[#261642]"
            />
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-4 sm:items-end">
          <div>
            <div className="flex justify-between text-[11px] text-[#4c3770]">
              <span>Speed</span>
              <span className="font-mono">{voiceNarration.speed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.3}
              step={0.05}
              value={voiceNarration.speed}
              onChange={(e) =>
                onChangeVoiceNarration({ ...voiceNarration, speed: Number(e.target.value) })
              }
              className="mt-1 w-full accent-violet-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#4c3770]">
              <span>Voice Volume</span>
              <span className="font-mono">{Math.round(voiceNarration.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1}
              step={0.05}
              value={voiceNarration.volume}
              onChange={(e) =>
                onChangeVoiceNarration({ ...voiceNarration, volume: Number(e.target.value) })
              }
              className="mt-1 w-full accent-violet-600"
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50/70 px-3 py-2 text-xs text-[#261642]">
            <input
              type="checkbox"
              checked={voiceNarration.enableLipSync}
              onChange={(e) =>
                onChangeVoiceNarration({ ...voiceNarration, enableLipSync: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-violet-600"
            />
            <span>3D Mouth Lip-Sync (when audio available)</span>
          </label>

          <div>
            <button
              type="button"
              onClick={handleBrowserSpeechPreview}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-violet-400 bg-violet-100 px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-200"
            >
              {speakingBrowserPreview ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{speakingBrowserPreview ? 'Stop Voice Preview' : 'Live Voice Preview'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
