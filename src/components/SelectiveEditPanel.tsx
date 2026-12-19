import React, { useEffect, useRef, useState } from 'react';
import { Sliders, Music, Play, Square, Sparkles, Volume2, Users } from 'lucide-react';
import type {
  AnimationCategory,
  AnimationStyle,
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterIdentityDNA,
  CharacterVisualStyle,
  ColorPaletteId,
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
const HAIR_STYLES: Array<CharacterAppearanceSpec['hairStyle']> = [
  'long_flowing',
  'braided_waves',
  'curly_bob',
  'short_tapered',
  'side_parted',
  'messy_waves',
];
const OUTFIT_STYLES: Array<CharacterAppearanceSpec['outfitStyle']> = [
  'flowing_dress',
  'traditional_saree',
  'casual_knit',
  'tailored_coat',
  'festive_kurta',
  'hoodie_casual',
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
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);

  const [environment, setEnvironment] = useState<VisualEnvironment>(currentSettings.environment);
  const [animationStyle, setAnimationStyle] = useState<AnimationStyle>(currentSettings.animationStyle);
  const [palette, setPalette] = useState<ColorPaletteId>(currentSettings.palette);
  const [lighting, setLighting] = useState<LightingMood>(currentSettings.lighting);
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(currentSettings.musicTrack);
  const [musicVolume, setMusicVolume] = useState<number>(currentSettings.musicVolume);
  const [includeSfx, setIncludeSfx] = useState<boolean>(currentSettings.includeSfx);
  const [format, setFormat] = useState<VideoFormat>(currentSettings.format);
  const [quality, setQuality] = useState<VideoQuality>(currentSettings.quality);
  const [durationSeconds, setDurationSeconds] = useState<number>(currentSettings.durationSeconds);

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
    setSelectedSceneIdx(0);
    setEnvironment(currentSettings.environment);
    setAnimationStyle(currentSettings.animationStyle);
    setPalette(currentSettings.palette);
    setLighting(currentSettings.lighting);
    setMusicTrack(currentSettings.musicTrack);
    setMusicVolume(currentSettings.musicVolume);
    setIncludeSfx(currentSettings.includeSfx);
    setFormat(currentSettings.format);
    setQuality(currentSettings.quality);
    setDurationSeconds(currentSettings.durationSeconds);
  }, [currentSettings]);

  const updateSelectedBeat = (patch: Partial<SceneBeat>) => {
    setStoryboard((prev) => prev.map((b, i) => (i === selectedSceneIdx ? { ...b, ...patch } : b)));
  };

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
    audioRef.current.src = getAudioPreviewUrl(musicTrack, musicVolume);
    audioRef.current.play().catch(() => setPlayingPreview(false));
    setPlayingPreview(true);
  };

  const handleMusicOnly = async () => {
    audioRef.current?.pause();
    setPlayingPreview(false);
    await onApplySelective(
      { musicTrack, musicVolume, includeSfx },
      `Music Updated (${t.musicTracks[musicTrack]})`
    );
  };

  const updateCharacterSpec = (
    role: 'sender' | 'recipient',
    patch: Partial<CharacterAppearanceSpec>
  ) => {
    setCharacterDNA((prev) => ({
      ...prev,
      [role]: { ...prev[role], ...patch },
    }));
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
      musicTrack,
      musicVolume,
      includeSfx,
      format,
      quality,
      durationSeconds,
    });
  };

  const activeSceneBeat = storyboard[selectedSceneIdx];

  return (
    <div className="rounded-3xl border border-white/10 bg-[#120f1c] p-5 shadow-xl sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Sliders className="h-4 w-4 text-amber-300" />
        <h3 className="font-display text-xl font-semibold text-white">{t.workspace.selectiveEditHeading}</h3>
      </div>

      {/* Animation Engine, Character Style & Story Structure */}
      <div className="mb-4 grid gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-amber-200">Animation Category</label>
          <select
            value={animationCategory}
            onChange={(e) => setAnimationCategory(e.target.value as AnimationCategory)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {ANIM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t.animationCategories[cat]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-amber-200">Character Appearance Style</label>
          <select
            value={characterStyle}
            onChange={(e) => setCharacterStyle(e.target.value as CharacterVisualStyle)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {CHAR_STYLES.map((cs) => (
              <option key={cs} value={cs}>
                {t.characterStyles[cs]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-amber-200">Story Structure</label>
          <select
            value={storyStructure}
            onChange={(e) => setStoryStructure(e.target.value as NarrativeStoryStructure)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {STORY_STRUCTURES.map((st) => (
              <option key={st} value={st}>
                {t.storyStructures[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Change Only Characters (Identity & Wardrobe DNA) */}
      <div className="mb-4 rounded-2xl border border-white/10 bg-black/25 p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <Users className="h-3.5 w-3.5" />
            <span>Characters Identity DNA (Consistent Across Scenes)</span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleCharactersOnly}
            className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
          >
            Change Only Characters
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(['sender', 'recipient'] as const).map((roleKey) => {
            const spec = characterDNA[roleKey];
            return (
              <div key={roleKey} className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold capitalize text-stone-200">
                  <span>{roleKey === 'sender' ? 'Sender Character' : 'Recipient Character'}</span>
                  <select
                    value={spec.genderPresentation}
                    onChange={(e) => {
                      const gp = e.target.value as CharacterAppearanceSpec['genderPresentation'];
                      updateCharacterSpec(roleKey, {
                        genderPresentation: gp,
                        hairStyle: gp === 'feminine' ? (roleKey === 'sender' ? 'long_flowing' : 'braided_waves') : gp === 'masculine' ? (roleKey === 'sender' ? 'side_parted' : 'messy_waves') : spec.hairStyle,
                        outfitStyle: gp === 'feminine' ? 'flowing_dress' : gp === 'masculine' ? 'tailored_coat' : spec.outfitStyle,
                      });
                    }}
                    className="rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-0.5 text-[10px] capitalize text-amber-200 outline-none"
                  >
                    <option value="feminine">Female</option>
                    <option value="masculine">Male</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] text-stone-400">Hair Style</label>
                      <select
                        value={spec.hairStyle}
                        onChange={(e) =>
                          updateCharacterSpec(roleKey, {
                            hairStyle: e.target.value as CharacterAppearanceSpec['hairStyle'],
                          })
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] capitalize text-white outline-none"
                      >
                        {HAIR_STYLES.map((hs) => (
                          <option key={hs} value={hs}>
                            {hs.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] text-stone-400">Outfit</label>
                      <select
                        value={spec.outfitStyle}
                        onChange={(e) =>
                          updateCharacterSpec(roleKey, {
                            outfitStyle: e.target.value as CharacterAppearanceSpec['outfitStyle'],
                          })
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0c0a14] px-2 py-1 text-[11px] capitalize text-white outline-none"
                      >
                        {OUTFIT_STYLES.map((os) => (
                          <option key={os} value={os}>
                            {os.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-300">
                    <label className="flex items-center gap-1.5">
                      <span>Outfit Tone</span>
                      <input
                        type="color"
                        value={spec.outfitPrimaryHex}
                        onChange={(e) => updateCharacterSpec(roleKey, { outfitPrimaryHex: e.target.value })}
                        className="h-5 w-7 cursor-pointer rounded border border-white/20 bg-transparent"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={spec.hasGlasses}
                        onChange={(e) => updateCharacterSpec(roleKey, { hasGlasses: e.target.checked })}
                        className="h-3.5 w-3.5 accent-amber-400"
                      />
                      <span>Glasses</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Typography Customization */}
      <div className="mb-4 grid gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] text-stone-300">Font Style</label>
          <select
            value={fontStyle}
            onChange={(e) => setFontStyle(e.target.value as TypographyFontStyle)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none"
          >
            {FONT_STYLES.map((f) => (
              <option key={f} value={f}>
                {t.fontStyles[f]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-stone-300">Font Size Scale</label>
          <select
            value={fontSizeScale}
            onChange={(e) => setFontSizeScale(e.target.value as TypographySizeScale)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none"
          >
            {FONT_SIZES.map((s) => (
              <option key={s} value={s}>
                {t.fontSizes[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-stone-300">Text Color Theme</label>
          <select
            value={textColor}
            onChange={(e) => setTextColor(e.target.value as TypographyColorTheme)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none"
          >
            {TEXT_COLORS.map((c) => (
              <option key={c} value={c}>
                {t.textColors[c]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] text-stone-300">Text Reveal Animation</label>
          <select
            value={textAnimation}
            onChange={(e) => setTextAnimation(e.target.value as TypographyAnimation)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none"
          >
            {TEXT_ANIMS.map((a) => (
              <option key={a} value={a}>
                {t.textAnimations[a]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Selected Scene Editing (Preserves Character Identity DNA) */}
      {storyboard.length > 0 && activeSceneBeat && (
        <div className="mb-4 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-200">
              Selected Scene Editor (Preserves Character Consistency)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {storyboard.map((beat, idx) => (
                <button
                  key={beat.sceneIndex}
                  type="button"
                  onClick={() => setSelectedSceneIdx(idx)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    idx === selectedSceneIdx
                      ? 'bg-amber-400 text-stone-950'
                      : 'border border-white/15 bg-black/40 text-stone-300 hover:bg-white/10'
                  }`}
                >
                  Scene {idx + 1} ({beat.phase})
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-stone-300">Scene Camera Shot</label>
              <select
                value={activeSceneBeat.cameraShot}
                onChange={(e) => updateSelectedBeat({ cameraShot: e.target.value as CameraShotType })}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-2.5 py-1.5 text-xs text-white outline-none"
              >
                {CAMERA_SHOTS.map((cam) => (
                  <option key={cam} value={cam}>
                    {t.cameraShots[cam]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-300">Character Action</label>
              <select
                value={activeSceneBeat.characterAction}
                onChange={(e) => updateSelectedBeat({ characterAction: e.target.value as CharacterActionType })}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-2.5 py-1.5 text-xs capitalize text-white outline-none"
              >
                {CHAR_ACTIONS.map((act) => (
                  <option key={act} value={act}>
                    {t.characterActions[act]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-300">Facial Expression</label>
              <select
                value={activeSceneBeat.expression}
                onChange={(e) => updateSelectedBeat({ expression: e.target.value as FacialExpressionType })}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-2.5 py-1.5 text-xs capitalize text-white outline-none"
              >
                {EXPRESSIONS.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-300">Scene Weather & VFX</label>
              <select
                value={activeSceneBeat.weatherEffect}
                onChange={(e) => updateSelectedBeat({ weatherEffect: e.target.value as WeatherEffectType })}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-2.5 py-1.5 text-xs capitalize text-white outline-none"
              >
                {WEATHERS.map((w) => (
                  <option key={w} value={w}>
                    {w.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-300">Scene Environment</label>
              <select
                value={activeSceneBeat.environment}
                onChange={(e) => updateSelectedBeat({ environment: e.target.value as VisualEnvironment })}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-2.5 py-1.5 text-xs text-white outline-none"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {t.environments[env]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-300">Scene Transition</label>
              <select
                value={activeSceneBeat.transitionIn || 'smooth_dissolve'}
                onChange={(e) => updateSelectedBeat({ transitionIn: e.target.value as SceneTransitionType })}
                className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-2.5 py-1.5 text-xs text-white outline-none"
              >
                {TRANSITIONS.map((tr) => (
                  <option key={tr} value={tr}>
                    {t.transitions[tr]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-stone-300">{t.workspace.environmentLabel}</label>
          <select
            value={environment}
            onChange={(e) => setEnvironment(e.target.value as VisualEnvironment)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {t.environments[env]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-stone-300">{t.workspace.animationStyleLabel}</label>
          <select
            value={animationStyle}
            onChange={(e) => setAnimationStyle(e.target.value as AnimationStyle)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {STYLES.map((st) => (
              <option key={st} value={st}>
                {t.styles[st]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-stone-300">{t.workspace.paletteLabel}</label>
          <select
            value={palette}
            onChange={(e) => setPalette(e.target.value as ColorPaletteId)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {PALETTES.map((pal) => (
              <option key={pal} value={pal}>
                {t.palettes[pal]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-stone-300">{t.workspace.lightingLabel}</label>
          <select
            value={lighting}
            onChange={(e) => setLighting(e.target.value as LightingMood)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            {LIGHTINGS.map((lit) => (
              <option key={lit} value={lit}>
                {t.lightings[lit]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-stone-300">{t.create.formatLabel}</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as VideoFormat)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
          >
            <option value="9:16">Vertical 9:16</option>
            <option value="16:9">Landscape 16:9</option>
            <option value="1:1">Square 1:1</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-stone-300">{t.create.qualityLabel}</label>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as VideoQuality)}
            className="w-full rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400/70"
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
        <div className="mb-1 flex items-center justify-between text-xs text-stone-300">
          <span>{t.create.durationLabel}</span>
          <span className="font-mono">{durationSeconds}s</span>
        </div>
        <input
          type="range"
          min={10}
          max={60}
          value={durationSeconds}
          onChange={(e) => setDurationSeconds(Number(e.target.value))}
          className="w-full accent-amber-400"
        />
      </div>

      {/* Music & Volume selective section */}
      <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
          <Music className="h-3.5 w-3.5" />
          <span>{t.workspace.musicTrackLabel}</span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={musicTrack}
            onChange={(e) => {
              audioRef.current?.pause();
              setPlayingPreview(false);
              setMusicTrack(e.target.value as MusicTrackId);
            }}
            className="w-full min-w-0 flex-1 rounded-xl border border-white/15 bg-[#0c0a14] px-3 py-2 text-xs text-white outline-none"
          >
            {MUSIC_TRACKS.map((m) => (
              <option key={m} value={m}>
                {t.musicTracks[m]}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={musicTrack === 'none'}
            onClick={toggleAudioPreview}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-stone-200 hover:bg-white/10 disabled:opacity-40"
          >
            {playingPreview ? <Square className="h-3 w-3 text-rose-300" /> : <Play className="h-3 w-3 text-amber-300" />}
            <span>{playingPreview ? t.workspace.stopAudioBtn : t.workspace.testAudioBtn}</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-2 text-xs text-stone-300">
            <Volume2 className="h-3.5 w-3.5 text-amber-300" />
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(musicVolume * 100)}
              onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
              className="flex-1 accent-amber-400"
            />
            <span className="w-8 text-right font-mono">{Math.round(musicVolume * 100)}%</span>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-stone-300">
            <input
              type="checkbox"
              checked={includeSfx}
              onChange={(e) => setIncludeSfx(e.target.checked)}
              className="h-3.5 w-3.5 accent-amber-400"
            />
            <span>SFX</span>
          </label>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleMusicOnly}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
        >
          <Music className="h-3.5 w-3.5" />
          <span>{t.workspace.musicOnlyBtn}</span>
        </button>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={handleFullSelective}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 py-3 text-xs font-bold text-stone-950 shadow-lg transition hover:brightness-105 disabled:opacity-50"
      >
        <Sparkles className="h-4 w-4" />
        <span>{t.workspace.applySelectiveBtn}</span>
      </button>
    </div>
  );
};
