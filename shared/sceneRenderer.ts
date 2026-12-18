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

/**
 * Splits a string into user-perceived grapheme clusters so multi-codepoint emojis
 * (e.g. heart-on-fire, ZWJ couples, skin-tone modifiers) are never torn across lines.
 */
function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * Lossless line wrapper for Canvas2D: preserves `\n` line breaks verbatim,
 * handles Tamil/English/Emoji grapheme clusters cleanly without dropping any character.
 */
function wrapTextLossless(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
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

  if (/propos|marry|engagement|will you|forever yours|spend my life|kalyanam/.test(meta)) {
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

  const glow = ctx.createRadialGradient(x, y, 0.5, x, y, radius * 2.1);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.28, color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 1.45);
  ctx.quadraticCurveTo(x + radius * 0.14, y - radius * 0.14, x + radius * 1.45, y);
  ctx.quadraticCurveTo(x + radius * 0.14, y + radius * 0.14, x, y + radius * 1.45);
  ctx.quadraticCurveTo(x - radius * 0.14, y + radius * 0.14, x - radius * 1.45, y);
  ctx.quadraticCurveTo(x - radius * 0.14, y - radius * 0.14, x, y - radius * 1.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an articulated animated silhouette character with natural neck/shoulders,
 * flowing garment drape, hair/scarf trails, expressive poses (including proposal kneel!), and rim light.
 */
function drawAnimatedCharacter(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    t: number;
    facing: 1 | -1;
    pose:
      | 'standing_warm'
      | 'reaching'
      | 'embracing'
      | 'looking_up'
      | 'walking_gentle'
      | 'celebrating'
      | 'proposing'
      | 'surprised_warm';
    longHair: boolean;
    hasGlasses: boolean;
    hasScarf: boolean;
    hasBouquet?: boolean;
    fill: string;
    rim: string;
    accent: string;
    headTilt: number;
  }
): void {
  const { x, y, scale, t, facing, pose, longHair, hasGlasses, hasScarf, hasBouquet, fill, rim, accent, headTilt } =
    opts;
  const breath = Math.sin(t * 2.1 + (facing > 0 ? 0 : 1.1)) * 2.0;
  const sway = Math.sin(t * 1.3 + (facing > 0 ? 0.3 : 1.7)) * 2.8;
  const walkPhase = pose === 'walking_gentle' ? Math.sin(t * 3.1) : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Soft ground shadow pool
  const shadowGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, 60);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 3, 56, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pose === 'proposing') {
    // Graceful romantic kneeling silhouette offering radiant ring light
    ctx.fillStyle = fill;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 10.5;
    // Back kneeling leg + bent front leg
    ctx.beginPath();
    ctx.moveTo(-12, -52);
    ctx.quadraticCurveTo(-24, -22, -32, -3);
    ctx.moveTo(6, -54);
    ctx.quadraticCurveTo(28, -54, 24, -4);
    ctx.stroke();

    // Tilted torso
    ctx.beginPath();
    ctx.moveTo(-18, -110 - breath * 0.4);
    ctx.bezierCurveTo(-22, -85, -18, -62, -16, -46);
    ctx.lineTo(18, -46);
    ctx.bezierCurveTo(22, -66, 20, -88, 16, -110 - breath * 0.4);
    ctx.closePath();
    ctx.fill();

    // Rim highlight on front chest
    ctx.save();
    ctx.strokeStyle = rim;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15, -108 - breath * 0.4);
    ctx.quadraticCurveTo(20, -80, 17, -48);
    ctx.stroke();
    ctx.restore();

    // Outstretched hand holding glowing ring spark
    const offerBob = Math.sin(t * 2.4) * 2.5;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(12, -104 - breath * 0.4);
    ctx.quadraticCurveTo(36, -102, 58, -118 + offerBob);
    ctx.stroke();

    // Tiny glowing ring case / shimmer flare at hand tip
    ctx.fillStyle = accent;
    ctx.fillRect(54, -121 + offerBob, 8, 5);
    drawSparkleFlare(ctx, 60, -125 + offerBob, 11 + Math.sin(t * 4) * 2, accent, 0.9);

    // Tilted affectionate head looking up
    ctx.save();
    ctx.translate(4, -130 - breath * 0.6);
    ctx.rotate(-0.22);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, 16.5, -Math.PI * 0.4, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    return;
  }

  // Standing / walking legs
  ctx.strokeStyle = fill;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(-9, -74);
  ctx.quadraticCurveTo(-12 + walkPhase * 6, -38, -11 + walkPhase * 11, -2);
  ctx.moveTo(9, -74);
  ctx.quadraticCurveTo(12 - walkPhase * 6, -38, 11 - walkPhase * 11, -2);
  ctx.stroke();

  // Flowing dress/coat silhouette with soft natural shoulder taper
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-19, -142 - breath * 0.45);
  ctx.quadraticCurveTo(-24, -136, -22, -116);
  ctx.bezierCurveTo(-25, -92, -31 + sway * 0.4, -64, longHair ? -36 + sway * 0.55 : -20, -48);
  ctx.quadraticCurveTo(0, -43, longHair ? 34 + sway * 0.45 : 21, -49);
  ctx.bezierCurveTo(26, -72, 23, -104, 21, -118);
  ctx.quadraticCurveTo(22, -136, 18, -142 - breath * 0.45);
  ctx.closePath();
  ctx.fill();

  // Subtle neck silhouette
  ctx.fillRect(-5.5, -152 - breath * 0.5, 11, 14);

  // Soft moonlight/golden rim highlight along facing shoulder & torso
  ctx.save();
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(17, -140 - breath * 0.45);
  ctx.bezierCurveTo(22, -116, 24, -84, longHair ? 31 + sway * 0.4 : 20, -51);
  ctx.stroke();
  ctx.restore();

  // Flowing silk shawl / scarf tail dancing in twilight breeze
  if (hasScarf) {
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(-11, -142 - breath * 0.45);
    ctx.bezierCurveTo(
      -34 - Math.sin(t * 2.5) * 10,
      -134 + Math.cos(t * 2.0) * 7,
      -54 - Math.sin(t * 2.9) * 14,
      -114 + Math.sin(t * 2.4) * 11,
      -68 - Math.sin(t * 2.3) * 16,
      -96 + Math.cos(t * 2.6) * 9
    );
    ctx.lineTo(-50 - Math.sin(t * 2.3) * 12, -91 + Math.cos(t * 2.6) * 7);
    ctx.bezierCurveTo(-30, -116, -15, -128, 7, -139);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Expressive articulated arms
  ctx.strokeStyle = fill;
  ctx.lineWidth = 8.8;
  ctx.beginPath();
  if (pose === 'reaching') {
    const reachWave = Math.sin(t * 2.0) * 3.5;
    ctx.moveTo(15, -136 - breath * 0.45);
    ctx.quadraticCurveTo(37, -137, 56, -141 + reachWave);
    ctx.moveTo(-15, -136 - breath * 0.45);
    ctx.quadraticCurveTo(-23, -108, -15, -84);
  } else if (pose === 'embracing') {
    ctx.moveTo(15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(35, -130, 46, -120 + Math.sin(t * 1.6) * 2);
    ctx.moveTo(-15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(-21, -112, -9, -96);
  } else if (pose === 'surprised_warm') {
    // Tender hands clasped near heart in emotional warmth
    ctx.moveTo(15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(28, -120, 14, -126 + Math.sin(t * 2.2) * 2);
    ctx.moveTo(-14, -135 - breath * 0.45);
    ctx.quadraticCurveTo(-4, -118, 11, -126 + Math.sin(t * 2.2) * 2);
  } else if (pose === 'celebrating') {
    const wave = Math.sin(t * 4.0) * 9;
    ctx.moveTo(16, -136 - breath * 0.45);
    ctx.quadraticCurveTo(32, -162, 43, -184 + wave);
    ctx.moveTo(-16, -136 - breath * 0.45);
    ctx.quadraticCurveTo(-30, -158, -42, -176 - wave * 0.7);
  } else if (pose === 'looking_up') {
    ctx.moveTo(15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(21, -106, 12, -84);
    ctx.moveTo(-15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(-23, -106, -13, -84);
  } else {
    ctx.moveTo(15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(23, -105, 17 + Math.sin(t * 1.4) * 3, -78);
    ctx.moveTo(-15, -135 - breath * 0.45);
    ctx.quadraticCurveTo(-23, -105, -17 - Math.sin(t * 1.4) * 3, -78);
  }
  ctx.stroke();

  // Optional romantic rose bouquet silhouette glow
  if (hasBouquet) {
    ctx.save();
    ctx.translate(22, -118 - breath * 0.45);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      ctx.arc((b - 1) * 5, -Math.abs(b - 1) * 3, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Head + Hair + Profile light
  ctx.save();
  ctx.translate(2, -164 - breath * 0.7);
  const lookAngle = pose === 'looking_up' ? -0.18 + headTilt : headTilt + Math.sin(t * 1.1) * 0.03;
  ctx.rotate(lookAngle);

  if (longHair) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-13, -8);
    ctx.bezierCurveTo(
      -26 - Math.sin(t * 2.2) * 6,
      10,
      -34 - Math.sin(t * 2.5) * 9,
      36,
      -22 - Math.sin(t * 2.0) * 10,
      58
    );
    ctx.quadraticCurveTo(-5, 46, -1, 16);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.0;
  ctx.globalAlpha = 0.74;
  ctx.beginPath();
  ctx.arc(0, 0, 16.5, -Math.PI * 0.35, Math.PI * 0.42);
  ctx.stroke();

  const blinkCycle = (t * 0.45 + (facing > 0 ? 0.1 : 0.6)) % 1;
  const isBlinking = blinkCycle > 0.94;
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.5;
  if (isBlinking) {
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(11, -3);
    ctx.stroke();
  } else {
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(9, -3, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasGlasses) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(9, -3, 4.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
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
  const { input, analysis, settings, segments, uiLanguage } = scene;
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

  // Smooth cinema dolly push + organic camera float
  const camZoom = 1 + Math.sin(progress * Math.PI) * 0.04;
  const camPanX = Math.sin(tSec * 0.25) * 12 * scaleUnit;
  const camPanY = Math.cos(tSec * 0.19) * 7 * scaleUnit;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Multi-stop Painterly Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(0.38, skyMid);
  skyGrad.addColorStop(0.76, skyHorizon);
  skyGrad.addColorStop(1, basePalette.silhouetteMid);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2 + camPanX, height / 2 + camPanY);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-width / 2, -height / 2);

  // 2. Milky Way Cosmic Nebula Band + Soft Luminous Clouds
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(width * 0.5, height * 0.26);
  ctx.rotate(-0.28);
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

  // Softly glowing horizon orb / setting sun / full moon & volumetric shafts
  const horizonY = height * (isPortrait ? 0.73 : 0.75);
  const orbX = width * (0.5 + Math.sin(tSec * 0.05) * 0.035);
  const orbY =
    settings.lighting === 'golden_hour' || settings.lighting === 'festive_radiant'
      ? horizonY - height * 0.12
      : height * 0.22;

  const orbRadius = Math.min(width, height) * (settings.lighting === 'moonlit_silver' ? 0.085 : 0.25);
  const glowGrad = ctx.createRadialGradient(orbX, orbY, orbRadius * 0.08, orbX, orbY, orbRadius * 3.4);
  glowGrad.addColorStop(0, basePalette.accentPrimary);
  glowGrad.addColorStop(0.24, basePalette.glowSoft);
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = settings.lighting === 'soft_rain_overcast' ? 0.34 + warmthBoost * 0.5 : 0.85;
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbRadius * 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Subtle volumetric light rays fanning softly downward
  for (let r = -2; r <= 2; r++) {
    const beamAlpha = (0.045 + 0.025 * Math.sin(tSec * 0.9 + r)) * (settings.lighting === 'soft_rain_overcast' ? 0.45 : 1);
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

  if (settings.lighting === 'moonlit_silver' || settings.environment === 'starry_shoreline') {
    ctx.save();
    ctx.fillStyle = '#fefce8';
    ctx.shadowColor = basePalette.accentPrimary;
    ctx.shadowBlur = 42 * scaleUnit;
    ctx.beginPath();
    ctx.arc(orbX, orbY, Math.min(width, height) * 0.056, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drifting translucent twilight clouds
  const clouds = createSceneParticles(settings.seed + 19, 6);
  ctx.save();
  for (const c of clouds) {
    const cx = ((c.x * width + tSec * (8 + c.speed * 10)) % (width + 420 * scaleUnit)) - 210 * scaleUnit;
    const cy = height * (0.14 + c.y * 0.36);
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

  // Flowing Aurora Borealis ribbons
  if (settings.environment === 'aurora_summit' || settings.animationStyle === 'celestial_glow') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let band = 0; band < 3; band++) {
      const grad = ctx.createLinearGradient(0, height * 0.06, 0, height * 0.52);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, band % 2 === 0 ? basePalette.accentPrimary : basePalette.accentSecondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.18 + band * 0.05;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.48);
      for (let px = 0; px <= width; px += width / 16) {
        const wave =
          Math.sin(px * 0.005 + tSec * (0.45 + band * 0.15) + band) * 58 * scaleUnit +
          Math.cos(px * 0.009 - tSec * 0.3) * 28 * scaleUnit;
        ctx.lineTo(px, height * (0.2 + band * 0.05) + wave);
      }
      ctx.lineTo(width, height * 0.58);
      ctx.lineTo(0, height * 0.58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Crisp Twinkling Starfield + Occasional Shooting Star
  const stars = createSceneParticles(settings.seed, 95);
  ctx.save();
  for (const s of stars) {
    if (s.y > 0.72) continue;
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

  // 3. Rich Parallax Landscape, Arches, Water Reflections & Motifs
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

  // Soft horizon atmospheric mist veil for genuine painterly depth
  const mistGrad = ctx.createLinearGradient(0, horizonY - 58 * scaleUnit, 0, horizonY + 42 * scaleUnit);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, basePalette.glowSoft);
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = 0.28 + Math.sin(tSec * 0.5) * 0.06;
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 58 * scaleUnit, width, 100 * scaleUnit);
  ctx.restore();

  // 4. Expressive Animated Character Storytelling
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

  // 5. Layered Foreground Particles (Lanterns + Mirror Reflections, Blossoms, Fireworks, Rain Streaks, Bokeh)
  drawForegroundParticles(
    ctx,
    width,
    height,
    horizonY,
    tSec,
    settings.environment,
    settings.seed,
    basePalette,
    scaleUnit,
    warmthBoost
  );

  drawStyleOverlay(ctx, width, height, tSec, settings.animationStyle, basePalette, scaleUnit);
  ctx.restore();

  // Cinema Radial Vignette framing focus gently
  const vig = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.34,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.82
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,2,10,0.66)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 6. Typography & 100% Exact Original Message Presentation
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
  // Distant mountain range ridge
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
    // Moonlight ocean + shimmering light column + bioluminescent waves + coastal lighthouse
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    waterGrad.addColorStop(0, palette.silhouetteMid);
    waterGrad.addColorStop(0.55, '#070a18');
    waterGrad.addColorStop(1, '#03040a');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Distant headland lighthouse silhouette with soft sweeping light cone
    const lhX = width * 0.16;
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

    // Water shimmer ladder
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
    // Gentle shoreline terrace & fairy-light arch for romantic / proposal moments
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = palette.characterRim;
    ctx.lineWidth = 2.4 * scaleUnit;
    ctx.beginPath();
    const shoreY = height * 0.87 + Math.sin(tSec * 1.1) * 7 * scaleUnit;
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
    // Tranquil mirror lake below + silhouette lakeside pagoda/terrace + fairy-light arch if proposal
    const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    lakeGrad.addColorStop(0, palette.silhouetteFar);
    lakeGrad.addColorStop(0.5, palette.silhouetteMid);
    lakeGrad.addColorStop(1, '#06030d');
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Upside-down shimmering lake reflections of floating sky lanterns
    const parts = createSceneParticles(seed + 303, 46);
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const p = parts[i];
      const lx = p.x * width + Math.sin(tSec * 0.7 + p.phase) * 26 * scaleUnit;
      const ly = height - ((p.y * height + tSec * (26 + p.speed * 22)) % (height * 1.12));
      if (ly < horizonY) {
        const mirrorY = horizonY + (horizonY - ly) * 0.42;
        if (mirrorY < height - 12 * scaleUnit) {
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

    // Foreground wooden pier terrace under figures
    ctx.fillStyle = palette.characterFill;
    ctx.fillRect(0, Math.min(height * 0.9, horizonY + height * 0.14), width, height);

    if (motif === 'proposal') {
      drawFairyLightArch(ctx, width, horizonY, height, tSec, palette, scaleUnit);
    }
  } else if (env === 'rainy_window') {
    // Cozy warm twilight windowsill framing soft rain-blurred city bokeh outside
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

    // Arched romantic twilight windowpanes & flickering candle lantern on left sill
    ctx.save();
    ctx.strokeStyle = palette.characterFill;
    ctx.lineWidth = 18 * scaleUnit;
    ctx.strokeRect(18 * scaleUnit, 18 * scaleUnit, width - 36 * scaleUnit, height - 36 * scaleUnit);
    ctx.lineWidth = 7 * scaleUnit;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(width * 0.18, 18 * scaleUnit);
    ctx.lineTo(width * 0.18, horizonY + 55 * scaleUnit);
    ctx.moveTo(width * 0.82, 18 * scaleUnit);
    ctx.lineTo(width * 0.82, horizonY + 55 * scaleUnit);
    ctx.stroke();

    // Warm windowsill candle flame flicker
    const candleX = width * 0.14;
    const candleY = horizonY + 12 * scaleUnit;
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
    // Snow-dusted ridge rim highlights + alpine conifer forest + alpine reflection tarn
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

    // Tarn lake below reflecting aurora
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

    // Evergreen pine trees framing left and right corners
    drawPineFringe(ctx, width, horizonY, palette.characterFill, scaleUnit);
  } else {
    // cherry_blossom_breeze | golden_meadow | festive_sparkle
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

    // Swaying meadow grass + blooming wildflowers
    ctx.save();
    ctx.strokeStyle = palette.characterFill;
    ctx.lineWidth = 2.4 * scaleUnit;
    const bladeCount = 68;
    for (let i = 0; i < bladeCount; i++) {
      const gx = (i / bladeCount) * width;
      const gy = horizonY + 14 * scaleUnit + Math.sin(gx * 0.005 + 1.2) * 15 * scaleUnit;
      const bh = (20 + (i % 5) * 8) * scaleUnit;
      const wind = Math.sin(tSec * 2.0 + i * 0.35) * 10 * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 28 * scaleUnit);
      ctx.quadraticCurveTo(gx + wind * 0.5, gy, gx + wind, gy - bh);
      ctx.stroke();

      if (i % 5 === 0 && (env === 'golden_meadow' || env === 'cherry_blossom_breeze')) {
        ctx.fillStyle = i % 10 === 0 ? palette.accentPrimary : palette.accentSecondary;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(gx + wind, gy - bh, 3.6 * scaleUnit, 0, Math.PI * 2);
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
      // Gentle flock of birds gliding slowly across distant sunset shafts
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
      // Draped warm festoon string lights overhead + gentle radial fireworks burst
      drawFestoonLights(ctx, width, height, tSec, palette, scaleUnit);
      drawSoftFireworks(ctx, width, horizonY, tSec, seed, palette, scaleUnit);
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
  const archW = Math.min(width * 0.72, 520 * scaleUnit);
  const baseY = Math.min(height * 0.9, horizonY + height * 0.14);
  const topY = baseY - 265 * scaleUnit;
  const cx = width * 0.5;

  ctx.save();
  ctx.strokeStyle = palette.characterFill;
  ctx.lineWidth = 6 * scaleUnit;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(cx - archW * 0.5, baseY);
  ctx.lineTo(cx - archW * 0.5, topY + 60 * scaleUnit);
  ctx.quadraticCurveTo(cx, topY - 45 * scaleUnit, cx + archW * 0.5, topY + 60 * scaleUnit);
  ctx.lineTo(cx + archW * 0.5, baseY);
  ctx.stroke();

  // Warm fairy micro-bulbs draped along top arch curve
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const p0x = cx - archW * 0.5;
    const p0y = topY + 60 * scaleUnit;
    const p1x = cx;
    const p1y = topY - 45 * scaleUnit;
    const p2x = cx + archW * 0.5;
    const p2y = topY + 60 * scaleUnit;
    const bx = (1 - t) * (1 - t) * p0x + 2 * (1 - t) * t * p1x + t * t * p2x;
    const by = (1 - t) * (1 - t) * p0y + 2 * (1 - t) * t * p1y + t * t * p2y + Math.sin(t * Math.PI * 3) * 6 * scaleUnit;
    const flicker = 0.55 + 0.45 * Math.sin(tSec * 2.8 + i * 0.9);

    const g = ctx.createRadialGradient(bx, by, 0.5, bx, by, 14 * scaleUnit);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.35, palette.accentPrimary);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = flicker * 0.85;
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

  // Trunk & sweeping branches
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

  // Layered luminous blossom cloud tufts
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

    const fx = width * (burstIdx === 0 ? 0.24 : 0.77);
    const fy = horizonY * (burstIdx === 0 ? 0.34 : 0.42);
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
  const charBaseY = Math.min(height * 0.91, horizonY + height * 0.16);
  const charScale = scaleUnit * (height > width ? 1.15 : 1.05);

  const gender = input.optional.recipientGender || 'unspecified';
  const appText = (input.optional.appearanceOrCharacter || '').toLowerCase();
  const ageText = (input.optional.recipientAge || '').toLowerCase();

  const recipientLongHair =
    gender === 'female' || /long hair|braid|curl|saree|dupatta|ponytail/.test(appText);
  const recipientGlasses = /glass|spectacle|specs/.test(appText);
  const recipientChildScale = /child|kid|baby|young|son|daughter|little/.test(`${ageText} ${input.relationship}`)
    ? 0.78
    : 1.0;

  const approachFactor =
    analysis.emotionalArc === 'apology_to_hope' || analysis.emotionalArc === 'bittersweet_lift'
      ? smoothstep(0.15, 0.85, progress)
      : 0.75;

  const dynamic = analysis.relationshipDynamic;

  if (dynamic === 'distant_longing' || analysis.primaryEmotion === 'loneliness') {
    drawAnimatedCharacter(ctx, {
      x: width * 0.34,
      y: charBaseY,
      scale: charScale * recipientChildScale,
      t: tSec,
      facing: 1,
      pose: progress > 0.6 ? 'reaching' : 'looking_up',
      longHair: recipientLongHair,
      hasGlasses: recipientGlasses,
      hasScarf: true,
      hasBouquet: hasFlowers,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentPrimary,
      headTilt: -0.05,
    });

    ctx.save();
    ctx.globalAlpha = 0.28 + approachFactor * 0.4;
    drawAnimatedCharacter(ctx, {
      x: width * 0.74,
      y: charBaseY - 22 * scaleUnit,
      scale: charScale * 0.72,
      t: tSec + 0.5,
      facing: -1,
      pose: 'reaching',
      longHair: !recipientLongHair,
      hasGlasses: false,
      hasScarf: false,
      fill: palette.silhouetteFar,
      rim: palette.accentPrimary,
      accent: palette.accentSecondary,
      headTilt: 0.04,
    });
    ctx.restore();
  } else if (dynamic === 'romantic_intimacy') {
    const isProposalPhase = motif === 'proposal' && progress >= 0.2 && progress < 0.76;
    const sep = (isProposalPhase ? 128 : 140 - approachFactor * 66) * scaleUnit;
    const centerX = width * 0.5;
    const heartPulse = 0.72 + 0.28 * Math.sin(tSec * 2.4);

    // Connecting luminous heartlight aura between partners
    const linkGlow = ctx.createRadialGradient(
      centerX,
      charBaseY - 122 * charScale,
      4,
      centerX,
      charBaseY - 122 * charScale,
      125 * charScale
    );
    linkGlow.addColorStop(0, palette.accentSecondary);
    linkGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.28 * heartPulse;
    ctx.fillStyle = linkGlow;
    ctx.beginPath();
    ctx.arc(centerX, charBaseY - 122 * charScale, 125 * charScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawAnimatedCharacter(ctx, {
      x: centerX - sep * 0.55,
      y: charBaseY,
      scale: charScale * 1.02,
      t: tSec,
      facing: 1,
      pose: isProposalPhase ? 'proposing' : progress > 0.5 ? 'embracing' : 'reaching',
      longHair: gender === 'male' ? true : false,
      hasGlasses: false,
      hasScarf: true,
      hasBouquet: !isProposalPhase && hasFlowers,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentPrimary,
      headTilt: 0.06,
    });

    drawAnimatedCharacter(ctx, {
      x: centerX + sep * 0.55,
      y: charBaseY,
      scale: charScale * 0.96,
      t: tSec + 0.4,
      facing: -1,
      pose: isProposalPhase ? 'surprised_warm' : progress > 0.5 ? 'embracing' : 'reaching',
      longHair: recipientLongHair || gender === 'unspecified',
      hasGlasses: recipientGlasses,
      hasScarf: false,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentSecondary,
      headTilt: -0.06,
    });
  } else if (dynamic === 'platonic_companionship' || dynamic === 'celebratory_bond') {
    const centerX = width * 0.5;
    const isCeleb = analysis.primaryEmotion === 'celebration' || analysis.primaryEmotion === 'happiness';
    drawAnimatedCharacter(ctx, {
      x: centerX - 68 * scaleUnit,
      y: charBaseY,
      scale: charScale,
      t: tSec,
      facing: 1,
      pose: isCeleb ? 'celebrating' : 'walking_gentle',
      longHair: false,
      hasGlasses: false,
      hasScarf: true,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentPrimary,
      headTilt: 0.04,
    });
    drawAnimatedCharacter(ctx, {
      x: centerX + 68 * scaleUnit,
      y: charBaseY,
      scale: charScale * recipientChildScale,
      t: tSec + 0.7,
      facing: -1,
      pose: isCeleb ? 'celebrating' : 'standing_warm',
      longHair: recipientLongHair,
      hasGlasses: recipientGlasses,
      hasScarf: false,
      hasBouquet: hasFlowers,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentSecondary,
      headTilt: -0.04,
    });
  } else {
    const centerX = width * 0.5;
    drawAnimatedCharacter(ctx, {
      x: centerX - 62 * scaleUnit,
      y: charBaseY,
      scale: charScale * 1.04,
      t: tSec,
      facing: 1,
      pose: 'standing_warm',
      longHair: false,
      hasGlasses: false,
      hasScarf: true,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentPrimary,
      headTilt: 0.05,
    });
    drawAnimatedCharacter(ctx, {
      x: centerX + 62 * scaleUnit,
      y: charBaseY,
      scale: charScale * recipientChildScale,
      t: tSec + 0.3,
      facing: -1,
      pose: 'looking_up',
      longHair: recipientLongHair,
      hasGlasses: recipientGlasses,
      hasScarf: false,
      hasBouquet: hasFlowers,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentSecondary,
      headTilt: -0.04,
    });
  }
}

function drawForegroundParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  tSec: number,
  env: VisualEnvironment,
  seed: number,
  palette: PaletteColors,
  scaleUnit: number,
  warmthBoost: number
): void {
  const parts = createSceneParticles(seed + 303, 52);
  ctx.save();

  if (env === 'rainy_window' && warmthBoost < 0.38) {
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
    ctx.restore();
    return;
  }

  if (env === 'lantern_dusk') {
    for (let i = 0; i < 18; i++) {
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

      // Tapered paper sky lantern silhouette with warm bottom flame glow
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
    ctx.restore();
    return;
  }

  if (env === 'cherry_blossom_breeze') {
    for (const p of parts) {
      const px = ((p.x * width + tSec * (46 + p.speed * 34)) % (width + 60)) - 30;
      const py = ((p.y * height + tSec * (24 + p.speed * 22) + Math.sin(tSec * 1.5 + p.phase) * 18) % (height + 40)) - 20;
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
    ctx.restore();
    return;
  }

  // Firefly / Golden Dust / Festive Bokeh motes across foreground
  for (const p of parts) {
    const px = p.x * width + Math.sin(tSec * (0.6 + p.speed * 0.4) + p.phase) * 35 * scaleUnit;
    const py =
      horizonY - p.y * height * 0.56 + Math.cos(tSec * (0.5 + p.speed * 0.3) + p.phase) * 28 * scaleUnit;
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 2.2 + p.phase));
    const isNearBokeh = p.layer > 0.84;
    const r = (isNearBokeh ? 12 : env === 'festive_sparkle' ? 6.8 : 4.6) * p.size * scaleUnit;

    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r * 3.2);
    g.addColorStop(0, isNearBokeh ? palette.accentSecondary : palette.particleColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse * (isNearBokeh ? 0.25 : 0.76);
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
  if (style === 'minimalist_gold') {
    const pad = 28 * scaleUnit;
    ctx.save();
    ctx.strokeStyle = palette.accentPrimary;
    ctx.globalAlpha = 0.3 + 0.08 * Math.sin(tSec * 1.4);
    ctx.lineWidth = 1.6 * scaleUnit;
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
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
  const textCenterY = height * (height > width ? 0.36 : 0.35);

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

    // Feather-soft radial halo scrim behind title
    const halo = ctx.createRadialGradient(width / 2, textCenterY + rise, 10, width / 2, textCenterY + rise, width * 0.48);
    halo.addColorStop(0, 'rgba(7, 4, 16, 0.62)');
    halo.addColorStop(1, 'rgba(7, 4, 16, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, textCenterY - 220 * scaleUnit, width, 440 * scaleUnit);

    ctx.font = `500 ${Math.round(24 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.textSubtle;
    const occLabel = input.occasion.toUpperCase();
    ctx.fillText(occLabel, width / 2, textCenterY - 68 * scaleUnit + rise);

    ctx.font = `600 ${Math.round(64 * scaleUnit)}px ${FONT_STACK_SERIF}`;
    ctx.fillStyle = palette.textPrimary;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 24 * scaleUnit;
    const forPrefix = uiLanguage === 'ta' ? `அன்புள்ள ${input.recipientName}` : `For ${input.recipientName}`;
    ctx.fillText(forPrefix, width / 2, textCenterY + rise, maxTextW);

    ctx.font = `400 ${Math.round(22 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.accentPrimary;
    ctx.fillText(input.relationship, width / 2, textCenterY + 58 * scaleUnit + rise);
    ctx.restore();

    return {
      phase: 'opening',
      activeSegmentIndex: null,
      activeSegmentRawText: null,
      endingOriginalMessage: null,
      endingClosingLine: null,
    };
  }

  // ACT 2: Sentence-by-sentence Original Message Kinetic Display (100% Untouched & Feather-Integrated!)
  for (const timing of timeline.segmentTimings) {
    if (tSec >= timing.startSec && tSec < timing.endSec) {
      const segDur = timing.endSec - timing.startSec;
      const localT = tSec - timing.startSec;
      const fadeIn = smoothstep(0, Math.min(0.65, segDur * 0.25), localT);
      const fadeOut = 1 - smoothstep(Math.max(0, segDur - Math.min(0.65, segDur * 0.25)), segDur, localT);
      const alpha = clamp01(fadeIn * fadeOut);
      const glideY = (1 - fadeIn) * 20 * scaleUnit;

      const rawText = timing.segment.raw;
      const charLen = splitGraphemes(rawText).length;
      const baseFontSize = charLen > 120 ? 34 : charLen > 75 ? 40 : 48;
      const fontSize = Math.round(baseFontSize * scaleUnit * (height > width ? 0.94 : 1));
      const lineHeight = fontSize * 1.44;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${fontSize}px ${FONT_STACK_SERIF}`;

      const lines = wrapTextLossless(ctx, rawText, maxTextW);
      const totalH = lines.length * lineHeight;

      // Seamless atmospheric dusk nebula scrim (dissolves softly with zero harsh rectangle!)
      const scrimRadius = Math.max(maxTextW * 0.62, totalH * 1.2 + 90 * scaleUnit);
      const scrimGrad = ctx.createRadialGradient(
        width / 2,
        textCenterY + glideY,
        totalH * 0.2,
        width / 2,
        textCenterY + glideY,
        scrimRadius
      );
      scrimGrad.addColorStop(0, 'rgba(6, 3, 14, 0.58)');
      scrimGrad.addColorStop(0.58, 'rgba(6, 3, 14, 0.34)');
      scrimGrad.addColorStop(1, 'rgba(6, 3, 14, 0)');
      ctx.fillStyle = scrimGrad;
      ctx.fillRect(0, textCenterY - scrimRadius + glideY, width, scrimRadius * 2);

      // Subtle golden filigree flourish above text block
      ctx.save();
      ctx.strokeStyle = palette.accentPrimary;
      ctx.globalAlpha = alpha * 0.45;
      ctx.lineWidth = 1.2 * scaleUnit;
      const topRuleY = textCenterY - totalH / 2 - 24 * scaleUnit + glideY;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 70 * scaleUnit, topRuleY);
      ctx.lineTo(width / 2 - 12 * scaleUnit, topRuleY);
      ctx.moveTo(width / 2 + 12 * scaleUnit, topRuleY);
      ctx.lineTo(width / 2 + 70 * scaleUnit, topRuleY);
      ctx.stroke();
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.arc(width / 2, topRuleY, 2.5 * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = palette.textPrimary;
      ctx.shadowColor = 'rgba(0,0,0,0.92)';
      ctx.shadowBlur = 22 * scaleUnit;

      lines.forEach((line, idx) => {
        const y = textCenterY - totalH / 2 + lineHeight * (idx + 0.5) + glideY;
        ctx.fillText(line, width / 2, y);
      });

      // Subtle glowing progress pearls below verse
      if (timeline.segmentTimings.length > 1) {
        const dotY = textCenterY + totalH / 2 + 28 * scaleUnit + glideY;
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

  // ACT 3: Dedicated Emotional Ending (Recipient Name + Exact Full Original Message + Separate AI Closing Line)
  const endLocalT = Math.max(0, tSec - timeline.endingStartSec);
  const fadeIn = smoothstep(0, 0.9, endLocalT);
  const closingLine = uiLanguage === 'ta' ? analysis.closingLineTa : analysis.closingLineEn;
  const fullOriginalMessage = input.originalMessage;

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const panelW = width * 0.88;
  const panelTop = height * 0.095;
  const panelH = height * 0.63;
  const panelLeft = (width - panelW) / 2;

  const panelGrad = ctx.createLinearGradient(0, panelTop, 0, panelTop + panelH);
  panelGrad.addColorStop(0, 'rgba(9, 5, 18, 0.72)');
  panelGrad.addColorStop(1, 'rgba(6, 4, 14, 0.62)');
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = palette.accentPrimary;
  ctx.lineWidth = 1.4 * scaleUnit;
  ctx.beginPath();
  ctx.roundRect(panelLeft, panelTop, panelW, panelH, 28 * scaleUnit);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = fadeIn * 0.36;
  ctx.stroke();
  ctx.restore();

  // 1. Recipient Name header
  ctx.font = `700 ${Math.round(44 * scaleUnit)}px ${FONT_STACK_SERIF}`;
  ctx.fillStyle = palette.accentPrimary;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 16 * scaleUnit;
  ctx.fillText(input.recipientName, width / 2, panelTop + 50 * scaleUnit, panelW * 0.9);

  // 2. Complete Exact Original Message (auto-scaled so 100% of characters & emojis fit cleanly)
  const msgAreaW = panelW * 0.88;
  const msgAreaH = panelH * 0.54;
  let msgFontSize = Math.round(30 * scaleUnit);
  let msgLines: string[] = [];
  while (msgFontSize >= Math.round(14 * scaleUnit)) {
    ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
    msgLines = wrapTextLossless(ctx, fullOriginalMessage, msgAreaW);
    if (msgLines.length * msgFontSize * 1.42 <= msgAreaH) {
      break;
    }
    msgFontSize -= 2;
  }

  const msgLineH = msgFontSize * 1.4;
  const msgBlockH = msgLines.length * msgLineH;
  const msgCenterY = panelTop + panelH * 0.48;
  ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
  ctx.fillStyle = palette.textPrimary;
  msgLines.forEach((line, idx) => {
    const y = msgCenterY - msgBlockH / 2 + msgLineH * (idx + 0.5);
    ctx.fillText(line, width / 2, y);
  });

  // 3. Visual Divider separating Original Message from AI Closing Line
  const dividerY = panelTop + panelH * 0.8;
  ctx.save();
  ctx.strokeStyle = palette.accentPrimary;
  ctx.globalAlpha = fadeIn * 0.45;
  ctx.lineWidth = 1.2 * scaleUnit;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 96 * scaleUnit, dividerY);
  ctx.lineTo(width / 2 + 96 * scaleUnit, dividerY);
  ctx.stroke();
  ctx.restore();

  // 4. Separate AI-Generated Closing Line
  const closingFade = smoothstep(0.6, 1.5, endLocalT);
  ctx.save();
  ctx.globalAlpha = fadeIn * closingFade;
  ctx.font = `italic 500 ${Math.round(23 * scaleUnit)}px ${FONT_STACK_SERIF}`;
  ctx.fillStyle = palette.textSubtle;
  const closingLines = wrapTextLossless(ctx, closingLine, msgAreaW);
  const cLineH = 29 * scaleUnit;
  closingLines.slice(0, 2).forEach((cl, i) => {
    ctx.fillText(cl, width / 2, dividerY + 34 * scaleUnit + i * cLineH);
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
