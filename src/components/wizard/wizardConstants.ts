import type {
  AnimationStyle,
  DurationPreset,
  MusicTrackId,
  PlatformPresetId,
  SceneBeat,
  UILanguage,
  VideoFormat,
  VideoQuality,
} from '../../../shared/types';

export interface WizardStepMeta {
  index: number;
  id: string;
  enTitle: string;
  taTitle: string;
  enShort: string;
  taShort: string;
}

export const WIZARD_STEPS: WizardStepMeta[] = [
  {
    index: 0,
    id: 'message_bond',
    enTitle: 'Your Message & Bond',
    taTitle: 'செய்தி & உறவு',
    enShort: 'Message',
    taShort: 'செய்தி',
  },
  {
    index: 1,
    id: 'personalization',
    enTitle: 'Personalization',
    taTitle: 'தனிப்பயனாக்கம்',
    enShort: 'Memories',
    taShort: 'நினைவுகள்',
  },
  {
    index: 2,
    id: 'characters',
    enTitle: 'Character Customization',
    taTitle: 'கதாபாத்திர வடிவமைப்பு',
    enShort: 'Characters',
    taShort: 'கதாபாத்திரம்',
  },
  {
    index: 3,
    id: 'storyboard',
    enTitle: 'Story & Scene Planning',
    taTitle: 'கதை & காட்சித் திட்டம்',
    enShort: 'Scenes',
    taShort: 'காட்சிகள்',
  },
  {
    index: 4,
    id: 'media_audio',
    enTitle: 'Music, Voice & Video',
    taTitle: 'இசை, குரல் & வீடியோ',
    enShort: 'Media & Audio',
    taShort: 'இசை & தரம்',
  },
  {
    index: 5,
    id: 'preview_confirm',
    enTitle: 'Preview & Confirmation',
    taTitle: 'முன்னோட்டம் & உறுதி',
    enShort: 'Preview',
    taShort: 'முன்னோட்டம்',
  },
  {
    index: 6,
    id: 'generate',
    enTitle: 'Video Generation',
    taTitle: 'வீடியோ உருவாக்கம்',
    enShort: 'Generate',
    taShort: 'உருவாக்கு',
  },
];

export interface PlatformPresetMeta {
  id: PlatformPresetId;
  enLabel: string;
  taLabel: string;
  format?: VideoFormat | 'auto';
  quality?: VideoQuality | 'auto';
  durationPreset?: DurationPreset;
  recommendedDuration?: number;
  hintEn: string;
  hintTa: string;
}

export const PLATFORM_PRESETS: PlatformPresetMeta[] = [
  {
    id: 'custom',
    enLabel: 'Custom Studio',
    taLabel: 'விருப்ப அமைப்பு',
    hintEn: 'Full manual control',
    hintTa: 'முழு விருப்பக் கட்டுப்பாடு',
  },
  {
    id: 'whatsapp_status',
    enLabel: 'WhatsApp Status',
    taLabel: 'வாட்ஸ்அப் ஸ்டேட்டஸ்',
    format: '9:16',
    quality: '720p',
    durationPreset: 'medium',
    recommendedDuration: 28,
    hintEn: '9:16 · 720p · 28s',
    hintTa: '9:16 · 720p · 28வி',
  },
  {
    id: 'instagram_reels',
    enLabel: 'Instagram Reels',
    taLabel: 'இன்ஸ்டா ரீல்ஸ்',
    format: '9:16',
    quality: '1080p',
    durationPreset: 'medium',
    recommendedDuration: 24,
    hintEn: '9:16 · 1080p · 24s',
    hintTa: '9:16 · 1080p · 24வி',
  },
  {
    id: 'instagram_stories',
    enLabel: 'Instagram Stories',
    taLabel: 'இன்ஸ்டா ஸ்டோரி',
    format: '9:16',
    quality: '720p',
    durationPreset: 'short',
    recommendedDuration: 15,
    hintEn: '9:16 · 720p · 15s',
    hintTa: '9:16 · 720p · 15வி',
  },
  {
    id: 'youtube',
    enLabel: 'YouTube Widescreen',
    taLabel: 'யூடியூப் (16:9)',
    format: '16:9',
    quality: '1080p',
    durationPreset: 'long',
    recommendedDuration: 36,
    hintEn: '16:9 · 1080p · 36s',
    hintTa: '16:9 · 1080p · 36வி',
  },
  {
    id: 'facebook',
    enLabel: 'Facebook Feed',
    taLabel: 'ஃபேஸ்புக் (4:5)',
    format: '4:5',
    quality: '1080p',
    durationPreset: 'medium',
    recommendedDuration: 24,
    hintEn: '4:5 · 1080p · 24s',
    hintTa: '4:5 · 1080p · 24வி',
  },
];

