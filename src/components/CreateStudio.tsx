import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  Lock,
  Music,
  Volume2,
  Play,
  Square,
  Sliders,
  ShieldCheck,
  Wand2,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import type {
  AnimationCategory,
  AnimationStyle,
  CharacterVisualStyle,
  ColorPaletteId,
  EmotionAnalysis,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  OccasionType,
  PurposeType,
  RelationshipType,
  SystemCapabilities,
  TypographyAnimation,
  TypographyColorTheme,
  TypographyFontStyle,
  TypographySizeScale,
  UILanguage,
  VideoFormat,
  VideoInputPayload,
  VideoQuality,
  VisualEnvironment,
} from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { analyzeMessage, getAudioPreviewUrl } from '../api/client';

const RELATIONSHIPS: RelationshipType[] = [
  'Partner',
  'Lover',
  'Husband',
  'Wife',
  'Boyfriend',
  'Girlfriend',
  'Best friend',
  'Friend',
  'Mother',
  'Father',
  'Brother',
  'Sister',
  'Son',
  'Daughter',
  'Relative',
  'Colleague',
  'Teacher',
  'Someone special',
  'Custom',
];

const PURPOSES: PurposeType[] = [
  'Birthday wish',
  'Love confession',
  'Missing someone',
  'Apology',
  'Thank you',
  'Anniversary',
  'Motivation',
  'Farewell',
  'Expressing feelings',
  'Friendship',
  'Custom',
];

const OCCASIONS: OccasionType[] = [
  'Birthday',
  'Anniversary',
  'Proposal',
  'Valentine’s Day',
  'Romantic Moment',
  'Just Because',
  'Long Distance',
  'Missing You',
  'Apology',
  'Reconciliation',
  'Appreciation',
  'Graduation',
  'Milestone',
  'Farewell',
  'New Chapter',
  'Friendship Day',
  'Mother’s Day',
  'Father’s Day',
  'Festival',
  'Special Celebration',
  'Custom',
];

const MUSIC_OPTIONS: Array<MusicTrackId | 'auto'> = [
  'auto',
  'moonlit_piano',
  'velvet_romance',
  'golden_dawn_acoustic',
  'rain_ocean_sanctuary',
  'starlight_celebration',
  'sacred_dusk_violin',
  'eternal_proposal_harp',
  'lofi_twilight_chill',
  'flute_breeze_serenade',
  'grand_cinema_orchestra',
  'none',
];

const ENVIRONMENT_OPTIONS: Array<VisualEnvironment | 'auto'> = [
  'auto',
  'starry_shoreline',
  'lantern_dusk',
  'cherry_blossom_breeze',
  'rainy_window',
  'golden_meadow',
  'aurora_summit',
  'festive_sparkle',
  'candlelight_garden',
  'mountain_temple_dawn',
  'firefly_bamboo_forest',
  'monsoon_rooftop',
  'cosmic_nebula_dream',
  'emerald_waterfall',
  'rainy_neon_street',
  'fantasy_kingdom',
  'sunlit_beach',
  'cozy_indoor_window',
  'futuristic_skyline',
];

const STYLE_OPTIONS: Array<AnimationStyle | 'auto'> = [
  'auto',
  'cinematic_watercolor',
  'studio_dusk',
  'celestial_glow',
  'minimalist_gold',
  'luminous_vector',
  'velvet_film_grain',
  'dreamy_heart_bokeh',
  'royal_filigree_frame',
  'petal_storm_romance',
];

const PALETTE_OPTIONS: Array<ColorPaletteId | 'auto'> = [
  'auto',
  'rose_amber',
  'midnight_sapphire',
  'emerald_mist',
  'golden_honey',
  'violet_twilight',
  'crimson_sunset',
  'peach_blossom',
  'royal_burgundy',
  'ocean_bioluminescent',
  'ivory_champagne',
  'sunlit_sky_azure',
  'spring_pastel_bloom',
  'cyber_neon_indigo',
  'hearth_amber_home',
];

