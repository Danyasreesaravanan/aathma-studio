import React, { useEffect, useRef, useState } from 'react';
import { Sliders, Music, Sparkles, Users } from 'lucide-react';
import type {
  AnimationCategory,
  AnimationStyle,
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterIdentityDNA,
  CharacterVisualStyle,
  ColorPaletteId,
  CustomBackgroundConfig,
  CustomMusicConfig,
  FacialExpressionType,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  SceneBeat,
  SceneTransitionType,
  SceneVisualSettings,
  SystemCapabilities,
  TypographyAnimation,
  TypographyColorTheme,
  TypographyFontStyle,
  TypographySizeScale,
  UILanguage,
  VideoFormat,
  VideoQuality,
  VisualEnvironment,
  WeatherEffectType,
} from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { getAudioPreviewUrl } from '../api/client';
import { CharacterCustomizerSection } from './CharacterCustomizerCard';
import { Step4SceneTimeline } from './wizard/Step4SceneTimeline';
import { BackgroundStudioPanel, DEFAULT_CUSTOM_BACKGROUND } from './wizard/BackgroundStudioPanel';
import { MusicStudioPanel, DEFAULT_CUSTOM_MUSIC } from './wizard/MusicStudioPanel';

const ANIM_CATEGORIES: AnimationCategory[] = ['2d_cinematic', '3d_animation', 'cinematic_hybrid'];
const CHAR_STYLES: CharacterVisualStyle[] = [
  'stylized_3d',
  'illustrated_2d',
  'painterly_anime',
  'realistic_cinematic',
  'warm_storybook',
  'silhouette_poetic',
];
const FONT_STYLES: TypographyFontStyle[] = [
  'romantic_serif',
  'elegant_cinema',
  'handwritten_script',
  'modern_clean',
  'bold_expressive',
];
const FONT_SIZES: TypographySizeScale[] = ['comfortable', 'large', 'cinema_xl'];
const TEXT_COLORS: TypographyColorTheme[] = [
  'auto_palette',
  'warm_gold_glow',
  'pure_ivory_contrast',
  'rose_petal_gradient',
  'ice_silver_glow',
];
const TEXT_ANIMS: TypographyAnimation[] = [
  'cinematic_fade',
  'letter_by_letter',
  'line_slide_reveal',
  'soft_glow_bloom',
];
const CAMERA_SHOTS: CameraShotType[] = [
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
const CHAR_ACTIONS: CharacterActionType[] = [
  'walking_in',
  'running_towards',
  'standing_gaze',
  'looking_at_partner',
  'holding_hands',
  'hugging',
  'dancing_sway',
  'sitting_together',
  'turning_around',
  'kneeling_proposal',
  'romantic_kiss',
  'waving_celebrating',
  'comfort_shoulder',
  'patting_head',
  'talking_dialogue',
  'looking_back',
  'crying_comfort',
];
const STORY_STRUCTURES: NarrativeStoryStructure[] = [
  'visual_poetry',
  'short_film_arc',
  'character_journey',
  'cinematic_montage',
  'fantasy_odyssey',
];
const TRANSITIONS: SceneTransitionType[] = [
  'smooth_dissolve',
  'stars_to_particles',
  'rain_to_blossoms',
  'light_iris_reveal',
  'portal_walkthrough',
  'petal_sweep',
  'golden_dissolve',
];
const DEFAULT_CHARACTER_DNA: CharacterIdentityDNA = {
  consistencySeed: 4201,
  sender: {
    role: 'sender',
    genderPresentation: 'neutral',
    skinToneHex: '#d7a17d',
    skinShadowHex: '#b27a57',
    hairStyle: 'side_parted',
    hairColorHex: '#231b1c',
    outfitStyle: 'tailored_coat',
    outfitPrimaryHex: '#29354d',
    outfitAccentHex: '#f6d27a',
    eyeColorHex: '#2a1d19',
    hasGlasses: false,
    ageScale: 1,
  },
  recipient: {
    role: 'recipient',
    genderPresentation: 'neutral',
    skinToneHex: '#dfa985',
    skinShadowHex: '#b98360',
    hairStyle: 'long_flowing',
    hairColorHex: '#281d1d',
    outfitStyle: 'flowing_dress',
    outfitPrimaryHex: '#a34767',
    outfitAccentHex: '#fde8cb',
    eyeColorHex: '#281c18',
    hasGlasses: false,
    ageScale: 1,
  },
};
const EXPRESSIONS: FacialExpressionType[] = [
  'smiling',
  'tender_gaze',
  'laughing',
  'touched_amazed',
  'teary_sad',
  'blissful_closed',
  'peaceful_calm',
];
const WEATHERS: WeatherEffectType[] = [
  'stars_glow',
  'floating_lanterns',
  'sakura_petals',
  'rain_puddles',
  'snowflakes',
  'fireflies',
  'golden_embers',
  'clouds_godrays',
  'fireworks',
];

const ENVIRONMENTS: VisualEnvironment[] = [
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

const STYLES: AnimationStyle[] = [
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

const PALETTES: ColorPaletteId[] = [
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

const LIGHTINGS: LightingMood[] = [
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

const MUSIC_TRACKS: MusicTrackId[] = [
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

interface SelectiveEditPanelProps {
  currentSettings: SceneVisualSettings;
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
  busy: boolean;
  onApplySelective: (patch: Partial<SceneVisualSettings>, label?: string) => Promise<void>;
}

export const SelectiveEditPanel: React.FC<SelectiveEditPanelProps> = ({
  currentSettings,
  uiLanguage,
  capabilities,
  busy,
  onApplySelective,
}) => {
  const t = getI18n(uiLanguage);
  const [animationCategory, setAnimationCategory] = useState<AnimationCategory>(
    currentSettings.animationCategory || 'cinematic_hybrid'
  );
  const [characterStyle, setCharacterStyle] = useState<CharacterVisualStyle>(
    currentSettings.characterStyle || 'illustrated_2d'
  );
  const [storyStructure, setStoryStructure] = useState<NarrativeStoryStructure>(
    currentSettings.storyStructure || 'short_film_arc'
  );
  const [characterDNA, setCharacterDNA] = useState<CharacterIdentityDNA>(
    currentSettings.characterDNA || DEFAULT_CHARACTER_DNA
  );
  const [fontStyle, setFontStyle] = useState<TypographyFontStyle>(
    currentSettings.typography?.fontStyle || 'romantic_serif'
  );
  const [fontSizeScale, setFontSizeScale] = useState<TypographySizeScale>(
    currentSettings.typography?.fontSizeScale || 'large'
  );
  const [textColor, setTextColor] = useState<TypographyColorTheme>(
    currentSettings.typography?.colorTheme || 'auto_palette'
  );
  const [textAnimation, setTextAnimation] = useState<TypographyAnimation>(
    currentSettings.typography?.textAnimation || 'cinematic_fade'
  );
  const [storyboard, setStoryboard] = useState<SceneBeat[]>(currentSettings.storyboard || []);

  const [environment, setEnvironment] = useState<VisualEnvironment>(currentSettings.environment);
  const [animationStyle, setAnimationStyle] = useState<AnimationStyle>(currentSettings.animationStyle);
  const [palette, setPalette] = useState<ColorPaletteId>(currentSettings.palette);
  const [lighting, setLighting] = useState<LightingMood>(currentSettings.lighting);
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(currentSettings.musicTrack);
  const [musicVolume, setMusicVolume] = useState<number>(currentSettings.musicVolume);
  const [musicFadeInSec, setMusicFadeInSec] = useState<number>(currentSettings.musicFadeInSec ?? 0.8);
  const [musicFadeOutSec, setMusicFadeOutSec] = useState<number>(currentSettings.musicFadeOutSec ?? 1.2);
  const [includeSfx, setIncludeSfx] = useState<boolean>(currentSettings.includeSfx);
  const [sfxVolume, setSfxVolume] = useState<number>(currentSettings.sfxVolume ?? 0.65);
  const [backgroundConfig, setBackgroundConfig] = useState<CustomBackgroundConfig>(
    currentSettings.backgroundConfig || DEFAULT_CUSTOM_BACKGROUND
  );
  const [musicConfig, setMusicConfig] = useState<CustomMusicConfig>(
    currentSettings.musicConfig || DEFAULT_CUSTOM_MUSIC
  );
  const [format, setFormat] = useState<VideoFormat>(currentSettings.format);
  const [quality, setQuality] = useState<VideoQuality>(currentSettings.quality);
  const [durationSeconds, setDurationSeconds] = useState<number>(currentSettings.durationSeconds);

  const [senderPhotoUrl, setSenderPhotoUrl] = useState<string | null>(null);
  const [recipientPhotoUrl, setRecipientPhotoUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingPreview, setPlayingPreview] = useState(false);

  useEffect(() => {
    setAnimationCategory(currentSettings.animationCategory || 'cinematic_hybrid');
    setCharacterStyle(currentSettings.characterStyle || 'illustrated_2d');
    setStoryStructure(currentSettings.storyStructure || 'short_film_arc');
    setCharacterDNA(currentSettings.characterDNA || DEFAULT_CHARACTER_DNA);
    setFontStyle(currentSettings.typography?.fontStyle || 'romantic_serif');
    setFontSizeScale(currentSettings.typography?.fontSizeScale || 'large');
    setTextColor(currentSettings.typography?.colorTheme || 'auto_palette');
    setTextAnimation(currentSettings.typography?.textAnimation || 'cinematic_fade');
    setStoryboard(currentSettings.storyboard || []);
    setEnvironment(currentSettings.environment);
    setAnimationStyle(currentSettings.animationStyle);
    setPalette(currentSettings.palette);
    setLighting(currentSettings.lighting);
    setMusicTrack(currentSettings.musicTrack);
    setMusicVolume(currentSettings.musicVolume);
    setMusicFadeInSec(currentSettings.musicFadeInSec ?? 0.8);
    setMusicFadeOutSec(currentSettings.musicFadeOutSec ?? 1.2);
    setIncludeSfx(currentSettings.includeSfx);
    setSfxVolume(currentSettings.sfxVolume ?? 0.65);
    setBackgroundConfig(currentSettings.backgroundConfig || DEFAULT_CUSTOM_BACKGROUND);
    setMusicConfig(currentSettings.musicConfig || DEFAULT_CUSTOM_MUSIC);
    setFormat(currentSettings.format);
    setQuality(currentSettings.quality);
    setDurationSeconds(currentSettings.durationSeconds);
  }, [currentSettings]);

  const toggleAudioPreview = () => {
    if (playingPreview) {
      audioRef.current?.pause();
      setPlayingPreview(false);
      return;
    }
    if (musicTrack === 'none') return;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setPlayingPreview(false);
    }
    audioRef.current.src = getAudioPreviewUrl(musicTrack, musicVolume, {
      fadeInSec: musicFadeInSec,
      fadeOutSec: musicFadeOutSec,
      sfxVolume: includeSfx ? sfxVolume : 0,
    });
    audioRef.current.play().catch(() => setPlayingPreview(false));
    setPlayingPreview(true);
  };

  const handleMusicOnly = async () => {
    audioRef.current?.pause();
    setPlayingPreview(false);
    const labelSuffix =
      musicConfig.mode === 'custom_upload' && musicConfig.fileName
        ? musicConfig.fileName
        : t.musicTracks[musicTrack];
    await onApplySelective(
      { musicTrack, musicVolume, musicFadeInSec, musicFadeOutSec, includeSfx, sfxVolume, musicConfig },
      `Music Updated (${labelSuffix})`
    );
  };

  const handleCharactersOnly = async () => {
    audioRef.current?.pause();
    setPlayingPreview(false);
    await onApplySelective(
      { characterStyle, characterDNA },
      'Characters Updated (Identity & Wardrobe)'
    );
  };

  const handleFullSelective = async () => {
    audioRef.current?.pause();
    setPlayingPreview(false);
    await onApplySelective({
      animationCategory,
      characterStyle,
      storyStructure,
      characterDNA,
      typography: {
        fontStyle,
        fontSizeScale,
        colorTheme: textColor,
        textAnimation,
      },
      ...(storyboard.length > 0 ? { storyboard } : {}),
      environment,
      animationStyle,
      palette,
      lighting,
      backgroundConfig,
      musicTrack,
      musicVolume,
      musicFadeInSec,
      musicFadeOutSec,
      includeSfx,
      sfxVolume,
      musicConfig,
      format,
      quality,
      durationSeconds,
    });
  };

  return (
    <div className="rounded-3xl border border-violet-300/70 bg-white/80 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Sliders className="h-4 w-4 text-violet-700" />
        <h3 className="font-display text-xl font-semibold text-[#261642]">{t.workspace.selectiveEditHeading}</h3>
      </div>

      {/* Animation Engine, Character Style & Story Structure */}
      <div className="mb-4 grid gap-3 rounded-2xl border border-violet-200 bg-[#f6f0fe]/90 p-3.5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-violet-800">Animation Category</label>
          <select
            value={animationCategory}
            onChange={(e) => setAnimationCategory(e.target.value as AnimationCategory)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            {ANIM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t.animationCategories[cat]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-violet-800">Character Appearance Style</label>
          <select
            value={characterStyle}
            onChange={(e) => setCharacterStyle(e.target.value as CharacterVisualStyle)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            {CHAR_STYLES.map((cs) => (
              <option key={cs} value={cs}>
                {t.characterStyles[cs]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-violet-800">Story Structure</label>
          <select
            value={storyStructure}
            onChange={(e) => setStoryStructure(e.target.value as NarrativeStoryStructure)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            {STORY_STRUCTURES.map((st) => (
              <option key={st} value={st}>
                {t.storyStructures[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Change Only Characters (Identity, Photo Face Match & Wardrobe DNA) */}
      <div className="mb-4 rounded-2xl border border-violet-200 bg-[#f6f0fe]/90 p-3.5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-800">
            <Users className="h-3.5 w-3.5" />
            <span>Characters Identity DNA (Consistent Across Scenes)</span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleCharactersOnly}
            className="rounded-xl border border-violet-400/70 bg-violet-100 px-3 py-1 text-[11px] font-semibold text-violet-900 transition hover:bg-violet-200 disabled:opacity-50"
          >
            Change Only Characters
          </button>
        </div>
        <CharacterCustomizerSection
          uiLanguage={uiLanguage}
          recipientName=""
          relationship="Partner"
          occasion="Just Because"
          senderSpec={characterDNA.sender}
          recipientSpec={characterDNA.recipient}
          senderPhotoUrl={senderPhotoUrl}
          recipientPhotoUrl={recipientPhotoUrl}
          onSenderPhotoUrl={setSenderPhotoUrl}
          onRecipientPhotoUrl={setRecipientPhotoUrl}
          onSenderChange={(next) =>
            setCharacterDNA((prev) => ({ ...prev, sender: { ...next, role: 'sender' } }))
          }
          onRecipientChange={(next) =>
            setCharacterDNA((prev) => ({ ...prev, recipient: { ...next, role: 'recipient' } }))
          }
        />
      </div>

      {/* Typography Customization */}
      <div className="mb-4 grid gap-3 rounded-2xl border border-violet-200 bg-[#f6f0fe]/90 p-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-[#543d78]">Font Style</label>
          <select
            value={fontStyle}
            onChange={(e) => setFontStyle(e.target.value as TypographyFontStyle)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none"
          >
            {FONT_STYLES.map((f) => (
              <option key={f} value={f}>
                {t.fontStyles[f]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-[#543d78]">Font Size Scale</label>
          <select
            value={fontSizeScale}
            onChange={(e) => setFontSizeScale(e.target.value as TypographySizeScale)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none"
          >
            {FONT_SIZES.map((s) => (
              <option key={s} value={s}>
                {t.fontSizes[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-[#543d78]">Text Color Theme</label>
          <select
            value={textColor}
            onChange={(e) => setTextColor(e.target.value as TypographyColorTheme)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none"
          >
            {TEXT_COLORS.map((c) => (
              <option key={c} value={c}>
                {t.textColors[c]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-[#543d78]">Text Reveal Animation</label>
          <select
            value={textAnimation}
            onChange={(e) => setTextAnimation(e.target.value as TypographyAnimation)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none"
          >
            {TEXT_ANIMS.map((a) => (
              <option key={a} value={a}>
                {t.textAnimations[a]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Drag-and-Drop Scene Timeline Editor (Preserves Character Identity & Message) */}
      <div className="mb-4">
        <Step4SceneTimeline
          t={t}
          uiLanguage={uiLanguage}
          mode="selective"
          editableStoryboard={storyboard}
          onChangeStoryboard={(next) => setStoryboard(next)}
          charActionOptions={CHAR_ACTIONS}
          expressionOptions={EXPRESSIONS}
          cameraShotOptions={CAMERA_SHOTS}
          environmentOptions={ENVIRONMENTS}
          lightingOptions={LIGHTINGS}
          weatherEffectOptions={WEATHERS}
          transitionOptions={TRANSITIONS}
        />
      </div>

      <div className="mb-4">
        <BackgroundStudioPanel
          uiLanguage={uiLanguage}
          backgroundConfig={backgroundConfig}
          onChangeBackgroundConfig={setBackgroundConfig}
          preferredEnvironment={environment}
          onChangePreferredEnvironment={(v) => {
            if (v !== 'auto') setEnvironment(v);
          }}
          environmentOptions={ENVIRONMENTS}
          environmentLabels={t.environments}
          autoRecommendedLabel="AI Environment"
          isAuthenticated={true}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">

        <div>
          <label className="mb-1 block text-xs font-medium text-[#543d78]">{t.workspace.animationStyleLabel}</label>
          <select
            value={animationStyle}
            onChange={(e) => setAnimationStyle(e.target.value as AnimationStyle)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            {STYLES.map((st) => (
              <option key={st} value={st}>
                {t.styles[st]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#543d78]">{t.workspace.paletteLabel}</label>
          <select
            value={palette}
            onChange={(e) => setPalette(e.target.value as ColorPaletteId)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            {PALETTES.map((pal) => (
              <option key={pal} value={pal}>
                {t.palettes[pal]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#543d78]">{t.workspace.lightingLabel}</label>
          <select
            value={lighting}
            onChange={(e) => setLighting(e.target.value as LightingMood)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            {LIGHTINGS.map((lit) => (
              <option key={lit} value={lit}>
                {t.lightings[lit]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#543d78]">{t.create.formatLabel}</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as VideoFormat)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            <option value="9:16">Vertical 9:16</option>
            <option value="16:9">Landscape 16:9</option>
            <option value="4:5">Vertical Feed 4:5</option>
            <option value="1:1">Square 1:1</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#543d78]">{t.create.qualityLabel}</label>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as VideoQuality)}
            className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
          >
            <option value="720p">720p HD</option>
            <option value="1080p">1080p Full HD</option>
            {capabilities?.supportedQualities.find((q) => q.quality === '4k')?.available && (
              <option value="4k">4K Ultra HD</option>
            )}
          </select>
        </div>
      </div>

      {/* Duration slider */}
      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-[#543d78]">
          <span>{t.create.durationLabel}</span>
          <span className="font-mono">{durationSeconds}s</span>
        </div>
        <input
          type="range"
          min={10}
          max={60}
          value={durationSeconds}
          onChange={(e) => setDurationSeconds(Number(e.target.value))}
          className="w-full accent-violet-600"
        />
      </div>

      {/* Music & Volume selective section (Preserves Voice Narration!) */}
      <div className="mt-4 rounded-2xl border border-violet-200 bg-[#f6f0fe]/90 p-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-violet-800">
          <Music className="h-3.5 w-3.5" />
          <span>{t.workspace.musicTrackLabel}</span>
        </div>

        <MusicStudioPanel
          uiLanguage={uiLanguage}
          musicConfig={musicConfig}
          onChangeMusicConfig={setMusicConfig}
          musicTrack={musicTrack}
          onChangeMusicTrack={(v) => {
            audioRef.current?.pause();
            setPlayingPreview(false);
            if (v !== 'auto') setMusicTrack(v);
          }}
          musicOptions={MUSIC_TRACKS}
          trackLabels={t.musicTracks}
          autoLabel={t.musicTracks[currentSettings.musicTrack]}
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
          playingAiPreview={playingPreview}
          onToggleAiPreview={toggleAudioPreview}
          videoDurationSec={durationSeconds}
          narrationEnabled={currentSettings.voiceNarration?.enabled}
          isAuthenticated={true}
        />

        <button
          type="button"
          disabled={busy}
          onClick={handleMusicOnly}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-violet-400/70 bg-violet-100 py-2 text-xs font-semibold text-violet-900 transition hover:bg-violet-200 disabled:opacity-50"
        >
          <Music className="h-3.5 w-3.5" />
          <span>{t.workspace.musicOnlyBtn}</span>
        </button>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={handleFullSelective}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] py-3 text-xs font-bold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-105 disabled:opacity-50"
      >
        <Sparkles className="h-4 w-4" />
        <span>{t.workspace.applySelectiveBtn}</span>
      </button>
    </div>
  );
};
