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
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Film,
  MessageSquareQuote,
  AlertTriangle,
} from 'lucide-react';
import type {
  AnimationCategory,
  AnimationStyle,
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterVisualStyle,
  ColorPaletteId,
  EmotionAnalysis,
  FacialExpressionType,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  OccasionType,
  PurposeType,
  RelationshipType,
  SceneActorRole,
  SceneBeat,
  SceneTransitionType,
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
  WeatherEffectType,
} from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { analyzeMessage, getAudioPreviewUrl } from '../api/client';
import {
  CharacterCustomizerSection,
  createDefaultCharacterSpec,
} from './CharacterCustomizerCard';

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

const CHAR_ACTION_OPTIONS: CharacterActionType[] = [
  'walking_in',
  'running_towards',
  'standing_gaze',
  'looking_at_partner',
  'looking_back',
  'holding_hands',
  'hugging',
  'patting_head',
  'talking_dialogue',
  'dancing_sway',
  'sitting_together',
  'turning_around',
  'kneeling_proposal',
  'romantic_kiss',
  'waving_celebrating',
  'comfort_shoulder',
  'crying_comfort',
];

const EXPRESSION_OPTIONS: FacialExpressionType[] = [
  'smiling',
  'tender_gaze',
  'laughing',
  'touched_amazed',
  'teary_sad',
  'blissful_closed',
  'peaceful_calm',
];

const CAMERA_SHOT_OPTIONS: CameraShotType[] = [
  'wide_establishing',
  'medium_two_shot',
  'tracking_side',
  'dolly_push_in',
  'emotional_closeup',
  'extreme_closeup',
  'follow_character',
  'gentle_orbit',
  'low_angle_hero',
  'pan_horizon',
];

const WEATHER_EFFECT_OPTIONS: WeatherEffectType[] = [
  'stars_glow',
  'rain_puddles',
  'snowflakes',
  'sakura_petals',
  'floating_lanterns',
  'fireflies',
  'golden_embers',
  'clouds_godrays',
  'fireworks',
];

const TRANSITION_OPTIONS: SceneTransitionType[] = [
  'smooth_dissolve',
  'stars_to_particles',
  'rain_to_blossoms',
  'light_iris_reveal',
  'portal_walkthrough',
  'petal_sweep',
  'golden_dissolve',
];

