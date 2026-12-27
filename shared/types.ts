export type UILanguage = 'en' | 'ta';

export type VideoFormat = '9:16' | '16:9' | '1:1' | '4:5';
export type VideoQuality = '720p' | '1080p' | '4k';
export type PlatformPresetId = 'custom' | 'youtube' | 'instagram_reels' | 'instagram_stories' | 'whatsapp_status' | 'facebook';
export type DurationPreset = 'auto' | 'short' | 'medium' | 'long' | 'custom';

export type RelationshipType =
  | 'Partner'
  | 'Lover'
  | 'Husband'
  | 'Wife'
  | 'Boyfriend'
  | 'Girlfriend'
  | 'Best friend'
  | 'Friend'
  | 'Mother'
  | 'Father'
  | 'Brother'
  | 'Sister'
  | 'Son'
  | 'Daughter'
  | 'Relative'
  | 'Colleague'
  | 'Teacher'
  | 'Someone special'
  | 'Custom'
  | 'Lover / Partner'
  | 'Husband / Wife'
  | 'Boyfriend / Girlfriend'
  | 'Mother / Father'
  | 'Brother / Sister'
  | 'Son / Daughter';

export type PurposeType =
  | 'Birthday wish'
  | 'Love confession'
  | 'Missing someone'
  | 'Apology'
  | 'Thank you'
  | 'Anniversary'
  | 'Motivation'
  | 'Farewell'
  | 'Expressing feelings'
  | 'Friendship'
  | 'Custom';

export type OccasionType =
  | 'Birthday'
  | 'Anniversary'
  | 'Proposal'
  | 'Valentine’s Day'
  | 'Romantic Moment'
  | 'Just Because'
  | 'Long Distance'
  | 'Missing You'
  | 'Apology'
  | 'Reconciliation'
  | 'Appreciation'
  | 'Graduation'
  | 'Milestone'
  | 'Farewell'
  | 'New Chapter'
  | 'Friendship Day'
  | 'Mother’s Day'
  | 'Father’s Day'
  | 'Festival'
  | 'Special Celebration'
  | 'Custom'
  | 'Valentine / Romantic Moment'
  | 'Just Because / Random Day'
  | 'Long Distance / Missing You'
  | 'Apology / Reconciliation'
  | 'Gratitude / Appreciation'
  | 'Graduation / Milestone'
  | 'Farewell / New Chapter'
  | 'Mother’s / Father’s Day'
  | 'Festival / Celebration';

export type EmotionCategory =
  | 'love_romance'
  | 'missing_someone'
  | 'happiness'
  | 'sadness'
  | 'loneliness'
  | 'heartbreak'
  | 'anger'
  | 'gratitude'
  | 'apology'
  | 'forgiveness'
  | 'hope'
  | 'motivation'
  | 'nostalgia'
  | 'friendship'
  | 'peace'
  | 'celebration'
  | 'mixed_emotions';

export type VisualEnvironment =
  | 'starry_shoreline'
  | 'lantern_dusk'
  | 'cherry_blossom_breeze'
  | 'rainy_window'
  | 'golden_meadow'
  | 'aurora_summit'
  | 'festive_sparkle'
  | 'candlelight_garden'
  | 'mountain_temple_dawn'
  | 'firefly_bamboo_forest'
  | 'monsoon_rooftop'
  | 'cosmic_nebula_dream'
  | 'emerald_waterfall'
  | 'rainy_neon_street'
  | 'fantasy_kingdom'
  | 'sunlit_beach'
  | 'cozy_indoor_window'
  | 'futuristic_skyline';

export type AnimationStyle =
  | 'cinematic_watercolor'
  | 'studio_dusk'
  | 'celestial_glow'
  | 'minimalist_gold'
  | 'luminous_vector'
  | 'velvet_film_grain'
  | 'dreamy_heart_bokeh'
  | 'royal_filigree_frame'
  | 'petal_storm_romance'
  | 'romantic_cinematic'
  | 'emotional_storytelling'
  | 'fantasy_animation'
  | 'dreamy_atmosphere'
  | 'cartoon_animation'
  | 'anime_inspired'
  | 'realistic_3d'
  | 'watercolor_animation'
  | 'minimalist_animation'
  | 'traditional_indian_art';