const LIGHTING_OPTIONS: Array<LightingMood | 'auto'> = [
  'auto',
  'candlelight_warm',
  'moonlit_silver',
  'golden_hour',
  'soft_rain_overcast',
  'festive_radiant',
  'neon_twilight_flare',
  'prism_rainbow_mist',
  'firefly_ambient',
  'dramatic_spotlight',
];

const ANIMATION_CATEGORY_OPTIONS: Array<AnimationCategory | 'auto'> = [
  'auto',
  '2d_cinematic',
  '3d_animation',
  'cinematic_hybrid',
];

const CHARACTER_STYLE_OPTIONS: Array<CharacterVisualStyle | 'auto'> = [
  'auto',
  'stylized_3d',
  'illustrated_2d',
  'painterly_anime',
  'realistic_cinematic',
  'warm_storybook',
  'silhouette_poetic',
];

const STORY_STRUCTURE_OPTIONS: Array<NarrativeStoryStructure | 'auto'> = [
  'auto',
  'visual_poetry',
  'short_film_arc',
  'character_journey',
  'cinematic_montage',
  'fantasy_odyssey',
];

const FONT_STYLE_OPTIONS: TypographyFontStyle[] = [
  'romantic_serif',
  'elegant_cinema',
  'handwritten_script',
  'modern_clean',
  'bold_expressive',
];

const FONT_SIZE_OPTIONS: TypographySizeScale[] = ['comfortable', 'large', 'cinema_xl'];

const TEXT_COLOR_OPTIONS: TypographyColorTheme[] = [
  'auto_palette',
  'warm_gold_glow',
  'pure_ivory_contrast',
  'rose_petal_gradient',
  'ice_silver_glow',
];

const TEXT_ANIMATION_OPTIONS: TypographyAnimation[] = [
  'cinematic_fade',
  'letter_by_letter',
  'line_slide_reveal',
  'soft_glow_bloom',
];

interface CreateStudioProps {
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onSubmitGeneration: (input: VideoInputPayload, sharePassword: string) => Promise<void>;
  resetSignal: number;
}