export type MusicCategoryFilter =
  | 'all'
  | 'romantic'
  | 'emotional'
  | 'happy'
  | 'sad'
  | 'cinematic'
  | 'peaceful'
  | 'fantasy'
  | 'instrumental';

export const MUSIC_CATEGORIES: Array<{ id: MusicCategoryFilter; en: string; ta: string }> = [
  { id: 'all', en: 'All', ta: 'அனைத்தும்' },
  { id: 'romantic', en: 'Romantic', ta: 'காதல்' },
  { id: 'emotional', en: 'Emotional', ta: 'உணர்வு' },
  { id: 'happy', en: 'Happy', ta: 'மகிழ்ச்சி' },
  { id: 'sad', en: 'Longing / Sad', ta: 'ஏக்கம் / பிரிவு' },
  { id: 'cinematic', en: 'Cinematic', ta: 'சினிமா' },
  { id: 'peaceful', en: 'Peaceful', ta: 'அமைதி' },
  { id: 'fantasy', en: 'Fantasy', ta: 'கற்பனை' },
  { id: 'instrumental', en: 'Instrumental', ta: 'இசைக்கருவி' },
];

export const TRACK_CATEGORY_MAP: Record<MusicTrackId, MusicCategoryFilter[]> = {
  moonlit_piano: ['emotional', 'peaceful', 'sad', 'instrumental'],
  velvet_romance: ['romantic', 'emotional', 'instrumental'],
  golden_dawn_acoustic: ['happy', 'peaceful', 'instrumental'],
  rain_ocean_sanctuary: ['peaceful', 'sad', 'emotional', 'instrumental'],
  starlight_celebration: ['happy', 'fantasy', 'cinematic', 'instrumental'],
  sacred_dusk_violin: ['emotional', 'sad', 'romantic', 'instrumental'],
  eternal_proposal_harp: ['romantic', 'fantasy', 'peaceful', 'instrumental'],
  lofi_twilight_chill: ['peaceful', 'happy', 'instrumental'],
  flute_breeze_serenade: ['peaceful', 'romantic', 'fantasy', 'instrumental'],
  grand_cinema_orchestra: ['cinematic', 'emotional', 'fantasy', 'instrumental'],
  none: [],
};

export const STYLE_VISUAL_META: Record<
  AnimationStyle,
  { swatch: string; enHint: string; taHint: string }