export type ColorPaletteId =
  | 'rose_amber'
  | 'midnight_sapphire'
  | 'emerald_mist'
  | 'golden_honey'
  | 'violet_twilight'
  | 'crimson_sunset'
  | 'peach_blossom'
  | 'royal_burgundy'
  | 'ocean_bioluminescent'
  | 'ivory_champagne'
  | 'sunlit_sky_azure'
  | 'spring_pastel_bloom'
  | 'cyber_neon_indigo'
  | 'hearth_amber_home';

export type LightingMood =
  | 'candlelight_warm'
  | 'moonlit_silver'
  | 'golden_hour'
  | 'soft_rain_overcast'
  | 'festive_radiant'
  | 'neon_twilight_flare'
  | 'prism_rainbow_mist'
  | 'firefly_ambient'
  | 'dramatic_spotlight';

export type MusicTrackId =
  | 'moonlit_piano'
  | 'velvet_romance'
  | 'golden_dawn_acoustic'
  | 'rain_ocean_sanctuary'
  | 'starlight_celebration'
  | 'sacred_dusk_violin'
  | 'eternal_proposal_harp'
  | 'lofi_twilight_chill'
  | 'flute_breeze_serenade'
  | 'grand_cinema_orchestra'
  | 'none';

export type AnimationCategory = '2d_cinematic' | '3d_animation' | 'cinematic_hybrid';

export type CharacterVisualStyle =
  | 'realistic_cinematic'
  | 'stylized_3d'
  | 'illustrated_2d'
  | 'painterly_anime'
  | 'warm_storybook'
  | 'silhouette_poetic';

export type NarrativeStoryStructure =
  | 'visual_poetry'
  | 'short_film_arc'
  | 'character_journey'
  | 'cinematic_montage'
  | 'fantasy_odyssey';

export type SceneTransitionType =
  | 'smooth_dissolve'
  | 'stars_to_particles'
  | 'rain_to_blossoms'
  | 'light_iris_reveal'
  | 'portal_walkthrough'
  | 'petal_sweep'
  | 'golden_dissolve';

export type CameraShotType =
  | 'wide_establishing'
  | 'medium_two_shot'
  | 'tracking_side'
  | 'dolly_push_in'
  | 'emotional_closeup'
  | 'extreme_closeup'
  | 'follow_character'
  | 'gentle_orbit'
  | 'low_angle_hero'
  | 'pan_horizon';

export type CharacterActionType =
  | 'walking_in'
  | 'running_towards'
  | 'standing_gaze'
  | 'looking_at_partner'
  | 'looking_back'
  | 'holding_hands'
  | 'hugging'
  | 'patting_head'
  | 'talking_dialogue'
  | 'dancing_sway'
  | 'sitting_together'
  | 'turning_around'
  | 'kneeling_proposal'
  | 'romantic_kiss'
  | 'waving_celebrating'
  | 'comfort_shoulder'
  | 'crying_comfort';

export type SceneActorRole =
  | 'both'
  | 'sender'
  | 'recipient'
  | 'sender_to_recipient'
  | 'recipient_to_sender';

export interface InstructionFeasibilityReport {
  hasCustomInstructions: boolean;
  interpretedSummary: string;
  isAmbiguous: boolean;
  clarificationPrompt?: string;
  supportedCount: number;
  warnings: string[];
  voiceLipSyncNote: string;
}

export type FacialExpressionType =
  | 'smiling'
  | 'tender_gaze'
  | 'laughing'
  | 'touched_amazed'
  | 'teary_sad'
  | 'blissful_closed'
  | 'peaceful_calm';

