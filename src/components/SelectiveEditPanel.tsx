import React, { useEffect, useRef, useState } from 'react';
import { Sliders, Music, Play, Square, Sparkles, Volume2 } from 'lucide-react';
import type {
  AnimationStyle,
  ColorPaletteId,
  LightingMood,
  MusicTrackId,
  SceneVisualSettings,
  SystemCapabilities,
  UILanguage,
  VideoFormat,
  VideoQuality,
  VisualEnvironment,
} from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { getAudioPreviewUrl } from '../api/client';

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

  const handleFullSelective = async () => {
    audioRef.current?.pause();
    setPlayingPreview(false);
    await onApplySelective({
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

  return (
    <div className="rounded-3xl border border-white/10 bg-[#120f1c] p-5 shadow-xl sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Sliders className="h-4 w-4 text-amber-300" />
        <h3 className="font-display text-xl font-semibold text-white">{t.workspace.selectiveEditHeading}</h3>
      </div>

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
