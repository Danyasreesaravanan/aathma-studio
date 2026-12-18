export type UILanguage = 'en' | 'ta';

export type VideoFormat = '9:16' | '16:9' | '1:1';
export type VideoQuality = '720p' | '1080p' | '4k';

export type RelationshipType =
  | 'Lover / Partner'
  | 'Husband / Wife'
  | 'Boyfriend / Girlfriend'
  | 'Best friend'
  | 'Friend'
  | 'Mother / Father'
  | 'Brother / Sister'
  | 'Son / Daughter'
  | 'Relative'
  | 'Colleague'
  | 'Teacher'
  | 'Someone special'
  | 'Custom';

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
  | 'Valentine / Romantic Moment'
  | 'Just Because / Random Day'
  | 'Long Distance / Missing You'
  | 'Apology / Reconciliation'
  | 'Gratitude / Appreciation'
  | 'Graduation / Milestone'
  | 'Farewell / New Chapter'
  | 'Friendship Day'
  | 'Mother’s / Father’s Day'
  | 'Festival / Celebration'
  | 'Custom';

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
  | 'cosmic_nebula_dream';

export type AnimationStyle =
  | 'cinematic_watercolor'
  | 'studio_dusk'
  | 'celestial_glow'
  | 'minimalist_gold'
  | 'luminous_vector'
  | 'velvet_film_grain'
  | 'dreamy_heart_bokeh'
  | 'royal_filigree_frame'
  | 'petal_storm_romance';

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
  | 'ivory_champagne';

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

export interface OptionalPersonalization {
  recipientAge?: string;
  recipientGender?: 'unspecified' | 'female' | 'male' | 'non_binary';
  appearanceOrCharacter?: string;
  preferredVisualStyle?: AnimationStyle | 'auto';
  preferredEnvironment?: VisualEnvironment | 'auto';
  preferredPalette?: ColorPaletteId | 'auto';
  preferredLighting?: LightingMood | 'auto';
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
  includeSfx?: boolean;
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
  includeSfx: boolean;
  seed: number;
}

export interface IntegrityVerification {
  originalMessageSha256: string;
  segmentsReconstructedMatch: boolean;
  endingTextExactMatch: boolean;
  renderedSegmentsCount: number;
  verifiedAt: string;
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

export interface VideoRecordDTO {
  id: string;
  shareSlug: string;
  recipientName: string;
  relationship: string;
  purpose: string;
  occasion: string;
  originalMessage: string;
  originalMessageSha256: string;
  uiLanguage: UILanguage;
  inHostLibrary: boolean;
  shareActive: boolean;
  hasPassword: boolean;
  createdAt: string;
  updatedAt: string;
  activeVersion: VideoVersionDTO;
  versions: VideoVersionDTO[];
}

export interface RecipientShareMeta {
  shareSlug: string;
  requiresPassword: boolean;
  authenticated: boolean;
  recipientName?: string;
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
  disclosures: string[];
}