> = {
  cinematic_watercolor: {
    swatch: 'from-rose-400 via-violet-400 to-amber-300',
    enHint: 'Painterly wash, soft iris light & storybook emotion',
    taHint: 'மென்மையான நீர்வண்ணம் & கதை ஒளி',
  },
  studio_dusk: {
    swatch: 'from-indigo-600 via-purple-600 to-amber-400',
    enHint: 'Warm cinema shadows & intimate dusk rim-lighting',
    taHint: 'மாலை நிழல் & சினிமா ஒளிக்கதிர்',
  },
  celestial_glow: {
    swatch: 'from-slate-900 via-indigo-700 to-sky-400',
    enHint: 'Starlight bloom & shimmering twilight atmosphere',
    taHint: 'நட்சத்திர ஒளி & விண்மீன் சூழல்',
  },
  minimalist_gold: {
    swatch: 'from-stone-900 via-amber-700 to-amber-300',
    enHint: 'Refined dark ink framing with gold foil typography',
    taHint: 'தங்க மை நேர்த்தி & கம்பீர வடிவம்',
  },
  luminous_vector: {
    swatch: 'from-violet-600 via-fuchsia-500 to-cyan-400',
    enHint: 'Crisp luminous shading & vivid stylized depth',
    taHint: 'தெளிவான ஒளி வண்ணச் சினிமா',
  },
  velvet_film_grain: {
    swatch: 'from-neutral-900 via-rose-900 to-amber-500',
    enHint: '35mm letterbox cinema frame & warm film flare',
    taHint: '35mm சினிமா சட்டகம் & ஃபிலிம் ஒளி',
  },
  dreamy_heart_bokeh: {
    swatch: 'from-pink-600 via-purple-600 to-rose-400',
    enHint: 'Rising soft bokeh lights & tender closeness',
    taHint: 'மிதக்கும் இதய ஒளி பொக்கே',
  },
  royal_filigree_frame: {
    swatch: 'from-purple-950 via-amber-700 to-yellow-400',
    enHint: 'Regal filigree borders for lifelong milestones',
    taHint: 'அரச தங்க அலங்காரச் சட்டகம்',
  },
  petal_storm_romance: {
    swatch: 'from-rose-700 via-pink-500 to-violet-500',
    enHint: 'Floating rose petals & wind-swept enchantment',
    taHint: 'சுழலும் ரோஜா இதழ்கள் & நறுமணக் காற்று',
  },
  romantic_cinematic: {
    swatch: 'from-rose-600 via-violet-700 to-amber-400',
    enHint: 'Classic theatrical romance & shallow bokeh depth',
    taHint: 'உணர்வுபூர்வ காதல் திரைப்படப் பாணி',
  },
  emotional_storytelling: {
    swatch: 'from-violet-800 via-indigo-700 to-teal-400',
    enHint: 'Character-first close-ups & expressive pacing',
    taHint: 'உணர்வுமிக்க கதாபாத்திரக் கதைசொல்லல்',
  },
  fantasy_animation: {
    swatch: 'from-indigo-900 via-fuchsia-600 to-emerald-400',
    enHint: 'Floating lanterns, prism sparks & enchanted ruins',
    taHint: 'மந்திர விளக்குகள் & கற்பனை உலகம்',
  },
  dreamy_atmosphere: {
    swatch: 'from-purple-500 via-lavender-400 to-pink-300',
    enHint: 'Hazy pastel mist, light bloom & serene cadence',
    taHint: 'மென் பனிப்புகை & அமைதி ஒளி',
  },
  cartoon_animation: {
    swatch: 'from-sky-500 via-emerald-500 to-amber-400',
    enHint: 'Bold cheerful cel tones & lively character bounce',
    taHint: 'உற்சாக வண்ண கார்ட்டூன் அசைவு',
  },
  anime_inspired: {
    swatch: 'from-sky-600 via-violet-600 to-rose-400',
    enHint: 'Dramatic skyline framing & vivid expressive eyes',
    taHint: 'அனிமே (Anime) வான் & உணர்ச்சிப் பார்வை',
  },
  realistic_3d: {
    swatch: 'from-slate-800 via-violet-700 to-amber-300',
    enHint: 'Three-point studio lighting on full 3D human rigs',
    taHint: 'முழு 3D மனித ஸ்டுடியோ ஒளியமைப்பு',
  },
  watercolor_animation: {
    swatch: 'from-teal-500 via-indigo-400 to-rose-300',
    enHint: 'Textured brushwork & soft pigmented edges',
    taHint: 'கைவண்ண நீர்வண்ணத் தூரிகை அமைப்பு',
  },
  minimalist_animation: {
    swatch: 'from-zinc-900 via-violet-800 to-violet-300',
    enHint: 'Breathing negative space & razor-clean typography',
    taHint: 'அமைதியான எளிமை & தெளிவான எழுத்து',
  },
  traditional_indian_art: {
    swatch: 'from-amber-700 via-rose-700 to-yellow-400',
    enHint: 'Warm temple diya amber, lotus gold & heritage border',
    taHint: 'கோவில் தீபப் பொன் & பாரம்பரிய தாமரைக் கலை',
  },
};