export type WeatherEffectType =
  | 'stars_glow'
  | 'rain_puddles'
  | 'snowflakes'
  | 'sakura_petals'
  | 'floating_lanterns'
  | 'fireflies'
  | 'golden_embers'
  | 'clouds_godrays'
  | 'fireworks';

export type TypographyFontStyle =
  | 'elegant_cinema'
  | 'modern_clean'
  | 'handwritten_script'
  | 'romantic_serif'
  | 'bold_expressive';

export type TypographySizeScale = 'comfortable' | 'large' | 'cinema_xl';

export type TypographyColorTheme =
  | 'auto_palette'
  | 'warm_gold_glow'
  | 'pure_ivory_contrast'
  | 'rose_petal_gradient'
  | 'ice_silver_glow';

export type TypographyAnimation =
  | 'cinematic_fade'
  | 'letter_by_letter'
  | 'line_slide_reveal'
  | 'soft_glow_bloom';

export interface TypographyConfig {
  fontStyle: TypographyFontStyle;
  fontSizeScale: TypographySizeScale;
  colorTheme: TypographyColorTheme;
  textAnimation: TypographyAnimation;
}

export interface CharacterAppearanceSpec {
  role: 'sender' | 'recipient';
  genderPresentation: 'feminine' | 'masculine' | 'neutral';
  skinToneHex: string;
  skinShadowHex: string;
  hairStyle:
    | 'long_flowing'
    | 'braided_waves'
    | 'ponytail_chic'
    | 'curly_bob'
    | 'short_tapered'
    | 'side_parted'
    | 'messy_waves'
    | 'afro_curls'
    | 'blunt_bob_bangs'
    | 'straight_bangs'
    | 'inverted_bob'
    | 'sleek_bob'
    | 'textured_crop'
    | 'shaggy_layers';
  hairColorHex: string;
  outfitStyle:
    | 'flowing_dress'
    | 'midi_halter_dress'
    | 'traditional_saree'
    | 'bodice_skirt'
    | 'female_business_suit'
    | 'casual_knit'
    | 'tailored_coat'
    | 'casual_suit'
    | 'smart_polo_pants'
    | 'festive_kurta'
    | 'hoodie_casual'
    | 'casual_tee_pants'
    | 'lace_ruffle_dress'
    | 'tiered_ethnic_dress'
    | 'evening_gown'
    | 'modern_jacket_suit'
    | 'streetwear_casual'
    | 'turtleneck_skirt'
    | 'festive_sherwani';
  outfitPrimaryHex: string;
  outfitAccentHex: string;
  eyeColorHex: string;
  hasGlasses: boolean;
  ageScale: number;
  ageYears?: number;
  stubbleAmount?: number;
  eyebrowHeight?: number;
  eyewearStyle?: 'none' | 'black_frames' | 'red_frames' | 'half_rim' | 'rimless' | 'round_tinted';
  hatStyle?: 'none' | 'fedora' | 'fedora_tilted' | 'cloche';
  beardStyle?: 'none' | 'stubble' | 'short_beard' | 'goatee' | 'moustache';
  defaultExpression?: FacialExpressionType | 'auto';
  poseStyle?: 'auto' | 'standing_warm' | 'close_affectionate' | 'relaxed_casual' | 'graceful_formal';
  animationPreference?: 'auto' | 'gentle_subtle' | 'expressive_dynamic' | 'story_focused';
  presetId?: string;
  faceModifiers?: Record<string, number>;
  facePhotoPatchUrl?: string;
  referencePhotoUrl?: string;
  lockedFromPhoto?: boolean;
}

export interface CharacterIdentityDNA {
  consistencySeed: number;
  sender: CharacterAppearanceSpec;
  recipient: CharacterAppearanceSpec;
}

export type MusicSourceMode = 'ai_recommended' | 'custom_upload';

