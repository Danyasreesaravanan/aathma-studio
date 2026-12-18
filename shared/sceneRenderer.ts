import type {
  AnimationStyle,
  ColorPaletteId,
  EmotionAnalysis,
  LightingMood,
  MessageSegment,
  SceneVisualSettings,
  UILanguage,
  VideoInputPayload,
  VisualEnvironment,
} from './types';

export interface PaletteColors {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  accentPrimary: string;
  accentSecondary: string;
  glowSoft: string;
  silhouetteFar: string;
  silhouetteMid: string;
  characterFill: string;
  characterRim: string;
  textPrimary: string;
  textSubtle: string;
  particleColor: string;
}

export const PALETTES: Record<ColorPaletteId, PaletteColors> = {
  rose_amber: {
    skyTop: '#0d0618',
    skyMid: '#361333',
    skyHorizon: '#9b3d53',
    accentPrimary: '#fbbf24',
    accentSecondary: '#fb7185',
    glowSoft: 'rgba(251, 146, 160, 0.34)',
    silhouetteFar: '#260f28',
    silhouetteMid: '#16081a',
    characterFill: '#0b0410',
    characterRim: '#fecdd3',
    textPrimary: '#fffaf5',
    textSubtle: '#fed7aa',
    particleColor: '#fde68a',
  },
  midnight_sapphire: {
    skyTop: '#040714',
    skyMid: '#0f1e40',
    skyHorizon: '#26467a',
    accentPrimary: '#93c5fd',
    accentSecondary: '#e2e8f0',
    glowSoft: 'rgba(147, 197, 253, 0.30)',
    silhouetteFar: '#0a1429',
    silhouetteMid: '#060c1c',
    characterFill: '#030711',
    characterRim: '#bae6fd',
    textPrimary: '#f8fafc',
    textSubtle: '#cbd5e1',
    particleColor: '#e0f2fe',
  },
  emerald_mist: {
    skyTop: '#041216',
    skyMid: '#0e2f34',
    skyHorizon: '#276158',
    accentPrimary: '#6ee7b7',
    accentSecondary: '#fde68a',
    glowSoft: 'rgba(110, 231, 183, 0.28)',
    silhouetteFar: '#092023',
    silhouetteMid: '#051517',
    characterFill: '#020b0c',
    characterRim: '#a7f3d0',
    textPrimary: '#f0fdf4',
    textSubtle: '#bbf7d0',
    particleColor: '#d1fae5',
  },
  golden_honey: {
    skyTop: '#140b06',
    skyMid: '#482511',
    skyHorizon: '#ad5e24',
    accentPrimary: '#fcd34d',
    accentSecondary: '#fdba74',
    glowSoft: 'rgba(252, 211, 77, 0.34)',
    silhouetteFar: '#2b160a',
    silhouetteMid: '#1a0c05',
    characterFill: '#0f0602',
    characterRim: '#fde68a',
    textPrimary: '#fffbeb',
    textSubtle: '#fde68a',
    particleColor: '#fef08a',
  },
  violet_twilight: {
    skyTop: '#090618',
    skyMid: '#241447',
    skyHorizon: '#5e317e',
    accentPrimary: '#d8b4fe',
    accentSecondary: '#f9a8d4',
    glowSoft: 'rgba(216, 180, 254, 0.30)',
    silhouetteFar: '#190e31',
    silhouetteMid: '#0e071e',
    characterFill: '#070312',
    characterRim: '#e9d5ff',
    textPrimary: '#faf5ff',
    textSubtle: '#e9d5ff',
    particleColor: '#f3e8ff',
  },
  crimson_sunset: {
    skyTop: '#140610',
    skyMid: '#58162b',
    skyHorizon: '#c84f39',
    accentPrimary: '#fb923c',
    accentSecondary: '#fda4af',
    glowSoft: 'rgba(251, 146, 60, 0.34)',
    silhouetteFar: '#320f1c',
    silhouetteMid: '#1d070f',
    characterFill: '#100308',
    characterRim: '#fed7aa',
    textPrimary: '#fff7ed',
    textSubtle: '#fdba74',
    particleColor: '#ffedd5',
  },
  peach_blossom: {
    skyTop: '#1a0a18',
    skyMid: '#5c2440',
    skyHorizon: '#e0826f',
    accentPrimary: '#fde68a',
    accentSecondary: '#fda4af',
    glowSoft: 'rgba(253, 186, 116, 0.36)',
    silhouetteFar: '#361528',
    silhouetteMid: '#210b19',
    characterFill: '#12050d',
    characterRim: '#ffe4e6',
    textPrimary: '#fffaf7',
    textSubtle: '#fed7aa',
    particleColor: '#ffe4e6',
  },
  royal_burgundy: {
    skyTop: '#100308',
    skyMid: '#430b1c',
    skyHorizon: '#8e233b',
    accentPrimary: '#fcd34d',
    accentSecondary: '#f43f5e',
    glowSoft: 'rgba(244, 63, 94, 0.32)',
    silhouetteFar: '#280712',
    silhouetteMid: '#18040b',
    characterFill: '#0c0206',
    characterRim: '#fde68a',
    textPrimary: '#fffbeb',
    textSubtle: '#fde68a',
    particleColor: '#fecdd3',
  },
  ocean_bioluminescent: {
    skyTop: '#020b14',
    skyMid: '#09263c',
    skyHorizon: '#165b73',
    accentPrimary: '#5eead4',
    accentSecondary: '#7dd3fc',
    glowSoft: 'rgba(94, 234, 212, 0.30)',
    silhouetteFar: '#061a29',
    silhouetteMid: '#03111c',
    characterFill: '#020910',
    characterRim: '#cffafe',
    textPrimary: '#f0fdfa',
    textSubtle: '#a5f3fc',
    particleColor: '#99f6e4',
  },
  ivory_champagne: {
    skyTop: '#110c09',
    skyMid: '#2e2017',
    skyHorizon: '#7c553b',
    accentPrimary: '#f5e0b7',
    accentSecondary: '#fcd34d',
    glowSoft: 'rgba(245, 224, 183, 0.32)',
    silhouetteFar: '#211610',
    silhouetteMid: '#150d09',
    characterFill: '#0b0704',
    characterRim: '#fef3c7',
    textPrimary: '#fffdf8',
    textSubtle: '#f5e0b7',
    particleColor: '#fef9c3',
  },
};