export function normalizeStoryboardFractions(
  beats: SceneBeat[],
  preserveRelativeDurations = true,
): SceneBeat[] {
  if (beats.length === 0) return [];
  const rawWeights = beats.map((b) => {
    const span = Number(b.endFraction) - Number(b.startFraction);
    return Number.isFinite(span) && span > 0.02 ? span : 1 / beats.length;
  });
  const totalWeight = preserveRelativeDurations
    ? rawWeights.reduce((sum, w) => sum + w, 0)
    : beats.length;

  let cursor = 0;
  return beats.map((beat, idx) => {
    const weight = preserveRelativeDurations ? rawWeights[idx] : 1;
    const portion = totalWeight > 0 ? weight / totalWeight : 1 / beats.length;
    const startFraction = Number(cursor.toFixed(4));
    cursor = idx === beats.length - 1 ? 1 : Math.min(1, cursor + portion);
    const endFraction = idx === beats.length - 1 ? 1 : Number(cursor.toFixed(4));
    return {
      ...beat,
      sceneIndex: idx,
      phase: idx === 0 ? 'beginning' : idx === beats.length - 1 ? 'ending' : 'middle',
      startFraction,
      endFraction: Math.max(startFraction + 0.04, endFraction),
    };
  });
}

export function estimateRenderSeconds(
  quality: VideoQuality | 'auto',
  durationSeconds: number,
  usesWebCodecs: boolean,
): number {
  const resFactor = quality === '1080p' ? 1.55 : quality === '4k' ? 2.8 : 1.0;
  const speedBase = usesWebCodecs ? 1.35 : 2.3;
  return Math.max(8, Math.round(durationSeconds * speedBase * resFactor));
}

export async function computeSha256Hex(text: string): Promise<string> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return '';
  }
  const bytes = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export type MandatoryFieldKey =
  | 'originalMessage'
  | 'recipientName'
  | 'relationship'
  | 'purpose'
  | 'occasion'
  | 'sharePassword';

export interface StepValidationResult {
  valid: boolean;
  message: string | null;
  missingFields: MandatoryFieldKey[];
}

export interface WizardValidationSnapshot {
  originalMessage: string;
  recipientName: string;
  relationship: string;
  purpose: string;
  occasion: string;
  sharePassword: string;
  uiLanguage: UILanguage;
}

const FIELD_LABELS: Record<MandatoryFieldKey, { en: string; ta: string }> = {
  originalMessage: { en: 'Original message', ta: 'அசல் செய்தி' },
  recipientName: { en: 'Recipient name', ta: 'பெறுநர் பெயர்' },
  relationship: { en: 'Relationship', ta: 'உறவு' },
  purpose: { en: 'Reason / Purpose', ta: 'காரணம் / நோக்கம்' },
  occasion: { en: 'Occasion', ta: 'நிகழ்வு' },
  sharePassword: { en: 'Recipient share password (min 4 characters)', ta: 'பகிர்வு கடவுச்சொல் (குறைந்தது 4 எழுத்துகள்)' },
};

export function validateRequiredContentFields(
  snap: Pick<
    WizardValidationSnapshot,
    'originalMessage' | 'recipientName' | 'relationship' | 'purpose' | 'occasion' | 'uiLanguage'
  >,
): StepValidationResult {
  const missingFields: MandatoryFieldKey[] = [];
  if (!snap.originalMessage || snap.originalMessage.trim().length === 0) {
    missingFields.push('originalMessage');
  }
  if (!snap.recipientName || snap.recipientName.trim().length === 0) {
    missingFields.push('recipientName');
  }
  if (!snap.relationship || snap.relationship.trim().length === 0) {
    missingFields.push('relationship');
  }
  if (!snap.purpose || snap.purpose.trim().length === 0) {
    missingFields.push('purpose');
  }
  if (!snap.occasion || snap.occasion.trim().length === 0) {
    missingFields.push('occasion');
  }

  if (missingFields.length === 0) {
    return { valid: true, message: null, missingFields: [] };
  }

  const names = missingFields
    .map((f) => (snap.uiLanguage === 'ta' ? FIELD_LABELS[f].ta : FIELD_LABELS[f].en))
    .join(', ');

  return {
    valid: false,
    missingFields,
    message:
      snap.uiLanguage === 'ta'
        ? `தொடர்வதற்கு முன் இந்தக் கட்டாயத் தகவல்களை உள்ளிடவும்: ${names}.`
        : `Please enter all mandatory fields before continuing: ${names}.`,
  };
}

