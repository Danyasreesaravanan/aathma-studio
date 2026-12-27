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
  EmotionAnalysis,
  FacialExpressionType,
  LightingMood,
  MessageSegment,
  SceneBeat,
  SceneTransitionType,
  SceneVisualSettings,
  TypographyConfig,
  TypographyFontStyle,
  UILanguage,
  VideoInputPayload,
  VisualEnvironment,
  WeatherEffectType,
} from './types';
import { PALETTES, type PaletteColors } from './palettes';
import { getLastScene3DSafeArea, renderScene3DToCanvas, preloadHumanScene3D } from './scene3dRenderer';
import {
  computeTimeline,
  getDimensionsForFormatAndQuality,
  type ComputedTimeline,
  type TimelineSegmentTiming,
} from './videoTiming';

export { PALETTES, type PaletteColors } from './palettes';
export { preloadHumanScene3D } from './scene3dRenderer';

const customBgCache = new Map<string, HTMLImageElement | ImageBitmap>();

export async function preloadCustomBackground(assetKey?: string): Promise<boolean> {
  if (!assetKey || typeof window === 'undefined') return false;
  if (customBgCache.has(assetKey)) return true;
  const url = assetKey.startsWith('data:') || assetKey.startsWith('http') || assetKey.startsWith('/')
    ? assetKey
    : `/api/media/asset?key=${encodeURIComponent(assetKey)}`;
  try {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) return false;
    const blob = await res.blob();
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(blob);
      customBgCache.set(assetKey, bmp);
      return true;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('Image read failed'));
      r.readAsDataURL(blob);
    });
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    customBgCache.set(assetKey, img);
    return true;
  } catch {
    return false;
  }
}

export function clearCustomBackgroundCache(): void {
  for (const v of customBgCache.values()) {
    if ('close' in v && typeof v.close === 'function') v.close();
  }
  customBgCache.clear();
}

function getCachedCustomBg(settings: SceneVisualSettings, beat?: SceneBeat): { img: HTMLImageElement | ImageBitmap; cfg: CustomBackgroundConfig } | null {
  const cfg = settings.backgroundConfig;
  if (!cfg || cfg.mode !== 'custom_image' || !cfg.assetKey) return null;
  if (beat?.backgroundMode === 'ai_auto') return null;
  const img = customBgCache.get(cfg.assetKey);
  if (!img) return null;
  return { img, cfg };
}

function drawCustomBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | ImageBitmap,
  width: number,
  height: number,
  cfg: CustomBackgroundConfig,
  beat: SceneBeat,
  palette: PaletteColors,
  scaleUnit: number
): void {
  const iw = 'naturalWidth' in img ? img.naturalWidth : img.width;
  const ih = 'naturalHeight' in img ? img.naturalHeight : img.height;
  if (!iw || !ih) return;

  const sceneOver = cfg.perSceneOverrides?.[beat.sceneIndex];
  const fitMode = sceneOver?.fitMode || cfg.fitMode || 'cover';
  const zoom = Math.max(0.5, Math.min(3.0, sceneOver?.zoom ?? cfg.zoom ?? 1));
  const ox = Math.max(-1, Math.min(1, sceneOver?.offsetX ?? cfg.offsetX ?? 0));
  const oy = Math.max(-1, Math.min(1, sceneOver?.offsetY ?? cfg.offsetY ?? 0));
  const blurPx = Math.max(0, Math.min(18, (cfg.blurAmount ?? 0) * 14 * scaleUnit));

  ctx.save();
  ctx.fillStyle = palette.skyTop;
  ctx.fillRect(0, 0, width, height);

  const drawFitted = (mode: 'cover' | 'contain' | 'fill', z: number, panX: number, panY: number) => {
    let dw = width;
    let dh = height;
    if (mode === 'cover') {
      const s = Math.max(width / iw, height / ih) * z;
      dw = iw * s;
      dh = ih * s;
    } else if (mode === 'contain') {
      const s = Math.min(width / iw, height / ih) * z;
      dw = iw * s;
      dh = ih * s;
    } else {
      dw = width * z;
      dh = height * z;
    }
    const maxShiftX = Math.max(Math.abs(dw - width) * 0.5, width * 0.25);
    const maxShiftY = Math.max(Math.abs(dh - height) * 0.5, height * 0.25);
    const dx = (width - dw) * 0.5 + panX * maxShiftX;
    const dy = (height - dh) * 0.5 + panY * maxShiftY;
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  if (fitMode === 'contain') {
    // Draw soft ambient blurred photo bleed behind centered uncropped image
    ctx.save();
    ctx.filter = `blur(${Math.round(24 * scaleUnit)}px) brightness(0.62)`;
    drawFitted('cover', 1.12, 0, 0);
    ctx.restore();
  }

  if (blurPx > 0.3) {
    ctx.save();
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    drawFitted(fitMode, zoom, ox, oy);
    ctx.restore();
  } else {
    drawFitted(fitMode, zoom, ox, oy);
  }

  // Subtle ambient lighting tint & grounded floor vignette so 3D characters sit naturally in foreground
  const amb = clamp01(cfg.ambientBlend ?? 0.22);
  if (amb > 0.01) {
    const groundShadow = ctx.createLinearGradient(0, height * 0.56, 0, height);
    groundShadow.addColorStop(0, 'rgba(0,0,0,0)');
    groundShadow.addColorStop(1, `rgba(10, 6, 20, ${(0.38 * amb + 0.14).toFixed(2)})`);
    ctx.fillStyle = groundShadow;
    ctx.fillRect(0, height * 0.56, width, height * 0.44);
  }
  ctx.restore();
}

interface CrossfadeBufferState {
  prevCanvas?: HTMLCanvasElement | OffscreenCanvas;
  prevBeatIdx?: number;
  lastBeatIdx?: number;
  lastTSec?: number;
  fadeStartSec?: number;
  snapCanvas?: HTMLCanvasElement | OffscreenCanvas;
}
const crossfadeState: CrossfadeBufferState = {};

function makeOffscreenFrame(w: number, h: number): HTMLCanvasElement | OffscreenCanvas | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function captureSnapshot(srcCanvas: HTMLCanvasElement, slot: 'prev' | 'snap', w: number, h: number): void {
  const existing = slot === 'prev' ? crossfadeState.prevCanvas : crossfadeState.snapCanvas;
  let buf = existing;
  if (!buf || buf.width !== w || buf.height !== h) {
    buf = makeOffscreenFrame(w, h) ?? undefined;
    if (slot === 'prev') crossfadeState.prevCanvas = buf;
    else crossfadeState.snapCanvas = buf;
  }
  if (!buf) return;
  const bCtx = buf.getContext('2d') as CanvasRenderingContext2D | null;
  if (bCtx) {
    bCtx.clearRect(0, 0, w, h);
    bCtx.drawImage(srcCanvas, 0, 0, w, h);
  }
}
export {
  computeTimeline,
  getDimensionsForFormatAndQuality,
  type ComputedTimeline,
  type TimelineSegmentTiming,
} from './videoTiming';

export interface SceneRenderContext {
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  segments: MessageSegment[];
  uiLanguage: UILanguage;
}

export interface FrameDrawReport {
  phase: 'opening' | 'message' | 'ending';
  activeSegmentIndex: number | null;
  activeSegmentRawText: string | null;
  endingOriginalMessage: string | null;
  endingClosingLine: string | null;
  animationEngineUsed?: '2d_canvas' | '3d_webgl_composite';
}

function seededRand(seed: number): () => number {
  let state = (seed || 42) >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = clamp01(t);
  return `rgb(${Math.round(r1 + (r2 - r1) * k)}, ${Math.round(g1 + (g2 - g1) * k)}, ${Math.round(b1 + (b2 - b1) * k)})`;
}

function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

function wrapTextLossless(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.length === 0) {
      lines.push('');
      continue;
    }
    const tokens = para.match(/(\S+|\s+)/g) || [para];
    let currentLine = '';

    for (const token of tokens) {
      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else if (currentLine.trim().length === 0) {
        const chars = splitGraphemes(token);
        let chunk = '';
        for (const ch of chars) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk.length > 0) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        currentLine = chunk;
      } else {
        lines.push(currentLine);
        currentLine = token.trimStart().length === 0 ? '' : token;
      }
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
  }
  return lines;
}

const FONT_FALLBACK_SUFFIX =
  '"Noto Sans Tamil", "Nirmala UI", "Lohit Tamil", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", Georgia, serif';
const FONT_STACK_SERIF = `"Cormorant Garamond", ${FONT_FALLBACK_SUFFIX}`;
const FONT_STACK_ROMANTIC = `"Playfair Display", "Cormorant Garamond", ${FONT_FALLBACK_SUFFIX}`;
const FONT_STACK_CINEMA = `"Cormorant Garamond", "Playfair Display", ${FONT_FALLBACK_SUFFIX}`;
const FONT_STACK_HANDWRITTEN = `"Caveat", "Cormorant Garamond", ${FONT_FALLBACK_SUFFIX}`;
const FONT_STACK_SANS =
  '"Plus Jakarta Sans", "Noto Sans Tamil", "Nirmala UI", "Lohit Tamil", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", system-ui, sans-serif';

function getTypographyFontStack(fontStyle: TypographyFontStyle): string {
  switch (fontStyle) {
    case 'romantic_serif':
      return FONT_STACK_ROMANTIC;
    case 'elegant_cinema':
      return FONT_STACK_CINEMA;
    case 'handwritten_script':
      return FONT_STACK_HANDWRITTEN;
    case 'modern_clean':
    case 'bold_expressive':
      return FONT_STACK_SANS;
    default:
      return FONT_STACK_SERIF;
  }
}

function getFallbackCharacterDNA(scene: SceneRenderContext): CharacterIdentityDNA {
  const senderGender = scene.input.optional.senderGender || 'unspecified';
  const recipientGender = scene.input.optional.recipientGender || 'unspecified';
  const rel = `${scene.input.relationshipCategory} ${scene.input.relationship}`.toLowerCase();
  const appText = (scene.input.optional.appearanceOrCharacter || '').toLowerCase();
  const ageText = (scene.input.optional.recipientAge || '').toLowerCase();
  const isChild = /child|kid|baby|young|son|daughter|little/.test(`${ageText} ${rel}`);
  const hasGlasses = /glass|spectacle|specs/.test(appText);

  const recFem = recipientGender === 'female' || (/wife|girlfriend|mother|sister|daughter/.test(rel) && recipientGender !== 'male');
  const recMasc = recipientGender === 'male' || (/husband|boyfriend|father|brother|son/.test(rel) && recipientGender !== 'female');
  const recPres: CharacterAppearanceSpec['genderPresentation'] = recFem ? 'feminine' : recMasc ? 'masculine' : 'neutral';

  const sndFem = senderGender === 'female' || (senderGender === 'unspecified' && recPres === 'feminine' && !/husband|boyfriend|lover|partner/.test(rel));
  const sndMasc = senderGender === 'male' || (senderGender === 'unspecified' && recPres === 'masculine' && !/wife|girlfriend/.test(rel));
  const sndPres: CharacterAppearanceSpec['genderPresentation'] = sndFem ? 'feminine' : sndMasc ? 'masculine' : 'neutral';

  return {
    consistencySeed: scene.settings.seed || 1001,
    sender: {
      role: 'sender',
      genderPresentation: sndPres,
      skinToneHex: '#e2a886',
      skinShadowHex: '#b97b59',
      hairStyle: sndPres === 'feminine' ? 'long_flowing' : 'short_tapered',
      hairColorHex: '#1f181c',
      outfitStyle: sndPres === 'feminine' ? 'flowing_dress' : scene.analysis.primaryEmotion === 'celebration' ? 'festive_kurta' : 'tailored_coat',
      outfitPrimaryHex: sndPres === 'feminine' ? '#881337' : '#1f2937',
      outfitAccentHex: '#fbbf24',
      eyeColorHex: '#271c19',
      hasGlasses: false,
      ageScale: 1.0,
    },
    recipient: {
      role: 'recipient',
      genderPresentation: recPres,
      skinToneHex: '#eab494',
      skinShadowHex: '#c38462',
      hairStyle: recPres === 'feminine' ? (sndPres === 'feminine' ? 'braided_waves' : 'long_flowing') : 'messy_waves',
      hairColorHex: recPres === 'feminine' && sndPres === 'feminine' ? '#4a2b1c' : '#1b1418',
      outfitStyle: recPres === 'feminine' ? 'flowing_dress' : 'casual_knit',
      outfitPrimaryHex: recPres === 'feminine' ? '#312e81' : '#0f766e',
      outfitAccentHex: '#fde68a',
      eyeColorHex: '#271c19',
      hasGlasses,
      ageScale: isChild ? 0.78 : 0.96,
    },
  };
}

function getDefaultTypography(scene: SceneRenderContext): TypographyConfig {
  return (
    scene.settings.typography ||
    scene.analysis.recommendedTypography || {
      fontStyle: 'romantic_serif',
      fontSizeScale: 'large',
      colorTheme: 'auto_palette',
      textAnimation: 'cinematic_fade',
    }
  );
}

function resolveActiveBeat(
  scene: SceneRenderContext,
  progress: number
): { beat: SceneBeat; localProgress: number; boundaryAlpha: number } {
  const { settings, analysis } = scene;
  const fallbackBeats: SceneBeat[] = settings.storyboard && settings.storyboard.length > 0
    ? settings.storyboard
    : analysis.storyboard && analysis.storyboard.length > 0
      ? analysis.storyboard
      : [
          {
            sceneIndex: 0,
            phase: 'middle',
            startFraction: 0,
            endFraction: 1,
            environment: settings.environment,
            lighting: settings.lighting,
            cameraShot: 'medium_two_shot',
            characterAction:
              analysis.relationshipDynamic === 'romantic_intimacy'
                ? 'holding_hands'
                : analysis.relationshipDynamic === 'distant_longing'
                  ? 'standing_gaze'
                  : 'hugging',
            expression: 'smiling',
            weatherEffect: settings.environment === 'rainy_window' ? 'rain_puddles' : 'stars_glow',
            storyCaptionHint: '',
          },
        ];

  let found = fallbackBeats[fallbackBeats.length - 1];
  for (const b of fallbackBeats) {
    if (progress >= b.startFraction && progress <= b.endFraction) {
      found = b;
      break;
    }
  }
  const span = Math.max(0.01, found.endFraction - found.startFraction);
  const localProgress = clamp01((progress - found.startFraction) / span);
  const edgeIn = smoothstep(0, 0.08, localProgress);
  const edgeOut = 1 - smoothstep(0.92, 1.0, localProgress);
  const boundaryAlpha = found.sceneIndex === 0 && localProgress < 0.08
    ? 1
    : found.sceneIndex === fallbackBeats.length - 1 && localProgress > 0.92
      ? 1
      : clamp01(Math.min(edgeIn, edgeOut) * 1.15);

  return { beat: found, localProgress, boundaryAlpha };
}

interface ParticleSpec {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  drift: number;
  layer: number;
}

const particleCache = new Map<string, ParticleSpec[]>();

function createSceneParticles(seed: number, count: number): ParticleSpec[] {
  const key = `${seed}:${count}`;
  const cached = particleCache.get(key);
  if (cached) return cached;

  const rng = seededRand(seed + 7919);
  const items: ParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    items.push({
      x: rng(),
      y: rng(),
      size: 0.4 + rng() * 1.4,
      speed: 0.35 + rng() * 1.15,
      phase: rng() * Math.PI * 2,
      drift: (rng() - 0.5) * 0.8,
      layer: rng(),
    });
  }
  if (particleCache.size > 48) {
    const firstKey = particleCache.keys().next().value;
    if (firstKey) particleCache.delete(firstKey);
  }
  particleCache.set(key, items);
  return items;
}

type StoryMotif = 'proposal' | 'celebration' | 'apology' | 'long_distance' | 'friendship' | 'gratitude' | 'romantic';

function detectStoryMotif(scene: SceneRenderContext): { motif: StoryMotif; hasFlowers: boolean } {
  const { input, analysis } = scene;
  const meta = `${input.purpose} ${input.occasion} ${input.originalMessage} ${input.optional.extraPersonalContext || ''} ${input.optional.appearanceOrCharacter || ''}`.toLowerCase();
  const hasFlowers = /flower|rose|bouquet|petal|blossom|garden|jasmine|malligai/.test(meta);

  if (/propos|marry|engagement|will you|forever yours|spend my life|kalyanam|💍/.test(meta)) {
    return { motif: 'proposal', hasFlowers: true };
  }
  if (analysis.primaryEmotion === 'celebration' || analysis.primaryEmotion === 'happiness') {
    return { motif: 'celebration', hasFlowers };
  }
  if (analysis.primaryEmotion === 'apology' || analysis.primaryEmotion === 'forgiveness') {
    return { motif: 'apology', hasFlowers };
  }
  if (analysis.relationshipDynamic === 'distant_longing' || analysis.primaryEmotion === 'missing_someone') {
    return { motif: 'long_distance', hasFlowers };
  }
  if (analysis.relationshipDynamic === 'platonic_companionship' || analysis.primaryEmotion === 'friendship') {
    return { motif: 'friendship', hasFlowers };
  }
  if (analysis.relationshipDynamic === 'respectful_gratitude' || analysis.relationshipDynamic === 'familial_warmth') {
    return { motif: 'gratitude', hasFlowers };
  }
  return { motif: 'romantic', hasFlowers };
}

function drawSparkleFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp01(alpha);

  const glow = ctx.createRadialGradient(x, y, 0.5, x, y, radius * 2.4);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.28, color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 1.55);
  ctx.quadraticCurveTo(x + radius * 0.14, y - radius * 0.14, x + radius * 1.55, y);
  ctx.quadraticCurveTo(x + radius * 0.14, y + radius * 0.14, x, y + radius * 1.55);
  ctx.quadraticCurveTo(x - radius * 0.14, y + radius * 0.14, x - radius * 1.55, y);
  ctx.quadraticCurveTo(x - radius * 0.14, y - radius * 0.14, x, y - radius * 1.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFloatingHeartsAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tSec: number,
  scale: number,
  accent: string,
  intensity: number
): void {
  if (intensity <= 0.05) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const cycle = (tSec * 0.45 + i * 0.25) % 1;
    const hx = cx + Math.sin(cycle * Math.PI * 2 + i * 1.7) * 26 * scale;
    const hy = cy - cycle * 95 * scale;
    const hs = (6.5 - cycle * 2.2) * scale;
    const alpha = Math.sin(cycle * Math.PI) * 0.72 * intensity;
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = i % 2 === 0 ? accent : '#fff1f2';
    ctx.beginPath();
    ctx.moveTo(hx, hy + hs * 0.35);
    ctx.bezierCurveTo(hx - hs * 1.1, hy - hs * 0.45, hx - hs * 0.55, hy - hs * 1.35, hx, hy - hs * 0.55);
    ctx.bezierCurveTo(hx + hs * 0.55, hy - hs * 1.35, hx + hs * 1.1, hy - hs * 0.45, hx, hy + hs * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  mx: number,
  my: number,
  x2: number,
  y2: number,
  r1: number,
  rMid: number,
  r2: number,
  fill: string,
  shadowFill?: string
): void {
  const angle1 = Math.atan2(my - y1, mx - x1);
  const angle2 = Math.atan2(y2 - my, x2 - mx);
  const nx1 = -Math.sin(angle1);
  const ny1 = Math.cos(angle1);
  const nmx = -Math.sin((angle1 + angle2) * 0.5);
  const nmy = Math.cos((angle1 + angle2) * 0.5);
  const nx2 = -Math.sin(angle2);
  const ny2 = Math.cos(angle2);

  ctx.save();
  if (shadowFill) {
    // 3D cylindrical directional gradient across the limb (warm front edge -> midtone -> shadow core)
    const rimLight = lerpColor(fill, '#fff4e6', 0.22);
    const cylGrad = ctx.createLinearGradient(
      x1 - nx1 * r1,
      y1 - ny1 * r1,
      x2 + nx2 * r2,
      y2 + ny2 * r2
    );
    cylGrad.addColorStop(0, lerpColor(fill, shadowFill, 0.38));
    cylGrad.addColorStop(0.45, fill);
    cylGrad.addColorStop(0.88, rimLight);
    cylGrad.addColorStop(1, fill);
    ctx.fillStyle = cylGrad;
  } else {
    ctx.fillStyle = fill;
  }
  ctx.beginPath();
  ctx.moveTo(x1 + nx1 * r1, y1 + ny1 * r1);
  ctx.quadraticCurveTo(mx + nmx * rMid, my + nmy * rMid, x2 + nx2 * r2, y2 + ny2 * r2);
  ctx.arc(x2, y2, Math.max(1.2, r2), angle2 + Math.PI * 0.5, angle2 - Math.PI * 0.5, true);
  ctx.quadraticCurveTo(mx - nmx * rMid, my - nmy * rMid, x1 - nx1 * r1, y1 - ny1 * r1);
  ctx.arc(x1, y1, Math.max(1.2, r1), angle1 - Math.PI * 0.5, angle1 + Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();

  if (shadowFill) {
    ctx.fillStyle = shadowFill;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.lineTo(x2 - nx2 * r2, y2 - ny2 * r2);
    ctx.quadraticCurveTo(mx - nmx * rMid, my - nmy * rMid, x1 - nx1 * r1, y1 - ny1 * r1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawExpressiveHand(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  skinFill: string,
  skinShadow: string,
  rimColor: string,
  tilt = 0
): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);

  // Palm & articulated human finger silhouette (index, middle, gentle curled lower fingers + thumb)
  const handGrad = ctx.createLinearGradient(-2, -3, 6, 3);
  handGrad.addColorStop(0, skinFill);
  handGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = handGrad;

  ctx.beginPath();
  ctx.moveTo(-2.4, -2.0);
  ctx.quadraticCurveTo(1.2, -3.2, 4.8, -1.8); // outer knuckle to index
  ctx.quadraticCurveTo(7.4, -1.4, 7.6, -0.3); // index tip
  ctx.quadraticCurveTo(6.9, 0.7, 5.2, 0.8);
  ctx.quadraticCurveTo(6.4, 1.3, 6.2, 2.0); // middle tip
  ctx.quadraticCurveTo(4.8, 2.5, 3.2, 2.4); // curled ring/pinky
  ctx.quadraticCurveTo(0.4, 2.6, -2.2, 1.7);
  ctx.closePath();
  ctx.fill();

  // Opposing thumb
  ctx.beginPath();
  ctx.ellipse(1.5, -2.5, 2.4, 1.05, -0.42, 0, Math.PI * 2);
  ctx.fill();

  // Soft knuckle & top edge light
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0.6, -2.7);
  ctx.quadraticCurveTo(5.6, -1.7, 7.1, -0.4);
  ctx.stroke();
  ctx.restore();
}

function drawFootwear(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  color: string,
  accent: string,
  isFeminine: boolean
): void {
  ctx.save();
  ctx.translate(fx, fy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-4.0, -3.0);
  ctx.quadraticCurveTo(0.2, -2.8, 3.6, -2.2);
  ctx.quadraticCurveTo(isFeminine ? 9.4 : 11.4, -0.3, isFeminine ? 9.2 : 11.2, 2.2);
  ctx.lineTo(-4.6, 2.2);
  ctx.closePath();
  ctx.fill();

  // Subtle sole trim & top leather glint
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(-4.4, 1.5, isFeminine ? 13.2 : 15.2, 0.85);
  ctx.restore();
}

/**
 * Draws a realistic semi-photorealistic human portrait head (~3/4 near-profile depth, adult proportions,
 * subsurface cheek lighting, sculpted nasal bridge shading, natural human iris sizing & fine hair strands).
 */
function drawProfileHead(
  ctx: CanvasRenderingContext2D,
  opts: {
    t: number;
    longHair: boolean;
    hasGlasses: boolean;
    eyesClosed: boolean;
    headTilt: number;
    fill: string;
    rim: string;
    accent: string;
    isIllustrated?: boolean;
    expression?: FacialExpressionType;
    isSpeaking?: boolean;
    dnaSpec?: CharacterAppearanceSpec;
  }
): void {
  const { t, longHair, hasGlasses, eyesClosed, headTilt, fill, rim, accent, isIllustrated, expression, isSpeaking, dnaSpec } = opts;

  ctx.save();
  ctx.rotate(headTilt);
  // True adult human 1:7.3 head-to-body ratio (~0.80x scale compared to older oversized cartoon head)
  ctx.scale(0.81, 0.82);

  const skinFill = isIllustrated && dnaSpec ? dnaSpec.skinToneHex : fill;
  const skinShadow = isIllustrated && dnaSpec ? dnaSpec.skinShadowHex : fill;
  const hairFill = isIllustrated && dnaSpec ? dnaSpec.hairColorHex : fill;
  const expr = expression || 'smiling';
  const isMasculine = dnaSpec?.genderPresentation === 'masculine';

  // Lush voluminous layered wavy hair silhouettes (chestnut/ebony cascading waves & thick sculpted curls)
  ctx.fillStyle = hairFill;
  const hairWave = Math.sin(t * 2.1) * 4.5;
  const hairWave2 = Math.cos(t * 2.5 + 0.8) * 3.2;
  if (longHair || dnaSpec?.hairStyle === 'long_flowing' || dnaSpec?.hairStyle === 'braided_waves') {
    const hairGrad = ctx.createLinearGradient(-30, -16, -6, 62);
    hairGrad.addColorStop(0, lerpColor(hairFill, '#8b5e3c', 0.16));
    hairGrad.addColorStop(0.45, hairFill);
    hairGrad.addColorStop(0.85, lerpColor(hairFill, '#09090b', 0.32));
    hairGrad.addColorStop(1, hairFill);
    ctx.fillStyle = hairGrad;

    // Back flowing waterfall cascade curls
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.bezierCurveTo(-26, -7, -33 - hairWave * 0.45, 22, -24 - hairWave, 62);
    ctx.quadraticCurveTo(-15 - hairWave * 0.35, 51, -10, 32);
    ctx.quadraticCurveTo(-16 - hairWave2, 52, -16.5 - hairWave2, 66);
    ctx.quadraticCurveTo(-4, 48, 0, 17);
    ctx.closePath();
    ctx.fill();

    // Soft textured curly hair crown volume
    ctx.beginPath();
    ctx.ellipse(-8.5, -5.8, 12.2, 13.0, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Fine chestnut/gold wavy hair strand shimmer strokes across cascading hair
    ctx.save();
    ctx.strokeStyle = lerpColor(hairFill, '#f6d27a', 0.36);
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.bezierCurveTo(-22, 14, -20 - hairWave * 0.3, 32, -17 - hairWave * 0.6, 52);
    ctx.stroke();
    ctx.restore();

    if (dnaSpec?.hairStyle === 'braided_waves') {
      ctx.fillStyle = dnaSpec.outfitAccentHex || accent;
      ctx.beginPath();
      ctx.ellipse(-20.5 - hairWave * 0.72, 50, 3.3, 2.0, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hairFill;
    }
  } else if (dnaSpec?.hairStyle === 'curly_bob') {
    for (const [cx, cy, cr] of [
      [-10.5, -7.5, 10.2],
      [-13.5, 4.5, 9.2],
      [-4.5, -14.5, 9.4],
      [-15.5, 12.5, 6.8],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + hairWave * 0.1, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Voluminous swept wavy crown curls (thick dark cinema hair waves instead of tight helmet cap!)
    const crownGrad = ctx.createLinearGradient(-16, -22, 14, -4);
    crownGrad.addColorStop(0, lerpColor(hairFill, '#050507', 0.35));
    crownGrad.addColorStop(0.55, hairFill);
    crownGrad.addColorStop(1, lerpColor(hairFill, '#78716c', 0.2));
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(-13.5, 5);
    ctx.bezierCurveTo(-19, -12, -10, -23.5, 2.5, -21.2);
    ctx.bezierCurveTo(9.5, -20.0, 14.8, -14.2, 13.8, -7.8);
    ctx.quadraticCurveTo(11.2, -10.2, 7.2, -7.4);
    ctx.quadraticCurveTo(2.0, -9.2, -4.2, -2.5);
    ctx.closePath();
    ctx.fill();
  }

  // Anatomically contoured human face profile (natural forehead -> subtle orbital brow -> graceful nose -> structured jaw & chin)
  if (isIllustrated && dnaSpec) {
    const skinGrad = ctx.createRadialGradient(4.5, -2.5, 2.5, -1.5, 3.5, 18.5);
    skinGrad.addColorStop(0, lerpColor(dnaSpec.skinToneHex, '#ffe4d6', 0.18)); // lit front cheekbone warmth
    skinGrad.addColorStop(0.55, dnaSpec.skinToneHex);
    skinGrad.addColorStop(0.84, dnaSpec.skinShadowHex); // natural facial curvature shadow
    skinGrad.addColorStop(1, lerpColor(dnaSpec.skinShadowHex, '#3b1d15', 0.28)); // neck-jaw recess
    ctx.fillStyle = skinGrad;
  } else {
    ctx.fillStyle = skinFill;
  }

  ctx.beginPath();
  ctx.moveTo(-5.2, 12.8);
  ctx.bezierCurveTo(-14.2, 9.2, -15.4, -11.8, -2.2, -15.0);
  ctx.bezierCurveTo(6.2, -15.6, 11.2, -10.8, 11.3, -4.6); // forehead to brow ridge
  ctx.quadraticCurveTo(11.1, -3.2, 11.6, -2.1); // subtle brow-to-bridge indent
  ctx.quadraticCurveTo(13.8, -0.4, 15.0, 1.2); // smooth realistic nasal bridge & tip
  ctx.quadraticCurveTo(14.7, 2.3, 12.4, 2.7); // under-nose curve
  ctx.quadraticCurveTo(13.4, 4.4, 12.3, 5.7); // philtrum & upper lip
  ctx.quadraticCurveTo(13.2, 7.5, 11.7, 9.0); // soft lower lip
  ctx.quadraticCurveTo(11.6, 10.4, 10.8, 11.0); // labiomental chin crease
  ctx.quadraticCurveTo(11.4, 13.4, 6.8, 14.1); // defined human chin
  ctx.quadraticCurveTo(0.4, 14.9, -5.2, 12.8);
  ctx.closePath();
  ctx.fill();

  if (isIllustrated && dnaSpec) {
    // Subsurface orbital socket & subtle nasal bridge plane shading (gives real 3D human facial depth!)
    ctx.save();
    const orbitShade = ctx.createRadialGradient(8.2, -3.8, 0.5, 8.2, -3.8, 5.4);
    orbitShade.addColorStop(0, 'rgba(92, 42, 32, 0.22)');
    orbitShade.addColorStop(1, 'rgba(92, 42, 32, 0)');
    ctx.fillStyle = orbitShade;
    ctx.beginPath();
    ctx.ellipse(8.2, -3.8, 5.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft cheekbone contour shadow under zygomatic arch + warm temple gleam
    const cheekContour = ctx.createLinearGradient(0, 4.5, 8.5, 11.5);
    cheekContour.addColorStop(0, 'rgba(82, 36, 26, 0.16)');
    cheekContour.addColorStop(1, 'rgba(82, 36, 26, 0)');
    ctx.fillStyle = cheekContour;
    ctx.beginPath();
    ctx.ellipse(3.6, 6.2, 5.8, 2.4, 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Warm painterly key highlight along cheekbone & nasal bridge
    const keyBone = ctx.createRadialGradient(9.2, -0.5, 0.2, 8.5, 0.2, 4.2);
    keyBone.addColorStop(0, 'rgba(255, 240, 224, 0.34)');
    keyBone.addColorStop(1, 'rgba(255, 240, 224, 0)');
    ctx.fillStyle = keyBone;
    ctx.beginPath();
    ctx.ellipse(8.8, 0.2, 4.1, 2.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Soft cheekbone warm flush + delicate jaw contour
    const cheekFlush = ctx.createRadialGradient(4.6, 2.4, 0.4, 4.6, 2.4, 4.8);
    cheekFlush.addColorStop(0, expr === 'smiling' || expr === 'laughing' || expr === 'touched_amazed' ? 'rgba(225, 92, 110, 0.28)' : 'rgba(215, 105, 100, 0.14)');
    cheekFlush.addColorStop(1, 'rgba(225, 92, 110, 0)');
    ctx.fillStyle = cheekFlush;
    ctx.beginPath();
    ctx.ellipse(4.6, 2.4, 4.8, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle nostril wing contour + corner-mouth dimple depth
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 0.72;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(11.8, 1.8, 0.9, 0.1, Math.PI * 0.9);
    ctx.stroke();

    // Realistic sculpted human ear with inner concha fold + delicate pearl ear stud gleam
    ctx.globalAlpha = 1;
    ctx.fillStyle = skinFill;
    ctx.beginPath();
    ctx.ellipse(-4.4, 2.0, 2.1, 3.9, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(-4.4, 2.0, 1.35, -1.2, 1.5);
    ctx.stroke();
    if (!isMasculine) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(-4.3, 4.9, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle mature jawline beard/stubble tint for masculine adults
    if (isMasculine) {
      ctx.fillStyle = lerpColor(skinShadow, hairFill, 0.45);
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.moveTo(0, 9.0);
      ctx.quadraticCurveTo(6.5, 10.5, 11.2, 9.5);
      ctx.quadraticCurveTo(11.4, 13.4, 6.8, 14.1);
      ctx.quadraticCurveTo(1.5, 14.6, -2.5, 11.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Flowing volumetric wavy locks curving softly over temple, forehead & shoulder (soft painted curls!)
  ctx.save();
  ctx.fillStyle = hairFill;
  ctx.beginPath();
  ctx.moveTo(-14.6, 2.5);
  ctx.bezierCurveTo(-16.5, -15.5, -2.5, -21.8, 12.0, -11.6);
  ctx.quadraticCurveTo(13.0 + hairWave * 0.12, -8.5, 9.6 + hairWave * 0.14, -7.0);
  ctx.quadraticCurveTo(5.0, -10.5, 1.4 + hairWave * 0.1, -6.2);
  ctx.quadraticCurveTo(-2.5, -3.5, -4.0, 1.8);
  ctx.quadraticCurveTo(-6.2 + hairWave * 0.14, 9.0, -9.2 + hairWave * 0.18, 14.2);
  if (longHair) {
    // Draped front shoulder wave curling past jawline for lush realistic cinema framing!
    ctx.bezierCurveTo(-9.5 + hairWave * 0.25, 24, -4.5 + hairWave * 0.3, 35, -1.5 + hairWave * 0.35, 42);
    ctx.quadraticCurveTo(-8.5 + hairWave * 0.2, 34, -12.8, 16);
  }
  ctx.quadraticCurveTo(-12.2, 7.5, -14.6, 2.5);
  ctx.closePath();
  ctx.fill();

  if (isIllustrated) {
    // Soft candlelight brushed-hair crown highlight + individual wavy strand lines
    ctx.strokeStyle = lerpColor(rim, '#fde68a', 0.45);
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10.2, -11.8);
    ctx.quadraticCurveTo(0, -16.8, 8.5, -10.8);
    ctx.stroke();

    ctx.strokeStyle = hairFill;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.72;
    ctx.beginPath();
    ctx.moveTo(4.2, -11.6);
    ctx.quadraticCurveTo(8.5 + hairWave * 0.14, -7.8, 11.2 + hairWave * 0.16, -5.6);
    ctx.moveTo(-2.5, 0.5);
    ctx.quadraticCurveTo(-4.8 + hairWave * 0.15, 7.8, -6.5 + hairWave * 0.2, 14.5);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle chiaroscuro candlelight edge reflection along nose bridge & chin (feathered, never hard outline!)
  ctx.save();
  ctx.strokeStyle = rim;
  ctx.globalAlpha = isIllustrated ? 0.20 : 0.40;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(6.2, -13.6);
  ctx.quadraticCurveTo(10.8, -11.0, 11.3, -4.6);
  ctx.quadraticCurveTo(13.5, -0.6, 15.0, 1.2);
  ctx.stroke();
  ctx.restore();

  // Natural Human Eye Proportions (Realistic Almond Lid + Subtle Far Brow + Natural Iris + Corneal Sparkle)
  const blinkCycle = (t * 0.42) % 1;
  const closedNow = eyesClosed || expr === 'blissful_closed' || blinkCycle > 0.945;

  if (isIllustrated) {
    ctx.save();
    // Expressive contoured natural eyebrow (tapered outer brow, realistic thickness)
    ctx.strokeStyle = hairFill;
    ctx.lineWidth = isMasculine ? 1.3 : 1.0;
    ctx.beginPath();
    if (expr === 'teary_sad') {
      ctx.moveTo(4.8, -6.6);
      ctx.quadraticCurveTo(7.8, -8.3, 10.8, -7.2);
    } else if (expr === 'touched_amazed' || expr === 'laughing') {
      ctx.moveTo(4.8, -8.0);
      ctx.quadraticCurveTo(7.8, -9.4, 10.9, -7.6);
    } else {
      ctx.moveTo(4.8, -7.1);
      ctx.quadraticCurveTo(7.8, -8.2, 10.8, -7.0);
    }
    ctx.stroke();

    // Subtle foreshortened far brow hint peeking above nose bridge (breaks flat 2D side-profile look!)
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(11.6, -7.2);
    ctx.quadraticCurveTo(12.3, -7.6, 12.6, -7.0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (closedNow || expr === 'laughing') {
      ctx.strokeStyle = '#241418';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      if (expr === 'laughing') {
        ctx.moveTo(5.6, -3.7);
        ctx.quadraticCurveTo(8.2, -5.2, 10.5, -3.6);
      } else {
        ctx.moveTo(5.6, -4.1);
        ctx.quadraticCurveTo(8.1, -2.6, 10.5, -3.9);
      }
      ctx.stroke();
    } else {
      // Realistic calm ivory sclera (softly shaded, smaller true human eye scale ~2.6x1.45)
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(8.2, -3.9, 2.55, 1.48, -0.04, 0, Math.PI * 2);
      ctx.fill();

      // Natural textured iris with dark limbal ring + deep pupil
      const eyeHex = dnaSpec?.eyeColorHex || '#271c19';
      const irisGrad = ctx.createRadialGradient(8.8, -4.1, 0.2, 8.8, -3.9, 1.42);
      irisGrad.addColorStop(0, '#09070a');
      irisGrad.addColorStop(0.58, eyeHex);
      irisGrad.addColorStop(1, '#334155');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(8.85, -3.9, 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Natural upper eyelid crease & lash line (organic film realism, not heavy cartoon eyeliner)
      ctx.strokeStyle = '#1b1114';
      ctx.lineWidth = isMasculine ? 1.15 : 1.35;
      ctx.beginPath();
      ctx.moveTo(5.4, -4.2);
      ctx.quadraticCurveTo(8.2, -5.7, 10.9, -4.1);
      ctx.stroke();

      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = 0.65;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(5.9, -5.4);
      ctx.quadraticCurveTo(8.2, -6.4, 10.3, -5.2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Subtle lower eyelid edge shade
      ctx.strokeStyle = skinShadow;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(6.0, -2.9);
      ctx.quadraticCurveTo(8.3, -2.2, 10.4, -2.9);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Realistic pinpoint corneal catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(9.2, -4.4, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Natural painted two-tone human lips (upper cupid's bow shadow + fuller satin lower lip + gloss glint)
    const upperLipTone = lerpColor(dnaSpec?.skinShadowHex || '#8b4a42', '#7f1d1d', 0.46);
    const lowerLipTone = lerpColor(dnaSpec?.skinToneHex || '#d99a7e', '#be185d', 0.42);
    ctx.strokeStyle = upperLipTone;
    ctx.lineWidth = 1.05;
    if (isSpeaking) {
      const speechOpen = Math.max(0, Math.sin(t * 13.5)) * 1.2 + 0.45;
      ctx.fillStyle = upperLipTone;
      ctx.beginPath();
      ctx.ellipse(10.8, 7.2, 1.45, speechOpen, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'laughing' || expr === 'smiling') {
      ctx.fillStyle = lowerLipTone;
      ctx.beginPath();
      ctx.moveTo(8.7, 7.0);
      ctx.quadraticCurveTo(10.8, 8.9, 12.5, 6.9);
      ctx.quadraticCurveTo(10.8, 7.6, 8.7, 7.0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8.8, 7.0);
      ctx.quadraticCurveTo(10.8, 8.1, 12.5, 6.8);
      ctx.stroke();
    } else if (expr === 'teary_sad') {
      ctx.beginPath();
      ctx.moveTo(9.0, 8.0);
      ctx.quadraticCurveTo(10.7, 7.0, 12.0, 7.8);
      ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(8.6, -1.3 + Math.sin(t * 2.2) * 0.45, 0.78, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (expr === 'touched_amazed') {
      ctx.fillStyle = upperLipTone;
      ctx.beginPath();
      ctx.ellipse(11.1, 7.3, 0.9, 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = lowerLipTone;
      ctx.beginPath();
      ctx.moveTo(9.0, 7.0);
      ctx.quadraticCurveTo(10.8, 8.4, 12.2, 6.9);
      ctx.quadraticCurveTo(10.8, 7.2, 9.0, 7.0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(9.1, 7.0);
      ctx.quadraticCurveTo(10.8, 7.6, 12.2, 6.9);
      ctx.stroke();
    }
    if (!isMasculine && expr !== 'teary_sad') {
      ctx.fillStyle = 'rgba(255, 241, 242, 0.55)';
      ctx.beginPath();
      ctx.ellipse(10.9, 7.9, 0.55, 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (!closedNow) {
    ctx.save();
    ctx.fillStyle = rim;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(8.2, -3.9, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (hasGlasses) {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.86;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.ellipse(8.2, -3.9, 3.3, 2.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

interface CharacterStyleProps {
  longHair: boolean;
  hasGlasses: boolean;
  hasScarf: boolean;
  scaleMult: number;
  fill: string;
  rim: string;
  accent: string;
  isIllustrated?: boolean;
  dnaSpec?: CharacterAppearanceSpec;
  expression?: FacialExpressionType;
  isSpeaking?: boolean;
}

/**
 * Draws an articulated character (rich 2D movie-illustrated OR poetic silhouette) from feet (`y = 0`) up to head (`y ~ -180`),
 * supporting kneeling (`kneelFactor 0..1`), bench sitting (`sitFactor 0..1`), arm angles, torso lean, and facial expressions.
 */
function drawBodyRig(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    facing: 1 | -1;
    t: number;
    kneelFactor: number; // 0 = standing, 1 = on one knee proposing
    sitFactor?: number; // 0 = standing, 1 = seated on bench
    walkSwing: number;
    torsoLean: number; // radians forward (+)
    headTilt: number;
    eyesClosed: boolean;
    armReachX: number; // relative hand X target from shoulder
    armReachY: number; // relative hand Y target from shoulder
    backArmX: number;
    backArmY: number;
    drawRingBox?: boolean;
    drawBouquet?: boolean;
    style: CharacterStyleProps;
  }
): { neckX: number; neckY: number; headX: number; headY: number; handX: number; handY: number } {
  const {
    x,
    y,
    scale,
    facing,
    t,
    kneelFactor,
    sitFactor = 0,
    walkSwing,
    torsoLean,
    headTilt,
    eyesClosed,
    armReachX,
    armReachY,
    backArmX,
    backArmY,
    drawRingBox,
    drawBouquet,
    style,
  } = opts;

  const breath = Math.sin(t * 2.1 + (facing > 0 ? 0 : 1.1)) * 1.6;
  const sway = Math.sin(t * 1.3 + (facing > 0 ? 0.3 : 1.7)) * 2.4;
  const kf = clamp01(kneelFactor);
  const sf = clamp01(sitFactor);
  const kScale = scale * style.scaleMult;
  const isIll = Boolean(style.isIllustrated && style.dnaSpec);
  const outfitFill = isIll ? style.dnaSpec!.outfitPrimaryHex : style.fill;
  const outfitAccent = isIll ? style.dnaSpec!.outfitAccentHex : style.accent;
  const skinFill = isIll ? style.dnaSpec!.skinToneHex : style.fill;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(kScale * facing, kScale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft ground shadow pool
  const shadowGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, 58 + kf * 18);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.46)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 3, 56 + kf * 14, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // True Adult Human 1:7.2 Proportions (longer athletic legs, natural tapered torso, delicate trapezius shoulders)
  const hipY = sf > 0.05 ? lerp(-90, -56, sf) : lerp(-90, -52, kf);
  const shoulderY = hipY - 58 - breath * 0.35;
  const skinShadowFill = isIll ? style.dnaSpec!.skinShadowHex : style.fill;
  const shoeColor = isIll ? lerpColor(outfitFill, '#090d16', 0.72) : style.fill;
  const explicitSkirt =
    style.dnaSpec?.outfitStyle === 'flowing_dress' || style.dnaSpec?.outfitStyle === 'traditional_saree';
  const explicitPants =
    style.dnaSpec?.outfitStyle === 'tailored_coat' ||
    style.dnaSpec?.outfitStyle === 'casual_knit' ||
    style.dnaSpec?.outfitStyle === 'hoodie_casual' ||
    style.dnaSpec?.outfitStyle === 'festive_kurta';
  const isFeminineOutfit =
    explicitSkirt || (!explicitPants && (style.dnaSpec?.genderPresentation === 'feminine' || style.longHair));

  // Sculpted Anatomical Back Leg (thigh quadriceps -> knee -> tapered calf -> slim ankle)
  const trouserFront = lerpColor(outfitFill, '#1e293b', 0.48);
  const trouserBack = lerpColor(outfitFill, '#090d16', 0.64);
  const backLegFill = isFeminineOutfit && isIll ? skinShadowFill : isIll ? trouserBack : style.fill;
  const strideLift = Math.max(0, Math.abs(walkSwing) - 0.15);
  let bKneeX = -10 + walkSwing * 10;
  let bKneeY = -46 - (walkSwing < -0.1 ? strideLift * 6 : 0);
  let bFootX = -9 + walkSwing * 16;
  let bFootY = -2 - (walkSwing < -0.15 ? strideLift * 10 : 0);
  if (sf > 0.05) {
    bKneeX = lerp(-10, 28, sf);
    bKneeY = lerp(-46, -52, sf);
    bFootX = lerp(-10, 32, sf);
    bFootY = -4;
  } else if (kf > 0.05) {
    bKneeX = lerp(-11, -18, kf);
    bKneeY = lerp(-46, -5, kf);
    bFootX = lerp(-10, -48, kf);
    bFootY = -3;
  }
  drawTaperedLimb(ctx, -4.5, hipY, bKneeX, bKneeY, bFootX, bFootY, 7.2, 4.8, 3.0, backLegFill);
  drawFootwear(ctx, bFootX, bFootY, shoeColor, outfitAccent, isFeminineOutfit);

  // Sculpted Anatomical Front Leg + Footwear
  const frontLegFill = isFeminineOutfit && isIll ? skinFill : isIll ? trouserFront : style.fill;
  let fKneeX = 11 - walkSwing * 9;
  let fKneeY = -46 - (walkSwing > 0.1 ? strideLift * 5 : 0);
  let fFootX = 10 - walkSwing * 16;
  let fFootY = -2 - (walkSwing > 0.15 ? strideLift * 9 : 0);
  if (sf > 0.05) {
    fKneeX = lerp(10, 36, sf);
    fKneeY = lerp(-46, -50, sf);
    fFootX = lerp(10, 40, sf);
    fFootY = -3;
  } else if (kf > 0.05) {
    fKneeX = lerp(11, 32, kf);
    fKneeY = lerp(-46, -46, kf);
    fFootX = lerp(10, 30, kf);
    fFootY = -2;
  }
  drawTaperedLimb(ctx, 4.5, hipY, fKneeX, fKneeY, fFootX, fFootY, 7.4, 4.9, 3.1, frontLegFill, isIll ? trouserBack : undefined);
  drawFootwear(ctx, fFootX, fFootY, shoeColor, outfitAccent, isFeminineOutfit);

  // Sculpted Back Arm + Graceful 5-Finger Hand
  const shBackX = Math.sin(torsoLean) * 42 - 3.5;
  const midBackX = (shBackX + backArmX) * 0.5 - 3.5;
  const midBackY = (shoulderY + backArmY) * 0.5 + 8;
  drawTaperedLimb(ctx, shBackX, shoulderY + 6, midBackX, midBackY, backArmX, backArmY, 5.2, 4.1, 2.7, skinShadowFill);
  if (isIll) {
    drawExpressiveHand(ctx, backArmX, backArmY, skinShadowFill, skinShadowFill, style.rim, -0.1);
  }

  // Realistic Anatomical Torso + Draped Clothing (sloping trapezius shoulder, narrow waist, hip/fabric shadows)
  const chestOff = Math.sin(torsoLean) * 44;
  if (isIll) {
    const torsoGrad = ctx.createLinearGradient(chestOff - 16, shoulderY, chestOff + 18, hipY + 12);
    torsoGrad.addColorStop(0, lerpColor(outfitFill, '#ffffff', 0.14));
    torsoGrad.addColorStop(0.55, outfitFill);
    torsoGrad.addColorStop(1, lerpColor(outfitFill, '#0f172a', 0.36));
    ctx.fillStyle = torsoGrad;
  } else {
    ctx.fillStyle = style.fill;
  }
  ctx.beginPath();
  ctx.moveTo(chestOff - 6.5, shoulderY - 3); // natural shoulder neck curve
  ctx.quadraticCurveTo(chestOff - 15.5, shoulderY + 2, chestOff - 16, shoulderY + 12); // sloping deltoid
  ctx.quadraticCurveTo(chestOff - 14, (shoulderY + hipY) * 0.55, -13.5, hipY - 12); // tapered waist
  if (isFeminineOutfit) {
    const skirtBackX = kf > 0.1 || sf > 0.1 ? -28 : -31 + sway * 0.55;
    const skirtFrontX = sf > 0.1 ? 32 : kf > 0.1 ? 18 : 29 + sway * 0.45;
    const hemY = sf > 0.1 ? hipY + 46 : kf > 0.1 ? -8 : -16;
    ctx.bezierCurveTo(-18, hipY + 12, skirtBackX, hemY - 8, skirtBackX, hemY);
    ctx.quadraticCurveTo(0, hemY + 5, skirtFrontX, hemY);
    ctx.bezierCurveTo(21, sf > 0.1 ? hipY + 22 : -44, 16, hipY + 2, 13.5, hipY - 12);
  } else {
    ctx.bezierCurveTo(-16, hipY + 2, -14, hipY + 16, -11, hipY + 18);
    ctx.lineTo(12, hipY + 16);
    ctx.bezierCurveTo(15, hipY + 5, 16, hipY - 5, 13.5, hipY - 12);
  }
  ctx.quadraticCurveTo(chestOff + 16, shoulderY + 16, chestOff + 14.5, shoulderY + 4);
  ctx.quadraticCurveTo(chestOff + 10.5, shoulderY - 1, chestOff + 6.5, shoulderY - 3);
  ctx.closePath();
  ctx.fill();

  // Layered chiaroscuro film wardrobe (lacy scalloped satin drape OR crisp white mandarin collar coat!)
  if (isIll) {
    ctx.save();
    if (isFeminineOutfit) {
      const hemY = sf > 0.1 ? hipY + 46 : kf > 0.1 ? -8 : -16;
      // Satin soft highlights along chest & draped skirt folds
      const silkSheen = ctx.createRadialGradient(chestOff + 2, shoulderY + 18, 2, chestOff + 2, hipY, 44);
      silkSheen.addColorStop(0, 'rgba(255, 248, 235, 0.22)');
      silkSheen.addColorStop(1, 'rgba(255, 248, 235, 0)');
      ctx.fillStyle = silkSheen;
      ctx.beginPath();
      ctx.ellipse(chestOff, shoulderY + 26, 14, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate scalloped lace / silk trim border near neckline
      ctx.strokeStyle = outfitAccent;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(chestOff - 6, shoulderY + 4);
      ctx.quadraticCurveTo(chestOff + 3, shoulderY + 12, chestOff + 11, shoulderY + 5);
      ctx.stroke();

      ctx.strokeStyle = lerpColor(outfitFill, '#090d16', 0.48);
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 1.4;
      for (const pleat of [-11, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(pleat * 0.55, hipY + 4);
        ctx.quadraticCurveTo(pleat * 1.15 + sway * 0.25, (hipY + hemY) * 0.5, pleat * 1.45 + sway * 0.4, hemY - 1);
        ctx.stroke();
      }
      ctx.strokeStyle = outfitAccent;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12.5, hipY - 9);
      ctx.quadraticCurveTo(0, hipY - 5, 12.5, hipY - 9);
      ctx.stroke();
    } else if (style.dnaSpec?.outfitStyle === 'tailored_coat') {
      // Crisp white mandarin/shirt collar peeking cleanly beneath deep velvet jacket lapels!
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(chestOff - 2, shoulderY - 3);
      ctx.quadraticCurveTo(chestOff + 4, shoulderY + 2, chestOff + 9.5, shoulderY + 2);
      ctx.lineTo(chestOff + 11.2, shoulderY + 8);
      ctx.lineTo(chestOff + 7.2, shoulderY + 22);
      ctx.lineTo(chestOff + 1.5, shoulderY + 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outfitAccent;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(chestOff + 2.5, shoulderY + 2);
      ctx.lineTo(chestOff + 11.5, shoulderY + 21);
      ctx.lineTo(chestOff + 6.5, shoulderY + 34);
      ctx.stroke();
    } else {
      ctx.fillStyle = outfitAccent;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(chestOff + 5.5, shoulderY + 3, 4.0, 20);
    }
    ctx.restore();
  }

  // Gentle rim light catching shoulder & outer contour
  ctx.save();
  ctx.strokeStyle = style.rim;
  ctx.globalAlpha = isIll ? 0.34 : 0.25;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(chestOff - 14, shoulderY + 4);
  ctx.quadraticCurveTo(-15.5, shoulderY + 30, -13.5, hipY - 8);
  ctx.stroke();
  ctx.restore();

  // Flowing semi-translucent draped saree pallu / silk scarf ribbon
  if ((style.hasScarf || (isIll && isFeminineOutfit)) && kf < 0.4 && sf < 0.4) {
    ctx.save();
    ctx.fillStyle = outfitAccent;
    ctx.globalAlpha = (isIll ? 0.68 : 0.62) * (1 - kf);
    ctx.beginPath();
    ctx.moveTo(chestOff - 8, shoulderY + 2);
    ctx.bezierCurveTo(
      chestOff - 17 - Math.sin(t * 2.1) * 4.2,
      shoulderY + 16,
      chestOff - 23 - Math.sin(t * 2.4) * 5.8,
      shoulderY + 36,
      chestOff - 21 - Math.sin(t * 2.0) * 5.8,
      shoulderY + 50
    );
    ctx.lineTo(chestOff - 12 - Math.sin(t * 2.0) * 4.2, shoulderY + 51);
    ctx.bezierCurveTo(chestOff - 11, shoulderY + 28, chestOff - 5, shoulderY + 14, chestOff + 3, shoulderY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Sculpted Anatomical Neck + Chin Shadow + Collarbone Tendon Shade + Human Portrait Head
  const neckX = chestOff + 2.2;
  const neckY = shoulderY - 11.5;
  ctx.save();
  ctx.fillStyle = skinFill;
  ctx.beginPath();
  ctx.moveTo(neckX - 3.8, neckY + 13);
  ctx.quadraticCurveTo(neckX - 3.2, neckY + 5, neckX - 3.6, neckY);
  ctx.lineTo(neckX + 3.8, neckY);
  ctx.quadraticCurveTo(neckX + 3.8, neckY + 6, neckX + 5.2, neckY + 13);
  ctx.closePath();
  ctx.fill();
  if (isIll) {
    ctx.fillStyle = skinShadowFill;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(neckX + 0.6, neckY + 2.8, 3.6, 2.0, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Delicate collarbone V highlight hint
    ctx.strokeStyle = skinShadowFill;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(neckX - 1.5, shoulderY + 1.5);
    ctx.quadraticCurveTo(neckX + 2.5, shoulderY + 3.2, neckX + 6.5, shoulderY + 1.5);
    ctx.stroke();
  }
  ctx.restore();

  const headX = chestOff + Math.sin(torsoLean) * 9 + 2.5;
  const headY = neckY - 7.5 - breath * 0.22;
  ctx.save();
  ctx.translate(headX, headY);
  drawProfileHead(ctx, {
    t,
    longHair: style.longHair,
    hasGlasses: style.hasGlasses,
    eyesClosed,
    headTilt,
    fill: style.fill,
    rim: style.rim,
    accent: outfitAccent,
    isIllustrated: isIll,
    expression: style.expression,
    isSpeaking: style.isSpeaking,
    dnaSpec: style.dnaSpec,
  });
  ctx.restore();

  // Front Sculpted Sleeve + Tapered Forearm + Graceful Multi-Finger Hand!
  const shFrontX = chestOff + 5.5;
  const shFrontY = shoulderY + 7;
  const midArmX = (shFrontX + armReachX) * 0.5 + 3;
  const midArmY = Math.max(shFrontY, armReachY) + 9.5;
  const elbowX = (midArmX + armReachX) * 0.5;
  const elbowY = (midArmY + armReachY) * 0.5;

  drawTaperedLimb(ctx, shFrontX, shFrontY, midArmX, midArmY, elbowX, elbowY, 5.7, 4.6, 4.0, outfitFill, isIll ? skinShadowFill : undefined);
  drawTaperedLimb(ctx, elbowX, elbowY, (elbowX + armReachX) * 0.5, (elbowY + armReachY) * 0.5, armReachX, armReachY, 3.8, 3.1, 2.4, isIll ? skinFill : style.fill, isIll ? skinShadowFill : undefined);
  if (isIll) {
    const handTilt = Math.atan2(armReachY - elbowY, armReachX - elbowX);
    drawExpressiveHand(ctx, armReachX, armReachY, skinFill, skinShadowFill, style.rim, handTilt);
  }

  ctx.save();
  ctx.strokeStyle = style.rim;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(shFrontX, shFrontY - 3);
  ctx.quadraticCurveTo(midArmX, midArmY - 3, armReachX, armReachY - 2);
  ctx.stroke();
  ctx.restore();

  // Crisp open proposal ring velvet box + visible golden diamond ring!
  if (drawRingBox) {
    ctx.save();
    ctx.fillStyle = style.fill;
    ctx.strokeStyle = style.rim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(armReachX - 3, armReachY - 5, 13, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(armReachX - 3, armReachY - 5);
    ctx.lineTo(armReachX - 9, armReachY - 14);
    ctx.lineTo(armReachX + 2, armReachY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clear golden ring circle + tiny delicate gem glint on top
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(armReachX + 4.5, armReachY - 8.5, 4.0, 0, Math.PI * 2);
    ctx.stroke();
    drawSparkleFlare(ctx, armReachX + 4.5, armReachY - 13.5, 5.2 + Math.sin(t * 4.5) * 1.4, '#fef08a', 0.92);
    ctx.restore();
  }

  // Optional glowing rose bouquet silhouette held tenderly
  if (drawBouquet) {
    ctx.save();
    ctx.translate(armReachX, armReachY);
    ctx.fillStyle = style.accent;
    ctx.globalAlpha = 0.9;
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      ctx.arc((b - 1.5) * 4.5, -5 - (b % 2) * 4, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  // Return world-space anchor points for coordinated overlaps (back arms, hands, lips!)
  return {
    neckX: x + neckX * kScale * facing,
    neckY: y + neckY * kScale,
    headX: x + (headX + 14 * Math.cos(headTilt)) * kScale * facing,
    headY: y + (headY + 6 + 14 * Math.sin(headTilt)) * kScale,
    handX: x + armReachX * kScale * facing,
    handY: y + armReachY * kScale,
  };
}

/**
 * Coordinates two characters together cleanly:
 * - Couples Proposal: Approach -> Kneel on 1 knee + open sparkling diamond ring box -> Rise into tender Kiss
 * - Couples Love/Romance: Hold glowing interlaced hands -> Warm Embrace -> Silhouette Kiss
 * - Brothers / Friends / Siblings / Family: Joyful approach -> Genuine two-armed Warm Hug -> Side-by-side shoulder embrace
 * - Missing / Long Distance: Longing gaze across horizon -> Reaching luminous memory reunion embrace
 * - Apology / Forgiveness: Humble rose offer -> Gentle hand lift -> Reconciling Warm Hug
 */
function drawStageBacklight(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  charBaseY: number,
  charScale: number,
  palette: PaletteColors
): void {
  // Radiant halo right behind characters so dark silhouettes, kneeling legs, hugs, and kissing profiles pop cleanly!
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const backY = charBaseY - 110 * charScale;
  const backRadius = 240 * charScale;
  const backGrad = ctx.createRadialGradient(centerX, backY, 10, centerX, backY, backRadius);
  backGrad.addColorStop(0, palette.accentPrimary);
  backGrad.addColorStop(0.45, palette.glowSoft);
  backGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.44;
  ctx.fillStyle = backGrad;
  ctx.beginPath();
  ctx.ellipse(centerX, backY, backRadius * 1.15, backRadius * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle pier / ground stage platform right at feet level so figures stand firmly grounded
  ctx.save();
  ctx.fillStyle = 'rgba(7, 4, 12, 0.78)';
  ctx.fillRect(0, charBaseY - 2 * charScale, ctx.canvas.width, ctx.canvas.height - charBaseY + 20);
  ctx.strokeStyle = palette.accentPrimary;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, charBaseY - 2 * charScale);
  ctx.lineTo(ctx.canvas.width, charBaseY - 2 * charScale);
  ctx.stroke();
  ctx.restore();
}

function drawBench2D(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  scale: number,
  palette: PaletteColors
): void {
  ctx.save();
  ctx.translate(centerX, baseY);
  ctx.scale(scale, scale);

  // Backrest slats
  ctx.fillStyle = '#4a2e1b';
  ctx.strokeStyle = palette.characterRim;
  ctx.lineWidth = 1.1;
  ctx.fillRect(-105, -102, 210, 14);
  ctx.fillRect(-105, -82, 210, 12);

  // Seat plank
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(-110, -56, 220, 12);
  ctx.strokeRect(-110, -56, 220, 12);

  // Wrought iron legs & armrests
  ctx.fillStyle = '#1e293b';
  for (const lx of [-92, 92]) {
    ctx.fillRect(lx - 4, -56, 8, 56);
    ctx.fillRect(lx - 3, -106, 6, 52);
    ctx.fillRect(lx - 8, -72, 16, 6);
  }
  ctx.restore();
}

function drawRelationshipCharacters(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  tSec: number,
  progress: number,
  scene: SceneRenderContext,
  motif: StoryMotif,
  hasFlowers: boolean,
  palette: PaletteColors,
  scaleUnit: number,
  beat?: SceneBeat,
  beatProgress = progress,
  dna?: CharacterIdentityDNA
): void {
  const { analysis, input, settings } = scene;
  const isPortrait = height > width;
  const charBaseY = height * (isPortrait ? 0.895 : 0.918);
  const charScale = scaleUnit * (isPortrait ? 2.08 : height === width ? 1.84 : 1.76);

  const charStyle = settings.characterStyle || analysis.recommendedCharacterStyle || 'illustrated_2d';
  const isIllustrated = charStyle !== 'silhouette_poetic';

  const senderGender = input.optional.senderGender || 'unspecified';
  const gender = input.optional.recipientGender || 'unspecified';
  const appText = (input.optional.appearanceOrCharacter || '').toLowerCase();
  const ageText = (input.optional.recipientAge || '').toLowerCase();

  const recipientLongHair =
    dna
      ? dna.recipient.hairStyle === 'long_flowing' || dna.recipient.hairStyle === 'braided_waves'
      : gender === 'female' || /long hair|braid|curl|saree|dupatta|ponytail/.test(appText);
  const senderLongHair =
    dna
      ? dna.sender.hairStyle === 'long_flowing' || dna.sender.hairStyle === 'braided_waves'
      : senderGender === 'female';
  const recipientGlasses = /glass|spectacle|specs/.test(appText);
  const childScale = /child|kid|baby|young|son|daughter|little/.test(`${ageText} ${input.relationship}`) ? 0.78 : 0.96;

  // Harmonize natural heights using CharacterIdentityDNA if available
  const leftIsFemale =
    dna ? dna.sender.genderPresentation === 'feminine' && dna.recipient.genderPresentation !== 'feminine' : senderLongHair && !recipientLongHair;
  const heightA = dna?.sender.ageScale || (leftIsFemale ? 0.96 : 1.0);
  const heightB =
    dna?.recipient.ageScale ||
    (motif === 'romantic' || motif === 'proposal' ? (leftIsFemale ? 1.03 : childScale) : childScale);

  const activeExpr: FacialExpressionType = beat?.expression || 'smiling';
  const speakingSide: 'sender' | 'recipient' =
    beat?.dialogueSpeaker || (beat?.actorRole === 'recipient_to_sender' || beat?.actorRole === 'recipient' ? 'recipient' : 'sender');
  const hasSpokenMoment = Boolean(beat?.dialogueText || beat?.characterAction === 'talking_dialogue');
  const styleA: CharacterStyleProps = {
    longHair: dna ? dna.sender.hairStyle === 'long_flowing' || dna.sender.hairStyle === 'braided_waves' : senderLongHair,
    hasGlasses: dna ? dna.sender.hasGlasses : false,
    hasScarf: motif !== 'proposal',
    scaleMult: heightA,
    fill: palette.characterFill,
    rim: palette.characterRim,
    accent: dna ? dna.sender.outfitAccentHex : palette.accentPrimary,
    isIllustrated,
    dnaSpec: dna?.sender,
    expression: activeExpr,
    isSpeaking: hasSpokenMoment && speakingSide === 'sender',
  };
  const styleB: CharacterStyleProps = {
    longHair: dna
      ? dna.recipient.hairStyle === 'long_flowing' || dna.recipient.hairStyle === 'braided_waves'
      : motif === 'romantic' || motif === 'proposal'
        ? recipientLongHair || gender === 'unspecified'
        : recipientLongHair,
    hasGlasses: dna ? dna.recipient.hasGlasses : recipientGlasses,
    hasScarf: false,
    scaleMult: heightB,
    fill: palette.characterFill,
    rim: palette.characterRim,
    accent: dna ? dna.recipient.outfitAccentHex : palette.accentSecondary,
    isIllustrated,
    dnaSpec: dna?.recipient,
    expression: beat?.characterAction === 'kneeling_proposal' ? 'touched_amazed' : activeExpr,
    isSpeaking: hasSpokenMoment && speakingSide === 'recipient',
  };

  const centerX = width * 0.5;
  drawStageBacklight(ctx, centerX, charBaseY, charScale, palette);
  const dynamic = analysis.relationshipDynamic;

  // Storyboard-driven per-scene action choreography
  if (beat && settings.storyboard && settings.storyboard.length > 0) {
    const bp = smoothstep(0.05, 0.95, beatProgress);
    const act = beat.characterAction;

    if (act === 'sitting_together') {
      drawBench2D(ctx, centerX, charBaseY, charScale, palette);
      drawFloatingHeartsAura(ctx, centerX, charBaseY - 190 * charScale, tSec, charScale, palette.accentSecondary, 0.35);
      drawBodyRig(ctx, {
        x: centerX - 28 * charScale,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        sitFactor: 1,
        walkSwing: 0,
        torsoLean: 0.04,
        headTilt: -0.06,
        eyesClosed: false,
        armReachX: 28,
        armReachY: -72,
        backArmX: 20,
        backArmY: -66,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + 28 * charScale,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.5,
        kneelFactor: 0,
        sitFactor: 1,
        walkSwing: 0,
        torsoLean: 0.08,
        headTilt: 0.14,
        eyesClosed: activeExpr === 'blissful_closed',
        armReachX: 26,
        armReachY: -74,
        backArmX: 18,
        backArmY: -66,
        style: styleB,
      });
      return;
    }

    if (act === 'kneeling_proposal') {
      const kneelFactor = smoothstep(0.15, 0.5, bp);
      const halfGap = lerp(82, 56, kneelFactor) * charScale;
      drawFloatingHeartsAura(ctx, centerX, charBaseY - 210 * charScale, tSec, charScale, palette.accentSecondary, kneelFactor * 0.75);
      drawBodyRig(ctx, {
        x: centerX - halfGap,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor,
        walkSwing: 0,
        torsoLean: 0.08,
        headTilt: -0.22 * kneelFactor,
        eyesClosed: false,
        armReachX: lerp(26, 46, kneelFactor),
        armReachY: lerp(-118, -104, kneelFactor),
        backArmX: 26,
        backArmY: -96,
        drawRingBox: kneelFactor > 0.3,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + halfGap * 0.88,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.4,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.04,
        headTilt: 0.16 * kneelFactor,
        eyesClosed: false,
        armReachX: 22,
        armReachY: lerp(-105, -126, kneelFactor),
        backArmX: 14,
        backArmY: -124,
        style: styleB,
      });
      return;
    }

    if (act === 'romantic_kiss') {
      const kissBlend = smoothstep(0.1, 0.55, bp);
      const halfGap = lerp(28, 14.6, kissBlend) * charScale;
      drawFloatingHeartsAura(ctx, centerX, charBaseY - 215 * charScale, tSec, charScale, palette.accentSecondary, 0.85);
      drawBodyRig(ctx, {
        x: centerX - halfGap,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.11,
        headTilt: leftIsFemale ? -0.22 : 0.14,
        eyesClosed: true,
        armReachX: 34,
        armReachY: -120,
        backArmX: 30,
        backArmY: -112,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + halfGap,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.3,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.11,
        headTilt: leftIsFemale ? 0.16 : -0.18,
        eyesClosed: true,
        armReachX: 32,
        armReachY: -138,
        backArmX: 26,
        backArmY: -136,
        style: styleB,
      });
      return;
    }

    if (act === 'hugging' || act === 'comfort_shoulder') {
      const hugBlend = smoothstep(0.05, 0.45, bp);
      const halfGap = lerp(42, 16.5, hugBlend) * charScale;
      const swayTilt = hugBlend * 0.13;
      drawBodyRig(ctx, {
        x: centerX - halfGap,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.08 + swayTilt,
        headTilt: 0.14,
        eyesClosed: hugBlend > 0.5,
        armReachX: 34,
        armReachY: -124,
        backArmX: 28,
        backArmY: -108,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + halfGap,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.4,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.08 + swayTilt,
        headTilt: 0.14,
        eyesClosed: hugBlend > 0.5,
        armReachX: 34,
        armReachY: -116,
        backArmX: 28,
        backArmY: -126,
        style: styleB,
      });
      return;
    }

    if (act === 'dancing_sway') {
      const waltz = Math.sin(tSec * 2.5);
      const swayX = Math.sin(tSec * 1.3) * 18 * charScale;
      const halfGap = 36 * charScale;
      drawFloatingHeartsAura(ctx, centerX + swayX, charBaseY - 210 * charScale, tSec, charScale, palette.accentPrimary, 0.55);
      drawBodyRig(ctx, {
        x: centerX - halfGap + swayX,
        y: charBaseY - Math.abs(waltz) * 6 * charScale,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: waltz * 0.45,
        torsoLean: 0.04 + waltz * 0.04,
        headTilt: -0.06,
        eyesClosed: false,
        armReachX: 38,
        armReachY: -158 + waltz * 10,
        backArmX: 28,
        backArmY: -108,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + halfGap + swayX,
        y: charBaseY - Math.abs(waltz) * 6 * charScale,
        scale: charScale,
        facing: -1,
        t: tSec + 0.25,
        kneelFactor: 0,
        walkSwing: -waltz * 0.45,
        torsoLean: 0.05 - waltz * 0.04,
        headTilt: 0.08,
        eyesClosed: false,
        armReachX: 38,
        armReachY: -158 + waltz * 10,
        backArmX: 26,
        backArmY: -115,
        style: styleB,
      });
      return;
    }

    if (act === 'running_towards') {
      const gap = lerp(185, 36, bp);
      const runCycle = bp < 0.88 ? Math.sin(tSec * 9.5) * 1.15 : 0;
      const strideLift = Math.abs(runCycle) * 7 * charScale;
      drawBodyRig(ctx, {
        x: centerX - gap * charScale,
        y: charBaseY - strideLift,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: runCycle,
        torsoLean: 0.2 * (1 - bp * 0.7),
        headTilt: -0.05,
        eyesClosed: false,
        armReachX: 38,
        armReachY: -116,
        backArmX: -12,
        backArmY: -94,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + gap * charScale,
        y: charBaseY - strideLift * 0.9,
        scale: charScale,
        facing: -1,
        t: tSec + 0.35,
        kneelFactor: 0,
        walkSwing: -runCycle,
        torsoLean: 0.2 * (1 - bp * 0.7),
        headTilt: 0.05,
        eyesClosed: false,
        armReachX: 38,
        armReachY: -116,
        backArmX: -12,
        backArmY: -94,
        style: styleB,
      });
      return;
    }

    if (act === 'crying_comfort') {
      const halfGap = 19 * charScale;
      drawBodyRig(ctx, {
        x: centerX - halfGap,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.12,
        headTilt: 0.1,
        eyesClosed: false,
        armReachX: 36,
        armReachY: -130,
        backArmX: 28,
        backArmY: -108,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + halfGap,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.4,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: 0.16,
        headTilt: -0.18,
        eyesClosed: true,
        armReachX: 14,
        armReachY: -146,
        backArmX: 26,
        backArmY: -118,
        style: { ...styleB, expression: 'teary_sad' },
      });
      return;
    }

    if (act === 'patting_head') {
      const blend = smoothstep(0.05, 0.38, bp);
      const halfGap = lerp(34, 18.5, blend) * charScale;
      const patWave = Math.sin(tSec * 5.2) * 3.8;
      const recipientPats = beat.actorRole === 'recipient_to_sender';
      drawSparkleFlare(
        ctx,
        centerX + (recipientPats ? -halfGap : halfGap) * 0.4,
        charBaseY - 196 * charScale + patWave,
        7.5,
        palette.accentPrimary,
        0.58
      );
      drawBodyRig(ctx, {
        x: centerX - halfGap,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: recipientPats ? 0.06 : 0.11,
        headTilt: recipientPats ? 0.15 : 0.07,
        eyesClosed: recipientPats && blend > 0.45,
        armReachX: recipientPats ? 26 : 33,
        armReachY: recipientPats ? -112 : -170 + patWave,
        backArmX: 24,
        backArmY: -110,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + halfGap,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.35,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: recipientPats ? 0.11 : 0.06,
        headTilt: recipientPats ? -0.07 : 0.16,
        eyesClosed: !recipientPats && blend > 0.45,
        armReachX: recipientPats ? 33 : 26,
        armReachY: recipientPats ? -170 + patWave : -112,
        backArmX: 24,
        backArmY: -110,
        style: styleB,
      });
      return;
    }

    if (act === 'talking_dialogue') {
      const talkGap = 48 * charScale;
      const speakerRight = speakingSide === 'recipient';
      const gestureY = -124 + Math.sin(tSec * 4.4) * 8;
      const listenerNod = Math.sin(tSec * 2.2) * 0.04;
      drawBodyRig(ctx, {
        x: centerX - talkGap,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: speakerRight ? 0.03 : 0.08,
        headTilt: speakerRight ? 0.06 + listenerNod : -0.03,
        eyesClosed: false,
        armReachX: speakerRight ? 26 : 39,
        armReachY: speakerRight ? -102 : gestureY,
        backArmX: 16,
        backArmY: -94,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + talkGap,
        y: charBaseY,
        scale: charScale,
        facing: -1,
        t: tSec + 0.35,
        kneelFactor: 0,
        walkSwing: 0,
        torsoLean: speakerRight ? 0.08 : 0.03,
        headTilt: speakerRight ? -0.03 : 0.06 + listenerNod,
        eyesClosed: false,
        armReachX: speakerRight ? 39 : 26,
        armReachY: speakerRight ? gestureY : -102,
        backArmX: 16,
        backArmY: -94,
        style: styleB,
      });
      return;
    }

    if (act === 'looking_back') {
      const stepGap = lerp(46, 84, bp) * charScale;
      const stepCycle = bp < 0.45 ? Math.sin(tSec * 4.4) * 0.8 : 0;
      const senderLeaves = beat.actorRole === 'sender_to_recipient';
      drawBodyRig(ctx, {
        x: centerX - stepGap,
        y: charBaseY,
        scale: charScale,
        facing: senderLeaves && bp < 0.34 ? -1 : 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing: senderLeaves ? stepCycle : 0,
        torsoLean: 0.04,
        headTilt: -0.08,
        eyesClosed: false,
        armReachX: senderLeaves ? 28 : 34,
        armReachY: -112,
        backArmX: 14,
        backArmY: -96,
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + stepGap,
        y: charBaseY,
        scale: charScale,
        facing: !senderLeaves && bp < 0.34 ? 1 : -1,
        t: tSec + 0.35,
        kneelFactor: 0,
        walkSwing: !senderLeaves ? -stepCycle : 0,
        torsoLean: 0.04,
        headTilt: -0.1,
        eyesClosed: false,
        armReachX: !senderLeaves ? 28 : 34,
        armReachY: -112,
        backArmX: 14,
        backArmY: -96,
        style: styleB,
      });
      return;
    }

    if (act === 'walking_in' || act === 'holding_hands' || act === 'waving_celebrating' || act === 'looking_at_partner' || act === 'turning_around' || act === 'standing_gaze') {
      const walkGap = act === 'walking_in' ? lerp(155, 42, bp) : act === 'standing_gaze' ? 92 : 44;
      const walkSwing = act === 'walking_in' && bp < 0.92 ? Math.sin(tSec * 4.8) : 0;
      const waveY = act === 'waving_celebrating' ? -182 + Math.sin(tSec * 5.2) * 12 : -100;
      const anchorA = drawBodyRig(ctx, {
        x: centerX - walkGap * charScale,
        y: charBaseY,
        scale: charScale,
        facing: 1,
        t: tSec,
        kneelFactor: 0,
        walkSwing,
        torsoLean: 0.03,
        headTilt: 0.03,
        eyesClosed: false,
        armReachX: 34,
        armReachY: act === 'holding_hands' ? -96 : -106,
        backArmX: act === 'waving_celebrating' ? -24 : 16,
        backArmY: waveY,
        drawBouquet: hasFlowers && act !== 'waving_celebrating',
        style: styleA,
      });
      drawBodyRig(ctx, {
        x: centerX + walkGap * charScale,
        y: charBaseY,
        scale: charScale,
        facing: act === 'turning_around' && bp < 0.4 ? 1 : -1,
        t: tSec + 0.4,
        kneelFactor: 0,
        walkSwing: -walkSwing * 0.8,
        torsoLean: 0.03,
        headTilt: -0.04,
        eyesClosed: false,
        armReachX: 34,
        armReachY: act === 'holding_hands' ? -96 : -106,
        backArmX: act === 'waving_celebrating' ? -24 : 14,
        backArmY: waveY,
        style: styleB,
      });
      if (act === 'holding_hands') {
        drawSparkleFlare(ctx, anchorA.handX, anchorA.handY, 7.5, palette.accentPrimary, 0.72);
      }
      return;
    }
  }

  // CASE 1 (Legacy fallback): PROPOSAL CHOREOGRAPHY (Approach -> Kneel + Glowing Ring -> Rise into Clear Kiss!)
  if (motif === 'proposal' || (dynamic === 'romantic_intimacy' && /marry|ring|propos|💍/.test(input.originalMessage.toLowerCase()))) {
    const approach = smoothstep(0.02, 0.22, progress);
    const kneelIn = smoothstep(0.20, 0.30, progress);
    const kneelOut = smoothstep(0.68, 0.77, progress);
    const kneelFactor = kneelIn * (1 - kneelOut);
    const kissBlend = smoothstep(0.76, 0.88, progress);

    const walkSwing = approach < 0.98 ? Math.sin(tSec * 4.5) * (1 - kneelIn) : 0;

    // Distance calibrates cleanly so side-profile lips meet warmly during climax kiss!
    const halfGap = lerp(lerp(135, 62, approach), 14.6, kissBlend) * charScale;
    const xA = centerX - halfGap;
    const xB = centerX + halfGap;

    const armAX = lerp(lerp(22, 46, kneelFactor), 34, kissBlend);
    const armAY = lerp(lerp(-128, -118, kneelFactor), -120, kissBlend);

    const handNearHeart = kneelFactor * (1 - kissBlend);
    const armBX = lerp(lerp(20, 21, handNearHeart), 32, kissBlend);
    const armBY = lerp(lerp(-105, -126, handNearHeart), -138, kissBlend);

    const headTiltA = lerp(lerp(0.04, -0.22, kneelFactor), leftIsFemale ? -0.22 : 0.14, kissBlend);
    const headTiltB = lerp(lerp(-0.04, 0.18, kneelFactor), leftIsFemale ? 0.16 : -0.18, kissBlend);

    drawFloatingHeartsAura(ctx, centerX, charBaseY - 215 * charScale, tSec, charScale, palette.accentSecondary, kneelFactor * 0.55 + kissBlend);

    drawBodyRig(ctx, {
      x: xA,
      y: charBaseY,
      scale: charScale,
      facing: 1,
      t: tSec,
      kneelFactor,
      walkSwing,
      torsoLean: lerp(0.04, 0.1, kissBlend),
      headTilt: headTiltA,
      eyesClosed: kissBlend > 0.55,
      armReachX: armAX,
      armReachY: armAY,
      backArmX: kissBlend > 0.4 ? 30 : 12,
      backArmY: kissBlend > 0.4 ? -115 : -82,
      drawRingBox: kneelFactor > 0.35 && kissBlend < 0.3,
      drawBouquet: kneelFactor < 0.2 && approach > 0.1,
      style: styleA,
    });

    drawBodyRig(ctx, {
      x: xB,
      y: charBaseY,
      scale: charScale,
      facing: -1,
      t: tSec + 0.4,
      kneelFactor: 0,
      walkSwing: -walkSwing * 0.6,
      torsoLean: lerp(0.02, 0.11, kissBlend),
      headTilt: headTiltB,
      eyesClosed: kissBlend > 0.55,
      armReachX: armBX,
      armReachY: armBY,
      backArmX: handNearHeart > 0.3 ? 11 : kissBlend > 0.4 ? 28 : 12,
      backArmY: handNearHeart > 0.3 ? -130 : kissBlend > 0.4 ? -136 : -84,
      style: styleB,
    });
    return;
  }

  // CASE 2: ROMANTIC COUPLE CHOREOGRAPHY (Holding hands -> Warm Embrace -> Clear Silhouette Kiss!)
  if (dynamic === 'romantic_intimacy') {
    const approach = smoothstep(0.04, 0.28, progress);
    const embraceBlend = smoothstep(0.28, 0.44, progress);
    const kissBlend = smoothstep(0.62, 0.78, progress);

    const halfGap = lerp(lerp(95, 28, approach), 14.6, kissBlend) * charScale;
    const xA = centerX - halfGap;
    const xB = centerX + halfGap;

    drawFloatingHeartsAura(ctx, centerX, charBaseY - 215 * charScale, tSec, charScale, palette.accentSecondary, embraceBlend * 0.7 + kissBlend);

    const anchorA = drawBodyRig(ctx, {
      x: xA,
      y: charBaseY,
      scale: charScale,
      facing: 1,
      t: tSec,
      kneelFactor: 0,
      walkSwing: (1 - approach) * Math.sin(tSec * 4.0) * 0.8,
      torsoLean: lerp(0.03, 0.11, kissBlend),
      headTilt: lerp(0.05, leftIsFemale ? -0.22 : 0.14, kissBlend),
      eyesClosed: kissBlend > 0.45 || embraceBlend > 0.6,
      armReachX: lerp(34, 34, embraceBlend),
      armReachY: lerp(-96, -120, embraceBlend),
      backArmX: embraceBlend > 0.4 ? 30 : 12,
      backArmY: embraceBlend > 0.4 ? -110 : -85,
      drawBouquet: hasFlowers && embraceBlend < 0.5,
      style: styleA,
    });

    drawBodyRig(ctx, {
      x: xB,
      y: charBaseY,
      scale: charScale,
      facing: -1,
      t: tSec + 0.5,
      kneelFactor: 0,
      walkSwing: -(1 - approach) * Math.sin(tSec * 4.0) * 0.6,
      torsoLean: lerp(0.03, 0.11, kissBlend),
      headTilt: lerp(-0.04, leftIsFemale ? 0.16 : -0.18, kissBlend),
      eyesClosed: kissBlend > 0.45 || embraceBlend > 0.6,
      armReachX: lerp(34, 32, embraceBlend),
      armReachY: lerp(-96, -140, embraceBlend),
      backArmX: embraceBlend > 0.4 ? 26 : 10,
      backArmY: embraceBlend > 0.4 ? -136 : -84,
      style: styleB,
    });

    if (embraceBlend < 0.5) {
      drawSparkleFlare(ctx, anchorA.handX, anchorA.handY, 7, palette.accentPrimary, 0.55);
    }
    return;
  }

  // CASE 3: BROTHERS / SISTERS / BEST FRIENDS / FAMILY CHOREOGRAPHY (Warm Joyful Hug & Shoulder Embrace!)
  if (dynamic === 'platonic_companionship' || dynamic === 'familial_warmth' || dynamic === 'celebratory_bond') {
    const approach = smoothstep(0.04, 0.28, progress);
    const hugIn = smoothstep(0.26, 0.40, progress);
    const hugHold = hugIn * (1 - smoothstep(0.76, 0.88, progress));
    const sideJoy = smoothstep(0.76, 0.88, progress);

    const halfGap = lerp(lerp(96, 22.5, hugIn), 36, sideJoy) * charScale;
    const xA = centerX - halfGap;
    const xB = centerX + halfGap;

    const hugTilt = hugHold * 0.11;
    const isCeleb = analysis.primaryEmotion === 'celebration' || analysis.primaryEmotion === 'happiness' || motif === 'friendship';

    drawBodyRig(ctx, {
      x: xA,
      y: charBaseY,
      scale: charScale,
      facing: 1,
      t: tSec,
      kneelFactor: 0,
      walkSwing: (1 - approach) * Math.sin(tSec * 4.2) * 0.8,
      torsoLean: 0.04 + hugTilt,
      headTilt: lerp(0.04, 0.12, hugHold),
      eyesClosed: hugHold > 0.4,
      armReachX: lerp(28, 40, hugIn),
      armReachY: lerp(-102, -138, hugIn),
      backArmX: hugHold > 0.3 ? 34 : isCeleb && sideJoy > 0.5 ? -24 : 14,
      backArmY: hugHold > 0.3 ? -112 : isCeleb && sideJoy > 0.5 ? -185 + Math.sin(tSec * 4) * 6 : -84,
      style: styleA,
    });

    drawBodyRig(ctx, {
      x: xB,
      y: charBaseY,
      scale: charScale,
      facing: -1,
      t: tSec + 0.4,
      kneelFactor: 0,
      walkSwing: -(1 - approach) * Math.sin(tSec * 4.2) * 0.7,
      torsoLean: 0.03 + hugTilt,
      headTilt: lerp(-0.04, 0.11, hugHold),
      eyesClosed: hugHold > 0.4,
      armReachX: lerp(28, 38, hugIn),
      armReachY: lerp(-98, -118, hugIn),
      backArmX: hugHold > 0.3 ? 30 : isCeleb && sideJoy > 0.5 ? -26 : 12,
      backArmY: hugHold > 0.3 ? -136 : isCeleb && sideJoy > 0.5 ? -180 - Math.sin(tSec * 4) * 6 : -84,
      drawBouquet: hasFlowers && hugHold < 0.25,
      style: styleB,
    });
    return;
  }

  // CASE 4: DISTANT LONGING REUNION (Reaching across twilight -> luminous memory hug!)
  if (dynamic === 'distant_longing' || analysis.primaryEmotion === 'loneliness') {
    const reunionBlend = smoothstep(0.55, 0.85, progress);
    const xA = lerp(width * 0.36, centerX - 24 * charScale, reunionBlend);
    const xB = lerp(width * 0.70, centerX + 24 * charScale, reunionBlend);

    drawBodyRig(ctx, {
      x: xA,
      y: charBaseY,
      scale: charScale,
      facing: 1,
      t: tSec,
      kneelFactor: 0,
      walkSwing: 0,
      torsoLean: lerp(0.05, 0.12, reunionBlend),
      headTilt: lerp(-0.14, 0.08, reunionBlend),
      eyesClosed: reunionBlend > 0.5,
      armReachX: lerp(38, 40, reunionBlend),
      armReachY: lerp(-136, -124, reunionBlend),
      backArmX: reunionBlend > 0.5 ? 30 : 12,
      backArmY: reunionBlend > 0.5 ? -115 : -82,
      drawBouquet: hasFlowers,
      style: styleB,
    });

    ctx.save();
    ctx.globalAlpha = 0.36 + reunionBlend * 0.58;
    drawBodyRig(ctx, {
      x: xB,
      y: charBaseY - (1 - reunionBlend) * 14 * scaleUnit,
      scale: charScale,
      facing: -1,
      t: tSec + 0.5,
      kneelFactor: 0,
      walkSwing: 0,
      torsoLean: 0.08,
      headTilt: 0.08,
      eyesClosed: reunionBlend > 0.5,
      armReachX: 38,
      armReachY: lerp(-136, -138, reunionBlend),
      backArmX: 28,
      backArmY: -120,
      style: { ...styleA, fill: palette.silhouetteFar, rim: palette.accentPrimary },
    });
    ctx.restore();
    return;
  }

  // CASE 5: APOLOGY / FORGIVENESS / GRATITUDE (Humble gift/bow -> Reconciling Warm Hug!)
  const reconcileBlend = smoothstep(0.42, 0.72, progress);
  const halfGap = lerp(82, 23, reconcileBlend) * charScale;

  drawBodyRig(ctx, {
    x: centerX - halfGap,
    y: charBaseY,
    scale: charScale,
    facing: 1,
    t: tSec,
    kneelFactor: 0,
    walkSwing: reconcileBlend < 0.2 ? Math.sin(tSec * 3.5) * 0.4 : 0,
    torsoLean: lerp(0.14, 0.1, reconcileBlend),
    headTilt: lerp(0.18, 0.08, reconcileBlend),
    eyesClosed: reconcileBlend > 0.5,
    armReachX: 40,
    armReachY: lerp(-124, -132, reconcileBlend),
    backArmX: reconcileBlend > 0.4 ? 32 : 12,
    backArmY: reconcileBlend > 0.4 ? -115 : -82,
    drawBouquet: motif === 'apology' || hasFlowers,
    style: styleA,
  });

  drawBodyRig(ctx, {
    x: centerX + halfGap,
    y: charBaseY,
    scale: charScale,
    facing: -1,
    t: tSec + 0.3,
    kneelFactor: 0,
    walkSwing: 0,
    torsoLean: lerp(0.02, 0.1, reconcileBlend),
    headTilt: lerp(-0.04, 0.12, reconcileBlend),
    eyesClosed: reconcileBlend > 0.5,
    armReachX: lerp(20, 38, reconcileBlend),
    armReachY: lerp(-102, -136, reconcileBlend),
    backArmX: reconcileBlend > 0.4 ? 30 : 12,
    backArmY: reconcileBlend > 0.4 ? -120 : -84,
    style: styleB,
  });
}

/**
 * Renders one deterministic high-atmosphere cinema frame at time `tSec` onto `ctx`.
 */
function drawCreativeTransitionEffect(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  transition: SceneTransitionType | undefined,
  boundaryAlpha: number,
  localProgress: number,
  tSec: number,
  seed: number,
  palette: PaletteColors,
  scaleUnit: number
): void {
  const mode = transition || 'smooth_dissolve';
  const entryWindow = localProgress < 0.18 ? 1 - smoothstep(0, 0.18, localProgress) : 0;
  const exitWindow = localProgress > 0.88 ? smoothstep(0.88, 1.0, localProgress) : 0;
  const strength = Math.max(entryWindow, exitWindow, boundaryAlpha < 1 ? 1 - boundaryAlpha : 0);
  if (strength <= 0.01) return;

  ctx.save();
  if (mode === 'rain_to_blossoms' && entryWindow > 0.02) {
    const parts = createSceneParticles(seed + 88, 28);
    const morph = clamp01(localProgress / 0.18);
    for (const p of parts) {
      const px = p.x * width;
      const py = ((p.y * height + tSec * 220 * (1 - morph)) % height);
      if (morph < 0.48) {
        ctx.strokeStyle = '#93c5fd';
        ctx.globalAlpha = entryWindow * 0.7;
        ctx.lineWidth = 2 * scaleUnit;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 6 * scaleUnit, py + 28 * scaleUnit);
        ctx.stroke();
      } else {
        ctx.fillStyle = palette.accentSecondary;
        ctx.globalAlpha = entryWindow * 0.85;
        ctx.beginPath();
        ctx.ellipse(px, py, 9 * scaleUnit, 5 * scaleUnit, morph * 2 + p.phase, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (mode === 'stars_to_particles') {
    const parts = createSceneParticles(seed + 91, 24);
    ctx.globalCompositeOperation = 'screen';
    for (const p of parts) {
      const px = p.x * width + Math.sin(tSec * 2 + p.phase) * 24 * scaleUnit;
      const py = lerp(height * 0.15, height * 0.78, p.y) + (1 - entryWindow) * 35 * scaleUnit;
      ctx.globalAlpha = strength * 0.75;
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.arc(px, py, (3 + p.size * 5) * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'light_iris_reveal') {
    const maxR = Math.hypot(width, height) * 0.75;
    const irisR = maxR * (0.25 + (1 - entryWindow) * 0.9);
    const iris = ctx.createRadialGradient(width * 0.5, height * 0.5, irisR * 0.65, width * 0.5, height * 0.5, irisR);
    iris.addColorStop(0, 'rgba(255,255,255,0)');
    iris.addColorStop(1, 'rgba(8, 5, 16, 0.78)');
    ctx.fillStyle = iris;
    ctx.globalAlpha = strength;
    ctx.fillRect(0, 0, width, height);
  } else if (mode === 'portal_walkthrough') {
    const r = Math.min(width, height) * (0.42 + (1 - entryWindow) * 0.35);
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = palette.accentPrimary;
    ctx.lineWidth = (4 + strength * 6) * scaleUnit;
    ctx.globalAlpha = strength * 0.65;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.62, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mode === 'petal_sweep') {
    const sweepX = (1 - entryWindow) * width * 1.15;
    const grad = ctx.createLinearGradient(sweepX - 180 * scaleUnit, 0, sweepX + 180 * scaleUnit, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, palette.glowSoft);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = strength * 0.85;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = mode === 'golden_dissolve' ? 'rgba(251, 191, 36, 0.16)' : 'rgba(6, 3, 14, 0.28)';
    ctx.globalAlpha = strength;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function drawDialogueSpeechBubble(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  beat: SceneBeat,
  scene: SceneRenderContext,
  palette: PaletteColors,
  scaleUnit: number
): void {
  const spoken = beat.dialogueText?.trim();
  if (!spoken) return;

  const speaker: 'sender' | 'recipient' =
    beat.dialogueSpeaker || (beat.actorRole === 'recipient_to_sender' || beat.actorRole === 'recipient' ? 'recipient' : 'sender');
  const speakerLabel =
    speaker === 'recipient'
      ? scene.input.recipientName || (scene.uiLanguage === 'ta' ? 'பெறுநர்' : 'Recipient')
      : scene.uiLanguage === 'ta' ? 'நீங்கள்' : 'You';

  const isPortrait = height > width;
  const maxBoxW = isPortrait ? width * 0.72 : width * 0.31;
  const padX = 20 * scaleUnit;
  const padY = 14 * scaleUnit;
  const labelSize = Math.round(16 * scaleUnit);
  const textSize = Math.round((isPortrait ? 24 : 21) * scaleUnit);
  const lineH = textSize * 1.35;

  ctx.save();
  ctx.font = `italic 500 ${textSize}px ${FONT_STACK_SANS}`;
  const lines = wrapTextLossless(ctx, `“${spoken}”`, maxBoxW - padX * 2).slice(0, 4);

  let measuredW = 0;
  for (const ln of lines) {
    measuredW = Math.max(measuredW, ctx.measureText(ln).width);
  }
  ctx.font = `700 ${labelSize}px ${FONT_STACK_SANS}`;
  measuredW = Math.max(measuredW, ctx.measureText(speakerLabel).width + 16 * scaleUnit);

  const boxW = Math.min(maxBoxW, measuredW + padX * 2);
  const boxH = padY * 2 + labelSize * 1.45 + lines.length * lineH;

  const isCloseupShot =
    beat.cameraShot === 'emotional_closeup' || beat.cameraShot === 'extreme_closeup';
  const bubbleSafe = getLastScene3DSafeArea();
  let centerX = width * 0.5;
  let centerY = height * (isPortrait ? 0.555 : 0.53);
  if (isCloseupShot) {
    // Keep dialogue bubble cleanly below faces/shoulders during close-ups
    const lowerTarget = bubbleSafe ? Math.min(0.84, Math.max(0.76, bubbleSafe.maxChinY + 0.24)) : 0.80;
    centerY = height * lowerTarget;
    centerX = speaker === 'recipient' ? width * (isPortrait ? 0.54 : 0.62) : width * (isPortrait ? 0.46 : 0.38);
  } else if (isPortrait) {
    centerX = speaker === 'recipient' ? width * 0.57 : speaker === 'sender' ? width * 0.43 : width * 0.5;
  } else {
    centerX =
      speaker === 'recipient'
        ? Math.min(width - boxW * 0.54, width * 0.77)
        : Math.max(boxW * 0.54, width * 0.23);
    centerY = height * 0.53;
  }

  const left = Math.max(16 * scaleUnit, Math.min(width - boxW - 16 * scaleUnit, centerX - boxW / 2));
  const minSafeBubbleTop = bubbleSafe ? height * Math.min(0.78, bubbleSafe.maxChinY + 0.05) : height * 0.36;
  const top = Math.max(isCloseupShot ? minSafeBubbleTop : height * 0.36, Math.min(height - boxH - 16 * scaleUnit, centerY - boxH / 2));
  const radius = 18 * scaleUnit;

  // Translucent dark-glass cinema caption bubble
  ctx.fillStyle = 'rgba(10, 7, 19, 0.80)';
  ctx.strokeStyle = palette.accentPrimary;
  ctx.lineWidth = 1.6 * scaleUnit;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 18 * scaleUnit;

  ctx.beginPath();
  ctx.moveTo(left + radius, top);
  ctx.lineTo(left + boxW - radius, top);
  ctx.quadraticCurveTo(left + boxW, top, left + boxW, top + radius);
  ctx.lineTo(left + boxW, top + boxH - radius);
  ctx.quadraticCurveTo(left + boxW, top + boxH, left + boxW - radius, top + boxH);
  ctx.lineTo(left + radius, top + boxH);
  ctx.quadraticCurveTo(left, top + boxH, left, top + boxH - radius);
  ctx.lineTo(left, top + radius);
  ctx.quadraticCurveTo(left, top, left + radius, top);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  // Pointer tail aimed gently toward speaking character
  ctx.fillStyle = 'rgba(10, 7, 19, 0.82)';
  ctx.beginPath();
  if (isPortrait) {
    const baseTipX = speaker === 'recipient' ? left + boxW * 0.68 : left + boxW * 0.32;
    ctx.moveTo(baseTipX - 9 * scaleUnit, top + boxH - 1);
    ctx.lineTo(baseTipX + (speaker === 'recipient' ? 12 : -12) * scaleUnit, top + boxH + 15 * scaleUnit);
    ctx.lineTo(baseTipX + 9 * scaleUnit, top + boxH - 1);
  } else if (speaker === 'sender') {
    const baseTipY = top + boxH * 0.62;
    ctx.moveTo(left + boxW - 1, baseTipY - 8 * scaleUnit);
    ctx.lineTo(left + boxW + 16 * scaleUnit, baseTipY + 6 * scaleUnit);
    ctx.lineTo(left + boxW - 1, baseTipY + 8 * scaleUnit);
  } else {
    const baseTipY = top + boxH * 0.62;
    ctx.moveTo(left + 1, baseTipY - 8 * scaleUnit);
    ctx.lineTo(left - 16 * scaleUnit, baseTipY + 6 * scaleUnit);
    ctx.lineTo(left + 1, baseTipY + 8 * scaleUnit);
  }
  ctx.closePath();
  ctx.fill();

  // Speaker badge
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${labelSize}px ${FONT_STACK_SANS}`;
  ctx.fillStyle = palette.accentPrimary;
  ctx.fillText(speakerLabel, left + padX, top + padY * 0.82);

  // Spoken quote lines (strictly dialogueText, NEVER merged into originalMessage)
  ctx.font = `italic 500 ${textSize}px ${FONT_STACK_SANS}`;
  ctx.fillStyle = '#faf8ff';
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, left + padX, top + padY * 0.82 + labelSize * 1.45 + idx * lineH);
  });

  ctx.restore();
}

export function renderSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tSec: number,
  scene: SceneRenderContext
): FrameDrawReport {
  const { analysis, settings, segments } = scene;
  const timeline = computeTimeline(segments, settings.durationSeconds);
  const progress = clamp01(tSec / timeline.durationSec);
  const basePalette = PALETTES[settings.palette] || PALETTES.rose_amber;
  const { motif, hasFlowers } = detectStoryMotif(scene);
  const scaleUnit = Math.min(width, height) / 1080;
  const isPortrait = height > width;

  const effectiveCategory: AnimationCategory =
    settings.animationCategory || analysis.recommendedAnimationCategory || '2d_cinematic';
  const dna = settings.characterDNA || analysis.characterDNA || getFallbackCharacterDNA(scene);
  const { beat, localProgress, boundaryAlpha } = resolveActiveBeat(scene, progress);
  const activeEnv = beat.environment || settings.environment;
  const activeLighting = beat.lighting || settings.lighting;
  const customBg = getCachedCustomBg(settings, beat);

  // Maintain A-to-B visual scene crossfade continuity across beat boundaries
  const isSequential =
    crossfadeState.lastTSec !== undefined &&
    tSec >= crossfadeState.lastTSec &&
    tSec - crossfadeState.lastTSec < 0.25;
  if (!isSequential) {
    crossfadeState.prevCanvas = undefined;
    crossfadeState.fadeStartSec = undefined;
    crossfadeState.lastBeatIdx = beat.sceneIndex;
  } else if (crossfadeState.lastBeatIdx !== undefined && crossfadeState.lastBeatIdx !== beat.sceneIndex) {
    if (crossfadeState.snapCanvas) {
      captureSnapshot(crossfadeState.snapCanvas as unknown as HTMLCanvasElement, 'prev', width, height);
      crossfadeState.fadeStartSec = tSec;
    }
    crossfadeState.lastBeatIdx = beat.sceneIndex;
  } else {
    crossfadeState.lastBeatIdx = beat.sceneIndex;
  }
  crossfadeState.lastTSec = tSec;
  const crossfadeRemain =
    crossfadeState.fadeStartSec !== undefined && crossfadeState.prevCanvas
      ? 1 - smoothstep(0, 0.36, tSec - crossfadeState.fadeStartSec)
      : 0;

  const shouldUse3D = effectiveCategory === '3d_animation' || effectiveCategory === 'cinematic_hybrid';

  if (shouldUse3D) {
    const canvas3d = renderScene3DToCanvas(width, height, tSec, {
      beat,
      localProgress,
      globalProgress: progress,
      settings,
      dna,
      dynamic: analysis.relationshipDynamic,
      palette: basePalette,
      transparentBg: Boolean(customBg),
      endingActive: tSec >= timeline.endingStartSec,
    });
    if (canvas3d) {
      ctx.save();
      ctx.clearRect(0, 0, width, height);
      if (customBg) {
        drawCustomBackgroundLayer(ctx, customBg.img, width, height, customBg.cfg, beat, basePalette, scaleUnit);
      }
      ctx.drawImage(canvas3d, 0, 0, width, height);

      // Blend previous beat frame cleanly behind text for seamless crossfade cuts
      if (crossfadeRemain > 0.01 && crossfadeState.prevCanvas) {
        ctx.save();
        ctx.globalAlpha = crossfadeRemain;
        ctx.drawImage(crossfadeState.prevCanvas as unknown as HTMLCanvasElement, 0, 0, width, height);
        ctx.restore();
      }
      captureSnapshot(ctx.canvas, 'snap', width, height);

      drawStyleOverlay(ctx, width, height, tSec, settings.animationStyle, basePalette, scaleUnit);
      const vig3d = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.36,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.84
      );
      vig3d.addColorStop(0, 'rgba(0,0,0,0)');
      vig3d.addColorStop(1, 'rgba(4,2,10,0.52)');
      ctx.fillStyle = vig3d;
      ctx.fillRect(0, 0, width, height);

      drawCreativeTransitionEffect(
        ctx,
        width,
        height,
        beat.transitionIn,
        boundaryAlpha,
        localProgress,
        tSec,
        settings.seed,
        basePalette,
        scaleUnit
      );

      if (tSec < timeline.endingStartSec) {
        drawDialogueSpeechBubble(ctx, width, height, beat, scene, basePalette, scaleUnit);
      }

      const report = drawKineticMessageLayer(
        ctx,
        width,
        height,
        tSec,
        timeline,
        scene,
        basePalette,
        scaleUnit,
        beat
      );
      report.animationEngineUsed = '3d_webgl_composite';
      ctx.restore();
      return report;
    }
  }

  let warmthBoost = 0;
  if (analysis.emotionalArc === 'apology_to_hope' || analysis.emotionalArc === 'bittersweet_lift') {
    warmthBoost = smoothstep(0.25, 0.88, progress) * 0.45;
  } else if (analysis.emotionalArc === 'joyful_crescendo') {
    warmthBoost = smoothstep(0.1, 0.9, progress) * 0.35;
  }

  const skyTop = warmthBoost > 0 ? lerpColor(basePalette.skyTop, '#1f1024', warmthBoost) : basePalette.skyTop;
  const skyMid = warmthBoost > 0 ? lerpColor(basePalette.skyMid, '#632944', warmthBoost) : basePalette.skyMid;
  const skyHorizon = warmthBoost > 0 ? lerpColor(basePalette.skyHorizon, '#d8764f', warmthBoost) : basePalette.skyHorizon;

  // Cinematic 2D Camera framing from storyboard CameraShotType
  let camZoom = 1 + Math.sin(progress * Math.PI) * 0.038;
  let camPanX = Math.sin(tSec * 0.25) * 10 * scaleUnit;
  let camPanY = Math.cos(tSec * 0.19) * 6 * scaleUnit;
  let focusY = height * 0.5;

  switch (beat.cameraShot) {
    case 'emotional_closeup':
      camZoom = lerp(1.62, 1.88, localProgress);
      focusY = height * (isPortrait ? 0.62 : 0.63);
      camPanY = -height * 0.065;
      camPanX = Math.sin(tSec * 0.35) * 6 * scaleUnit;
      break;
    case 'extreme_closeup':
      camZoom = lerp(2.15, 2.48, localProgress);
      focusY = height * (isPortrait ? 0.62 : 0.63);
      camPanY = -height * 0.115;
      camPanX = Math.sin(tSec * 0.25) * 4 * scaleUnit;
      break;
    case 'follow_character':
      camZoom = 1.24;
      camPanX = lerp(width * 0.08, -width * 0.08, localProgress);
      focusY = height * 0.6;
      break;
    case 'dolly_push_in':
      camZoom = lerp(1.0, 1.28, localProgress);
      focusY = height * 0.58;
      break;
    case 'tracking_side':
      camZoom = 1.12;
      camPanX = lerp(-28, 28, localProgress) * scaleUnit;
      break;
    case 'wide_establishing':
      camZoom = lerp(0.98, 1.04, localProgress);
      camPanX = Math.sin(tSec * 0.2) * 14 * scaleUnit;
      break;
    case 'low_angle_hero':
      camZoom = 1.14;
      camPanY = -18 * scaleUnit;
      focusY = height * 0.64;
      break;
    case 'pan_horizon':
      camZoom = 1.08;
      camPanY = lerp(24, -12, localProgress) * scaleUnit;
      break;
    default:
      break;
  }

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const horizonY = height * (isPortrait ? 0.68 : 0.72);

  if (customBg) {
    drawCustomBackgroundLayer(ctx, customBg.img, width, height, customBg.cfg, beat, basePalette, scaleUnit);
    ctx.save();
    ctx.translate(width / 2 + camPanX * 0.35, focusY + camPanY * 0.35);
    ctx.scale(Math.max(1, camZoom * 0.96), Math.max(1, camZoom * 0.96));
    ctx.translate(-width / 2, -focusY);
  } else {
    // 1. Multi-stop Painterly Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(0.38, skyMid);
    skyGrad.addColorStop(0.74, skyHorizon);
    skyGrad.addColorStop(1, basePalette.silhouetteMid);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + camPanX, focusY + camPanY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-width / 2, -focusY);

    // 2. Milky Way Cosmic Nebula Veil
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(width * 0.5, height * 0.24);
    ctx.rotate(-0.26);
    const nebulaGrad = ctx.createLinearGradient(-width * 0.6, -120 * scaleUnit, width * 0.6, 120 * scaleUnit);
    nebulaGrad.addColorStop(0, 'rgba(0,0,0,0)');
    nebulaGrad.addColorStop(0.35, basePalette.glowSoft);
    nebulaGrad.addColorStop(0.65, basePalette.accentSecondary);
    nebulaGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = settings.lighting === 'soft_rain_overcast' ? 0.07 : 0.17;
    ctx.fillStyle = nebulaGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.72, 130 * scaleUnit, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const orbX = width * (0.5 + Math.sin(tSec * 0.05) * 0.035);
    const orbY =
      settings.lighting === 'golden_hour' || settings.lighting === 'festive_radiant'
        ? horizonY - height * 0.12
        : height * 0.2;

    const orbRadius = Math.min(width, height) * (settings.lighting === 'moonlit_silver' ? 0.085 : 0.24);
    const glowGrad = ctx.createRadialGradient(orbX, orbY, orbRadius * 0.08, orbX, orbY, orbRadius * 3.3);
    glowGrad.addColorStop(0, basePalette.accentPrimary);
    glowGrad.addColorStop(0.24, basePalette.glowSoft);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = settings.lighting === 'soft_rain_overcast' ? 0.34 + warmthBoost * 0.5 : 0.85;
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbRadius * 3.3, 0, Math.PI * 2);
    ctx.fill();

    for (let r = -2; r <= 2; r++) {
      const beamAlpha = (0.045 + 0.022 * Math.sin(tSec * 0.9 + r)) * (settings.lighting === 'soft_rain_overcast' ? 0.45 : 1);
      ctx.globalAlpha = beamAlpha;
      ctx.fillStyle = basePalette.accentPrimary;
      ctx.beginPath();
      ctx.moveTo(orbX, orbY);
      const spreadX = r * 145 * scaleUnit + Math.sin(tSec * 0.25 + r) * 28 * scaleUnit;
      ctx.lineTo(orbX + spreadX - 65 * scaleUnit, horizonY + 80 * scaleUnit);
      ctx.lineTo(orbX + spreadX + 65 * scaleUnit, horizonY + 80 * scaleUnit);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (settings.lighting === 'moonlit_silver' || settings.environment === 'starry_shoreline' || settings.environment === 'cosmic_nebula_dream') {
      ctx.save();
      ctx.fillStyle = '#fefce8';
      ctx.shadowColor = basePalette.accentPrimary;
      ctx.shadowBlur = 42 * scaleUnit;
      ctx.beginPath();
      ctx.arc(orbX, orbY, Math.min(width, height) * 0.056, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Additional Lighting Effects (Anamorphic Flare, Prism Rainbow Mist, Spotlight, Firefly Ambient)
    if (settings.lighting === 'neon_twilight_flare') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const flareW = width * 0.92;
      const fg = ctx.createLinearGradient(orbX - flareW * 0.5, orbY, orbX + flareW * 0.5, orbY);
      fg.addColorStop(0, 'rgba(0,0,0,0)');
      fg.addColorStop(0.5, basePalette.accentPrimary);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.28 + 0.1 * Math.sin(tSec * 1.4);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(orbX, orbY, flareW * 0.5, 6 * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (settings.lighting === 'prism_rainbow_mist') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const pColors = ['#fda4af', '#fde68a', '#99f6e4', '#c4b5fd'];
      pColors.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.12 + 0.04 * Math.sin(tSec * 1.2 + idx);
        ctx.lineWidth = 6 * scaleUnit;
        ctx.beginPath();
        ctx.arc(orbX, orbY, Math.min(width, height) * (0.14 + idx * 0.018), 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
    } else if (settings.lighting === 'dramatic_spotlight') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const spotGrad = ctx.createLinearGradient(width * 0.5, 0, width * 0.5, height * 0.92);
      spotGrad.addColorStop(0, basePalette.accentPrimary);
      spotGrad.addColorStop(0.7, basePalette.glowSoft);
      spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.16 + 0.04 * Math.sin(tSec * 1.5);
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.moveTo(width * 0.42, 0);
      ctx.lineTo(width * 0.58, 0);
      ctx.lineTo(width * 0.78, height * 0.94);
      ctx.lineTo(width * 0.22, height * 0.94);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Drifting translucent twilight clouds
    const clouds = createSceneParticles(settings.seed + 19, 6);
    ctx.save();
    for (const c of clouds) {
      const cx = ((c.x * width + tSec * (8 + c.speed * 10)) % (width + 420 * scaleUnit)) - 210 * scaleUnit;
      const cy = height * (0.14 + c.y * 0.34);
      const cw = (140 + c.size * 115) * scaleUnit;
      const ch = (26 + c.size * 14) * scaleUnit;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, cw);
      cg.addColorStop(0, basePalette.glowSoft);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (settings.environment === 'aurora_summit' || settings.animationStyle === 'celestial_glow') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let band = 0; band < 3; band++) {
        const grad = ctx.createLinearGradient(0, height * 0.06, 0, height * 0.5);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, band % 2 === 0 ? basePalette.accentPrimary : basePalette.accentSecondary);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.18 + band * 0.05;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.46);
        for (let px = 0; px <= width; px += width / 16) {
          const wave =
            Math.sin(px * 0.005 + tSec * (0.45 + band * 0.15) + band) * 55 * scaleUnit +
            Math.cos(px * 0.009 - tSec * 0.3) * 28 * scaleUnit;
          ctx.lineTo(px, height * (0.19 + band * 0.05) + wave);
        }
        ctx.lineTo(width, height * 0.56);
        ctx.lineTo(0, height * 0.56);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Starfield + Shooting star (ONLY on night/cosmic skies — omitted on daylight, sunny beach, waterfalls, neon city & indoor!)
    const showStars2D =
      !basePalette.isDaylight &&
      activeEnv !== 'sunlit_beach' &&
      activeEnv !== 'emerald_waterfall' &&
      activeEnv !== 'cozy_indoor_window' &&
      activeEnv !== 'rainy_neon_street';
    if (showStars2D) {
      const stars = createSceneParticles(settings.seed, 95);
      ctx.save();
      for (const s of stars) {
        if (s.y > 0.68) continue;
        const twinkle = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(tSec * (1.5 + s.speed * 2.1) + s.phase));
        ctx.globalAlpha = twinkle * (activeLighting === 'golden_hour' ? 0.5 : 0.94);
        ctx.fillStyle = s.layer > 0.8 ? '#ffffff' : basePalette.particleColor;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.size * 1.9 * scaleUnit, 0, Math.PI * 2);
        ctx.fill();
      }
      const shootMod = (tSec + (settings.seed % 7)) % 7;
      if (shootMod < 1.35) {
        const sp = shootMod / 1.35;
        const sx = width * (0.16 + sp * 0.6);
        const sy = height * (0.1 + sp * 0.22);
        const grad = ctx.createLinearGradient(sx, sy, sx - 150 * scaleUnit, sy - 58 * scaleUnit);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = Math.sin(sp * Math.PI);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6 * scaleUnit;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 150 * scaleUnit, sy - 58 * scaleUnit);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Environment Background & Scenery
    drawEnvironmentLayer(
      ctx,
      width,
      height,
      horizonY,
      tSec,
      progress,
      activeEnv,
      motif,
      settings.seed,
      basePalette,
      scaleUnit
    );

    // Horizon atmospheric mist veil
    const mistGrad = ctx.createLinearGradient(0, horizonY - 58 * scaleUnit, 0, horizonY + 42 * scaleUnit);
    mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mistGrad.addColorStop(0.5, basePalette.glowSoft);
    mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.28 + Math.sin(tSec * 0.5) * 0.06;
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, horizonY - 58 * scaleUnit, width, 100 * scaleUnit);
    ctx.restore();
  }

  // 4. Expressive Animated Pair Storytelling (Kiss / Hug / Proposal Kneel / Bench Sit / Dance)
  drawRelationshipCharacters(
    ctx,
    width,
    height,
    horizonY,
    tSec,
    progress,
    scene,
    motif,
    hasFlowers,
    basePalette,
    scaleUnit,
    beat,
    localProgress,
    dna
  );

  // 5. Foreground Particles (Snowflakes, Lanterns, Blossoms, Rain Puddles, Bokeh, Fireworks)
  drawForegroundParticles(
    ctx,
    width,
    height,
    horizonY,
    tSec,
    activeEnv,
    settings.animationStyle,
    activeLighting,
    settings.seed,
    basePalette,
    scaleUnit,
    warmthBoost,
    beat.weatherEffect
  );

  drawStyleOverlay(ctx, width, height, tSec, settings.animationStyle, basePalette, scaleUnit);
  ctx.restore();

  if (crossfadeRemain > 0.01 && crossfadeState.prevCanvas) {
    ctx.save();
    ctx.globalAlpha = crossfadeRemain;
    ctx.drawImage(crossfadeState.prevCanvas as unknown as HTMLCanvasElement, 0, 0, width, height);
    ctx.restore();
  }
  captureSnapshot(ctx.canvas, 'snap', width, height);

  drawCreativeTransitionEffect(
    ctx,
    width,
    height,
    beat.transitionIn,
    boundaryAlpha,
    localProgress,
    tSec,
    settings.seed,
    basePalette,
    scaleUnit
  );

  const vig = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.34,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.82
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,2,10,0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  if (tSec < timeline.endingStartSec) {
    drawDialogueSpeechBubble(ctx, width, height, beat, scene, basePalette, scaleUnit);
  }

  // 6. Upper-sky Typography leaving foreground Character Story completely visible!
  const report = drawKineticMessageLayer(ctx, width, height, tSec, timeline, scene, basePalette, scaleUnit, beat);
  report.animationEngineUsed = '2d_canvas';

  ctx.restore();
  return report;
}

function drawEnvironmentLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  tSec: number,
  progress: number,
  env: VisualEnvironment,
  motif: StoryMotif,
  seed: number,
  palette: PaletteColors,
  scaleUnit: number
): void {
  ctx.fillStyle = palette.silhouetteFar;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, horizonY - 46 * scaleUnit);
  for (let x = 0; x <= width; x += width / 16) {
    const peak = env === 'aurora_summit' ? 58 : 34;
    const h = Math.sin(x * 0.004 + 0.6) * peak * scaleUnit + Math.cos(x * 0.0095) * (peak * 0.55) * scaleUnit;
    ctx.lineTo(x, horizonY - 28 * scaleUnit - h);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (env === 'starry_shoreline') {
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    waterGrad.addColorStop(0, palette.silhouetteMid);
    waterGrad.addColorStop(0.55, '#070a18');
    waterGrad.addColorStop(1, '#03040a');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    const lhX = width * 0.14;
    const lhY = horizonY - 22 * scaleUnit;
    ctx.fillStyle = palette.characterFill;
    ctx.fillRect(lhX - 6 * scaleUnit, lhY - 44 * scaleUnit, 12 * scaleUnit, 44 * scaleUnit);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sweepAngle = Math.sin(tSec * 0.65) * 0.35;
    ctx.translate(lhX, lhY - 40 * scaleUnit);
    ctx.rotate(sweepAngle);
    const cone = ctx.createLinearGradient(0, 0, 220 * scaleUnit, 0);
    cone.addColorStop(0, palette.accentPrimary);
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(220 * scaleUnit, -28 * scaleUnit);
    ctx.lineTo(220 * scaleUnit, 28 * scaleUnit);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    for (let r = 0; r < 22; r++) {
      const y = horizonY + ((r + 0.8) / 23) * (height - horizonY);
      const shimmerW = (24 + r * 7 + Math.sin(tSec * 2.3 + r) * 16) * scaleUnit;
      const offsetX = Math.sin(tSec * 1.8 + r * 0.75) * 14 * scaleUnit;
      ctx.globalAlpha = 0.14 + (1 - r / 22) * 0.26;
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.ellipse(width * 0.5 + offsetX, y, shimmerW, 2.3 * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = palette.characterRim;
    ctx.lineWidth = 2.4 * scaleUnit;
    ctx.beginPath();
    const shoreY = height * 0.91 + Math.sin(tSec * 1.1) * 6 * scaleUnit;
    ctx.moveTo(0, shoreY);
    for (let x = 0; x <= width; x += 22) {
      ctx.lineTo(x, shoreY + Math.sin(x * 0.015 + tSec * 2.0) * 5 * scaleUnit);
    }
    ctx.stroke();
    ctx.restore();

    if (motif === 'proposal' || motif === 'romantic') {
      drawFairyLightArch(ctx, width, horizonY, height, tSec, palette, scaleUnit);
    }
  } else if (env === 'lantern_dusk') {
    const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    lakeGrad.addColorStop(0, palette.silhouetteFar);
    lakeGrad.addColorStop(0.5, palette.silhouetteMid);
    lakeGrad.addColorStop(1, '#06030d');
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    const parts = createSceneParticles(seed + 303, 46);
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const p = parts[i];
      const lx = p.x * width + Math.sin(tSec * 0.7 + p.phase) * 26 * scaleUnit;
      const ly = height - ((p.y * height + tSec * (26 + p.speed * 22)) % (height * 1.12));
      if (ly < horizonY) {
        const mirrorY = horizonY + (horizonY - ly) * 0.4;
        if (mirrorY < height - 20 * scaleUnit) {
          const rw = (12 + p.size * 10 + Math.sin(tSec * 2.5 + p.phase) * 5) * scaleUnit;
          const rg = ctx.createRadialGradient(lx, mirrorY, 1, lx, mirrorY, rw * 1.8);
          rg.addColorStop(0, palette.accentPrimary);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.ellipse(lx, mirrorY, rw * 1.8, rw * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    ctx.fillStyle = palette.characterFill;
    ctx.fillRect(0, height * (height > width ? 0.895 : 0.915), width, height);

    if (motif === 'proposal' || motif === 'romantic') {
      drawFairyLightArch(ctx, width, horizonY, height, tSec, palette, scaleUnit);
    }
  } else if (env === 'rainy_window') {
    ctx.fillStyle = palette.silhouetteMid;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    const bokeh = createSceneParticles(551, 30);
    ctx.save();
    for (const b of bokeh) {
      const bx = b.x * width;
      const by = horizonY - b.y * height * 0.34;
      const br = (16 + b.size * 22) * scaleUnit;
      const grad = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      grad.addColorStop(0, b.layer > 0.5 ? palette.accentPrimary : palette.accentSecondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.2 + 0.12 * Math.sin(tSec * 1.5 + b.phase);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = palette.characterFill;
    ctx.lineWidth = 18 * scaleUnit;
    ctx.strokeRect(18 * scaleUnit, 18 * scaleUnit, width - 36 * scaleUnit, height - 36 * scaleUnit);
    ctx.lineWidth = 7 * scaleUnit;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(width * 0.15, 18 * scaleUnit);
    ctx.lineTo(width * 0.15, horizonY + 80 * scaleUnit);
    ctx.moveTo(width * 0.85, 18 * scaleUnit);
    ctx.lineTo(width * 0.85, horizonY + 80 * scaleUnit);
    ctx.stroke();

    const candleX = width * 0.12;
    const candleY = horizonY + 25 * scaleUnit;
    const candleGlow = ctx.createRadialGradient(candleX, candleY, 2, candleX, candleY, 64 * scaleUnit);
    candleGlow.addColorStop(0, '#fef08a');
    candleGlow.addColorStop(0.4, palette.accentPrimary);
    candleGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.58 + Math.sin(tSec * 7.5) * 0.1;
    ctx.fillStyle = candleGlow;
    ctx.beginPath();
    ctx.arc(candleX, candleY, 64 * scaleUnit, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (env === 'aurora_summit') {
    ctx.save();
    ctx.strokeStyle = palette.characterRim;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2.4 * scaleUnit;
    ctx.beginPath();
    for (let x = 0; x <= width; x += width / 16) {
      const h = Math.sin(x * 0.004 + 0.6) * 58 * scaleUnit + Math.cos(x * 0.0095) * 32 * scaleUnit;
      const py = horizonY - 28 * scaleUnit - h;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
    ctx.restore();

    const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    lakeGrad.addColorStop(0, palette.silhouetteMid);
    lakeGrad.addColorStop(1, '#03060f');
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const refGrad = ctx.createLinearGradient(0, horizonY, 0, height * 0.92);
    refGrad.addColorStop(0, palette.accentPrimary);
    refGrad.addColorStop(0.6, palette.accentSecondary);
    refGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.16 + 0.06 * Math.sin(tSec * 1.4);
    ctx.fillStyle = refGrad;
    ctx.beginPath();
    ctx.ellipse(width * 0.5, horizonY + height * 0.09, width * 0.44, height * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawPineFringe(ctx, width, horizonY, palette.characterFill, scaleUnit);
  } else {
    ctx.fillStyle = palette.silhouetteMid;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, horizonY);
    for (let x = 0; x <= width; x += width / 14) {
      ctx.lineTo(x, horizonY + Math.sin(x * 0.005 + 1.2) * 18 * scaleUnit);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = palette.characterFill;
    ctx.lineWidth = 1.4 * scaleUnit;
    const bladeCount = 96;
    for (let i = 0; i < bladeCount; i++) {
      const gx = (i / bladeCount) * width;
      const gy = horizonY + 12 * scaleUnit + Math.sin(gx * 0.005 + 1.2) * 14 * scaleUnit;
      const bh = (11 + (i % 4) * 5) * scaleUnit;
      const swayWind = (6 + Math.sin(tSec * 2.1 + i * 0.35) * 6) * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 14 * scaleUnit);
      ctx.quadraticCurveTo(gx + swayWind * 0.4, gy + 2 * scaleUnit, gx + swayWind, gy - bh);
      ctx.stroke();

      if (i % 7 === 0 && (env === 'golden_meadow' || env === 'cherry_blossom_breeze')) {
        ctx.fillStyle = i % 14 === 0 ? palette.accentPrimary : palette.accentSecondary;
        ctx.globalAlpha = 0.68;
        ctx.beginPath();
        ctx.arc(gx + swayWind, gy - bh, 2.8 * scaleUnit, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();

    if (env === 'cherry_blossom_breeze') {
      drawSakuraCanopy(ctx, width, horizonY, tSec, progress, palette, scaleUnit, true);
      drawSakuraCanopy(ctx, width, horizonY, tSec + 0.8, progress, palette, scaleUnit, false);
      if (motif === 'proposal' || motif === 'romantic') {
        drawFairyLightArch(ctx, width, horizonY, height, tSec, palette, scaleUnit);
      }
    } else if (env === 'golden_meadow') {
      ctx.save();
      ctx.strokeStyle = palette.characterFill;
      ctx.lineWidth = 2.2 * scaleUnit;
      for (let b = 0; b < 5; b++) {
        const bx = ((width * 0.12 + b * 44 * scaleUnit + tSec * 28 * scaleUnit) % (width * 1.1)) - width * 0.05;
        const by = horizonY - (110 + (b % 3) * 28) * scaleUnit + Math.sin(tSec * 2 + b) * 6 * scaleUnit;
        const flap = Math.sin(tSec * 5.2 + b * 1.1) * 5 * scaleUnit;
        ctx.beginPath();
        ctx.moveTo(bx - 12 * scaleUnit, by - flap);
        ctx.quadraticCurveTo(bx - 5 * scaleUnit, by - 5 * scaleUnit, bx, by);
        ctx.quadraticCurveTo(bx + 5 * scaleUnit, by - 5 * scaleUnit, bx + 12 * scaleUnit, by - flap);
        ctx.stroke();
      }
      ctx.restore();
    } else if (env === 'festive_sparkle') {
      drawFestoonLights(ctx, width, height, tSec, palette, scaleUnit);
      drawSoftFireworks(ctx, width, horizonY, tSec, seed, palette, scaleUnit);
    } else if (env === 'candlelight_garden') {
      drawFairyLightArch(ctx, width, horizonY, height, tSec, palette, scaleUnit);
      // Glowing pathway pillar candles framing the garden
      const candleOffsets = [0.1, 0.2, 0.8, 0.9];
      ctx.save();
      candleOffsets.forEach((rx, idx) => {
        const cx = width * rx;
        const cy = height * (height > width ? 0.88 : 0.9) - (idx % 2) * 14 * scaleUnit;
        const flicker = 0.72 + 0.28 * Math.sin(tSec * 6.5 + idx * 1.9);
        ctx.fillStyle = palette.characterFill;
        ctx.fillRect(cx - 7 * scaleUnit, cy - 26 * scaleUnit, 14 * scaleUnit, 28 * scaleUnit);
        const cg = ctx.createRadialGradient(cx, cy - 30 * scaleUnit, 1, cx, cy - 30 * scaleUnit, 38 * scaleUnit);
        cg.addColorStop(0, '#fffbeb');
        cg.addColorStop(0.35, palette.accentPrimary);
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.65 * flicker;
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy - 30 * scaleUnit, 38 * scaleUnit, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    } else if (env === 'mountain_temple_dawn') {
      // Sacred temple gopuram silhouette perched softly on left ridge + warm dawn diyas
      const tx = width * 0.19;
      const ty = horizonY - 22 * scaleUnit;
      ctx.save();
      ctx.fillStyle = palette.characterFill;
      for (let tier = 0; tier < 4; tier++) {
        const tw = (52 - tier * 10) * scaleUnit;
        const th = 14 * scaleUnit;
        ctx.fillRect(tx - tw * 0.5, ty - tier * th - 12 * scaleUnit, tw, th + 2);
      }
      ctx.beginPath();
      ctx.arc(tx, ty - 62 * scaleUnit, 5 * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Gliding dawn birds
      ctx.save();
      ctx.strokeStyle = palette.characterFill;
      ctx.lineWidth = 2.0 * scaleUnit;
      for (let b = 0; b < 4; b++) {
        const bx = ((width * 0.35 + b * 40 * scaleUnit + tSec * 22 * scaleUnit) % (width * 1.1)) - width * 0.05;
        const by = horizonY - (100 + (b % 2) * 24) * scaleUnit;
        const flap = Math.sin(tSec * 4.8 + b) * 4 * scaleUnit;
        ctx.beginPath();
        ctx.moveTo(bx - 10 * scaleUnit, by - flap);
        ctx.quadraticCurveTo(bx - 4 * scaleUnit, by - 4 * scaleUnit, bx, by);
        ctx.quadraticCurveTo(bx + 4 * scaleUnit, by - 4 * scaleUnit, bx + 10 * scaleUnit, by - flap);
        ctx.stroke();
      }
      ctx.restore();
    } else if (env === 'firefly_bamboo_forest') {
      // Graceful swaying vertical bamboo stalks along left and right edges
      ctx.save();
      ctx.strokeStyle = palette.characterFill;
      const stalks = [0.05, 0.09, 0.13, 0.87, 0.91, 0.95];
      stalks.forEach((rx, idx) => {
        const bx = width * rx;
        const sway = Math.sin(tSec * 1.1 + idx) * 14 * scaleUnit;
        ctx.lineWidth = (7 + (idx % 2) * 4) * scaleUnit;
        ctx.beginPath();
        ctx.moveTo(bx, height);
        ctx.quadraticCurveTo(bx + sway * 0.5, height * 0.5, bx + sway, 0);
        ctx.stroke();
      });
      ctx.restore();
    } else if (env === 'monsoon_rooftop') {
      drawFestoonLights(ctx, width, height, tSec, palette, scaleUnit);
      // Shimmering rain puddle ripple rings near bottom floor
      ctx.save();
      for (let r = 0; r < 6; r++) {
        const cyc = (tSec * 0.65 + r * 0.19) % 1;
        const px = width * (0.14 + (r / 5) * 0.72);
        const py = height * 0.94;
        ctx.strokeStyle = palette.accentPrimary;
        ctx.globalAlpha = (1 - cyc) * 0.35;
        ctx.lineWidth = 1.4 * scaleUnit;
        ctx.beginPath();
        ctx.ellipse(px, py, (6 + cyc * 24) * scaleUnit, (2 + cyc * 6) * scaleUnit, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (env === 'cosmic_nebula_dream') {
      // Secondary crossed bi-chromatic nebula veil + ringed celestial planet silhouette
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const px = width * 0.78;
      const py = height * 0.23;
      const pr = 26 * scaleUnit;
      const pg = ctx.createRadialGradient(px - 6 * scaleUnit, py - 6 * scaleUnit, 2, px, py, pr * 1.8);
      pg.addColorStop(0, palette.accentSecondary);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, pr * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.accentPrimary;
      ctx.lineWidth = 2.2 * scaleUnit;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 2.1, pr * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (env === 'emerald_waterfall') {
      // Sculpted organic emerald cliff crags + soft misty waterfall + crescent plunge lagoon
      ctx.save();
      const fallX = width * 0.5;
      const fallW = 128 * scaleUnit;
      const crestY = horizonY - 175 * scaleUnit;

      // Left sculpted mountain cliff ledge
      ctx.fillStyle = palette.silhouetteFar;
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 12 * scaleUnit);
      ctx.lineTo(0, crestY + 35 * scaleUnit);
      ctx.quadraticCurveTo(width * 0.16, crestY - 30 * scaleUnit, width * 0.33, crestY - 8 * scaleUnit);
      ctx.quadraticCurveTo(fallX - fallW * 0.42, crestY + 8 * scaleUnit, fallX - fallW * 0.38, horizonY + 8 * scaleUnit);
      ctx.closePath();
      ctx.fill();

      // Right sculpted cliff ledge
      ctx.beginPath();
      ctx.moveTo(width, horizonY + 12 * scaleUnit);
      ctx.lineTo(width, crestY + 42 * scaleUnit);
      ctx.quadraticCurveTo(width * 0.84, crestY - 26 * scaleUnit, width * 0.67, crestY - 4 * scaleUnit);
      ctx.quadraticCurveTo(fallX + fallW * 0.42, crestY + 10 * scaleUnit, fallX + fallW * 0.38, horizonY + 8 * scaleUnit);
      ctx.closePath();
      ctx.fill();

      // Cascading turquoise waterfall veil behind the characters
      const wfGrad = ctx.createLinearGradient(0, crestY, 0, horizonY + 18 * scaleUnit);
      wfGrad.addColorStop(0, 'rgba(207, 250, 254, 0.92)');
      wfGrad.addColorStop(0.55, 'rgba(45, 212, 191, 0.72)');
      wfGrad.addColorStop(1, 'rgba(255, 255, 255, 0.85)');
      ctx.fillStyle = wfGrad;
      ctx.beginPath();
      ctx.moveTo(fallX - fallW * 0.42, crestY + 8 * scaleUnit);
      ctx.quadraticCurveTo(fallX, crestY, fallX + fallW * 0.42, crestY + 8 * scaleUnit);
      ctx.lineTo(fallX + fallW * 0.56, horizonY + 14 * scaleUnit);
      ctx.lineTo(fallX - fallW * 0.56, horizonY + 14 * scaleUnit);
      ctx.closePath();
      ctx.fill();

      // Flowing foam ribbons
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      for (let s = 0; s < 7; s++) {
        const sx = fallX - fallW * 0.36 + (s / 6) * fallW * 0.72;
        const span = horizonY - crestY;
        const offset = (tSec * 185 + s * 39) % Math.max(40, span - 24 * scaleUnit);
        ctx.lineWidth = 2.6 * scaleUnit;
        ctx.beginPath();
        ctx.moveTo(sx, crestY + 12 * scaleUnit + offset);
        ctx.lineTo(sx, Math.min(horizonY + 10 * scaleUnit, crestY + 42 * scaleUnit + offset));
        ctx.stroke();
      }

      // Soft splash mist halo at base of falls
      const sprayGrad = ctx.createRadialGradient(fallX, horizonY + 8 * scaleUnit, 4 * scaleUnit, fallX, horizonY + 8 * scaleUnit, fallW * 1.15);
      sprayGrad.addColorStop(0, 'rgba(236, 254, 255, 0.55)');
      sprayGrad.addColorStop(1, 'rgba(236, 254, 255, 0)');
      ctx.fillStyle = sprayGrad;
      ctx.beginPath();
      ctx.ellipse(fallX, horizonY + 8 * scaleUnit, fallW * 1.15, 34 * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (env === 'sunlit_beach') {
      // Turquoise daytime waves & gently swaying tropical palms!
      ctx.save();
      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, height * 0.88);
      seaGrad.addColorStop(0, '#0284c7');
      seaGrad.addColorStop(0.6, '#2dd4bf');
      seaGrad.addColorStop(1, '#fde68a');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, width, height * 0.88 - horizonY);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6 * scaleUnit;
      for (let w = 0; w < 3; w++) {
        const wy = horizonY + (22 + w * 28) * scaleUnit + Math.sin(tSec * 1.8 + w) * 6 * scaleUnit;
        ctx.globalAlpha = 0.45 - w * 0.1;
        ctx.beginPath();
        for (let px = 0; px <= width; px += width / 16) {
          ctx.lineTo(px, wy + Math.sin(px * 0.012 + tSec * 2.2 + w) * 5 * scaleUnit);
        }
        ctx.stroke();
      }
      // Coconut palms along shore edges
      ctx.fillStyle = '#451a03';
      for (const [bx, lean] of [[width * 0.08, 28], [width * 0.92, -28]] as Array<[number, number]>) {
        ctx.beginPath();
        ctx.moveTo(bx, height);
        ctx.quadraticCurveTo(bx + lean * scaleUnit, horizonY, bx + lean * 1.6 * scaleUnit, horizonY - 145 * scaleUnit);
        ctx.lineWidth = 10 * scaleUnit;
        ctx.strokeStyle = '#451a03';
        ctx.stroke();
        const tipX = bx + lean * 1.6 * scaleUnit;
        const tipY = horizonY - 145 * scaleUnit;
        ctx.fillStyle = '#15803d';
        for (let f = 0; f < 5; f++) {
          const ang = -Math.PI * 0.85 + f * 0.45 + Math.sin(tSec * 1.3 + f) * 0.05;
          ctx.beginPath();
          ctx.ellipse(tipX + Math.cos(ang) * 32 * scaleUnit, tipY + Math.sin(ang) * 18 * scaleUnit, 34 * scaleUnit, 9 * scaleUnit, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (env === 'rainy_neon_street' || env === 'futuristic_skyline') {
      // Illuminated skyline skyscrapers + neon signs + streetlamps / wet reflections!
      ctx.save();
      const rng = seededRand(seed + 44);
      const bCount = 11;
      for (let i = 0; i < bCount; i++) {
        const bw = width * (0.075 + rng() * 0.045);
        const bh = (110 + rng() * 190) * scaleUnit;
        const bx = (i / bCount) * width;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx, horizonY - bh, bw - 3 * scaleUnit, bh);
        // Illuminated city windows
        ctx.fillStyle = i % 2 === 0 ? palette.accentPrimary : palette.accentSecondary;
        for (let wy = horizonY - bh + 18 * scaleUnit; wy < horizonY - 16 * scaleUnit; wy += 20 * scaleUnit) {
          for (let wx = bx + 8 * scaleUnit; wx < bx + bw - 14 * scaleUnit; wx += 14 * scaleUnit) {
            if (rng() > 0.38) {
              ctx.globalAlpha = 0.52;
              ctx.fillRect(wx, wy, 7 * scaleUnit, 10 * scaleUnit);
            }
          }
        }
      }
      if (env === 'futuristic_skyline') {
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = palette.accentPrimary;
        ctx.lineWidth = 3 * scaleUnit;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(width * 0.5, horizonY - 165 * scaleUnit, width * 0.38, 42 * scaleUnit, -0.06, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Warm streetlamps reflecting onto wet street pavement
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, horizonY, width, height - horizonY);
        for (const lx of [width * 0.14, width * 0.86]) {
          const glow = ctx.createRadialGradient(lx, horizonY - 105 * scaleUnit, 2, lx, horizonY - 105 * scaleUnit, 68 * scaleUnit);
          glow.addColorStop(0, '#fffbeb');
          glow.addColorStop(0.4, palette.accentSecondary);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(lx, horizonY - 105 * scaleUnit, 68 * scaleUnit, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (env === 'fantasy_kingdom') {
      // Floating sky islands + castle silhouettes + magical aurora rings
      ctx.save();
      for (const [ix, iy, sc] of [[width * 0.18, horizonY - 150 * scaleUnit, 0.9], [width * 0.82, horizonY - 170 * scaleUnit, 1.05]]) {
        const hover = Math.sin(tSec * 1.1 + ix) * 8 * scaleUnit;
        ctx.fillStyle = palette.silhouetteMid;
        ctx.beginPath();
        ctx.moveTo(ix - 56 * sc * scaleUnit, iy + hover);
        ctx.lineTo(ix + 56 * sc * scaleUnit, iy + hover);
        ctx.lineTo(ix, iy + hover + 52 * sc * scaleUnit);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(ix - 18 * sc * scaleUnit, iy + hover - 48 * sc * scaleUnit, 36 * sc * scaleUnit, 48 * sc * scaleUnit);
        ctx.fillStyle = palette.accentPrimary;
        ctx.beginPath();
        ctx.moveTo(ix - 24 * sc * scaleUnit, iy + hover - 48 * sc * scaleUnit);
        ctx.lineTo(ix, iy + hover - 92 * sc * scaleUnit);
        ctx.lineTo(ix + 24 * sc * scaleUnit, iy + hover - 48 * sc * scaleUnit);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (env === 'cozy_indoor_window') {
      // Warm walnut-toned room framing a sunlit/moonlit bay window + gentle drapes
      ctx.save();
      const wallGrad = ctx.createLinearGradient(0, 0, 0, height);
      wallGrad.addColorStop(0, '#2a160c');
      wallGrad.addColorStop(1, '#120804');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width * 0.21, horizonY + 12 * scaleUnit);
      ctx.fillRect(width * 0.79, 0, width * 0.21, horizonY + 12 * scaleUnit);
      ctx.fillRect(0, 0, width, height * 0.08);
      // Warm floorplank sheen
      const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      floorGrad.addColorStop(0, '#3b1d0f');
      floorGrad.addColorStop(1, '#160a05');
      ctx.fillStyle = floorGrad;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(0, horizonY, width, height - horizonY);
      // Window mullions & soft glow frame
      ctx.strokeStyle = palette.accentPrimary;
      ctx.lineWidth = 5 * scaleUnit;
      ctx.globalAlpha = 0.52;
      ctx.strokeRect(width * 0.21, height * 0.08, width * 0.58, horizonY - height * 0.08);
      ctx.lineWidth = 3 * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(width * 0.5, height * 0.08);
      ctx.lineTo(width * 0.5, horizonY);
      ctx.moveTo(width * 0.21, height * 0.36);
      ctx.lineTo(width * 0.79, height * 0.36);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawFairyLightArch(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  height: number,
  tSec: number,
  palette: PaletteColors,
  scaleUnit: number
): void {
  const isPortrait = height > width;
  const charScale = scaleUnit * (isPortrait ? 1.95 : height === width ? 1.72 : 1.62);
  const archW = Math.min(width * 0.84, 340 * charScale);
  const baseY = height * (isPortrait ? 0.895 : 0.915);
  const topY = baseY - 265 * charScale;
  const cx = width * 0.5;

  ctx.save();
  ctx.strokeStyle = palette.characterFill;
  ctx.lineWidth = 7 * scaleUnit;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.moveTo(cx - archW * 0.5, baseY);
  ctx.lineTo(cx - archW * 0.5, topY + 60 * charScale);
  ctx.quadraticCurveTo(cx, topY - 40 * charScale, cx + archW * 0.5, topY + 60 * charScale);
  ctx.lineTo(cx + archW * 0.5, baseY);
  ctx.stroke();

  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const p0x = cx - archW * 0.5;
    const p0y = topY + 60 * charScale;
    const p1x = cx;
    const p1y = topY - 40 * charScale;
    const p2x = cx + archW * 0.5;
    const p2y = topY + 60 * charScale;
    const bx = (1 - t) * (1 - t) * p0x + 2 * (1 - t) * t * p1x + t * t * p2x;
    const by = (1 - t) * (1 - t) * p0y + 2 * (1 - t) * t * p1y + t * t * p2y + Math.sin(t * Math.PI * 3) * 6 * scaleUnit;
    const flicker = 0.55 + 0.45 * Math.sin(tSec * 2.8 + i * 0.9);

    const g = ctx.createRadialGradient(bx, by, 0.5, bx, by, 14 * scaleUnit);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.35, palette.accentPrimary);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = flicker * 0.88;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, 14 * scaleUnit, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSakuraCanopy(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  tSec: number,
  progress: number,
  palette: PaletteColors,
  scaleUnit: number,
  isLeft: boolean
): void {
  ctx.save();
  const dir = isLeft ? 1 : -1;
  const startX = isLeft ? -12 * scaleUnit : width + 12 * scaleUnit;
  const baseY = horizonY + 12 * scaleUnit;
  const sway = Math.sin(tSec * 1.15 + progress) * 8 * scaleUnit;

  ctx.strokeStyle = palette.characterFill;
  ctx.lineWidth = 18 * scaleUnit;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, baseY + 55 * scaleUnit);
  ctx.quadraticCurveTo(
    startX + dir * 48 * scaleUnit,
    baseY - 120 * scaleUnit,
    startX + dir * 185 * scaleUnit + sway,
    baseY - 245 * scaleUnit
  );
  ctx.stroke();

  ctx.lineWidth = 9 * scaleUnit;
  ctx.beginPath();
  ctx.moveTo(startX + dir * 82 * scaleUnit, baseY - 140 * scaleUnit);
  ctx.quadraticCurveTo(
    startX + dir * 170 * scaleUnit,
    baseY - 180 * scaleUnit,
    startX + dir * 245 * scaleUnit + sway * 1.2,
    baseY - 175 * scaleUnit
  );
  ctx.stroke();

  const tufts = [
    [135, -245, 58],
    [195, -262, 52],
    [235, -200, 48],
    [168, -196, 46],
    [95, -205, 50],
  ];
  for (let i = 0; i < tufts.length; i++) {
    const [ox, oy, rad] = tufts[i];
    const cx = startX + dir * ox * scaleUnit + sway;
    const cy = baseY + oy * scaleUnit;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = i % 2 === 0 ? palette.silhouetteMid : palette.characterFill;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * scaleUnit, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.34;
    ctx.fillStyle = palette.accentSecondary;
    ctx.beginPath();
    ctx.arc(cx + dir * 6 * scaleUnit, cy + 8 * scaleUnit, rad * 0.72 * scaleUnit, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPineFringe(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  fill: string,
  scaleUnit: number
): void {
  ctx.save();
  ctx.fillStyle = fill;
  const xs = [0.06, 0.12, 0.18, 0.82, 0.89, 0.95];
  xs.forEach((rx, idx) => {
    const tx = width * rx;
    const th = (72 + (idx % 3) * 26) * scaleUnit;
    for (let tier = 0; tier < 3; tier++) {
      const yTop = horizonY - th + tier * 20 * scaleUnit;
      const wHalf = (16 + tier * 10) * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(tx, yTop);
      ctx.lineTo(tx - wHalf, yTop + 34 * scaleUnit);
      ctx.lineTo(tx + wHalf, yTop + 34 * scaleUnit);
      ctx.closePath();
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawFestoonLights(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tSec: number,
  palette: PaletteColors,
  scaleUnit: number
): void {
  ctx.save();
  const topY = height * 0.08;
  ctx.strokeStyle = 'rgba(20,10,25,0.65)';
  ctx.lineWidth = 2 * scaleUnit;
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.quadraticCurveTo(width * 0.5, topY + 95 * scaleUnit, width, topY + 12 * scaleUnit);
  ctx.stroke();

  for (let i = 1; i < 15; i++) {
    const t = i / 15;
    const bx = t * width;
    const by = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * (topY + 95 * scaleUnit) + t * t * (topY + 12 * scaleUnit);
    const pulse = 0.55 + 0.45 * Math.sin(tSec * 2.5 + i);
    const g = ctx.createRadialGradient(bx, by, 1, bx, by, 16 * scaleUnit);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.35, i % 2 === 0 ? palette.accentPrimary : palette.accentSecondary);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse * 0.82;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, 16 * scaleUnit, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSoftFireworks(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  tSec: number,
  seed: number,
  palette: PaletteColors,
  scaleUnit: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let burstIdx = 0; burstIdx < 2; burstIdx++) {
    const cycle = (tSec * 0.42 + burstIdx * 0.5 + (seed % 5) * 0.17) % 1;
    const expand = smoothstep(0, 0.85, cycle);
    const fade = 1 - smoothstep(0.55, 1, cycle);
    if (fade <= 0.02) continue;

    const fx = width * (burstIdx === 0 ? 0.2 : 0.8);
    const fy = horizonY * (burstIdx === 0 ? 0.34 : 0.4);
    const maxR = 110 * scaleUnit;
    const color = burstIdx === 0 ? palette.accentPrimary : palette.accentSecondary;

    for (let s = 0; s < 16; s++) {
      const ang = (s / 16) * Math.PI * 2 + burstIdx * 0.2;
      const r = expand * maxR;
      const sx = fx + Math.cos(ang) * r;
      const sy = fy + Math.sin(ang) * r + expand * expand * 24 * scaleUnit;

      ctx.strokeStyle = color;
      ctx.globalAlpha = fade * 0.55;
      ctx.lineWidth = 2.2 * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(fx + Math.cos(ang) * (r * 0.7), fy + Math.sin(ang) * (r * 0.7));
      ctx.lineTo(sx, sy);
      ctx.stroke();

      ctx.fillStyle = '#fffbeb';
      ctx.globalAlpha = fade * 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawForegroundParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  tSec: number,
  env: VisualEnvironment,
  style: AnimationStyle,
  lighting: LightingMood,
  seed: number,
  palette: PaletteColors,
  scaleUnit: number,
  warmthBoost: number,
  weatherEffect?: WeatherEffectType
): void {
  const parts = createSceneParticles(seed + 303, 56);
  ctx.save();

  if (weatherEffect === 'fireworks') {
    drawSoftFireworks(ctx, width, horizonY, tSec, seed + 17, palette, scaleUnit);
  }

  if (weatherEffect === 'snowflakes') {
    for (const p of parts) {
      const sx = ((p.x * width + Math.sin(tSec * 1.1 + p.phase) * 32 * scaleUnit) % (width + 40) + width + 40) % (width + 40) - 20;
      const sy = ((p.y * height + tSec * (38 + p.speed * 44)) % (height + 40)) - 20;
      const sr = (2.4 + p.size * 3.4) * scaleUnit;
      ctx.globalAlpha = 0.45 + p.layer * 0.45;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if ((weatherEffect === 'rain_puddles' || env === 'rainy_window' || env === 'monsoon_rooftop') && warmthBoost < 0.38) {
    ctx.strokeStyle = palette.particleColor;
    ctx.lineWidth = 1.6 * scaleUnit;
    for (const p of parts) {
      const rx = ((p.x * width + tSec * 115 * p.speed) % (width + 80)) - 40;
      const ry = ((p.y * height + tSec * 520 * p.speed) % (height + 80)) - 40;
      ctx.globalAlpha = 0.22 + p.layer * 0.25;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9 * scaleUnit, ry + 34 * scaleUnit);
      ctx.stroke();
    }
    // Animated rain puddle rings near ground
    for (let r = 0; r < 8; r++) {
      const rp = parts[r];
      const rippleCycle = (tSec * 0.8 + rp.phase) % 1;
      const rx = (0.12 + rp.x * 0.76) * width;
      const ry = horizonY + (0.2 + rp.y * 0.72) * (height - horizonY);
      ctx.globalAlpha = (1 - rippleCycle) * 0.32;
      ctx.strokeStyle = palette.characterRim;
      ctx.lineWidth = 1.2 * scaleUnit;
      ctx.beginPath();
      ctx.ellipse(rx, ry, (8 + rippleCycle * 36) * scaleUnit, (3 + rippleCycle * 10) * scaleUnit, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (style !== 'petal_storm_romance' && style !== 'dreamy_heart_bokeh') {
      ctx.restore();
      return;
    }
  }

  if (weatherEffect === 'floating_lanterns' || env === 'lantern_dusk' || env === 'mountain_temple_dawn') {
    const lanternCount = env === 'lantern_dusk' ? 18 : 10;
    for (let i = 0; i < lanternCount; i++) {
      const p = parts[i];
      const lx = p.x * width + Math.sin(tSec * 0.7 + p.phase) * 28 * scaleUnit;
      const ly = height - ((p.y * height + tSec * (26 + p.speed * 24)) % (height * 1.15));
      const ls = (9 + p.size * 11) * scaleUnit;

      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, ls * 2.8);
      glow.addColorStop(0, '#fffbeb');
      glow.addColorStop(0.28, palette.accentPrimary);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, ls * 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.94;
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.moveTo(lx - ls * 0.52, ly - ls * 0.65);
      ctx.lineTo(lx + ls * 0.52, ly - ls * 0.65);
      ctx.lineTo(lx + ls * 0.36, ly + ls * 0.65);
      ctx.lineTo(lx - ls * 0.36, ly + ls * 0.65);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(lx, ly + ls * 0.42, ls * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    if (style !== 'petal_storm_romance' && style !== 'dreamy_heart_bokeh') {
      ctx.restore();
      return;
    }
  }

  if (env === 'cherry_blossom_breeze' || env === 'candlelight_garden' || style === 'petal_storm_romance') {
    for (const p of parts) {
      const speedMult = style === 'petal_storm_romance' ? 1.35 : 1;
      const px = ((p.x * width + tSec * (46 + p.speed * 34) * speedMult) % (width + 60)) - 30;
      const py =
        ((p.y * height + tSec * (24 + p.speed * 22) * speedMult + Math.sin(tSec * 1.5 + p.phase) * 18) %
          (height + 40)) -
        20;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tSec * p.speed + p.phase);
      ctx.globalAlpha = 0.58 + p.layer * 0.35;
      ctx.fillStyle = p.layer > 0.7 ? '#ffe4e6' : palette.accentSecondary;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.2 * p.size * scaleUnit, 3.6 * p.size * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (style !== 'dreamy_heart_bokeh') {
      ctx.restore();
      return;
    }
  }

  if (style === 'dreamy_heart_bokeh') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 24; i++) {
      const p = parts[i];
      const hx = p.x * width + Math.sin(tSec * 0.7 + p.phase) * 28 * scaleUnit;
      const hy = height - ((p.y * height + tSec * (22 + p.speed * 26)) % (height * 1.1));
      const hs = (7 + p.size * 11) * scaleUnit;
      ctx.globalAlpha = 0.16 + p.layer * 0.22;
      ctx.fillStyle = i % 2 === 0 ? palette.accentSecondary : palette.accentPrimary;
      ctx.beginPath();
      ctx.moveTo(hx, hy + hs * 0.35);
      ctx.bezierCurveTo(hx - hs * 1.1, hy - hs * 0.45, hx - hs * 0.55, hy - hs * 1.35, hx, hy - hs * 0.55);
      ctx.bezierCurveTo(hx + hs * 0.55, hy - hs * 1.35, hx + hs * 1.1, hy - hs * 0.45, hx, hy + hs * 0.35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const boostFirefly = env === 'firefly_bamboo_forest' || lighting === 'firefly_ambient';
  for (const p of parts) {
    const px = p.x * width + Math.sin(tSec * (0.6 + p.speed * 0.4) + p.phase) * 35 * scaleUnit;
    const py =
      horizonY - p.y * height * 0.56 + Math.cos(tSec * (0.5 + p.speed * 0.3) + p.phase) * 28 * scaleUnit;
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 2.2 + p.phase));
    const isNearBokeh = p.layer > 0.84;
    const r = (isNearBokeh ? 12 : env === 'festive_sparkle' || boostFirefly ? 7.2 : 4.6) * p.size * scaleUnit;

    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r * 3.2);
    g.addColorStop(0, isNearBokeh ? palette.accentSecondary : palette.particleColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse * (isNearBokeh ? 0.25 : 0.78);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStyleOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tSec: number,
  style: AnimationStyle,
  palette: PaletteColors,
  scaleUnit: number
): void {
  if (style === 'minimalist_gold' || style === 'royal_filigree_frame') {
    const pad = 28 * scaleUnit;
    ctx.save();
    ctx.strokeStyle = palette.accentPrimary;
    ctx.globalAlpha = 0.32 + 0.08 * Math.sin(tSec * 1.4);
    ctx.lineWidth = 1.6 * scaleUnit;
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

    if (style === 'royal_filigree_frame') {
      const innerPad = 38 * scaleUnit;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 1.0 * scaleUnit;
      ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2);
      const corners = [
        [pad, pad, 1, 1],
        [width - pad, pad, -1, 1],
        [pad, height - pad, 1, -1],
        [width - pad, height - pad, -1, -1],
      ];
      ctx.globalAlpha = 0.55;
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.arc(cx + dx * 18 * scaleUnit, cy + dy * 18 * scaleUnit, 14 * scaleUnit, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (style === 'velvet_film_grain') {
    const barH = Math.round(height * 0.048);
    ctx.save();
    ctx.fillStyle = 'rgba(4, 2, 8, 0.85)';
    ctx.fillRect(0, 0, width, barH);
    ctx.fillRect(0, height - barH, width, barH);
    ctx.restore();
  } else if (style === 'cinematic_watercolor' || style === 'celestial_glow') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(
      width * 0.14,
      height * 0.14,
      10,
      width * 0.14,
      height * 0.14,
      Math.max(width, height) * 0.52
    );
    g.addColorStop(0, palette.glowSoft);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function getTextFillStyle(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  maxW: number,
  palette: PaletteColors,
  theme: TypographyConfig['colorTheme']
): string | CanvasGradient {
  if (theme === 'pure_ivory_contrast') return '#ffffff';
  const grad = ctx.createLinearGradient(centerX - maxW * 0.45, 0, centerX + maxW * 0.45, 0);
  if (theme === 'warm_gold_glow') {
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.5, '#fffdf7');
    grad.addColorStop(1, '#fbbf24');
    return grad;
  }
  if (theme === 'rose_petal_gradient') {
    grad.addColorStop(0, '#fecdd3');
    grad.addColorStop(0.5, '#fffafb');
    grad.addColorStop(1, '#fda4af');
    return grad;
  }
  if (theme === 'ice_silver_glow') {
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(1, '#a5f3fc');
    return grad;
  }
  grad.addColorStop(0, palette.textPrimary);
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, palette.textSubtle);
  return grad;
}

function drawKineticMessageLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tSec: number,
  timeline: ComputedTimeline,
  scene: SceneRenderContext,
  palette: PaletteColors,
  scaleUnit: number,
  activeBeat?: SceneBeat
): FrameDrawReport {
  const { input, analysis, uiLanguage } = scene;
  const typo = getDefaultTypography(scene);
  const displayFont = getTypographyFontStack(typo.fontStyle);
  const maxTextW = width * 0.86;
  const isPortrait = height > width;
  const isCloseup =
    activeBeat?.cameraShot === 'emotional_closeup' || activeBeat?.cameraShot === 'extreme_closeup';
  const textCenterY = height * (isCloseup ? (isPortrait ? 0.21 : 0.19) : isPortrait ? 0.28 : 0.26);

  // ACT 1: Opening Title Slate
  if (tSec < timeline.openingEndSec) {
    const fadeIn = smoothstep(0.1, 0.9, tSec);
    const fadeOut = 1 - smoothstep(timeline.openingEndSec - 0.65, timeline.openingEndSec, tSec);
    const alpha = clamp01(fadeIn * fadeOut);
    const rise = (1 - fadeIn) * 24 * scaleUnit;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const halo = ctx.createRadialGradient(width / 2, textCenterY + rise, 10, width / 2, textCenterY + rise, width * 0.5);
    halo.addColorStop(0, 'rgba(7, 4, 16, 0.68)');
    halo.addColorStop(1, 'rgba(7, 4, 16, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, Math.max(0, textCenterY - 240 * scaleUnit), width, 480 * scaleUnit);

    ctx.font = `600 ${Math.round(25 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.textSubtle;
    const occLabel = input.occasion.toUpperCase();
    ctx.fillText(occLabel, width / 2, textCenterY - 72 * scaleUnit + rise);

    const titleWeight = typo.fontStyle === 'bold_expressive' ? '700' : '600';
    ctx.font = `${titleWeight} ${Math.round(70 * scaleUnit)}px ${displayFont}`;
    ctx.fillStyle = getTextFillStyle(ctx, width / 2, maxTextW * 0.7, palette, typo.colorTheme);
    ctx.shadowColor = 'rgba(0,0,0,0.88)';
    ctx.shadowBlur = 26 * scaleUnit;
    const forPrefix = uiLanguage === 'ta' ? `அன்புள்ள ${input.recipientName}` : `For ${input.recipientName}`;
    ctx.fillText(forPrefix, width / 2, textCenterY + rise, maxTextW);

    ctx.font = `500 ${Math.round(24 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.accentPrimary;
    ctx.fillText(input.relationship, width / 2, textCenterY + 62 * scaleUnit + rise);
    ctx.restore();

    return {
      phase: 'opening',
      activeSegmentIndex: null,
      activeSegmentRawText: null,
      endingOriginalMessage: null,
      endingClosingLine: null,
    };
  }

  // ACT 2: Sentence-by-sentence Original Message Kinetic Display (100% Untouched!)
  for (const timing of timeline.segmentTimings) {
    if (tSec >= timing.startSec && tSec < timing.endSec) {
      const segDur = timing.endSec - timing.startSec;
      const localT = tSec - timing.startSec;
      const fadeIn = smoothstep(0, Math.min(0.42, segDur * 0.16), localT);
      const fadeOut = 1 - smoothstep(Math.max(0, segDur - Math.min(0.45, segDur * 0.16)), segDur, localT);
      const alpha = clamp01(fadeIn * fadeOut);
      const glideY = (1 - fadeIn) * 16 * scaleUnit;

      const rawText = timing.segment.raw;
      const charLen = splitGraphemes(rawText).length;
      const scaleBump = typo.fontSizeScale === 'cinema_xl' ? 1.24 : typo.fontSizeScale === 'large' ? 1.13 : 1.0;
      const baseFontSize = charLen > 120 ? 37 : charLen > 75 ? 45 : 53;
      const fontSize = Math.round(baseFontSize * scaleBump * scaleUnit * (isPortrait ? 0.92 : 1));
      const lineHeight = fontSize * 1.4;
      const weight = typo.fontStyle === 'bold_expressive' ? '700' : '600';

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${weight} ${fontSize}px ${displayFont}`;

      const lines = wrapTextLossless(ctx, rawText, maxTextW);
      const totalH = lines.length * lineHeight;

      const scrimRadius = Math.max(maxTextW * 0.65, totalH * 1.22 + 95 * scaleUnit);
      const scrimGrad = ctx.createRadialGradient(
        width / 2,
        textCenterY + glideY,
        totalH * 0.22,
        width / 2,
        textCenterY + glideY,
        scrimRadius
      );
      scrimGrad.addColorStop(0, 'rgba(6, 3, 16, 0.78)');
      scrimGrad.addColorStop(0.55, 'rgba(6, 3, 16, 0.44)');
      scrimGrad.addColorStop(1, 'rgba(6, 3, 16, 0)');
      ctx.fillStyle = scrimGrad;
      ctx.fillRect(0, Math.max(0, textCenterY - scrimRadius + glideY), width, scrimRadius * 2);

      ctx.save();
      ctx.strokeStyle = palette.accentPrimary;
      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = 1.3 * scaleUnit;
      const topRuleY = textCenterY - totalH / 2 - 24 * scaleUnit + glideY;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 74 * scaleUnit, topRuleY);
      ctx.lineTo(width / 2 - 12 * scaleUnit, topRuleY);
      ctx.moveTo(width / 2 + 12 * scaleUnit, topRuleY);
      ctx.lineTo(width / 2 + 74 * scaleUnit, topRuleY);
      ctx.stroke();
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.arc(width / 2, topRuleY, 2.8 * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const textFill = getTextFillStyle(ctx, width / 2, maxTextW, palette, typo.colorTheme);
      ctx.fillStyle = textFill;
      ctx.strokeStyle = 'rgba(7, 4, 16, 0.78)';
      ctx.lineWidth = Math.max(2, fontSize * 0.085);
      ctx.lineJoin = 'round';
      ctx.shadowColor = typo.textAnimation === 'soft_glow_bloom' ? palette.accentPrimary : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = typo.textAnimation === 'soft_glow_bloom' ? (16 + Math.sin(localT * 3) * 8) * scaleUnit : 22 * scaleUnit;

      if (typo.textAnimation === 'letter_by_letter') {
        const lineGraphemes = lines.map((ln) => splitGraphemes(ln));
        const totalGraphemes = lineGraphemes.reduce((acc, g) => acc + g.length, 0);
        const revealFrac = smoothstep(0.02, Math.max(0.4, segDur * 0.52), localT);
        let budget = Math.max(1, Math.round(totalGraphemes * revealFrac));

        ctx.save();
        ctx.textAlign = 'left';
        lines.forEach((line, idx) => {
          const gList = lineGraphemes[idx];
          const take = Math.max(0, Math.min(gList.length, budget));
          budget -= take;
          if (take <= 0) return;
          const partial = gList.slice(0, take).join('');
          const fullW = ctx.measureText(line).width;
          const y = textCenterY - totalH / 2 + lineHeight * (idx + 0.5) + glideY;
          ctx.strokeText(partial, width / 2 - fullW / 2, y);
          ctx.fillText(partial, width / 2 - fullW / 2, y);
        });
        ctx.restore();
      } else if (typo.textAnimation === 'line_slide_reveal') {
        lines.forEach((line, idx) => {
          const delay = idx * 0.14;
          const lineFade = smoothstep(delay, delay + Math.min(0.4, segDur * 0.18), localT);
          const lineSlide = (1 - lineFade) * 18 * scaleUnit;
          ctx.save();
          ctx.globalAlpha = alpha * lineFade;
          const y = textCenterY - totalH / 2 + lineHeight * (idx + 0.5) + lineSlide;
          ctx.strokeText(line, width / 2, y);
          ctx.fillText(line, width / 2, y);
          ctx.restore();
        });
      } else {
        lines.forEach((line, idx) => {
          const y = textCenterY - totalH / 2 + lineHeight * (idx + 0.5) + glideY;
          ctx.strokeText(line, width / 2, y);
          ctx.fillText(line, width / 2, y);
        });
      }

      if (timeline.segmentTimings.length > 1) {
        const dotY = textCenterY + totalH / 2 + 28 * scaleUnit + glideY;
        const dotSpacing = 15 * scaleUnit;
        const startDotX = width / 2 - ((timeline.segmentTimings.length - 1) * dotSpacing) / 2;
        for (let d = 0; d < timeline.segmentTimings.length; d++) {
          ctx.fillStyle = d === timing.segment.index ? palette.accentPrimary : 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.arc(
            startDotX + d * dotSpacing,
            dotY,
            (d === timing.segment.index ? 4.5 : 2.6) * scaleUnit,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      ctx.restore();
      return {
        phase: 'message',
        activeSegmentIndex: timing.segment.index,
        activeSegmentRawText: rawText,
        endingOriginalMessage: null,
        endingClosingLine: null,
      };
    }
  }

  // ACT 3: Dedicated Cinematic Lower-Third Ending Card — dynamically positioned below projected faces!
  const endLocalT = Math.max(0, tSec - timeline.endingStartSec);
  const fadeIn = smoothstep(0, 0.9, endLocalT);
  const closingLine = uiLanguage === 'ta' ? analysis.closingLineTa : analysis.closingLineEn;
  const fullOriginalMessage = input.originalMessage;

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const safeArea = getLastScene3DSafeArea();
  const minSafeTopFrac = safeArea
    ? Math.min(0.76, Math.max(isPortrait ? 0.56 : 0.54, safeArea.maxChinY + 0.045))
    : isPortrait
      ? 0.62
      : 0.61;
  const panelBottom = height * 0.962;
  const maxCardH = Math.max(height * 0.21, panelBottom - height * minSafeTopFrac);
  const panelW = width * (isPortrait ? 0.92 : 0.90);
  const panelLeft = (width - panelW) / 2;
  const msgAreaW = panelW * 0.90;

  const headerSize = Math.round((isPortrait ? 28 : 30) * scaleUnit);
  const closingSize = Math.round((isPortrait ? 18 : 20) * scaleUnit);
  const headerBandH = Math.max(30 * scaleUnit, headerSize * 1.45);
  const closingLinesAll = wrapTextLossless(ctx, closingLine, msgAreaW).slice(0, 2);
  ctx.font = `italic 600 ${closingSize}px ${displayFont}`;
  const closingLineH = closingSize * 1.28;
  const closingBandH = closingLinesAll.length * closingLineH;
  const gapHeaderToMsg = 10 * scaleUnit;
  const gapMsgToDivider = 16 * scaleUnit;
  const gapDividerToClosing = 14 * scaleUnit;
  const chromePadding = 40 * scaleUnit + gapHeaderToMsg + gapMsgToDivider + gapDividerToClosing;
  const availMsgH = Math.max(36 * scaleUnit, maxCardH - headerBandH - closingBandH - chromePadding);

  let msgFontSize = Math.round((isPortrait ? 22 : 24) * scaleUnit);
  const minFontSize = Math.max(10, Math.round(11 * scaleUnit));
  let msgLines: string[] = [];
  while (msgFontSize >= minFontSize) {
    ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
    msgLines = wrapTextLossless(ctx, fullOriginalMessage, msgAreaW);
    if (msgLines.length * msgFontSize * 1.32 <= availMsgH) {
      break;
    }
    msgFontSize -= 1;
  }

  const msgLineH = msgFontSize * 1.32;
  const msgBlockH = msgLines.length * msgLineH;
  const contentTotalH = headerBandH + gapHeaderToMsg + msgBlockH + gapMsgToDivider + gapDividerToClosing + closingBandH;
  const panelH = Math.min(maxCardH, Math.max(height * 0.17, contentTotalH + 34 * scaleUnit));
  const panelTop = Math.max(height * minSafeTopFrac, panelBottom - panelH);
  const blockStartY = panelTop + Math.max(14 * scaleUnit, (panelH - contentTotalH) * 0.5);

  // Subtle lower-third ambient gradient scrim helps legibility without darkening faces above
  const lowerScrim = ctx.createLinearGradient(0, Math.max(0, panelTop - height * 0.1), 0, height);
  lowerScrim.addColorStop(0, 'rgba(6, 3, 14, 0)');
  lowerScrim.addColorStop(1, 'rgba(6, 3, 14, 0.54)');
  ctx.fillStyle = lowerScrim;
  ctx.fillRect(0, Math.max(0, panelTop - height * 0.1), width, height - Math.max(0, panelTop - height * 0.1));

  const panelGrad = ctx.createLinearGradient(0, panelTop, 0, panelTop + panelH);
  panelGrad.addColorStop(0, 'rgba(10, 6, 22, 0.86)');
  panelGrad.addColorStop(1, 'rgba(7, 4, 16, 0.90)');
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = palette.accentPrimary;
  ctx.lineWidth = 1.4 * scaleUnit;
  ctx.beginPath();
  ctx.roundRect(panelLeft, panelTop, panelW, panelH, 22 * scaleUnit);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = fadeIn * 0.45;
  ctx.stroke();
  ctx.restore();

  const headerY = blockStartY + headerBandH * 0.5;
  ctx.font = `700 ${headerSize}px ${displayFont}`;
  ctx.fillStyle = palette.accentPrimary;
  ctx.shadowColor = 'rgba(0,0,0,0.88)';
  ctx.shadowBlur = 14 * scaleUnit;
  ctx.fillText(input.recipientName, width / 2, headerY, panelW * 0.9);

  const msgStartTop = blockStartY + headerBandH + gapHeaderToMsg;
  ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
  ctx.fillStyle = palette.textPrimary;
  msgLines.forEach((line, idx) => {
    const y = msgStartTop + msgLineH * (idx + 0.5);
    ctx.fillText(line, width / 2, y);
  });

  const dividerY = msgStartTop + msgBlockH + gapMsgToDivider;
  ctx.save();
  ctx.strokeStyle = palette.accentPrimary;
  ctx.globalAlpha = fadeIn * 0.45;
  ctx.lineWidth = 1.1 * scaleUnit;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 84 * scaleUnit, dividerY);
  ctx.lineTo(width / 2 + 84 * scaleUnit, dividerY);
  ctx.stroke();
  ctx.restore();

  const closingFade = smoothstep(0.25, 0.95, endLocalT);
  ctx.save();
  ctx.globalAlpha = fadeIn * closingFade;
  ctx.font = `italic 600 ${closingSize}px ${displayFont}`;
  ctx.fillStyle = '#f3e8ff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 10 * scaleUnit;
  closingLinesAll.forEach((cl, i) => {
    ctx.fillText(cl, width / 2, dividerY + gapDividerToClosing + (i + 0.5) * closingLineH);
  });
  ctx.restore();

  ctx.restore();
  return {
    phase: 'ending',
    activeSegmentIndex: null,
    activeSegmentRawText: null,
    endingOriginalMessage: fullOriginalMessage,
    endingClosingLine: closingLine,
  };
}
