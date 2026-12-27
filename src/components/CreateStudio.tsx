import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  AnimationCategory,
  AnimationStyle,
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterVisualStyle,
  ColorPaletteId,
  CustomBackgroundConfig,
  CustomMusicConfig,
  DurationPreset,
  EmotionAnalysis,
  FacialExpressionType,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  OccasionType,
  PlatformPresetId,
  PurposeType,
  RelationshipType,
  SceneBeat,
  SceneTransitionType,
  SystemCapabilities,
  TypographyAnimation,
  TypographyColorTheme,
  TypographyFontStyle,
  TypographySizeScale,
  UILanguage,
  VideoDraftDTO,
  VideoFormat,
  VideoInputPayload,
  VideoQuality,
  VisualEnvironment,
  VoiceNarrationConfig,
  WeatherEffectType,
} from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import {
  analyzeMessage,
  deleteDraft,
  getAudioPreviewUrl,
  listDrafts,
  regenerateSingleScene,
  saveDraft,
} from '../api/client';
import { isBrowserWebCodecsAvailable } from '../utils/clientVideoRenderer';
import {
  CharacterCustomizerSection,
  createDefaultCharacterSpec,
} from './CharacterCustomizerCard';
import { VioletBlossom, LavenderSprig } from './VioletFloralBackdrop';
import { WizardProgressBar } from './wizard/WizardProgressBar';
import { Step1MessageBond } from './wizard/Step1MessageBond';
import { Step2Personalization } from './wizard/Step2Personalization';
import { Step4SceneTimeline } from './wizard/Step4SceneTimeline';
import { Step5MediaAudioSettings } from './wizard/Step5MediaAudioSettings';
import { Step6SummaryPreview } from './wizard/Step6SummaryPreview';
import { Step7GenerateConfirm } from './wizard/Step7GenerateConfirm';
import { DEFAULT_CUSTOM_BACKGROUND } from './wizard/BackgroundStudioPanel';
import { DEFAULT_CUSTOM_MUSIC } from './wizard/MusicStudioPanel';
import {
  computeSha256Hex,
  normalizeStoryboardFractions,
  PLATFORM_PRESETS,
  validateWizardStep,
  type MandatoryFieldKey,
} from './wizard/wizardConstants';

const LOCAL_AUTOSAVE_KEY = 'vidan_studio_draft_v1';