export interface CustomMusicConfig {
  mode: MusicSourceMode;
  assetKey?: string;
  fileName?: string;
  mimeType?: string;
  originalDurationSec?: number;
  fileSizeBytes?: number;
  trimStartSec: number;
  trimEndSec?: number;
  loopIfShorter: boolean;
  duckingForNarration: boolean;
}

export type BackgroundMode = 'ai_auto' | 'custom_image';
export type BackgroundFitMode = 'cover' | 'contain' | 'fill';

export interface CustomBackgroundConfig {
  mode: BackgroundMode;
  assetKey?: string;
  fileName?: string;
  mimeType?: string;
  width?: number;
  height?: number;
  fitMode: BackgroundFitMode;
  zoom: number;
  offsetX: number;
  offsetY: number;
  blurAmount?: number;
  ambientBlend?: number;
  perSceneOverrides?: Record<number, {
    fitMode?: BackgroundFitMode;
    zoom?: number;
    offsetX?: number;
    offsetY?: number;
  }>;
}

export interface SceneBeat {
  sceneIndex: number;
  phase: 'beginning' | 'middle' | 'climax' | 'ending';
  startFraction: number;
  endFraction: number;
  environment: VisualEnvironment;
  lighting: LightingMood;
  cameraShot: CameraShotType;
  characterAction: CharacterActionType;
  expression: FacialExpressionType;
  weatherEffect: WeatherEffectType;
  transitionIn?: SceneTransitionType;
  storyCaptionHint: string;
  actorRole?: SceneActorRole;
  dialogueSpeaker?: 'sender' | 'recipient';
  dialogueText?: string;
  sourceClause?: string;
  backgroundMode?: BackgroundMode;
}

export interface VideoQualityReport {
  passed: boolean;
  originalMessageExactMatch: boolean;
  segmentsRenderedCount: number;
  framesRendered: number;
  nonEmptyMotionVerified: boolean;
  animationEngineUsed: '2d_canvas' | '3d_webgl_composite';
  mp4SizeBytes: number;
  notes: string[];
  validatedAt: string;
}

export interface VoiceNarrationConfig {
  enabled: boolean;
  language: 'en' | 'ta';
  gender: 'female' | 'male';
  tone: 'warm' | 'gentle' | 'romantic' | 'inspirational' | 'calm';
  speed: number;
  volume: number;
  narrationSource: 'dialogues_only' | 'custom_script' | 'browser_preview';
  customScript?: string;
  enableLipSync: boolean;
}

export interface VoiceCapabilities {
  serverSynthesisAvailable: boolean;
  providerLabel: string;
  supportedLanguages: Array<'en' | 'ta'>;
  browserPreviewSupported: boolean;
  note: string;
}

export interface OptionalPersonalization {
  recipientAge?: string;
  senderGender?: 'unspecified' | 'female' | 'male' | 'non_binary';
  recipientGender?: 'unspecified' | 'female' | 'male' | 'non_binary';
  appearanceOrCharacter?: string;
  personalMemories?: string;
  specialMoments?: string;
  favouritePlaces?: string;
  importantDates?: string;
  personalNicknames?: string;
  sharedExperiences?: string;
  recipientSpecialDetails?: string;
  videoTitle?: string;
  platformPreset?: PlatformPresetId;
  durationPreset?: DurationPreset;
  preferredVisualStyle?: AnimationStyle | 'auto';
  preferredEnvironment?: VisualEnvironment | 'auto';
  preferredPalette?: ColorPaletteId | 'auto';
  preferredLighting?: LightingMood | 'auto';
  preferredAnimationCategory?: AnimationCategory | 'auto';
  preferredCharacterStyle?: CharacterVisualStyle | 'auto';
  preferredStoryStructure?: NarrativeStoryStructure | 'auto';
  preferredTypography?: Partial<TypographyConfig>;
  customActionInstructions?: string;
  customStoryboardOverride?: SceneBeat[];
  customCharacterDNA?: {
    sender?: CharacterAppearanceSpec;
    recipient?: CharacterAppearanceSpec;
  };
  voiceNarration?: VoiceNarrationConfig;
  backgroundConfig?: CustomBackgroundConfig;
  musicConfig?: CustomMusicConfig;
  extraPersonalContext?: string;
}