export interface TimelineSegmentTiming {
  segment: MessageSegment;
  startSec: number;
  endSec: number;
}

export interface ComputedTimeline {
  openingStartSec: number;
  openingEndSec: number;
  segmentTimings: TimelineSegmentTiming[];
  endingStartSec: number;
  durationSec: number;
}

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
}

export function getDimensionsForFormatAndQuality(
  format: SceneVisualSettings['format'],
  quality: SceneVisualSettings['quality']
): { width: number; height: number } {
  const shortSide = quality === '4k' ? 2160 : quality === '1080p' ? 1080 : 720;
  if (format === '9:16') {
    const h = Math.round((shortSide * 16) / 9);
    return { width: shortSide, height: h % 2 === 0 ? h : h + 1 };
  }
  if (format === '16:9') {
    const w = Math.round((shortSide * 16) / 9);
    return { width: w % 2 === 0 ? w : w + 1, height: shortSide };
  }
  return { width: shortSide, height: shortSide };
}

export function computeTimeline(segments: MessageSegment[], totalDurationSec: number): ComputedTimeline {
  const safeDuration = Math.max(8, totalDurationSec);
  const openingEndSec = Math.min(3.2, safeDuration * 0.16);
  const endingDuration = Math.min(6.4, Math.max(3.6, safeDuration * 0.25));
  const endingStartSec = Math.max(openingEndSec + 1.5, safeDuration - endingDuration);
  const messageWindow = Math.max(1.5, endingStartSec - openingEndSec);

  const safeSegments = segments.length > 0 ? segments : [];
  const totalWeight = safeSegments.reduce((sum, s) => sum + Math.max(1, s.weight), 0) || 1;

  const segmentTimings: TimelineSegmentTiming[] = [];
  let cursor = openingEndSec;
  for (let i = 0; i < safeSegments.length; i++) {
    const seg = safeSegments[i];
    const sliceDur = (Math.max(1, seg.weight) / totalWeight) * messageWindow;
    const end = i === safeSegments.length - 1 ? endingStartSec : cursor + sliceDur;
    segmentTimings.push({ segment: seg, startSec: cursor, endSec: end });
    cursor = end;
  }

  return {
    openingStartSec: 0,
    openingEndSec,
    segmentTimings,
    endingStartSec,
    durationSec: safeDuration,
  };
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

const FONT_STACK_SERIF =
  '"Cormorant Garamond", "Noto Sans Tamil", "Nirmala UI", "Lohit Tamil", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", Georgia, serif';
const FONT_STACK_SANS =
  '"Plus Jakarta Sans", "Noto Sans Tamil", "Nirmala UI", "Lohit Tamil", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", system-ui, sans-serif';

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

/**
 * Draws an expressive sculpted side-profile head (forehead, nose, lips, chin)
 * so close gazes, tender hugs, and romantic silhouette kisses look unmistakably human.
 * Local origin is head center `(0, 0)`, facing +X before parent flip.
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
  }
): void {
  const { t, longHair, hasGlasses, eyesClosed, headTilt, fill, rim, accent } = opts;

  ctx.save();
  ctx.rotate(headTilt);

  // Flowing hair silhouette behind crown/neck
  ctx.fillStyle = fill;
  if (longHair) {
    const hairWave = Math.sin(t * 2.0) * 5;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.bezierCurveTo(-24, -4, -30 - hairWave * 0.5, 20, -22 - hairWave, 52);
    ctx.quadraticCurveTo(-7, 42, -2, 16);
    ctx.closePath();
    ctx.fill();

    // Soft side hair bun / crown fullness
    ctx.beginPath();
    ctx.arc(-8, -6, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.bezierCurveTo(-15, -18, 4, -20, 12.5, -11);
    ctx.quadraticCurveTo(7, -8, -1, -5);
    ctx.closePath();
    ctx.fill();
  }

  // Natural refined cranium + clear human profile (forehead -> delicate nose -> upper/lower lip -> chin -> jawline)
  ctx.beginPath();
  ctx.moveTo(-5, 13);
  ctx.bezierCurveTo(-15.5, 9, -16.5, -12, -3, -15.5);
  ctx.bezierCurveTo(6, -16, 11.5, -11, 11.8, -4.8);
  ctx.lineTo(15.8, 0.4); // delicate nose bridge & tip
  ctx.lineTo(12.6, 2.5); // under nose
  ctx.quadraticCurveTo(14.0, 4.6, 12.4, 5.9); // upper lip
  ctx.quadraticCurveTo(13.6, 7.6, 11.8, 9.2); // lower lip
  ctx.quadraticCurveTo(12.0, 12.8, 7.6, 13.8); // chin
  ctx.quadraticCurveTo(0, 15.0, -5, 13); // jaw into neck
  ctx.closePath();
  ctx.fill();

  // Subtle moonlight/golden rim highlight tracing ONLY outer profile edge cleanly
  ctx.save();
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(4, -14.8);
  ctx.quadraticCurveTo(11, -12, 11.8, -4.8);
  ctx.lineTo(15.8, 0.4);
  ctx.lineTo(12.6, 2.5);
  ctx.quadraticCurveTo(13.4, 6.8, 11.6, 9.6);
  ctx.quadraticCurveTo(11.8, 12.8, 7.6, 13.8);
  ctx.stroke();
  ctx.restore();

  // Delicate closed/soft eye cue (minimal, classy)
  if (!eyesClosed) {
    const blinkCycle = (t * 0.42) % 1;
    if (blinkCycle <= 0.94) {
      ctx.save();
      ctx.fillStyle = rim;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(7.8, -3.8, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (hasGlasses) {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(7.8, -3.8, 3.6, 0, Math.PI * 2);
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
}

/**
 * Draws an articulated silhouette character from feet (`y = 0`) up to head (`y ~ -180`),
 * supporting smooth interpolation into romantic kneeling (`kneelFactor 0..1`),
 * arm angles (`upperArmDeg`, `forearmDeg`), torso lean, and profile head tilt.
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
  const kScale = scale * style.scaleMult;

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

  // Hip drop during kneel
  const hipY = lerp(-76, -46, kf);
  const shoulderY = hipY - 64 - breath * 0.4;

  // Back leg (steps back / kneels smoothly with clear bent knee on ground)
  ctx.strokeStyle = style.fill;
  ctx.lineWidth = 10.0;
  ctx.beginPath();
  ctx.moveTo(-5, hipY);
  if (kf > 0.05) {
    const kneeX = lerp(-11, -18, kf);
    const kneeY = lerp(-40, -5, kf);
    const footX = lerp(-10, -48, kf);
    const footY = lerp(-2, -3, kf);
    ctx.quadraticCurveTo(kneeX - 4 * kf, kneeY - 10 * (1 - kf), kneeX, kneeY);
    ctx.lineTo(footX, footY);
  } else {
    ctx.quadraticCurveTo(-12 + walkSwing * 7, -38, -10 + walkSwing * 14, -2);
  }
  ctx.stroke();

  // Front leg (plants cleanly forward with bent 90-degree knee during proposal kneel!)
  ctx.beginPath();
  ctx.moveTo(5, hipY);
  if (kf > 0.05) {
    const kneeX = lerp(11, 32, kf);
    const kneeY = lerp(-38, -44, kf);
    const footX = lerp(10, 30, kf);
    ctx.quadraticCurveTo(kneeX * 0.7, kneeY - 2, kneeX, kneeY);
    ctx.lineTo(footX, -2);
  } else {
    ctx.quadraticCurveTo(12 - walkSwing * 7, -38, 11 - walkSwing * 14, -2);
  }
  ctx.stroke();

  // Back arm drawn behind torso
  const shBackX = Math.sin(torsoLean) * 44 - 4;
  ctx.strokeStyle = style.fill;
  ctx.lineWidth = 8.2;
  ctx.beginPath();
  ctx.moveTo(shBackX, shoulderY + 6);
  ctx.quadraticCurveTo((shBackX + backArmX) * 0.5 - 4, (shoulderY + backArmY) * 0.5 + 8, backArmX, backArmY);
  ctx.stroke();

  // Flowing sculpted torso (smooth dress drape even while kneeling, or fitted jacket)
  const chestOff = Math.sin(torsoLean) * 46;
  ctx.fillStyle = style.fill;
  ctx.beginPath();
  ctx.moveTo(chestOff - 14, shoulderY);
  ctx.quadraticCurveTo(chestOff - 19, shoulderY + 12, -16, hipY - 12);
  if (style.longHair) {
    const skirtBackX = kf > 0.1 ? -34 : -34 + sway * 0.5;
    const skirtFrontX = kf > 0.1 ? 18 : 31 + sway * 0.4;
    const hemY = kf > 0.1 ? -8 : -14;
    ctx.bezierCurveTo(-20, hipY + 10, skirtBackX, hemY - 6, skirtBackX, hemY);
    ctx.quadraticCurveTo(0, hemY + 4, skirtFrontX, hemY);
    ctx.bezierCurveTo(22, -38, 18, hipY, 15, hipY - 12);
  } else {
    ctx.bezierCurveTo(-18, hipY + 2, -15, hipY + 20, -12, hipY + 22);
    ctx.lineTo(13, hipY + 20);
    ctx.bezierCurveTo(17, hipY + 6, 18, hipY - 6, 15, hipY - 12);
  }
  ctx.quadraticCurveTo(chestOff + 18, shoulderY + 16, chestOff + 13, shoulderY);
  ctx.closePath();
  ctx.fill();

  // Gentle rim glow along outer back/shoulder edge only
  ctx.save();
  ctx.strokeStyle = style.rim;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(chestOff - 13, shoulderY + 2);
  ctx.quadraticCurveTo(-17, shoulderY + 32, -15, hipY - 8);
  ctx.stroke();
  ctx.restore();

  // Flowing scarf tail when standing
  if (style.hasScarf && kf < 0.4) {
    ctx.save();
    ctx.fillStyle = style.accent;
    ctx.globalAlpha = 0.68 * (1 - kf);
    ctx.beginPath();
    ctx.moveTo(chestOff - 10, shoulderY + 2);
    ctx.bezierCurveTo(
      chestOff - 34 - Math.sin(t * 2.4) * 9,
      shoulderY + 10,
      chestOff - 52 - Math.sin(t * 2.8) * 13,
      shoulderY + 32,
      chestOff - 64 - Math.sin(t * 2.3) * 15,
      shoulderY + 48
    );
    ctx.lineTo(chestOff - 47 - Math.sin(t * 2.3) * 11, shoulderY + 52);
    ctx.bezierCurveTo(chestOff - 28, shoulderY + 26, chestOff - 14, shoulderY + 14, chestOff + 4, shoulderY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Neck + Sculpted Profile Head
  const neckX = chestOff + 2;
  const neckY = shoulderY - 11;
  ctx.fillStyle = style.fill;
  ctx.fillRect(neckX - 4.5, neckY, 9, 15);

  const headX = chestOff + Math.sin(torsoLean) * 10 + 3;
  const headY = neckY - 8 - breath * 0.25;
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
    accent: style.accent,
  });
  ctx.restore();

  // Front articulated arm reaching smoothly to interactive target, with soft rim highlight for hug depth clarity!
  const shFrontX = chestOff + 6;
  const shFrontY = shoulderY + 8;
  const midArmX = (shFrontX + armReachX) * 0.5 + 3;
  const midArmY = Math.max(shFrontY, armReachY) + 10;

  ctx.strokeStyle = style.fill;
  ctx.lineWidth = 8.4;
  ctx.beginPath();
  ctx.moveTo(shFrontX, shFrontY);
  ctx.quadraticCurveTo(midArmX, midArmY, armReachX, armReachY);
  ctx.stroke();

  // Soft rim outline along arm so hugging/embracing arms read cleanly over overlapping partner body
  ctx.save();
  ctx.strokeStyle = style.rim;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1.4;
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
  scaleUnit: number
): void {
  const { analysis, input } = scene;
  const isPortrait = height > width;
  const charBaseY = height * (isPortrait ? 0.895 : 0.915);
  const charScale = scaleUnit * (isPortrait ? 1.95 : height === width ? 1.72 : 1.62);

  const gender = input.optional.recipientGender || 'unspecified';
  const appText = (input.optional.appearanceOrCharacter || '').toLowerCase();
  const ageText = (input.optional.recipientAge || '').toLowerCase();

  const recipientLongHair =
    gender === 'female' || /long hair|braid|curl|saree|dupatta|ponytail/.test(appText);
  const senderLongHair = gender === 'male' ? true : false;
  const recipientGlasses = /glass|spectacle|specs/.test(appText);
  const childScale = /child|kid|baby|young|son|daughter|little/.test(`${ageText} ${input.relationship}`) ? 0.78 : 0.96;

  // Harmonize natural couple heights (taller gently leans down, partner gently tilts chin up for kiss!)
  const leftIsFemale = senderLongHair && !recipientLongHair;
  const heightA = leftIsFemale ? 0.95 : 1.03;
  const heightB =
    motif === 'romantic' || motif === 'proposal'
      ? leftIsFemale
        ? 1.03
        : childScale
      : childScale;

  const styleA: CharacterStyleProps = {
    longHair: senderLongHair,
    hasGlasses: false,
    hasScarf: motif !== 'proposal',
    scaleMult: heightA,
    fill: palette.characterFill,
    rim: palette.characterRim,
    accent: palette.accentPrimary,
  };
  const styleB: CharacterStyleProps = {
    longHair: motif === 'romantic' || motif === 'proposal' ? recipientLongHair || gender === 'unspecified' : recipientLongHair,
    hasGlasses: recipientGlasses,
    hasScarf: false,
    scaleMult: heightB,
    fill: palette.characterFill,
    rim: palette.characterRim,
    accent: palette.accentSecondary,
  };

  const centerX = width * 0.5;
  drawStageBacklight(ctx, centerX, charBaseY, charScale, palette);
  const dynamic = analysis.relationshipDynamic;

  // CASE 1: PROPOSAL CHOREOGRAPHY (Approach -> Kneel + Glowing Ring -> Rise into Clear Silhouette Kiss!)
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

  let warmthBoost = 0;
  if (analysis.emotionalArc === 'apology_to_hope' || analysis.emotionalArc === 'bittersweet_lift') {
    warmthBoost = smoothstep(0.25, 0.88, progress) * 0.45;
  } else if (analysis.emotionalArc === 'joyful_crescendo') {
    warmthBoost = smoothstep(0.1, 0.9, progress) * 0.35;
  }

  const skyTop = warmthBoost > 0 ? lerpColor(basePalette.skyTop, '#1f1024', warmthBoost) : basePalette.skyTop;
  const skyMid = warmthBoost > 0 ? lerpColor(basePalette.skyMid, '#632944', warmthBoost) : basePalette.skyMid;
  const skyHorizon = warmthBoost > 0 ? lerpColor(basePalette.skyHorizon, '#d8764f', warmthBoost) : basePalette.skyHorizon;

  const scaleUnit = Math.min(width, height) / 1080;
  const isPortrait = height > width;

  const camZoom = 1 + Math.sin(progress * Math.PI) * 0.038;
  const camPanX = Math.sin(tSec * 0.25) * 10 * scaleUnit;
  const camPanY = Math.cos(tSec * 0.19) * 6 * scaleUnit;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Multi-stop Painterly Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(0.38, skyMid);
  skyGrad.addColorStop(0.74, skyHorizon);
  skyGrad.addColorStop(1, basePalette.silhouetteMid);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2 + camPanX, height / 2 + camPanY);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-width / 2, -height / 2);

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

  const horizonY = height * (isPortrait ? 0.68 : 0.72);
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

  // Starfield + Shooting star
  const stars = createSceneParticles(settings.seed, 95);
  ctx.save();
  for (const s of stars) {
    if (s.y > 0.68) continue;
    const twinkle = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(tSec * (1.5 + s.speed * 2.1) + s.phase));
    ctx.globalAlpha = twinkle * (settings.lighting === 'golden_hour' ? 0.5 : 0.94);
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

  // 3. Environment Background & Scenery
  drawEnvironmentLayer(
    ctx,
    width,
    height,
    horizonY,
    tSec,
    progress,
    settings.environment,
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

  // 4. Expressive Animated Pair Storytelling (Kiss / Hug / Proposal Kneel)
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
    scaleUnit
  );

  // 5. Foreground Particles (Lanterns, Blossoms, Rain, Bokeh, Petal Storm, Film Dust)
  drawForegroundParticles(
    ctx,
    width,
    height,
    horizonY,
    tSec,
    settings.environment,
    settings.animationStyle,
    settings.lighting,
    settings.seed,
    basePalette,
    scaleUnit,
    warmthBoost
  );

  drawStyleOverlay(ctx, width, height, tSec, settings.animationStyle, basePalette, scaleUnit);
  ctx.restore();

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

  // 6. Upper-sky Typography leaving foreground Character Story completely visible!
  const report = drawKineticMessageLayer(ctx, width, height, tSec, timeline, scene, basePalette, scaleUnit);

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
  warmthBoost: number
): void {
  const parts = createSceneParticles(seed + 303, 56);
  ctx.save();

  if ((env === 'rainy_window' || env === 'monsoon_rooftop') && warmthBoost < 0.38) {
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
    if (style !== 'petal_storm_romance' && style !== 'dreamy_heart_bokeh') {
      ctx.restore();
      return;
    }
  }

  if (env === 'lantern_dusk' || env === 'mountain_temple_dawn') {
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

function drawKineticMessageLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tSec: number,
  timeline: ComputedTimeline,
  scene: SceneRenderContext,
  palette: PaletteColors,
  scaleUnit: number
): FrameDrawReport {
  const { input, analysis, uiLanguage } = scene;
  const maxTextW = width * 0.84;
  const isPortrait = height > width;
  const textCenterY = height * (isPortrait ? 0.30 : 0.27);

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

    const halo = ctx.createRadialGradient(width / 2, textCenterY + rise, 10, width / 2, textCenterY + rise, width * 0.48);
    halo.addColorStop(0, 'rgba(7, 4, 16, 0.62)');
    halo.addColorStop(1, 'rgba(7, 4, 16, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, Math.max(0, textCenterY - 220 * scaleUnit), width, 440 * scaleUnit);

    ctx.font = `500 ${Math.round(24 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.textSubtle;
    const occLabel = input.occasion.toUpperCase();
    ctx.fillText(occLabel, width / 2, textCenterY - 64 * scaleUnit + rise);

    ctx.font = `600 ${Math.round(62 * scaleUnit)}px ${FONT_STACK_SERIF}`;
    ctx.fillStyle = palette.textPrimary;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 24 * scaleUnit;
    const forPrefix = uiLanguage === 'ta' ? `அன்புள்ள ${input.recipientName}` : `For ${input.recipientName}`;
    ctx.fillText(forPrefix, width / 2, textCenterY + rise, maxTextW);

    ctx.font = `400 ${Math.round(22 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.accentPrimary;
    ctx.fillText(input.relationship, width / 2, textCenterY + 54 * scaleUnit + rise);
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
      const fadeIn = smoothstep(0, Math.min(0.65, segDur * 0.25), localT);
      const fadeOut = 1 - smoothstep(Math.max(0, segDur - Math.min(0.65, segDur * 0.25)), segDur, localT);
      const alpha = clamp01(fadeIn * fadeOut);
      const glideY = (1 - fadeIn) * 18 * scaleUnit;

      const rawText = timing.segment.raw;
      const charLen = splitGraphemes(rawText).length;
      const baseFontSize = charLen > 120 ? 33 : charLen > 75 ? 39 : 46;
      const fontSize = Math.round(baseFontSize * scaleUnit * (isPortrait ? 0.94 : 1));
      const lineHeight = fontSize * 1.42;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${fontSize}px ${FONT_STACK_SERIF}`;

      const lines = wrapTextLossless(ctx, rawText, maxTextW);
      const totalH = lines.length * lineHeight;

      const scrimRadius = Math.max(maxTextW * 0.6, totalH * 1.15 + 80 * scaleUnit);
      const scrimGrad = ctx.createRadialGradient(
        width / 2,
        textCenterY + glideY,
        totalH * 0.2,
        width / 2,
        textCenterY + glideY,
        scrimRadius
      );
      scrimGrad.addColorStop(0, 'rgba(6, 3, 14, 0.56)');
      scrimGrad.addColorStop(0.58, 'rgba(6, 3, 14, 0.30)');
      scrimGrad.addColorStop(1, 'rgba(6, 3, 14, 0)');
      ctx.fillStyle = scrimGrad;
      ctx.fillRect(0, Math.max(0, textCenterY - scrimRadius + glideY), width, scrimRadius * 2);

      ctx.save();
      ctx.strokeStyle = palette.accentPrimary;
      ctx.globalAlpha = alpha * 0.45;
      ctx.lineWidth = 1.2 * scaleUnit;
      const topRuleY = textCenterY - totalH / 2 - 22 * scaleUnit + glideY;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 68 * scaleUnit, topRuleY);
      ctx.lineTo(width / 2 - 12 * scaleUnit, topRuleY);
      ctx.moveTo(width / 2 + 12 * scaleUnit, topRuleY);
      ctx.lineTo(width / 2 + 68 * scaleUnit, topRuleY);
      ctx.stroke();
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.arc(width / 2, topRuleY, 2.4 * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = palette.textPrimary;
      ctx.shadowColor = 'rgba(0,0,0,0.92)';
      ctx.shadowBlur = 22 * scaleUnit;

      lines.forEach((line, idx) => {
        const y = textCenterY - totalH / 2 + lineHeight * (idx + 0.5) + glideY;
        ctx.fillText(line, width / 2, y);
      });

      if (timeline.segmentTimings.length > 1) {
        const dotY = textCenterY + totalH / 2 + 26 * scaleUnit + glideY;
        const dotSpacing = 14 * scaleUnit;
        const startDotX = width / 2 - ((timeline.segmentTimings.length - 1) * dotSpacing) / 2;
        for (let d = 0; d < timeline.segmentTimings.length; d++) {
          ctx.fillStyle = d === timing.segment.index ? palette.accentPrimary : 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.arc(
            startDotX + d * dotSpacing,
            dotY,
            (d === timing.segment.index ? 4.2 : 2.5) * scaleUnit,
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

  // ACT 3: Dedicated Emotional Ending positioned cleanly above foreground characters!
  const endLocalT = Math.max(0, tSec - timeline.endingStartSec);
  const fadeIn = smoothstep(0, 0.9, endLocalT);
  const closingLine = uiLanguage === 'ta' ? analysis.closingLineTa : analysis.closingLineEn;
  const fullOriginalMessage = input.originalMessage;

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const panelW = width * 0.88;
  const panelTop = height * 0.055;
  const panelH = height * (isPortrait ? 0.49 : 0.51);
  const panelLeft = (width - panelW) / 2;

  const panelGrad = ctx.createLinearGradient(0, panelTop, 0, panelTop + panelH);
  panelGrad.addColorStop(0, 'rgba(9, 5, 18, 0.72)');
  panelGrad.addColorStop(1, 'rgba(6, 4, 14, 0.62)');
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = palette.accentPrimary;
  ctx.lineWidth = 1.4 * scaleUnit;
  ctx.beginPath();
  ctx.roundRect(panelLeft, panelTop, panelW, panelH, 26 * scaleUnit);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = fadeIn * 0.36;
  ctx.stroke();
  ctx.restore();

  ctx.font = `700 ${Math.round(38 * scaleUnit)}px ${FONT_STACK_SERIF}`;
  ctx.fillStyle = palette.accentPrimary;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 16 * scaleUnit;
  ctx.fillText(input.recipientName, width / 2, panelTop + 38 * scaleUnit, panelW * 0.9);

  const msgAreaW = panelW * 0.88;
  const msgAreaH = panelH * 0.52;
  let msgFontSize = Math.round(28 * scaleUnit);
  let msgLines: string[] = [];
  while (msgFontSize >= Math.round(13 * scaleUnit)) {
    ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
    msgLines = wrapTextLossless(ctx, fullOriginalMessage, msgAreaW);
    if (msgLines.length * msgFontSize * 1.4 <= msgAreaH) {
      break;
    }
    msgFontSize -= 2;
  }

  const msgLineH = msgFontSize * 1.38;
  const msgBlockH = msgLines.length * msgLineH;
  const msgCenterY = panelTop + panelH * 0.46;
  ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
  ctx.fillStyle = palette.textPrimary;
  msgLines.forEach((line, idx) => {
    const y = msgCenterY - msgBlockH / 2 + msgLineH * (idx + 0.5);
    ctx.fillText(line, width / 2, y);
  });

  const dividerY = panelTop + panelH * 0.78;
  ctx.save();
  ctx.strokeStyle = palette.accentPrimary;
  ctx.globalAlpha = fadeIn * 0.45;
  ctx.lineWidth = 1.2 * scaleUnit;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 90 * scaleUnit, dividerY);
  ctx.lineTo(width / 2 + 90 * scaleUnit, dividerY);
  ctx.stroke();
  ctx.restore();

  const closingFade = smoothstep(0.6, 1.5, endLocalT);
  ctx.save();
  ctx.globalAlpha = fadeIn * closingFade;
  ctx.font = `italic 500 ${Math.round(21 * scaleUnit)}px ${FONT_STACK_SERIF}`;
  ctx.fillStyle = palette.textSubtle;
  const closingLines = wrapTextLossless(ctx, closingLine, msgAreaW);
  const cLineH = 26 * scaleUnit;
  closingLines.slice(0, 2).forEach((cl, i) => {
    ctx.fillText(cl, width / 2, dividerY + 28 * scaleUnit + i * cLineH);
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