function normalizeStoryboardFractions(beats: SceneBeat[]): SceneBeat[] {
  if (beats.length === 0) return [];
  return beats.map((beat, idx) => ({
    ...beat,
    sceneIndex: idx,
    phase: idx === 0 ? 'beginning' : idx === beats.length - 1 ? 'ending' : 'middle',
    startFraction: Number((idx / beats.length).toFixed(4)),
    endFraction: Number(((idx + 1) / beats.length).toFixed(4)),
  }));
}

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
  const [senderGender, setSenderGender] = useState<'unspecified' | 'female' | 'male' | 'non_binary'>('unspecified');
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
  const [customActionInstructions, setCustomActionInstructions] = useState('');
  const [editableStoryboard, setEditableStoryboard] = useState<SceneBeat[] | null>(null);

  // Character photo match + appearance/dress/hair studio controls
  const [showCharacterStudio, setShowCharacterStudio] = useState(false);
  const [senderSpec, setSenderSpec] = useState<CharacterAppearanceSpec>(() =>
    createDefaultCharacterSpec('sender', 'feminine')
  );
  const [recipientSpec, setRecipientSpec] = useState<CharacterAppearanceSpec>(() =>
    createDefaultCharacterSpec('recipient', 'masculine')
  );
  const [customSenderActive, setCustomSenderActive] = useState(false);
  const [customRecipientActive, setCustomRecipientActive] = useState(false);
  const [senderPhotoUrl, setSenderPhotoUrl] = useState<string | null>(null);
  const [recipientPhotoUrl, setRecipientPhotoUrl] = useState<string | null>(null);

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
    setSenderGender('unspecified');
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
    setCustomActionInstructions('');
    setEditableStoryboard(null);
    setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
    setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
    setCustomSenderActive(false);
    setCustomRecipientActive(false);
    setSenderPhotoUrl(null);
    setRecipientPhotoUrl(null);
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

  const buildInputPayload = (includeStoryboardOverride = true): VideoInputPayload => {
    const resolvedRelationship =
      relationshipCategory === 'Custom' ? customRelationship.trim() : relationshipCategory;
    const resolvedPurpose = purposeCategory === 'Custom' ? customPurpose.trim() : purposeCategory;
    const resolvedOccasion = occasionCategory === 'Custom' ? customOccasion.trim() : occasionCategory;
    const normalizedOverride =
      includeStoryboardOverride && editableStoryboard && editableStoryboard.length > 0
        ? normalizeStoryboardFractions(editableStoryboard)
        : undefined;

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
        senderGender,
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
        customActionInstructions: customActionInstructions.trim() || undefined,
        customStoryboardOverride: normalizedOverride,
        ...(customSenderActive || customRecipientActive
          ? {
              customCharacterDNA: {
                ...(customSenderActive ? { sender: senderSpec } : {}),
                ...(customRecipientActive ? { recipient: recipientSpec } : {}),
              },
            }
          : {}),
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
    const payload = buildInputPayload(false);
    if (!payload.originalMessage.trim() || !payload.recipientName || !payload.relationship) {
      setError(t.create.requiredError);
      return;
    }
    setAnalyzingPreview(true);
    try {
      const res = await analyzeMessage(payload);
      setPreviewAnalysis(res.analysis);
      setEditableStoryboard(
        res.analysis.storyboard && res.analysis.storyboard.length > 0
          ? res.analysis.storyboard.map((b) => ({ ...b }))
          : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzingPreview(false);
    }
  };

  const updateEditableBeat = (index: number, patch: Partial<SceneBeat>) => {
    setEditableStoryboard((prev) => {
      if (!prev) return prev;
      const next = prev.map((b, idx) => (idx === index ? { ...b, ...patch } : b));
      return normalizeStoryboardFractions(next);
    });
  };

  const moveEditableBeat = (index: number, delta: -1 | 1) => {
    setEditableStoryboard((prev) => {
      if (!prev) return prev;
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return normalizeStoryboardFractions(next);
    });
  };

  const removeEditableBeat = (index: number) => {
    setEditableStoryboard((prev) => {
      if (!prev || prev.length <= 1) return prev;
      const next = prev.filter((_, idx) => idx !== index);
      return normalizeStoryboardFractions(next);
    });
  };

  const addEditableBeat = () => {
    setEditableStoryboard((prev) => {
      const base = prev || previewAnalysis?.storyboard || [];
      const template: SceneBeat = base[base.length - 1]
        ? { ...base[base.length - 1] }
        : {
            sceneIndex: 0,
            phase: 'middle',
            startFraction: 0,
            endFraction: 1,
            environment: previewAnalysis?.recommendedEnvironment || 'starry_shoreline',
            lighting: previewAnalysis?.recommendedLighting || 'candlelight_warm',
            cameraShot: 'medium_two_shot',
            characterAction: 'standing_gaze',
            actorRole: 'both',
            expression: 'smiling',
            weatherEffect: 'stars_glow',
            transitionIn: 'smooth_dissolve',
            storyCaptionHint: '',
          };
      return normalizeStoryboardFractions([
        ...base,
        {
          ...template,
          dialogueText: undefined,
          sourceClause: undefined,
        },
      ]);
    });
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

          {/* Animated Character Pairing Selection (Fixes 2 Girls / 2 Boys / Custom Pairings!) */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3.5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-amber-200">
                  {t.create.characterPairLabel}
                </label>
                <select
                  value={
                    senderGender === 'female' && recipientGender === 'female'
                      ? 'two_girls'
                      : senderGender === 'male' && recipientGender === 'male'
                        ? 'two_boys'
                        : senderGender === 'male' && recipientGender === 'female'
                          ? 'boy_to_girl'
                          : senderGender === 'female' && recipientGender === 'male'
                            ? 'girl_to_boy'
                            : 'auto'
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === 'two_girls') {
                      setSenderGender('female');
                      setRecipientGender('female');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'feminine'));
                    } else if (v === 'two_boys') {
                      setSenderGender('male');
                      setRecipientGender('male');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'masculine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
                    } else if (v === 'boy_to_girl') {
                      setSenderGender('male');
                      setRecipientGender('female');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'masculine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'feminine'));
                    } else if (v === 'girl_to_boy') {
                      setSenderGender('female');
                      setRecipientGender('male');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
                    } else {
                      setSenderGender('unspecified');
                      setRecipientGender('unspecified');
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
                >
                  <option value="auto">{t.create.characterPairOptions.auto}</option>
                  <option value="two_girls">{t.create.characterPairOptions.two_girls}</option>
                  <option value="two_boys">{t.create.characterPairOptions.two_boys}</option>
                  <option value="boy_to_girl">{t.create.characterPairOptions.boy_to_girl}</option>
                  <option value="girl_to_boy">{t.create.characterPairOptions.girl_to_boy}</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">
                  {t.create.senderGenderLabel}
                </label>
                <select
                  value={senderGender}
                  onChange={(e) => {
                    const v = e.target.value as typeof senderGender;
                    setSenderGender(v);
                    if (!customSenderActive && (v === 'female' || v === 'male' || v === 'non_binary')) {
                      setSenderSpec(
                        createDefaultCharacterSpec(
                          'sender',
                          v === 'female' ? 'feminine' : v === 'male' ? 'masculine' : 'neutral'
                        )
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
                >
                  <option value="unspecified">{t.create.genderOptions.unspecified}</option>
                  <option value="female">{t.create.genderOptions.female}</option>
                  <option value="male">{t.create.genderOptions.male}</option>
                  <option value="non_binary">{t.create.genderOptions.non_binary}</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">
                  {t.create.genderLabel}
                </label>
                <select
                  value={recipientGender}
                  onChange={(e) => {
                    const v = e.target.value as typeof recipientGender;
                    setRecipientGender(v);
                    if (!customRecipientActive && (v === 'female' || v === 'male' || v === 'non_binary')) {
                      setRecipientSpec(
                        createDefaultCharacterSpec(
                          'recipient',
                          v === 'female' ? 'feminine' : v === 'male' ? 'masculine' : 'neutral'
                        )
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
                >
                  <option value="unspecified">{t.create.genderOptions.unspecified}</option>
                  <option value="female">{t.create.genderOptions.female}</option>
                  <option value="male">{t.create.genderOptions.male}</option>
                  <option value="non_binary">{t.create.genderOptions.non_binary}</option>
                </select>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">{t.create.characterPairHint}</p>
          </div>

          {/* Interactive Photo Face Match & Custom Appearance / Dress / Hair Studio */}
          <div className="mt-4 rounded-2xl border border-amber-400/20 bg-black/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-amber-200">
                  Character Face Photos, Appearance, Hair & Dress Style
                </h3>
                <p className="text-[11px] text-stone-400">
                  Upload photos of Sender / Recipient to match their face & look, or customize hair, skin, outfit & glasses freely.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCharacterStudio(!showCharacterStudio)}
                className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-400/25"
              >
                {showCharacterStudio ? 'Hide Studio' : 'Upload Photos & Customize Look'}
              </button>
            </div>

            {showCharacterStudio && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <CharacterCustomizerSection
                  uiLanguage={uiLanguage}
                  recipientName={recipientName}
                  relationship={relationshipCategory === 'Custom' ? customRelationship : relationshipCategory}
                  occasion={occasionCategory === 'Custom' ? customOccasion : occasionCategory}
                  senderSpec={senderSpec}
                  recipientSpec={recipientSpec}
                  senderPhotoUrl={senderPhotoUrl}
                  recipientPhotoUrl={recipientPhotoUrl}
                  onSenderPhotoUrl={setSenderPhotoUrl}
                  onRecipientPhotoUrl={setRecipientPhotoUrl}
                  onSenderChange={(next) => {
                    setSenderSpec(next);
                    setCustomSenderActive(true);
                  }}
                  onRecipientChange={(next) => {
                    setRecipientSpec(next);
                    setCustomRecipientActive(true);
                  }}
                  onResetAll={() => {
                    setSenderSpec(
                      createDefaultCharacterSpec(
                        'sender',
                        senderGender === 'male' ? 'masculine' : 'feminine'
                      )
                    );
                    setRecipientSpec(
                      createDefaultCharacterSpec(
                        'recipient',
                        recipientGender === 'female' ? 'feminine' : 'masculine'
                      )
                    );
                    setCustomSenderActive(false);
                    setCustomRecipientActive(false);
                    setSenderPhotoUrl(null);
                    setRecipientPhotoUrl(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* Custom Incident & Action Instruction Description */}
          <div className="mt-5 rounded-2xl border border-amber-400/20 bg-black/30 p-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-sm font-medium text-amber-200">
                <Film className="h-4 w-4 shrink-0" />
                <span>{t.create.customActionLabel}</span>
              </label>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-stone-300">
                EN · தமிழ் · Tanglish
              </span>
            </div>
            <textarea
              rows={4}
              value={customActionInstructions}
              onChange={(e) => setCustomActionInstructions(e.target.value)}
              placeholder={t.create.customActionPlaceholder}
              className="w-full rounded-xl border border-white/15 bg-black/45 p-3.5 text-sm leading-relaxed text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-400/70"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-stone-400">{t.create.customActionHint}</p>
          </div>

          {/* Preview AI Emotion & Action Plan Button */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={handleAnalyzePreview}
              disabled={analyzingPreview}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>{analyzingPreview ? t.create.analyzingLabel : t.create.previewPlanBtn}</span>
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
                  {previewAnalysis.characterDNA && (
                    <span className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-emerald-200">
                      Cast: You ({previewAnalysis.characterDNA.sender.genderPresentation}) &{' '}
                      {recipientName || 'Recipient'} ({previewAnalysis.characterDNA.recipient.genderPresentation})
                    </span>
                  )}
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

              {/* Interpreted Incident & ₹0 Feasibility Warnings */}
              {previewAnalysis.instructionReport?.hasCustomInstructions && (
                <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-black/35 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-300">
                      Interpreted Scene Plan ({previewAnalysis.instructionReport.supportedCount} animated beats ·{' '}
                      {(editableStoryboard || previewAnalysis.storyboard || []).length} scenes)
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-300">
                    {previewAnalysis.instructionReport.interpretedSummary}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    {previewAnalysis.instructionReport.voiceLipSyncNote}
                  </p>
                  {(editableStoryboard || previewAnalysis.storyboard || []).some((b) => Boolean(b.dialogueText)) && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {(editableStoryboard || previewAnalysis.storyboard || [])
                        .filter((b) => Boolean(b.dialogueText))
                        .map((b, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-100"
                          >
                            <MessageSquareQuote className="h-3 w-3 text-amber-300" />
                            <span>
                              Scene {b.sceneIndex + 1} ·{' '}
                              {b.dialogueSpeaker === 'recipient' ? recipientName || 'Recipient' : 'You'}: “
                              {b.dialogueText}”
                            </span>
                          </span>
                        ))}
                    </div>
                  )}
                  {previewAnalysis.instructionReport.isAmbiguous &&
                    previewAnalysis.instructionReport.clarificationPrompt && (
                      <div className="flex items-start gap-2 rounded-lg border border-sky-400/30 bg-sky-500/10 p-2 text-[11px] text-sky-200">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{previewAnalysis.instructionReport.clarificationPrompt}</span>
                      </div>
                    )}
                  {previewAnalysis.instructionReport.warnings.length > 0 && (
                    <div className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-200">
                      {previewAnalysis.instructionReport.warnings.map((w, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Pre-Generation Editable Scene-by-Scene Timeline */}
              {editableStoryboard && editableStoryboard.length > 0 && (
                <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-amber-200">
                      Editable Action-by-Action Scene Plan ({editableStoryboard.length} scenes)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAnalyzePreview}
                        disabled={analyzingPreview}
                        className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-medium text-amber-200 hover:bg-amber-400/20 disabled:opacity-50"
                      >
                        Regenerate Plan from Text
                      </button>
                      <button
                        type="button"
                        onClick={addEditableBeat}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-200 hover:bg-emerald-400/20"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Scene</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2.5">
                    {editableStoryboard.map((beat, idx) => (
                      <div key={idx} className="rounded-xl border border-white/10 bg-black/45 p-3 text-[11px]">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-amber-200">
                            Scene {idx + 1} · {beat.phase}
                            {beat.sourceClause ? (
                              <span className="ml-2 font-normal text-stone-400">“{beat.sourceClause}”</span>
                            ) : null}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveEditableBeat(idx, -1)}
                              disabled={idx === 0}
                              className="rounded border border-white/10 p-1 text-stone-300 hover:bg-white/10 disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveEditableBeat(idx, 1)}
                              disabled={idx === editableStoryboard.length - 1}
                              className="rounded border border-white/10 p-1 text-stone-300 hover:bg-white/10 disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeEditableBeat(idx)}
                              disabled={editableStoryboard.length <= 1}
                              className="rounded border border-rose-500/20 p-1 text-rose-300 hover:bg-rose-500/15 disabled:opacity-30"
                              title="Remove scene"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-4">
                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Action</label>
                            <select
                              value={beat.characterAction}
                              onChange={(e) =>
                                updateEditableBeat(idx, { characterAction: e.target.value as CharacterActionType })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] text-white outline-none"
                            >
                              {CHAR_ACTION_OPTIONS.map((act) => (
                                <option key={act} value={act}>
                                  {t.characterActions[act]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Who Performs Action</label>
                            <select
                              value={beat.actorRole || 'both'}
                              onChange={(e) =>
                                updateEditableBeat(idx, { actorRole: e.target.value as SceneActorRole })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] text-white outline-none"
                            >
                              <option value="both">Both Characters</option>
                              <option value="sender_to_recipient">You → {recipientName || 'Recipient'}</option>
                              <option value="recipient_to_sender">{recipientName || 'Recipient'} → You</option>
                              <option value="sender">You Only</option>
                              <option value="recipient">{recipientName || 'Recipient'} Only</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Expression</label>
                            <select
                              value={beat.expression}
                              onChange={(e) =>
                                updateEditableBeat(idx, { expression: e.target.value as FacialExpressionType })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] capitalize text-white outline-none"
                            >
                              {EXPRESSION_OPTIONS.map((ex) => (
                                <option key={ex} value={ex}>
                                  {ex.replace(/_/g, ' ')}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Environment</label>
                            <select
                              value={beat.environment}
                              onChange={(e) =>
                                updateEditableBeat(idx, { environment: e.target.value as VisualEnvironment })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] text-white outline-none"
                            >
                              {ENVIRONMENT_OPTIONS.filter((env) => env !== 'auto').map((env) => (
                                <option key={env} value={env}>
                                  {t.environments[env as VisualEnvironment]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Camera Shot</label>
                            <select
                              value={beat.cameraShot}
                              onChange={(e) =>
                                updateEditableBeat(idx, { cameraShot: e.target.value as CameraShotType })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] text-white outline-none"
                            >
                              {CAMERA_SHOT_OPTIONS.map((cam) => (
                                <option key={cam} value={cam}>
                                  {t.cameraShots[cam]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Weather / VFX</label>
                            <select
                              value={beat.weatherEffect}
                              onChange={(e) =>
                                updateEditableBeat(idx, { weatherEffect: e.target.value as WeatherEffectType })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] capitalize text-white outline-none"
                            >
                              {WEATHER_EFFECT_OPTIONS.map((w) => (
                                <option key={w} value={w}>
                                  {w.replace(/_/g, ' ')}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Transition</label>
                            <select
                              value={beat.transitionIn || 'smooth_dissolve'}
                              onChange={(e) =>
                                updateEditableBeat(idx, { transitionIn: e.target.value as SceneTransitionType })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] text-white outline-none"
                            >
                              {TRANSITION_OPTIONS.map((tr) => (
                                <option key={tr} value={tr}>
                                  {t.transitions[tr]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-0.5 block text-[10px] text-stone-400">Speaker (Dialogue)</label>
                            <select
                              value={beat.dialogueSpeaker || 'sender'}
                              onChange={(e) =>
                                updateEditableBeat(idx, {
                                  dialogueSpeaker: e.target.value as 'sender' | 'recipient',
                                })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] text-white outline-none"
                            >
                              <option value="sender">You Speak</option>
                              <option value="recipient">{recipientName || 'Recipient'} Speaks</option>
                            </select>
                          </div>
                        </div>

                        <div className="mt-2">
                          <label className="mb-0.5 block text-[10px] text-stone-400">
                            Exact Spoken Dialogue Bubble (optional · kept separate from your Original Message)
                          </label>
                          <input
                            type="text"
                            value={beat.dialogueText || ''}
                            onChange={(e) =>
                              updateEditableBeat(idx, { dialogueText: e.target.value || undefined })
                            }
                            placeholder='e.g., "I am always here for you"'
                            className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 text-[11px] text-stone-100 outline-none focus:border-amber-400/60"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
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

          {/* Animated Character Pairing Selection (Fixes 2 Girls / 2 Boys / Custom Pairings!) */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3.5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-amber-200">
                  {t.create.characterPairLabel}
                </label>
                <select
                  value={
                    senderGender === 'female' && recipientGender === 'female'
                      ? 'two_girls'
                      : senderGender === 'male' && recipientGender === 'male'
                        ? 'two_boys'
                        : senderGender === 'male' && recipientGender === 'female'
                          ? 'boy_to_girl'
                          : senderGender === 'female' && recipientGender === 'male'
                            ? 'girl_to_boy'
                            : 'auto'
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === 'two_girls') {
                      setSenderGender('female');
                      setRecipientGender('female');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'feminine'));
                    } else if (v === 'two_boys') {
                      setSenderGender('male');
                      setRecipientGender('male');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'masculine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
                    } else if (v === 'boy_to_girl') {
                      setSenderGender('male');
                      setRecipientGender('female');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'masculine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'feminine'));
                    } else if (v === 'girl_to_boy') {
                      setSenderGender('female');
                      setRecipientGender('male');
                      if (!customSenderActive) setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
                      if (!customRecipientActive) setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
                    } else {
                      setSenderGender('unspecified');
                      setRecipientGender('unspecified');
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
                >
                  <option value="auto">{t.create.characterPairOptions.auto}</option>
                  <option value="two_girls">{t.create.characterPairOptions.two_girls}</option>
                  <option value="two_boys">{t.create.characterPairOptions.two_boys}</option>
                  <option value="boy_to_girl">{t.create.characterPairOptions.boy_to_girl}</option>
                  <option value="girl_to_boy">{t.create.characterPairOptions.girl_to_boy}</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">
                  {t.create.senderGenderLabel}
                </label>
                <select
                  value={senderGender}
                  onChange={(e) => {
                    const v = e.target.value as typeof senderGender;
                    setSenderGender(v);
                    if (!customSenderActive && (v === 'female' || v === 'male' || v === 'non_binary')) {
                      setSenderSpec(
                        createDefaultCharacterSpec(
                          'sender',
                          v === 'female' ? 'feminine' : v === 'male' ? 'masculine' : 'neutral'
                        )
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
                >
                  <option value="unspecified">{t.create.genderOptions.unspecified}</option>
                  <option value="female">{t.create.genderOptions.female}</option>
                  <option value="male">{t.create.genderOptions.male}</option>
                  <option value="non_binary">{t.create.genderOptions.non_binary}</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">
                  {t.create.genderLabel}
                </label>
                <select
                  value={recipientGender}
                  onChange={(e) => {
                    const v = e.target.value as typeof recipientGender;
                    setRecipientGender(v);
                    if (!customRecipientActive && (v === 'female' || v === 'male' || v === 'non_binary')) {
                      setRecipientSpec(
                        createDefaultCharacterSpec(
                          'recipient',
                          v === 'female' ? 'feminine' : v === 'male' ? 'masculine' : 'neutral'
                        )
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
                >
                  <option value="unspecified">{t.create.genderOptions.unspecified}</option>
                  <option value="female">{t.create.genderOptions.female}</option>
                  <option value="male">{t.create.genderOptions.male}</option>
                  <option value="non_binary">{t.create.genderOptions.non_binary}</option>
                </select>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-stone-400">{t.create.characterPairHint}</p>
          </div>

          {/* Interactive Photo Face Match & Custom Appearance / Dress / Hair Studio */}
          <div className="mt-4 rounded-2xl border border-amber-400/20 bg-black/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-amber-200">
                  Character Face Photos, Appearance, Hair & Dress Style
                </h3>
                <p className="text-[11px] text-stone-400">
                  Upload photos of Sender / Recipient to match their face & look, or customize hair, skin, outfit & glasses freely.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCharacterStudio(!showCharacterStudio)}
                className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-400/25"
              >
                {showCharacterStudio ? 'Hide Studio' : 'Upload Photos & Customize Look'}
              </button>
            </div>

            {showCharacterStudio && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <CharacterCustomizerSection
                  uiLanguage={uiLanguage}
                  recipientName={recipientName}
                  relationship={relationshipCategory === 'Custom' ? customRelationship : relationshipCategory}
                  occasion={occasionCategory === 'Custom' ? customOccasion : occasionCategory}
                  senderSpec={senderSpec}
                  recipientSpec={recipientSpec}
                  senderPhotoUrl={senderPhotoUrl}
                  recipientPhotoUrl={recipientPhotoUrl}
                  onSenderPhotoUrl={setSenderPhotoUrl}
                  onRecipientPhotoUrl={setRecipientPhotoUrl}
                  onSenderChange={(next) => {
                    setSenderSpec(next);
                    setCustomSenderActive(true);
                  }}
                  onRecipientChange={(next) => {
                    setRecipientSpec(next);
                    setCustomRecipientActive(true);
                  }}
                  onResetAll={() => {
                    setSenderSpec(
                      createDefaultCharacterSpec(
                        'sender',
                        senderGender === 'male' ? 'masculine' : 'feminine'
                      )
                    );
                    setRecipientSpec(
                      createDefaultCharacterSpec(
                        'recipient',
                        recipientGender === 'female' ? 'feminine' : 'masculine'
                      )
                    );
                    setCustomSenderActive(false);
                    setCustomRecipientActive(false);
                    setSenderPhotoUrl(null);
                    setRecipientPhotoUrl(null);
                  }}
                />
              </div>
            )}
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