export interface VideoInputPayload {
  originalMessage: string;
  recipientName: string;
  relationship: string;
  relationshipCategory: RelationshipType;
  purpose: string;
  purposeCategory: PurposeType;
  occasion: string;
  occasionCategory: OccasionType;
  optional: OptionalPersonalization;
  uiLanguage: UILanguage;
  format?: VideoFormat | 'auto';
  quality?: VideoQuality | 'auto';
  durationSeconds?: number | 'auto';
  musicTrack?: MusicTrackId | 'auto';
  musicVolume?: number; // 0..1
  musicFadeInSec?: number;
  musicFadeOutSec?: number;
  includeSfx?: boolean;
  sfxVolume?: number;
}

export interface MessageSegment {
  index: number;
  raw: string;       // Exact slice so segments.map(s => s.raw).join('') === originalMessage
  display: string;   // Exact slice trimmed ONLY visually if desired? NO: we preserve exact internal content; see messageIntegrity.ts
  startOffset: number;
  endOffset: number;
  weight: number;
}

export interface EmotionScore {
  emotion: EmotionCategory;
  score: number;
}

export interface EmotionAnalysis {
  primaryEmotion: EmotionCategory;
  secondaryEmotion: EmotionCategory | null;
  allScores: EmotionScore[];
  isMixed: boolean;
  emotionalArc: 'steady_warm' | 'bittersweet_lift' | 'melancholic_deep' | 'apology_to_hope' | 'joyful_crescendo' | 'calm_reflective';
  intensity: number; // 0.1 to 1.0
  detectedScripts: Array<'english' | 'tamil' | 'tanglish' | 'emoji'>;
  relationshipDynamic: 'romantic_intimacy' | 'platonic_companionship' | 'familial_warmth' | 'respectful_gratitude' | 'distant_longing' | 'celebratory_bond';
  contextSummaryEn: string;
  contextSummaryTa: string;
  recommendedEnvironment: VisualEnvironment;
  recommendedAnimationStyle: AnimationStyle;
  recommendedPalette: ColorPaletteId;
  recommendedLighting: LightingMood;
  recommendedMusic: MusicTrackId;
  recommendedAnimationCategory?: AnimationCategory;
  recommendedCharacterStyle?: CharacterVisualStyle;
  recommendedStoryStructure?: NarrativeStoryStructure;
  creativeConceptNote?: string;
  recommendedTypography?: TypographyConfig;
  characterDNA?: CharacterIdentityDNA;
  storyboard?: SceneBeat[];
  instructionReport?: InstructionFeasibilityReport;
  recommendedFormat: VideoFormat;
  recommendedQuality: VideoQuality;
  recommendedDurationSeconds: number;
  welcomeMessageEn: string;
  welcomeMessageTa: string;
  closingLineEn: string;
  closingLineTa: string;
  engineSource: 'built_in_contextual_nlp' | 'ollama_local' | 'byo_free_llm';
}

export interface SceneVisualSettings {
  format: VideoFormat;
  quality: VideoQuality;
  durationSeconds: number;
  fps: number;
  environment: VisualEnvironment;
  animationStyle: AnimationStyle;
  palette: ColorPaletteId;
  lighting: LightingMood;
  musicTrack: MusicTrackId;
  musicVolume: number;
  musicFadeInSec?: number;
  musicFadeOutSec?: number;
  includeSfx: boolean;
  sfxVolume?: number;
  seed: number;
  animationCategory?: AnimationCategory;
  characterStyle?: CharacterVisualStyle;
  storyStructure?: NarrativeStoryStructure;
  typography?: TypographyConfig;
  characterDNA?: CharacterIdentityDNA;
  storyboard?: SceneBeat[];
  instructionReport?: InstructionFeasibilityReport;
  voiceNarration?: VoiceNarrationConfig;
  backgroundConfig?: CustomBackgroundConfig;
  musicConfig?: CustomMusicConfig;
  lipSyncFrames?: number[];
}