function generatePassphrase(): string {
  const words = ['star', 'bloom', 'moon', 'glow', 'heart', 'wave', 'dawn', 'echo', 'amber', 'rain'];
  const a = words[Math.floor(Math.random() * words.length)];
  const b = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${a}-${b}-${num}`;
}

export const CreateStudio: React.FC<CreateStudioProps> = ({
  uiLanguage,
  capabilities,
  isAuthenticated,
  onRequireAuth,
  onSubmitGeneration,
  resetSignal,
}) => {
  const t = getI18n(uiLanguage);

  // Fresh state—never auto-reused across new creations!
  const [originalMessage, setOriginalMessage] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [relationshipCategory, setRelationshipCategory] = useState<RelationshipType>('Partner');
  const [customRelationship, setCustomRelationship] = useState('');
  const [purposeCategory, setPurposeCategory] = useState<PurposeType>('Expressing feelings');
  const [customPurpose, setCustomPurpose] = useState('');
  const [occasionCategory, setOccasionCategory] = useState<OccasionType>('Just Because');
  const [customOccasion, setCustomOccasion] = useState('');

  // Optional personalization
  const [showOptional, setShowOptional] = useState(false);
  const [recipientAge, setRecipientAge] = useState('');
  const [recipientGender, setRecipientGender] = useState<'unspecified' | 'female' | 'male' | 'non_binary'>('unspecified');
  const [appearanceOrCharacter, setAppearanceOrCharacter] = useState('');
  const [preferredVisualStyle, setPreferredVisualStyle] = useState<AnimationStyle | 'auto'>('auto');
  const [preferredEnvironment, setPreferredEnvironment] = useState<VisualEnvironment | 'auto'>('auto');
  const [preferredPalette, setPreferredPalette] = useState<ColorPaletteId | 'auto'>('auto');
  const [preferredLighting, setPreferredLighting] = useState<LightingMood | 'auto'>('auto');
  const [preferredAnimationCategory, setPreferredAnimationCategory] = useState<AnimationCategory | 'auto'>('auto');
  const [preferredCharacterStyle, setPreferredCharacterStyle] = useState<CharacterVisualStyle | 'auto'>('auto');
  const [preferredStoryStructure, setPreferredStoryStructure] = useState<NarrativeStoryStructure | 'auto'>('auto');
  const [preferredFontStyle, setPreferredFontStyle] = useState<TypographyFontStyle | 'auto'>('auto');
  const [preferredFontSizeScale, setPreferredFontSizeScale] = useState<TypographySizeScale>('large');
  const [preferredTextColor, setPreferredTextColor] = useState<TypographyColorTheme>('auto_palette');
  const [preferredTextAnimation, setPreferredTextAnimation] = useState<TypographyAnimation>('cinematic_fade');
  const [extraPersonalContext, setExtraPersonalContext] = useState('');

  // Cinema & audio settings
  const [format, setFormat] = useState<VideoFormat | 'auto'>('auto');
  const [quality, setQuality] = useState<VideoQuality | 'auto'>('auto');
  const [durationMode, setDurationMode] = useState<'auto' | 'manual'>('auto');
  const [manualDuration, setManualDuration] = useState(20);
  const [musicTrack, setMusicTrack] = useState<MusicTrackId | 'auto'>('auto');
  const [musicVolume, setMusicVolume] = useState(0.75);
  const [includeSfx, setIncludeSfx] = useState(true);

  // Share password
  const [sharePassword, setSharePassword] = useState('');
  const [showSharePw, setShowSharePw] = useState(false);

  // Live emotional reading preview
  const [previewAnalysis, setPreviewAnalysis] = useState<EmotionAnalysis | null>(null);
  const [analyzingPreview, setAnalyzingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Audio preview player
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudio, setPlayingAudio] = useState(false);

  const resetFreshForm = () => {
    setOriginalMessage('');
    setRecipientName('');
    setRelationshipCategory('Partner');
    setCustomRelationship('');
    setPurposeCategory('Expressing feelings');
    setCustomPurpose('');
    setOccasionCategory('Just Because');
    setCustomOccasion('');
    setRecipientAge('');
    setRecipientGender('unspecified');
    setAppearanceOrCharacter('');
    setPreferredVisualStyle('auto');
    setPreferredEnvironment('auto');
    setPreferredPalette('auto');
    setPreferredLighting('auto');
    setPreferredAnimationCategory('auto');
    setPreferredCharacterStyle('auto');
    setPreferredStoryStructure('auto');
    setPreferredFontStyle('auto');
    setPreferredFontSizeScale('large');
    setPreferredTextColor('auto_palette');
    setPreferredTextAnimation('cinematic_fade');
    setExtraPersonalContext('');
    setFormat('auto');
    setQuality('auto');
    setDurationMode('auto');
    setManualDuration(20);
    setMusicTrack('auto');
    setMusicVolume(0.75);
    setIncludeSfx(true);
    setSharePassword('');
    setPreviewAnalysis(null);
    setError(null);
    stopAudioPreview();
  };

  useEffect(() => {
    if (resetSignal > 0) {
      resetFreshForm();
    }
  }, [resetSignal]);

  const stopAudioPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setPlayingAudio(false);
  };

  const buildInputPayload = (): VideoInputPayload => {
    const resolvedRelationship =
      relationshipCategory === 'Custom' ? customRelationship.trim() : relationshipCategory;
    const resolvedPurpose = purposeCategory === 'Custom' ? customPurpose.trim() : purposeCategory;
    const resolvedOccasion = occasionCategory === 'Custom' ? customOccasion.trim() : occasionCategory;

    return {
      originalMessage, // Passed 100% verbatim—never trimmed or modified!
      recipientName: recipientName.trim(),
      relationship: resolvedRelationship,
      relationshipCategory,
      purpose: resolvedPurpose,
      purposeCategory,
      occasion: resolvedOccasion,
      occasionCategory,
      optional: {
        recipientAge: recipientAge.trim() || undefined,
        recipientGender,
        appearanceOrCharacter: appearanceOrCharacter.trim() || undefined,
        preferredVisualStyle,
        preferredEnvironment,
        preferredPalette,
        preferredLighting,
        preferredAnimationCategory,
        preferredCharacterStyle,
        preferredStoryStructure,
        preferredTypography: {
          ...(preferredFontStyle !== 'auto' ? { fontStyle: preferredFontStyle } : {}),
          fontSizeScale: preferredFontSizeScale,
          colorTheme: preferredTextColor,
          textAnimation: preferredTextAnimation,
        },
        extraPersonalContext: extraPersonalContext.trim() || undefined,
      },
      uiLanguage,
      format,
      quality,
      durationSeconds: durationMode === 'manual' ? manualDuration : 'auto',
      musicTrack,
      musicVolume,
      includeSfx,
    };
  };

  const handleToggleAudioPreview = () => {
    if (playingAudio) {
      stopAudioPreview();
      return;
    }
    const targetTrack: MusicTrackId =
      musicTrack !== 'auto'
        ? musicTrack
        : previewAnalysis?.recommendedMusic || 'moonlit_piano';
    if (targetTrack === 'none') return;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setPlayingAudio(false);
    }
    audioRef.current.src = getAudioPreviewUrl(targetTrack, musicVolume);
    audioRef.current.play().catch(() => setPlayingAudio(false));
    setPlayingAudio(true);
  };

  const handleAnalyzePreview = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setError(null);
    const payload = buildInputPayload();
    if (!payload.originalMessage.trim() || !payload.recipientName || !payload.relationship) {
      setError(t.create.requiredError);
      return;
    }
    setAnalyzingPreview(true);
    try {
      const res = await analyzeMessage(payload);
      setPreviewAnalysis(res.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzingPreview(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setError(null);
    stopAudioPreview();

    const payload = buildInputPayload();
    if (
      payload.originalMessage.trim().length === 0 ||
      !payload.recipientName ||
      !payload.relationship ||
      !payload.purpose ||
      !payload.occasion ||
      sharePassword.length < 4
    ) {
      setError(t.create.requiredError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitGeneration(payload, sharePassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start generation');
    } finally {
      setSubmitting(false);
    }
  };

  const lineCount = originalMessage.length > 0 ? originalMessage.split('\n').length : 0;
  const charCount = Array.from(originalMessage).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <div className="mb-8 rounded-3xl border border-white/10 bg-gradient-to-br from-[#191227] via-[#110d1b] to-[#1a1019] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            {t.create.freshStartBadge}
          </span>
          <button
            type="button"
            onClick={resetFreshForm}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-stone-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.create.newFreshBtn}
          </button>
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
          {t.create.heroTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-stone-300">
          {t.create.heroSubtitle}
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION 1: REQUIRED MESSAGE & BOND */}
        <section className="rounded-3xl border border-white/10 bg-[#120f1c]/90 p-5 shadow-xl sm:p-7">
          <h2 className="font-display text-xl font-semibold text-amber-200">{t.create.stepRequired}</h2>

          <div className="mt-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium text-white">{t.create.originalMessageLabel}</label>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
                <ShieldCheck className="h-3 w-3" />
                {charCount} chars · {lineCount} lines
              </span>
            </div>

            <textarea
              rows={5}
              required
              value={originalMessage}
              onChange={(e) => setOriginalMessage(e.target.value)}
              placeholder={t.create.originalMessagePlaceholder}
              className="w-full rounded-2xl border border-white/15 bg-black/40 p-4 text-base leading-relaxed text-stone-50 outline-none transition placeholder:text-stone-500 focus:border-amber-400/70"
            />
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-300/90">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{t.create.originalMessageRuleNote}</span>
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-medium text-stone-300">
                {t.create.recipientNameLabel} *
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={t.create.recipientNamePlaceholder}
                className="w-full min-w-0 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-medium text-stone-300">
                {t.create.relationshipLabel} *
              </label>
              <select
                value={relationshipCategory}
                onChange={(e) => setRelationshipCategory(e.target.value as RelationshipType)}
                className="w-full min-w-0 rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {t.relationships[r]}
                  </option>
                ))}
              </select>
              {relationshipCategory === 'Custom' && (
                <input
                  type="text"
                  required
                  value={customRelationship}
                  onChange={(e) => setCustomRelationship(e.target.value)}
                  placeholder={t.create.customRelationshipPlaceholder}
                  className="mt-2 w-full rounded-xl border border-amber-400/40 bg-black/40 px-3.5 py-2 text-sm text-white outline-none"
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">
                {t.create.purposeLabel} *
              </label>
              <select
                value={purposeCategory}
                onChange={(e) => setPurposeCategory(e.target.value as PurposeType)}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
              >
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {t.purposes[p]}
                  </option>
                ))}
              </select>
              {purposeCategory === 'Custom' && (
                <input
                  type="text"
                  required
                  value={customPurpose}
                  onChange={(e) => setCustomPurpose(e.target.value)}
                  placeholder={t.create.customPurposePlaceholder}
                  className="mt-2 w-full rounded-xl border border-amber-400/40 bg-black/40 px-3.5 py-2 text-sm text-white outline-none"
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">
                {t.create.occasionLabel} *
              </label>
              <select
                value={occasionCategory}
                onChange={(e) => setOccasionCategory(e.target.value as OccasionType)}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {t.occasions[o]}
                  </option>
                ))}
              </select>
              {occasionCategory === 'Custom' && (
                <input
                  type="text"
                  required
                  value={customOccasion}
                  onChange={(e) => setCustomOccasion(e.target.value)}
                  placeholder={t.create.customOccasionPlaceholder}
                  className="mt-2 w-full rounded-xl border border-amber-400/40 bg-black/40 px-3.5 py-2 text-sm text-white outline-none"
                />
              )}
            </div>
          </div>

          {/* Preview AI Emotion Reading Button */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={handleAnalyzePreview}
              disabled={analyzingPreview}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>{analyzingPreview ? t.create.analyzingLabel : 'Preview AI Emotional Direction'}</span>
            </button>
            {previewAnalysis && (
              <span className="text-xs text-stone-400">
                {t.emotions[previewAnalysis.primaryEmotion]} · {t.environments[previewAnalysis.recommendedEnvironment]}
              </span>
            )}
          </div>

          {previewAnalysis && (
            <div className="mt-4 rounded-2xl border border-amber-400/25 bg-black/35 p-4 text-xs leading-relaxed text-stone-200">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-amber-200">
                <span>{t.emotions[previewAnalysis.primaryEmotion]}</span>
                {previewAnalysis.secondaryEmotion && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-stone-300">
                    + {t.emotions[previewAnalysis.secondaryEmotion]}
                  </span>
                )}
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] text-amber-200">
                  Intensity {Math.round(previewAnalysis.intensity * 100)}%
                </span>
              </div>
              <p className="mt-1.5 text-stone-300">
                {uiLanguage === 'ta' ? previewAnalysis.contextSummaryTa : previewAnalysis.contextSummaryEn}
              </p>
              <div className="mt-2 rounded-xl bg-white/5 p-2.5 text-[11px] text-stone-300">
                <span className="font-semibold text-amber-200">Separate AI Closing Line Preview: </span>
                {uiLanguage === 'ta' ? previewAnalysis.closingLineTa : previewAnalysis.closingLineEn}
              </div>

              {previewAnalysis.recommendedAnimationCategory && previewAnalysis.recommendedCharacterStyle && (
                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-amber-200">
                    Style: {t.animationCategories[previewAnalysis.recommendedAnimationCategory]}
                  </span>
                  <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-stone-200">
                    Characters: {t.characterStyles[previewAnalysis.recommendedCharacterStyle]}
                  </span>
                  {previewAnalysis.recommendedStoryStructure && (
                    <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-stone-200">
                      Structure: {t.storyStructures[previewAnalysis.recommendedStoryStructure]}
                    </span>
                  )}
                  {previewAnalysis.recommendedTypography && (
                    <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-stone-200">
                      Font: {t.fontStyles[previewAnalysis.recommendedTypography.fontStyle]}
                    </span>
                  )}
                </div>
              )}

              {previewAnalysis.creativeConceptNote && (
                <div className="mt-2 rounded-xl border border-amber-400/15 bg-amber-400/5 px-3 py-1.5 text-[11px] text-amber-100/90">
                  {previewAnalysis.creativeConceptNote}
                </div>
              )}

              {previewAnalysis.storyboard && previewAnalysis.storyboard.length > 0 && (
                <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                  {previewAnalysis.storyboard.map((beat) => (
                    <div key={beat.sceneIndex} className="rounded-xl border border-white/10 bg-black/40 p-2 text-[10px]">
                      <div className="flex items-center justify-between font-semibold text-amber-200">
                        <span className="capitalize">
                          Scene {beat.sceneIndex + 1} · {beat.phase}
                        </span>
                        <span className="text-stone-300">{beat.characterAction.replace(/_/g, ' ')}</span>
                      </div>
                      <div className="mt-0.5 truncate text-stone-400">
                        {t.environments[beat.environment]} · {t.cameraShots[beat.cameraShot]}
                        {beat.transitionIn ? ` · ${t.transitions[beat.transitionIn]}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* SECTION 2: OPTIONAL PERSONALIZATION */}
        <section className="rounded-3xl border border-white/10 bg-[#120f1c]/90 p-5 shadow-xl sm:p-7">
          <button
            type="button"
            onClick={() => setShowOptional(!showOptional)}
            className="flex w-full items-center justify-between text-left"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-amber-200">{t.create.stepOptional}</h2>
              <p className="mt-0.5 text-xs text-stone-400">{t.create.optionalSubheading}</p>
            </div>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-stone-300">
              {showOptional ? 'Hide' : 'Expand'}
            </span>
          </button>

          {showOptional && (
            <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.ageLabel}</label>
                <input
                  type="text"
                  value={recipientAge}
                  onChange={(e) => setRecipientAge(e.target.value)}
                  placeholder={t.create.agePlaceholder}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.genderLabel}</label>
                <select
                  value={recipientGender}
                  onChange={(e) => setRecipientGender(e.target.value as typeof recipientGender)}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
                >
                  <option value="unspecified">{t.create.genderOptions.unspecified}</option>
                  <option value="female">{t.create.genderOptions.female}</option>
                  <option value="male">{t.create.genderOptions.male}</option>
                  <option value="non_binary">{t.create.genderOptions.non_binary}</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.preferredStyleLabel}</label>
                <select
                  value={preferredVisualStyle}
                  onChange={(e) => setPreferredVisualStyle(e.target.value as AnimationStyle | 'auto')}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
                >
                  <option value="auto">{t.create.autoRecommended}</option>
                  {STYLE_OPTIONS.filter((s) => s !== 'auto').map((s) => (
                    <option key={s} value={s}>
                      {t.styles[s as AnimationStyle]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.appearanceLabel}</label>
                <input
                  type="text"
                  value={appearanceOrCharacter}
                  onChange={(e) => setAppearanceOrCharacter(e.target.value)}
                  placeholder={t.create.appearancePlaceholder}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.extraContextLabel}</label>
                <input
                  type="text"
                  value={extraPersonalContext}
                  onChange={(e) => setExtraPersonalContext(e.target.value)}
                  placeholder={t.create.extraContextPlaceholder}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
                />
              </div>
            </div>
          )}
        </section>

        {/* SECTION 3: CINEMA SETTINGS, MUSIC & SHARE PASSWORD */}
        <section className="rounded-3xl border border-white/10 bg-[#120f1c]/90 p-5 shadow-xl sm:p-7">
          <div className="mb-5 flex items-center gap-2">
            <Sliders className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-semibold text-amber-200">{t.create.stepSettings}</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            {/* Aspect Ratio */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.formatLabel}</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as VideoFormat | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
              >
                <option value="auto">{t.create.autoRecommended}</option>
                <option value="9:16">Vertical 9:16 (Mobile / Reels)</option>
                <option value="16:9">Landscape 16:9 (Cinema)</option>
                <option value="1:1">Square 1:1</option>
              </select>
            </div>

            {/* Quality */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.qualityLabel}</label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value as VideoQuality | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
              >
                <option value="auto">{t.create.autoRecommended} (1080p)</option>
                <option value="720p">720p HD (Faster render)</option>
                <option value="1080p">1080p Full HD</option>
                {capabilities?.supportedQualities.find((q) => q.quality === '4k')?.available ? (
                  <option value="4k">4K Ultra HD (Local high-RAM, slower)</option>
                ) : (
                  <option value="4k" disabled>
                    4K (Unavailable on current hardware/RAM)
                  </option>
                )}
              </select>
            </div>

            {/* Duration */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.create.durationLabel}</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDurationMode('auto')}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    durationMode === 'auto'
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                      : 'border-white/15 bg-black/30 text-stone-300'
                  }`}
                >
                  {t.create.autoRecommended}
                </button>
                <button
                  type="button"
                  onClick={() => setDurationMode('manual')}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    durationMode === 'manual'
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                      : 'border-white/15 bg-black/30 text-stone-300'
                  }`}
                >
                  Manual ({manualDuration}s)
                </button>
              </div>
              {durationMode === 'manual' && (
                <input
                  type="range"
                  min={10}
                  max={60}
                  value={manualDuration}
                  onChange={(e) => setManualDuration(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-400"
                />
              )}
            </div>
          </div>

          {/* Visual World, Effects, Palette & Lighting Selectors */}
          <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.workspace.environmentLabel}</label>
              <select
                value={preferredEnvironment}
                onChange={(e) => setPreferredEnvironment(e.target.value as VisualEnvironment | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {ENVIRONMENT_OPTIONS.map((env) => (
                  <option key={env} value={env}>
                    {env === 'auto' ? t.create.autoRecommended : t.environments[env]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.workspace.animationStyleLabel}</label>
              <select
                value={preferredVisualStyle}
                onChange={(e) => setPreferredVisualStyle(e.target.value as AnimationStyle | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {STYLE_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st === 'auto' ? t.create.autoRecommended : t.styles[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.workspace.paletteLabel}</label>
              <select
                value={preferredPalette}
                onChange={(e) => setPreferredPalette(e.target.value as ColorPaletteId | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {PALETTE_OPTIONS.map((pal) => (
                  <option key={pal} value={pal}>
                    {pal === 'auto' ? t.create.autoRecommended : t.palettes[pal]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.workspace.lightingLabel}</label>
              <select
                value={preferredLighting}
                onChange={(e) => setPreferredLighting(e.target.value as LightingMood | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {LIGHTING_OPTIONS.map((lit) => (
                  <option key={lit} value={lit}>
                    {lit === 'auto' ? t.create.autoRecommended : t.lightings[lit]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Animation Category, Character Style & Message Typography */}
          <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-amber-200">
                Animation Category (2D / 3D / Hybrid)
              </label>
              <select
                value={preferredAnimationCategory}
                onChange={(e) => setPreferredAnimationCategory(e.target.value as AnimationCategory | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {ANIMATION_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'auto' ? t.create.autoRecommended : t.animationCategories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-amber-200">Character Visual Style</label>
              <select
                value={preferredCharacterStyle}
                onChange={(e) => setPreferredCharacterStyle(e.target.value as CharacterVisualStyle | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {CHARACTER_STYLE_OPTIONS.map((cs) => (
                  <option key={cs} value={cs}>
                    {cs === 'auto' ? t.create.autoRecommended : t.characterStyles[cs]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-amber-200">Story Structure</label>
              <select
                value={preferredStoryStructure}
                onChange={(e) => setPreferredStoryStructure(e.target.value as NarrativeStoryStructure | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {STORY_STRUCTURE_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st === 'auto' ? t.create.autoRecommended : t.storyStructures[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">Message Font Style</label>
              <select
                value={preferredFontStyle}
                onChange={(e) => setPreferredFontStyle(e.target.value as TypographyFontStyle | 'auto')}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                <option value="auto">{t.create.autoRecommended}</option>
                {FONT_STYLE_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {t.fontStyles[f]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">Message Font Size</label>
              <select
                value={preferredFontSizeScale}
                onChange={(e) => setPreferredFontSizeScale(e.target.value as TypographySizeScale)}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {FONT_SIZE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {t.fontSizes[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">Typography Color</label>
              <select
                value={preferredTextColor}
                onChange={(e) => setPreferredTextColor(e.target.value as TypographyColorTheme)}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {TEXT_COLOR_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {t.textColors[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-300">Text Animation Effect</label>
              <select
                value={preferredTextAnimation}
                onChange={(e) => setPreferredTextAnimation(e.target.value as TypographyAnimation)}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
              >
                {TEXT_ANIMATION_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {t.textAnimations[a]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Music & Volume */}
          <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-stone-300">
                <Music className="h-3.5 w-3.5 text-amber-300" />
                <span>{t.create.musicLabel}</span>
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={musicTrack}
                  onChange={(e) => {
                    stopAudioPreview();
                    setMusicTrack(e.target.value as MusicTrackId | 'auto');
                  }}
                  className="w-full min-w-0 flex-1 rounded-xl border border-white/15 bg-[#0c0a14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/70"
                >
                  {MUSIC_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m === 'auto' ? t.create.autoRecommended : t.musicTracks[m]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={musicTrack === 'none'}
                  onClick={handleToggleAudioPreview}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-stone-200 transition hover:bg-white/10 disabled:opacity-40"
                >
                  {playingAudio ? <Square className="h-3.5 w-3.5 text-rose-300" /> : <Play className="h-3.5 w-3.5 text-amber-300" />}
                  <span>{playingAudio ? t.workspace.stopAudioBtn : t.workspace.testAudioBtn}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-stone-300">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                    {t.create.volumeLabel}
                  </span>
                  <span>{Math.round(musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
                  className="w-full accent-amber-400"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-300">
                <input
                  type="checkbox"
                  checked={includeSfx}
                  onChange={(e) => setIncludeSfx(e.target.checked)}
                  className="h-4 w-4 rounded accent-amber-400"
                />
                <span>{t.create.sfxLabel}</span>
              </label>
            </div>
          </div>

          {/* Share Password */}
          <div className="mt-5 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <Lock className="h-3.5 w-3.5" />
                <span>{t.create.sharePasswordLabel}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setSharePassword(generatePassphrase());
                  setShowSharePw(true);
                }}
                className="rounded-lg bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition hover:bg-amber-400/25"
              >
                {t.create.generateSharePassBtn}
              </button>
            </div>
            <div className="relative">
              <input
                type={showSharePw ? 'text' : 'password'}
                required
                minLength={4}
                value={sharePassword}
                onChange={(e) => setSharePassword(e.target.value)}
                placeholder="e.g., moon-bloom-42"
                className="w-full rounded-xl border border-white/15 bg-black/40 py-2.5 pl-3.5 pr-10 font-mono text-sm text-white outline-none focus:border-amber-400/70"
              />
              <button
                type="button"
                onClick={() => setShowSharePw(!showSharePw)}
                className="absolute right-3 top-2.5 text-stone-400 hover:text-white"
              >
                {showSharePw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-stone-400">{t.create.sharePasswordHint}</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 px-7 py-3.5 text-sm font-bold text-stone-950 shadow-xl shadow-amber-500/25 transition hover:brightness-105 disabled:opacity-50 sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              <span>{submitting ? t.create.analyzingLabel : t.create.analyzeAndCreateBtn}</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
};