export const RELATIONSHIPS: RelationshipType[] = [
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

export const PURPOSES: PurposeType[] = [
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

export const OCCASIONS: OccasionType[] = [
  'Birthday',
  'Anniversary',
  'Proposal',
  'Valentine\u2019s Day',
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
  'Mother\u2019s Day',
  'Father\u2019s Day',
  'Festival',
  'Special Celebration',
  'Custom',
];

export const MUSIC_OPTIONS: Array<MusicTrackId | 'auto'> = [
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

export const ENVIRONMENT_OPTIONS: Array<VisualEnvironment | 'auto'> = [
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

export const STYLE_OPTIONS: Array<AnimationStyle | 'auto'> = [
  'auto',
  'romantic_cinematic',
  'emotional_storytelling',
  'fantasy_animation',
  'dreamy_atmosphere',
  'cartoon_animation',
  'anime_inspired',
  'realistic_3d',
  'watercolor_animation',
  'minimalist_animation',
  'traditional_indian_art',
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

export const PALETTE_OPTIONS: Array<ColorPaletteId | 'auto'> = [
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

export const LIGHTING_OPTIONS: Array<LightingMood | 'auto'> = [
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

export const ANIMATION_CATEGORY_OPTIONS: Array<AnimationCategory | 'auto'> = [
  'auto',
  '2d_cinematic',
  '3d_animation',
  'cinematic_hybrid',
];

export const CHARACTER_STYLE_OPTIONS: Array<CharacterVisualStyle | 'auto'> = [
  'auto',
  'stylized_3d',
  'illustrated_2d',
  'painterly_anime',
  'realistic_cinematic',
  'warm_storybook',
  'silhouette_poetic',
];

export const STORY_STRUCTURE_OPTIONS: Array<NarrativeStoryStructure | 'auto'> = [
  'auto',
  'visual_poetry',
  'short_film_arc',
  'character_journey',
  'cinematic_montage',
  'fantasy_odyssey',
];

export const FONT_STYLE_OPTIONS: TypographyFontStyle[] = [
  'romantic_serif',
  'elegant_cinema',
  'handwritten_script',
  'modern_clean',
  'bold_expressive',
];

export const FONT_SIZE_OPTIONS: TypographySizeScale[] = ['comfortable', 'large', 'cinema_xl'];

export const TEXT_COLOR_OPTIONS: TypographyColorTheme[] = [
  'auto_palette',
  'warm_gold_glow',
  'pure_ivory_contrast',
  'rose_petal_gradient',
  'ice_silver_glow',
];

export const TEXT_ANIMATION_OPTIONS: TypographyAnimation[] = [
  'cinematic_fade',
  'letter_by_letter',
  'line_slide_reveal',
  'soft_glow_bloom',
];

export const CHAR_ACTION_OPTIONS: CharacterActionType[] = [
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

export const EXPRESSION_OPTIONS: FacialExpressionType[] = [
  'smiling',
  'tender_gaze',
  'laughing',
  'touched_amazed',
  'teary_sad',
  'blissful_closed',
  'peaceful_calm',
];

export const CAMERA_SHOT_OPTIONS: CameraShotType[] = [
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

export const WEATHER_EFFECT_OPTIONS: WeatherEffectType[] = [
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

export const TRANSITION_OPTIONS: SceneTransitionType[] = [
  'smooth_dissolve',
  'stars_to_particles',
  'rain_to_blossoms',
  'light_iris_reveal',
  'portal_walkthrough',
  'petal_sweep',
  'golden_dissolve',
];

const DEFAULT_VOICE_CONFIG: VoiceNarrationConfig = {
  enabled: false,
  language: uiLanguageDefault(),
  gender: 'female',
  tone: 'warm',
  speed: 1.0,
  volume: 0.9,
  narrationSource: 'dialogues_only',
  customScript: '',
  enableLipSync: true,
};

function uiLanguageDefault(): 'en' | 'ta' {
  return 'en';
}

interface CreateStudioProps {
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onSubmitGeneration: (input: VideoInputPayload, sharePassword: string) => Promise<void>;
  resetSignal: number;
  initialEditDraft?: {
    draftId?: string;
    title?: string;
    stepIndex?: number;
    input: VideoInputPayload;
  } | null;
  onInitialEditConsumed?: () => void;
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
  initialEditDraft,
  onInitialEditConsumed,
}) => {
  const t = getI18n(uiLanguage);
  const webCodecsReady = isBrowserWebCodecsAvailable();

  // Wizard step state (0..6; step 7 launches GenerationView)
  const [currentStep, setCurrentStep] = useState(0);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<VideoDraftDTO[]>([]);
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  // Step 1 — Required Message & Bond
  const [videoTitle, setVideoTitle] = useState('');
  const [originalMessage, setOriginalMessage] = useState('');
  const [messageSha256, setMessageSha256] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [relationshipCategory, setRelationshipCategory] = useState<RelationshipType | ''>('');
  const [customRelationship, setCustomRelationship] = useState('');
  const [purposeCategory, setPurposeCategory] = useState<PurposeType | ''>('');
  const [customPurpose, setCustomPurpose] = useState('');
  const [occasionCategory, setOccasionCategory] = useState<OccasionType | ''>('');
  const [customOccasion, setCustomOccasion] = useState('');

  // Step 2 — Optional Personalization & Memories
  const [recipientAge, setRecipientAge] = useState('');
  const [senderGender, setSenderGender] = useState<'unspecified' | 'female' | 'male' | 'non_binary'>('unspecified');
  const [recipientGender, setRecipientGender] = useState<'unspecified' | 'female' | 'male' | 'non_binary'>('unspecified');
  const [appearanceOrCharacter, setAppearanceOrCharacter] = useState('');
  const [personalNicknames, setPersonalNicknames] = useState('');
  const [importantDates, setImportantDates] = useState('');
  const [favouritePlaces, setFavouritePlaces] = useState('');
  const [personalMemories, setPersonalMemories] = useState('');
  const [specialMoments, setSpecialMoments] = useState('');
  const [sharedExperiences, setSharedExperiences] = useState('');
  const [recipientSpecialDetails, setRecipientSpecialDetails] = useState('');
  const [extraPersonalContext, setExtraPersonalContext] = useState('');

  // Step 3 — Character Studio
  const [senderSpec, setSenderSpec] = useState<CharacterAppearanceSpec>(() =>
    createDefaultCharacterSpec('sender', 'feminine'),
  );
  const [recipientSpec, setRecipientSpec] = useState<CharacterAppearanceSpec>(() =>
    createDefaultCharacterSpec('recipient', 'masculine'),
  );
  const [customSenderActive, setCustomSenderActive] = useState(false);
  const [customRecipientActive, setCustomRecipientActive] = useState(false);
  const [senderPhotoUrl, setSenderPhotoUrl] = useState<string | null>(null);
  const [recipientPhotoUrl, setRecipientPhotoUrl] = useState<string | null>(null);

  // Step 4 — AI Story & Timeline
  const [customActionInstructions, setCustomActionInstructions] = useState('');
  const [editableStoryboard, setEditableStoryboard] = useState<SceneBeat[] | null>(null);

  // Step 5 — Visual Direction, Media, Audio & Voice
  const [platformPreset, setPlatformPreset] = useState<PlatformPresetId>('custom');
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
  const [format, setFormat] = useState<VideoFormat | 'auto'>('auto');
  const [quality, setQuality] = useState<VideoQuality | 'auto'>('auto');
  const [durationPreset, setDurationPreset] = useState<DurationPreset>('auto');
  const [durationMode, setDurationMode] = useState<'auto' | 'manual'>('auto');
  const [manualDuration, setManualDuration] = useState(20);
  const [musicTrack, setMusicTrack] = useState<MusicTrackId | 'auto'>('auto');
  const [musicVolume, setMusicVolume] = useState(0.75);
  const [musicFadeInSec, setMusicFadeInSec] = useState(0.8);
  const [musicFadeOutSec, setMusicFadeOutSec] = useState(1.2);
  const [includeSfx, setIncludeSfx] = useState(true);
  const [sfxVolume, setSfxVolume] = useState(0.65);
  const [voiceNarration, setVoiceNarration] = useState<VoiceNarrationConfig>(DEFAULT_VOICE_CONFIG);
  const [backgroundConfig, setBackgroundConfig] = useState<CustomBackgroundConfig>(DEFAULT_CUSTOM_BACKGROUND);
  const [musicConfig, setMusicConfig] = useState<CustomMusicConfig>(DEFAULT_CUSTOM_MUSIC);

  // Step 6 & 7 — Confirmation, Security & Validation
  const [sharePassword, setSharePassword] = useState('');
  const [previewAnalysis, setPreviewAnalysis] = useState<EmotionAnalysis | null>(null);
  const [analyzingPreview, setAnalyzingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<MandatoryFieldKey[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Audio preview ref & auto scene planning guard
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudio, setPlayingAudio] = useState(false);
  const skipAutosaveRef = useRef(false);
  const autoPlannedSigRef = useRef('');

  const stopAudioPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setPlayingAudio(false);
  };

  const resetPersonalizationSection = () => {
    setRecipientAge('');
    setSenderGender('unspecified');
    setRecipientGender('unspecified');
    setAppearanceOrCharacter('');
    setPersonalNicknames('');
    setImportantDates('');
    setFavouritePlaces('');
    setPersonalMemories('');
    setSpecialMoments('');
    setSharedExperiences('');
    setRecipientSpecialDetails('');
    setExtraPersonalContext('');
  };

  const resetMediaSection = () => {
    setPlatformPreset('custom');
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
    setFormat('auto');
    setQuality('auto');
    setDurationPreset('auto');
    setDurationMode('auto');
    setManualDuration(20);
    setMusicTrack('auto');
    setMusicVolume(0.75);
    setMusicFadeInSec(0.8);
    setMusicFadeOutSec(1.2);
    setIncludeSfx(true);
    setSfxVolume(0.65);
    setVoiceNarration(DEFAULT_VOICE_CONFIG);
    setBackgroundConfig(DEFAULT_CUSTOM_BACKGROUND);
    setMusicConfig(DEFAULT_CUSTOM_MUSIC);
    stopAudioPreview();
  };

  const resetFreshForm = () => {
    skipAutosaveRef.current = true;
    setCurrentStep(0);
    setActiveDraftId(null);
    setDraftSavedLabel(null);
    setVideoTitle('');
    setOriginalMessage('');
    setRecipientName('');
    setRelationshipCategory('');
    setCustomRelationship('');
    setPurposeCategory('');
    setCustomPurpose('');
    setOccasionCategory('');
    setCustomOccasion('');
    resetPersonalizationSection();
    setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
    setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
    setCustomSenderActive(false);
    setCustomRecipientActive(false);
    setSenderPhotoUrl(null);
    setRecipientPhotoUrl(null);
    setCustomActionInstructions('');
    setEditableStoryboard(null);
    resetMediaSection();
    setSharePassword('');
    setPreviewAnalysis(null);
    setError(null);
    setMissingFields([]);
    autoPlannedSigRef.current = '';
    try {
      localStorage.removeItem(LOCAL_AUTOSAVE_KEY);
    } catch {
      // ignore storage quota errors
    }
    setTimeout(() => {
      skipAutosaveRef.current = false;
    }, 300);
  };

  const hydrateFromPayload = (
    input: VideoInputPayload,
    options?: { draftId?: string | null; title?: string; stepIndex?: number },
  ) => {
    skipAutosaveRef.current = true;
    setActiveDraftId(options?.draftId || null);
    setVideoTitle(options?.title || input.optional?.videoTitle || '');
    setOriginalMessage(input.originalMessage || '');
    setRecipientName(input.recipientName || '');
    setRelationshipCategory(input.relationshipCategory || '');
    setCustomRelationship(input.relationshipCategory === 'Custom' ? input.relationship || '' : '');
    setPurposeCategory(input.purposeCategory || '');
    setCustomPurpose(input.purposeCategory === 'Custom' ? input.purpose || '' : '');
    setOccasionCategory(input.occasionCategory || '');
    setCustomOccasion(input.occasionCategory === 'Custom' ? input.occasion || '' : '');

    const opt = input.optional || {};
    setRecipientAge(opt.recipientAge || '');
    setSenderGender(opt.senderGender || 'unspecified');
    setRecipientGender(opt.recipientGender || 'unspecified');
    setAppearanceOrCharacter(opt.appearanceOrCharacter || '');
    setPersonalNicknames(opt.personalNicknames || '');
    setImportantDates(opt.importantDates || '');
    setFavouritePlaces(opt.favouritePlaces || '');
    setPersonalMemories(opt.personalMemories || '');
    setSpecialMoments(opt.specialMoments || '');
    setSharedExperiences(opt.sharedExperiences || '');
    setRecipientSpecialDetails(opt.recipientSpecialDetails || '');
    setExtraPersonalContext(opt.extraPersonalContext || '');

    setCustomActionInstructions(opt.customActionInstructions || '');
    setEditableStoryboard(
      opt.customStoryboardOverride && opt.customStoryboardOverride.length > 0
        ? opt.customStoryboardOverride.map((b) => ({ ...b }))
        : null,
    );

    if (opt.customCharacterDNA?.sender) {
      setSenderSpec(opt.customCharacterDNA.sender);
      setCustomSenderActive(true);
      setSenderPhotoUrl(opt.customCharacterDNA.sender.referencePhotoUrl || null);
    } else {
      setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
      setCustomSenderActive(false);
      setSenderPhotoUrl(null);
    }
    if (opt.customCharacterDNA?.recipient) {
      setRecipientSpec(opt.customCharacterDNA.recipient);
      setCustomRecipientActive(true);
      setRecipientPhotoUrl(opt.customCharacterDNA.recipient.referencePhotoUrl || null);
    } else {
      setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
      setCustomRecipientActive(false);
      setRecipientPhotoUrl(null);
    }

    setPlatformPreset(opt.platformPreset || 'custom');
    setPreferredVisualStyle(opt.preferredVisualStyle || 'auto');
    setPreferredEnvironment(opt.preferredEnvironment || 'auto');
    setPreferredPalette(opt.preferredPalette || 'auto');
    setPreferredLighting(opt.preferredLighting || 'auto');
    setPreferredAnimationCategory(opt.preferredAnimationCategory || 'auto');
    setPreferredCharacterStyle(opt.preferredCharacterStyle || 'auto');
    setPreferredStoryStructure(opt.preferredStoryStructure || 'auto');
    setPreferredFontStyle(opt.preferredTypography?.fontStyle || 'auto');
    setPreferredFontSizeScale(opt.preferredTypography?.fontSizeScale || 'large');
    setPreferredTextColor(opt.preferredTypography?.colorTheme || 'auto_palette');
    setPreferredTextAnimation(opt.preferredTypography?.textAnimation || 'cinematic_fade');

    setFormat(input.format || 'auto');
    setQuality(input.quality || 'auto');
    setDurationPreset(opt.durationPreset || (typeof input.durationSeconds === 'number' ? 'custom' : 'auto'));
    if (typeof input.durationSeconds === 'number') {
      setDurationMode('manual');
      setManualDuration(input.durationSeconds);
    } else {
      setDurationMode('auto');
    }

    setMusicTrack(input.musicTrack || 'auto');
    setMusicVolume(input.musicVolume ?? 0.75);
    setMusicFadeInSec(input.musicFadeInSec ?? 0.8);
    setMusicFadeOutSec(input.musicFadeOutSec ?? 1.2);
    setIncludeSfx(input.includeSfx !== false);
    setSfxVolume(input.sfxVolume ?? 0.65);
    setVoiceNarration(opt.voiceNarration || DEFAULT_VOICE_CONFIG);
    setBackgroundConfig(opt.backgroundConfig || DEFAULT_CUSTOM_BACKGROUND);
    setMusicConfig(opt.musicConfig || DEFAULT_CUSTOM_MUSIC);

    if (typeof options?.stepIndex === 'number' && options.stepIndex >= 0 && options.stepIndex <= 6) {
      const targetRestoredStep = options.stepIndex;
      const resolvedRel = input.relationshipCategory === 'Custom' ? input.relationship : input.relationshipCategory || input.relationship;
      const resolvedPur = input.purposeCategory === 'Custom' ? input.purpose : input.purposeCategory || input.purpose;
      const resolvedOcc = input.occasionCategory === 'Custom' ? input.occasion : input.occasionCategory || input.occasion;
      const restoredValid = validateWizardStep(0, {
        originalMessage: input.originalMessage || '',
        recipientName: input.recipientName || '',
        relationship: resolvedRel || '',
        purpose: resolvedPur || '',
        occasion: resolvedOcc || '',
        sharePassword: '',
        uiLanguage,
      }).valid;
      setCurrentStep(restoredValid ? targetRestoredStep : 0);
    }
    setError(null);
    setMissingFields([]);
    autoPlannedSigRef.current = '';
    setTimeout(() => {
      skipAutosaveRef.current = false;
    }, 300);
  };

  useEffect(() => {
    if (resetSignal > 0) {
      resetFreshForm();
    }
  }, [resetSignal]);

  // Apply explicit external draft/duplicate payload (e.g. from My Videos Library)
  useEffect(() => {
    if (!initialEditDraft) return;
    hydrateFromPayload(initialEditDraft.input, {
      draftId: initialEditDraft.draftId || null,
      title: initialEditDraft.title,
      stepIndex: initialEditDraft.stepIndex ?? 0,
    });
    onInitialEditConsumed?.();
  }, [initialEditDraft]);

  // Keep Step 1 clean and blank on initial page open (never auto-fill stale local drafts)
  useEffect(() => {
    if (initialEditDraft) return;
    try {
      localStorage.removeItem(LOCAL_AUTOSAVE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load cloud drafts when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setSavedDrafts([]);
      return;
    }
    listDrafts()
      .then((res) => setSavedDrafts(res.drafts || []))
      .catch(() => setSavedDrafts([]));
  }, [isAuthenticated]);

  // Compute real-time SHA-256 of verbatim message for lock verification
  useEffect(() => {
    let cancelled = false;
    if (!originalMessage) {
      setMessageSha256('');
      return;
    }
    computeSha256Hex(originalMessage).then((hex) => {
      if (!cancelled) setMessageSha256(hex);
    });
    return () => {
      cancelled = true;
    };
  }, [originalMessage]);

  const buildInputPayload = (includeStoryboardOverride = true): VideoInputPayload => {
    const resolvedRelationship =
      relationshipCategory === 'Custom' ? customRelationship.trim() : relationshipCategory;
    const resolvedPurpose = purposeCategory === 'Custom' ? customPurpose.trim() : purposeCategory;
    const resolvedOccasion = occasionCategory === 'Custom' ? customOccasion.trim() : occasionCategory;
    const normalizedOverride =
      includeStoryboardOverride && editableStoryboard && editableStoryboard.length > 0
        ? normalizeStoryboardFractions(editableStoryboard, true)
        : undefined;

    return {
      originalMessage, // Passed 100% verbatim—never trimmed or modified!
      recipientName: recipientName.trim(),
      relationship: resolvedRelationship,
      relationshipCategory: (relationshipCategory || 'Custom') as RelationshipType,
      purpose: resolvedPurpose,
      purposeCategory: (purposeCategory || 'Custom') as PurposeType,
      occasion: resolvedOccasion,
      occasionCategory: (occasionCategory || 'Custom') as OccasionType,
      optional: {
        videoTitle: videoTitle.trim() || undefined,
        recipientAge: recipientAge.trim() || undefined,
        senderGender,
        recipientGender,
        appearanceOrCharacter: appearanceOrCharacter.trim() || undefined,
        personalMemories: personalMemories.trim() || undefined,
        specialMoments: specialMoments.trim() || undefined,
        favouritePlaces: favouritePlaces.trim() || undefined,
        importantDates: importantDates.trim() || undefined,
        personalNicknames: personalNicknames.trim() || undefined,
        sharedExperiences: sharedExperiences.trim() || undefined,
        recipientSpecialDetails: recipientSpecialDetails.trim() || undefined,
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
        platformPreset,
        durationPreset,
        voiceNarration,
        backgroundConfig,
        musicConfig,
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
      musicFadeInSec,
      musicFadeOutSec,
      includeSfx,
      sfxVolume,
    };
  };

  // Automatic localStorage + debounced cloud draft persistence
  useEffect(() => {
    if (skipAutosaveRef.current) return;
    if (!originalMessage.trim() && !recipientName.trim() && !videoTitle.trim()) return;

    const payload = buildInputPayload(true);
    try {
      localStorage.setItem(
        LOCAL_AUTOSAVE_KEY,
        JSON.stringify({
          draftId: activeDraftId,
          title: videoTitle.trim(),
          stepIndex: currentStep,
          input: payload,
        }),
      );
      if (!isAuthenticated) {
        setDraftSavedLabel('Saved Locally');
      }
    } catch {
      // ignore local storage failures
    }

    if (!isAuthenticated) return;
    const timer = setTimeout(() => {
      saveDraft({
        id: activeDraftId || undefined,
        title: videoTitle.trim() || (recipientName.trim() ? `For ${recipientName.trim()}` : 'Untitled Draft'),
        stepIndex: currentStep,
        input: payload,
      })
        .then((res) => {
          setActiveDraftId(res.draft.id);
          setSavedDrafts((prev) => {
            const others = prev.filter((d) => d.id !== res.draft.id);
            return [res.draft, ...others];
          });
          setDraftSavedLabel('Cloud Draft Saved');
        })
        .catch(() => setDraftSavedLabel('Saved Locally'));
    }, 2400);

    return () => clearTimeout(timer);
  }, [
    originalMessage,
    recipientName,
    videoTitle,
    relationshipCategory,
    customRelationship,
    purposeCategory,
    customPurpose,
    occasionCategory,
    customOccasion,
    recipientAge,
    senderGender,
    recipientGender,
    appearanceOrCharacter,
    personalMemories,
    specialMoments,
    favouritePlaces,
    importantDates,
    personalNicknames,
    sharedExperiences,
    recipientSpecialDetails,
    extraPersonalContext,
    customActionInstructions,
    editableStoryboard,
    senderSpec,
    recipientSpec,
    customSenderActive,
    customRecipientActive,
    platformPreset,
    preferredVisualStyle,
    preferredEnvironment,
    preferredPalette,
    preferredLighting,
    preferredAnimationCategory,
    preferredCharacterStyle,
    preferredStoryStructure,
    preferredFontStyle,
    preferredFontSizeScale,
    preferredTextColor,
    preferredTextAnimation,
    format,
    quality,
    durationMode,
    manualDuration,
    durationPreset,
    musicTrack,
    musicVolume,
    musicFadeInSec,
    musicFadeOutSec,
    includeSfx,
    sfxVolume,
    voiceNarration,
    backgroundConfig,
    musicConfig,
    currentStep,
    isAuthenticated,
  ]);

  const handleSaveDraftNow = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSavingDraft(true);
    try {
      const res = await saveDraft({
        id: activeDraftId || undefined,
        title: videoTitle.trim() || (recipientName.trim() ? `For ${recipientName.trim()}` : 'Untitled Draft'),
        stepIndex: currentStep,
        input: buildInputPayload(true),
      });
      setActiveDraftId(res.draft.id);
      setSavedDrafts((prev) => [res.draft, ...prev.filter((d) => d.id !== res.draft.id)]);
      setDraftSavedLabel('Cloud Draft Saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save draft');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDeleteDraft = async (draftId: string) => {
    try {
      await deleteDraft(draftId);
      setSavedDrafts((prev) => prev.filter((d) => d.id !== draftId));
      if (activeDraftId === draftId) setActiveDraftId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete draft');
    }
  };

  const handleSelectPlatformPreset = (presetId: PlatformPresetId) => {
    setPlatformPreset(presetId);
    const meta = PLATFORM_PRESETS.find((p) => p.id === presetId);
    if (!meta || presetId === 'custom') return;
    if (meta.format) setFormat(meta.format);
    if (meta.quality) setQuality(meta.quality);
    if (meta.durationPreset) setDurationPreset(meta.durationPreset);
    if (meta.recommendedDuration) {
      setDurationMode('manual');
      setManualDuration(meta.recommendedDuration);
    }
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
    audioRef.current.src = getAudioPreviewUrl(targetTrack, musicVolume, {
      fadeInSec: musicFadeInSec,
      fadeOutSec: musicFadeOutSec,
      sfxVolume: includeSfx ? sfxVolume : 0,
    });
    audioRef.current.play().catch(() => setPlayingAudio(false));
    setPlayingAudio(true);
  };

  const getValidationSnapshot = () => {
    const resolvedRel =
      relationshipCategory === 'Custom' ? customRelationship.trim() : relationshipCategory;
    const resolvedPur = purposeCategory === 'Custom' ? customPurpose.trim() : purposeCategory;
    const resolvedOcc = occasionCategory === 'Custom' ? customOccasion.trim() : occasionCategory;
    return {
      originalMessage,
      recipientName: recipientName.trim(),
      relationship: resolvedRel,
      purpose: resolvedPur,
      occasion: resolvedOcc,
      sharePassword,
      uiLanguage,
    };
  };

  const runAnalyzePreview = async (silentAuto = false) => {
    if (!isAuthenticated) {
      if (!silentAuto) onRequireAuth();
      return;
    }
    const step1Check = validateWizardStep(0, getValidationSnapshot());
    if (!step1Check.valid) {
      if (!silentAuto) {
        setError(step1Check.message);
        setMissingFields(step1Check.missingFields);
      }
      return;
    }
    if (!silentAuto) {
      setError(null);
      setMissingFields([]);
    }
    const payload = buildInputPayload(false);
    setAnalyzingPreview(true);
    try {
      const res = await analyzeMessage(payload);
      setPreviewAnalysis(res.analysis);
      setEditableStoryboard(
        res.analysis.storyboard && res.analysis.storyboard.length > 0
          ? res.analysis.storyboard.map((b) => ({ ...b }))
          : null,
      );
    } catch (err) {
      if (!silentAuto) {
        setError(err instanceof Error ? err.message : 'Analysis failed');
      }
    } finally {
      setAnalyzingPreview(false);
    }
  };

  const handleAnalyzePreview = () => runAnalyzePreview(false);

  // Automatically invoke AI scene planning when entering Step 4 (Scenes) or Step 6 (Preview) if no custom scenes yet
  useEffect(() => {
    if (currentStep !== 3 && currentStep !== 5) return;
    if (!isAuthenticated || analyzingPreview) return;
    if (editableStoryboard && editableStoryboard.length > 0) return;
    const snap = getValidationSnapshot();
    if (!validateWizardStep(0, snap).valid) return;
    const sig = `${snap.originalMessage}::${snap.recipientName}::${snap.relationship}::${snap.purpose}::${snap.occasion}::${customActionInstructions}::${personalMemories}`;
    if (autoPlannedSigRef.current === sig) return;
    autoPlannedSigRef.current = sig;
    void runAnalyzePreview(true);
  }, [currentStep, isAuthenticated, editableStoryboard, analyzingPreview]);

  const handleRegenerateSingleScene = async (sceneIndex: number, existingBeat: SceneBeat): Promise<SceneBeat> => {
    if (!isAuthenticated) {
      onRequireAuth();
      return existingBeat;
    }
    const res = await regenerateSingleScene({
      input: buildInputPayload(true),
      existingBeat,
      sceneIndex,
    });
    return res.beat;
  };

  const handleStepNavigation = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx > 6 || targetIdx === currentStep) return;

    // Moving backward never blocks and preserves all entered fields cleanly
    if (targetIdx < currentStep) {
      setError(null);
      setMissingFields([]);
      setCurrentStep(targetIdx);
      return;
    }

    // Moving forward: validate current step ONLY, and never allow bypassing mandatory Step 1 fields
    const snap = getValidationSnapshot();
    const currentResult = validateWizardStep(currentStep, snap);
    if (!currentResult.valid) {
      setError(currentResult.message);
      setMissingFields(currentResult.missingFields);
      return;
    }
    const step1Check = validateWizardStep(0, snap);
    if (targetIdx > 0 && !step1Check.valid) {
      setError(step1Check.message);
      setMissingFields(step1Check.missingFields);
      setCurrentStep(0);
      return;
    }

    setError(null);
    setMissingFields([]);
    setCurrentStep(targetIdx);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMissingFields([]);

    // Step 7 final validation: validate both mandatory content AND share password security lock
    const snap = getValidationSnapshot();
    const finalValidation = validateWizardStep(6, snap);
    if (!finalValidation.valid) {
      setError(finalValidation.message);
      setMissingFields(finalValidation.missingFields);
      return;
    }

    if (backgroundConfig.mode === 'custom_image' && !backgroundConfig.assetKey) {
      setError('You selected "Upload My Background" but no image is uploaded yet. Please upload a JPG/PNG/WEBP image in Step 5 or switch to "Generate with AI".');
      return;
    }
    if (musicConfig.mode === 'custom_upload' && !musicConfig.assetKey) {
      setError('You selected "Upload My Own Music" but no audio file is uploaded yet. Please upload an MP3/WAV file in Step 5 or switch to "AI Recommended Music".');
      return;
    }

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    stopAudioPreview();

    const payload = buildInputPayload(true);
    setSubmitting(true);
    try {
      await onSubmitGeneration(payload, sharePassword);
      // Clear temporary localStorage autosave once generation officially starts
      try {
        localStorage.removeItem(LOCAL_AUTOSAVE_KEY);
      } catch {
        // ignore
      }
      if (activeDraftId) {
        deleteDraft(activeDraftId).catch(() => undefined);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start generation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Extravagant Royal Violet Hero Studio Banner */}
      <div className="relative mb-6 overflow-hidden rounded-3xl border border-violet-400/50 bg-gradient-to-br from-[#2e1065] via-[#4c1d95] to-[#6d28d9] p-6 text-white shadow-2xl shadow-violet-900/25 sm:p-8">
        <div className="pointer-events-none absolute -left-16 -top-16 h-60 w-60 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 -bottom-10 h-64 w-64 rounded-full bg-violet-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-4 -bottom-5 rotate-12 opacity-60 sm:right-3 sm:-bottom-3">
          <VioletBlossom className="h-28 w-28 drop-shadow-lg sm:h-36 sm:w-36" />
        </div>
        <div className="pointer-events-none absolute -bottom-6 right-20 -rotate-12 opacity-45 sm:right-32">
          <LavenderSprig className="h-28 w-16" />
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/40 bg-white/15 px-3.5 py-1 text-xs font-semibold text-violet-100 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {t.create.freshStartBadge}
          </span>
          <button
            type="button"
            onClick={resetFreshForm}
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-200/40 bg-white/15 px-3.5 py-1 text-xs font-medium text-violet-50 backdrop-blur-md transition hover:bg-white/25"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.create.newFreshBtn}
          </button>
        </div>

        <h1 className="relative z-10 mt-4 font-display text-3xl font-bold leading-tight text-white drop-shadow-sm sm:text-4xl">
          {t.create.heroTitle}
        </h1>
        <p className="relative z-10 mt-2 max-w-3xl text-sm leading-relaxed text-violet-100/90">
          {t.create.heroSubtitle}
        </p>

        <div className="relative z-10 mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-violet-100">
          <span className="rounded-full border border-violet-300/30 bg-white/10 px-3 py-1 backdrop-blur-sm">
            Photorealistic 3D Humans
          </span>
          <span className="rounded-full border border-violet-300/30 bg-white/10 px-3 py-1 backdrop-blur-sm">
            AI & Custom Photo Backgrounds
          </span>
          <span className="rounded-full border border-violet-300/30 bg-white/10 px-3 py-1 backdrop-blur-sm">
            Custom MP3/WAV + EN/TA Voice
          </span>
          <span className="rounded-full border border-violet-300/30 bg-white/10 px-3 py-1 backdrop-blur-sm">
            100% Exact Message Lock
          </span>
        </div>
      </div>

      <WizardProgressBar
        currentStep={currentStep}
        uiLanguage={uiLanguage}
        onSelectStep={handleStepNavigation}
        draftSavedLabel={draftSavedLabel}
        onSaveDraftNow={handleSaveDraftNow}
        savingDraft={savingDraft}
      />

      {error && (
        <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} className="space-y-6">
        {currentStep === 0 && (
          <Step1MessageBond
            t={t}
            uiLanguage={uiLanguage}
            videoTitle={videoTitle}
            onChangeVideoTitle={setVideoTitle}
            originalMessage={originalMessage}
            onChangeOriginalMessage={(v) => {
              setOriginalMessage(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'originalMessage'));
            }}
            messageSha256={messageSha256}
            recipientName={recipientName}
            onChangeRecipientName={(v) => {
              setRecipientName(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'recipientName'));
            }}
            relationshipCategory={relationshipCategory}
            onChangeRelationshipCategory={(v) => {
              setRelationshipCategory(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'relationship'));
            }}
            customRelationship={customRelationship}
            onChangeCustomRelationship={(v) => {
              setCustomRelationship(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'relationship'));
            }}
            purposeCategory={purposeCategory}
            onChangePurposeCategory={(v) => {
              setPurposeCategory(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'purpose'));
            }}
            customPurpose={customPurpose}
            onChangeCustomPurpose={(v) => {
              setCustomPurpose(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'purpose'));
            }}
            occasionCategory={occasionCategory}
            onChangeOccasionCategory={(v) => {
              setOccasionCategory(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'occasion'));
            }}
            customOccasion={customOccasion}
            onChangeCustomOccasion={(v) => {
              setCustomOccasion(v);
              setMissingFields((prev) => prev.filter((f) => f !== 'occasion'));
            }}
            relationships={RELATIONSHIPS}
            purposes={PURPOSES}
            occasions={OCCASIONS}
            savedDrafts={savedDrafts}
            onLoadDraft={(draft) =>
              hydrateFromPayload(draft.input, {
                draftId: draft.id,
                title: draft.title,
                stepIndex: draft.stepIndex,
              })
            }
            onDeleteDraft={handleDeleteDraft}
            missingFields={missingFields}
          />
        )}

        {currentStep === 1 && (
          <Step2Personalization
            t={t}
            uiLanguage={uiLanguage}
            senderGender={senderGender}
            onChangeSenderGender={setSenderGender}
            recipientGender={recipientGender}
            onChangeRecipientGender={setRecipientGender}
            recipientAge={recipientAge}
            onChangeRecipientAge={setRecipientAge}
            appearanceOrCharacter={appearanceOrCharacter}
            onChangeAppearanceOrCharacter={setAppearanceOrCharacter}
            personalNicknames={personalNicknames}
            onChangePersonalNicknames={setPersonalNicknames}
            importantDates={importantDates}
            onChangeImportantDates={setImportantDates}
            favouritePlaces={favouritePlaces}
            onChangeFavouritePlaces={setFavouritePlaces}
            personalMemories={personalMemories}
            onChangePersonalMemories={setPersonalMemories}
            specialMoments={specialMoments}
            onChangeSpecialMoments={setSpecialMoments}
            sharedExperiences={sharedExperiences}
            onChangeSharedExperiences={setSharedExperiences}
            recipientSpecialDetails={recipientSpecialDetails}
            onChangeRecipientSpecialDetails={setRecipientSpecialDetails}
            extraPersonalContext={extraPersonalContext}
            onChangeExtraPersonalContext={setExtraPersonalContext}
            onResetPersonalization={resetPersonalizationSection}
          />
        )}

        {currentStep === 2 && (
          <section className="rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-700" />
                <h2 className="text-base font-semibold text-[#261642]">
                  {uiLanguage === 'ta'
                    ? 'கதாபாத்திர வடிவமைப்பு (அனுப்புநர் & பெறுநர்)'
                    : 'Character Customization Studio (Sender & Recipient)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSenderSpec(createDefaultCharacterSpec('sender', 'feminine'));
                  setRecipientSpec(createDefaultCharacterSpec('recipient', 'masculine'));
                  setCustomSenderActive(false);
                  setCustomRecipientActive(false);
                  setSenderPhotoUrl(null);
                  setRecipientPhotoUrl(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#4a3470] hover:bg-violet-50"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Characters</span>
              </button>
            </div>
            <CharacterCustomizerSection
              uiLanguage={uiLanguage}
              recipientName={recipientName}
              relationship={
                relationshipCategory === 'Custom' ? customRelationship : relationshipCategory
              }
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
            />
          </section>
        )}

        {currentStep === 3 && (
          <Step4SceneTimeline
            t={t}
            uiLanguage={uiLanguage}
            customActionInstructions={customActionInstructions}
            onChangeCustomActionInstructions={setCustomActionInstructions}
            editableStoryboard={editableStoryboard}
            previewAnalysis={previewAnalysis}
            analyzingPreview={analyzingPreview}
            onAnalyzePreview={handleAnalyzePreview}
            onChangeStoryboard={setEditableStoryboard}
            onRegenerateSingleScene={handleRegenerateSingleScene}
            charActionOptions={CHAR_ACTION_OPTIONS}
            expressionOptions={EXPRESSION_OPTIONS}
            cameraShotOptions={CAMERA_SHOT_OPTIONS}
            environmentOptions={ENVIRONMENT_OPTIONS}
            lightingOptions={LIGHTING_OPTIONS}
            weatherEffectOptions={WEATHER_EFFECT_OPTIONS}
            transitionOptions={TRANSITION_OPTIONS}
          />
        )}

        {currentStep === 4 && (
          <Step5MediaAudioSettings
            t={t}
            uiLanguage={uiLanguage}
            capabilities={capabilities}
            isWebCodecsAvailable={webCodecsReady}
            previewAnalysis={previewAnalysis}
            originalMessage={originalMessage}
            platformPreset={platformPreset}
            onSelectPlatformPreset={handleSelectPlatformPreset}
            format={format}
            onChangeFormat={setFormat}
            quality={quality}
            onChangeQuality={setQuality}
            durationPreset={durationPreset}
            onChangeDurationPreset={setDurationPreset}
            durationMode={durationMode}
            onChangeDurationMode={setDurationMode}
            manualDuration={manualDuration}
            onChangeManualDuration={setManualDuration}
            preferredAnimationCategory={preferredAnimationCategory}
            onChangePreferredAnimationCategory={setPreferredAnimationCategory}
            animationCategoryOptions={ANIMATION_CATEGORY_OPTIONS}
            preferredCharacterStyle={preferredCharacterStyle}
            onChangePreferredCharacterStyle={setPreferredCharacterStyle}
            characterStyleOptions={CHARACTER_STYLE_OPTIONS}
            preferredStoryStructure={preferredStoryStructure}
            onChangePreferredStoryStructure={setPreferredStoryStructure}
            storyStructureOptions={STORY_STRUCTURE_OPTIONS}
            preferredEnvironment={preferredEnvironment}
            onChangePreferredEnvironment={setPreferredEnvironment}
            environmentOptions={ENVIRONMENT_OPTIONS}
            preferredVisualStyle={preferredVisualStyle}
            onChangePreferredVisualStyle={setPreferredVisualStyle}
            styleOptions={STYLE_OPTIONS}
            preferredPalette={preferredPalette}
            onChangePreferredPalette={setPreferredPalette}
            paletteOptions={PALETTE_OPTIONS}
            preferredLighting={preferredLighting}
            onChangePreferredLighting={setPreferredLighting}
            lightingOptions={LIGHTING_OPTIONS}
            preferredFontStyle={preferredFontStyle}
            onChangePreferredFontStyle={setPreferredFontStyle}
            fontStyleOptions={FONT_STYLE_OPTIONS}
            preferredFontSizeScale={preferredFontSizeScale}
            onChangePreferredFontSizeScale={setPreferredFontSizeScale}
            fontSizeOptions={FONT_SIZE_OPTIONS}
            preferredTextColor={preferredTextColor}
            onChangePreferredTextColor={setPreferredTextColor}
            textColorOptions={TEXT_COLOR_OPTIONS}
            preferredTextAnimation={preferredTextAnimation}
            onChangePreferredTextAnimation={setPreferredTextAnimation}
            textAnimationOptions={TEXT_ANIMATION_OPTIONS}
            musicTrack={musicTrack}
            onChangeMusicTrack={setMusicTrack}
            musicOptions={MUSIC_OPTIONS}
            musicVolume={musicVolume}
            onChangeMusicVolume={setMusicVolume}
            musicFadeInSec={musicFadeInSec}
            onChangeMusicFadeInSec={setMusicFadeInSec}
            musicFadeOutSec={musicFadeOutSec}
            onChangeMusicFadeOutSec={setMusicFadeOutSec}
            includeSfx={includeSfx}
            onChangeIncludeSfx={setIncludeSfx}
            sfxVolume={sfxVolume}
            onChangeSfxVolume={setSfxVolume}
            playingAudio={playingAudio}
            onToggleAudioPreview={handleToggleAudioPreview}
            voiceNarration={voiceNarration}
            onChangeVoiceNarration={setVoiceNarration}
            backgroundConfig={backgroundConfig}
            onChangeBackgroundConfig={setBackgroundConfig}
            musicConfig={musicConfig}
            onChangeMusicConfig={setMusicConfig}
            isAuthenticated={isAuthenticated}
            onRequireAuth={onRequireAuth}
            onResetMediaSection={resetMediaSection}
          />
        )}

        {currentStep === 5 && (
          <Step6SummaryPreview
            t={t}
            uiLanguage={uiLanguage}
            payload={buildInputPayload(true)}
            analysis={previewAnalysis}
            analyzingPreview={analyzingPreview}
            onRefreshAnalysis={handleAnalyzePreview}
            messageSha256={messageSha256}
            isWebCodecsAvailable={webCodecsReady}
            onJumpToStep={handleStepNavigation}
          />
        )}

        {currentStep === 6 && (
          <Step7GenerateConfirm
            t={t}
            uiLanguage={uiLanguage}
            payload={buildInputPayload(true)}
            analysis={previewAnalysis}
            messageSha256={messageSha256}
            isWebCodecsAvailable={webCodecsReady}
            isAuthenticated={isAuthenticated}
            sharePassword={sharePassword}
            onChangeSharePassword={(pw) => {
              setSharePassword(pw);
              setMissingFields((prev) => prev.filter((f) => f !== 'sharePassword'));
            }}
            onGeneratePassphrase={() => {
              setSharePassword(generatePassphrase());
              setMissingFields((prev) => prev.filter((f) => f !== 'sharePassword'));
            }}
            submitting={submitting}
            missingFields={missingFields}
            onJumpToStep={handleStepNavigation}
          />
        )}

        {/* Bottom Wizard Navigation Footer */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-300/80 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-md">
          <button
            type="button"
            disabled={currentStep === 0}
            onClick={() => handleStepNavigation(currentStep - 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-4 py-2 text-xs font-semibold text-[#261642] transition hover:bg-violet-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{uiLanguage === 'ta' ? 'முந்தைய படி' : 'Previous'}</span>
          </button>

          <span className="text-xs font-medium text-[#6b5392]">
            {currentStep < 6
              ? uiLanguage === 'ta'
                ? 'தானாக சேமிக்கப்படுகிறது'
                : 'Auto-saved'
              : uiLanguage === 'ta'
                ? 'உருவாக்கத் தயார்'
                : 'Ready to render'}
          </span>

          {currentStep < 6 ? (
            <button
              type="button"
              onClick={() => handleStepNavigation(currentStep + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#9333ea] px-5 py-2 text-xs font-bold text-white shadow-md shadow-violet-500/20 transition hover:brightness-105"
            >
              <span>{uiLanguage === 'ta' ? 'அடுத்த படி' : 'Next Step'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="text-xs font-semibold text-violet-900">
              {uiLanguage === 'ta' ? 'கடவுச்சொல் இட்டு தொடங்கவும் 👆' : 'Confirm above to generate'}
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