export function validateShareSecurity(
  snap: Pick<WizardValidationSnapshot, 'sharePassword' | 'uiLanguage'>,
): StepValidationResult {
  if (snap.sharePassword && snap.sharePassword.trim().length >= 4) {
    return { valid: true, message: null, missingFields: [] };
  }
  return {
    valid: false,
    missingFields: ['sharePassword'],
    message:
      snap.uiLanguage === 'ta'
        ? 'உங்கள் வீடியோவைப் பாதுகாக்க குறைந்தது 4 எழுத்துகள் கொண்ட பகிர்வு கடவுச்சொல்லை உள்ளிடவும்.'
        : 'Recipient share password is required (at least 4 non-space characters) to protect your private video link.',
  };
}

export function validateWizardStep(
  stepIndex: number,
  snap: WizardValidationSnapshot,
): StepValidationResult {
  // Step 1 (Your Message & Bond): mandatory message, recipient, relationship, purpose, occasion ONLY (no password yet)
  if (stepIndex === 0) {
    return validateRequiredContentFields(snap);
  }
  // Steps 2, 3, 4, 5: Memories optional, Characters have defaults, Scenes auto-planned, Media/Audio defaults
  if (stepIndex >= 1 && stepIndex <= 4) {
    return { valid: true, message: null, missingFields: [] };
  }
  // Step 6 (Preview): verify all mandatory content info is complete before final Step 7 confirmation
  if (stepIndex === 5) {
    return validateRequiredContentFields(snap);
  }
  // Step 7 (Generate): validate required content AND mandatory recipient share password
  const contentCheck = validateRequiredContentFields(snap);
  if (!contentCheck.valid) return contentCheck;
  return validateShareSecurity(snap);
}

export function formatStepTitle(step: WizardStepMeta, uiLanguage: UILanguage): string {
  return uiLanguage === 'ta' ? step.taTitle : step.enTitle;
}

export const EXPRESSION_LABELS: Record<string, { en: string; ta: string }> = {
  smiling: { en: 'Warm Smile', ta: 'இனிய புன்னகை' },
  tender_gaze: { en: 'Tender Loving Gaze', ta: 'பாசப் பார்வை' },
  laughing: { en: 'Joyful Laugh', ta: 'மகிழ்ச்சி சிரிப்பு' },
  touched_amazed: { en: 'Deeply Touched', ta: 'நெகிழ்ந்த உணர்வு' },
  teary_sad: { en: 'Mist-Eyed Longing', ta: 'கண்ணீர் ஏக்கம்' },
  blissful_closed: { en: 'Blissful Peaceful Close', ta: 'அமைதி இன்பம்' },
  peaceful_calm: { en: 'Calm Serene', ta: 'சாந்தமான அமைதி' },
};

export const WEATHER_LABELS: Record<string, { en: string; ta: string }> = {
  stars_glow: { en: 'Glowing Starlight', ta: 'ஒளிரும் நட்சத்திரம்' },
  rain_puddles: { en: 'Gentle Rain & Ripples', ta: 'மென் மழைத்துளி' },
  snowflakes: { en: 'Soft Falling Snow', ta: 'மென் பனிப்பொழிவு' },
  sakura_petals: { en: 'Drifting Blossom Petals', ta: 'மிதக்கும் மலர் இதழ்' },
  floating_lanterns: { en: 'Floating Sky Lanterns', ta: 'மிதக்கும் வான விளக்கு' },
  fireflies: { en: 'Golden Fireflies', ta: 'மின்மினிப் பூச்சிகள்' },
  golden_embers: { en: 'Warm Golden Embers', ta: 'பொன் ஒளிப்பொறி' },
  clouds_godrays: { en: 'Morning Cloud Sunbeams', ta: 'காலை மேகக் கதிர்' },
  fireworks: { en: 'Celebration Fireworks', ta: 'கொண்டாட்ட வானவேடிக்கை' },
};