export interface IntegrityVerification {
  originalMessageSha256: string;
  segmentsReconstructedMatch: boolean;
  endingTextExactMatch: boolean;
  renderedSegmentsCount: number;
  verifiedAt: string;
  qualityReport?: VideoQualityReport;
}

export interface RenderPlan {
  videoId: string;
  versionNumber: number;
  versionLabel: string;
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  segments: MessageSegment[];
  originalMessageSha256: string;
}

export interface RenderJobStatus {
  jobId: string;
  videoId: string;
  status: 'queued' | 'analyzing' | 'synthesizing_audio' | 'rendering_frames' | 'encoding_video' | 'verifying_integrity' | 'uploading' | 'completed' | 'failed';
  progressPercent: number;
  stageLabel: string;
  currentFrame?: number;
  totalFrames?: number;
  error?: string;
  retryable?: boolean;
  versionId?: string;
}

export interface VideoVersionDTO {
  id: string;
  videoId: string;
  versionNumber: number;
  versionLabel: string;
  settings: SceneVisualSettings;
  analysis: EmotionAnalysis;
  integrity: IntegrityVerification;
  fileSizeBytes: number;
  durationSeconds: number;
  width: number;
  height: number;
  createdAt: string;
  isActive: boolean;
}

export interface VideoDraftDTO {
  id: string;
  title: string;
  stepIndex: number;
  input: VideoInputPayload;
  createdAt: string;
  updatedAt: string;
}

export interface ShareAccessLogDTO {
  id: string;
  eventType: 'unlocked' | 'failed_password' | 'downloaded';
  ipFingerprint: string;
  userAgentHint: string;
  createdAt: string;
}

export interface VideoRecordDTO {
  id: string;
  shareSlug: string;
  title?: string;
  recipientName: string;
  relationship: string;
  purpose: string;
  occasion: string;
  originalMessage: string;
  originalMessageSha256: string;
  uiLanguage: UILanguage;
  inHostLibrary: boolean;
  shareActive: boolean;
  shareExpiresAt?: string | null;
  allowDownload: boolean;
  includeSenderInShare?: boolean;
  senderDisplayName?: string | null;
  shareAccessCount: number;
  lastAccessedAt?: string | null;
  hasPassword: boolean;
  latestJobStatus?: RenderJobStatus['status'] | null;
  latestJobError?: string | null;
  createdAt: string;
  updatedAt: string;
  activeVersion: VideoVersionDTO | null;
  versions: VideoVersionDTO[];
}

export interface RecipientShareMeta {
  shareSlug: string;
  requiresPassword: boolean;
  authenticated: boolean;
  shareRevoked?: boolean;
  shareExpired?: boolean;
  expiresAt?: string | null;
  allowDownload?: boolean;
  recipientName?: string;
  senderName?: string | null;
  originalMessage?: string;
  occasion?: string;
  uiLanguage?: UILanguage;
  welcomeMessage?: string;
  primaryEmotion?: EmotionCategory;
  palette?: ColorPaletteId;
  durationSeconds?: number;
  width?: number;
  height?: number;
  originalMessageSha256?: string;
}

export interface SystemCapabilities {
  storageMode: 'local_persistent' | 's3_remote';
  databaseMode?: 'sqlite_local' | 'postgres_remote';
  isRemoteHosted: boolean;
  publicBaseUrl: string | null;
  supportedFormats: VideoFormat[];
  supportedQualities: Array<{ quality: VideoQuality; available: boolean; note: string }>;
  ffmpegAvailable: boolean;
  browserExecutableFound: boolean;
  serverRenderAvailable?: boolean;
  ollamaAvailable: boolean;
  voiceTts?: VoiceCapabilities;
  disclosures: string[];
}
