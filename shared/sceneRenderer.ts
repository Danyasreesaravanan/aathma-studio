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
    skyTop: '#12081a',
    skyMid: '#3a1632',
    skyHorizon: '#8a3448',
    accentPrimary: '#fbbf24',
    accentSecondary: '#fb7185',
    glowSoft: 'rgba(251, 146, 160, 0.32)',
    silhouetteFar: '#240f26',
    silhouetteMid: '#17091b',
    characterFill: '#0e0512',
    characterRim: '#fda4af',
    textPrimary: '#fff8f3',
    textSubtle: '#fed7aa',
    particleColor: '#fde68a',
  },
  midnight_sapphire: {
    skyTop: '#050816',
    skyMid: '#101d3b',
    skyHorizon: '#233f6e',
    accentPrimary: '#93c5fd',
    accentSecondary: '#e2e8f0',
    glowSoft: 'rgba(147, 197, 253, 0.28)',
    silhouetteFar: '#0b152b',
    silhouetteMid: '#070e1f',
    characterFill: '#040814',
    characterRim: '#bae6fd',
    textPrimary: '#f8fafc',
    textSubtle: '#cbd5e1',
    particleColor: '#e0f2fe',
  },
  emerald_mist: {
    skyTop: '#061518',
    skyMid: '#0f3033',
    skyHorizon: '#245850',
    accentPrimary: '#6ee7b7',
    accentSecondary: '#fde68a',
    glowSoft: 'rgba(110, 231, 183, 0.26)',
    silhouetteFar: '#0a2224',
    silhouetteMid: '#061718',
    characterFill: '#030d0e',
    characterRim: '#a7f3d0',
    textPrimary: '#f0fdf4',
    textSubtle: '#bbf7d0',
    particleColor: '#d1fae5',
  },
  golden_honey: {
    skyTop: '#160d07',
    skyMid: '#442412',
    skyHorizon: '#9c5421',
    accentPrimary: '#fcd34d',
    accentSecondary: '#fdba74',
    glowSoft: 'rgba(252, 211, 77, 0.30)',
    silhouetteFar: '#2b160b',
    silhouetteMid: '#1c0d06',
    characterFill: '#110703',
    characterRim: '#fde68a',
    textPrimary: '#fffbeb',
    textSubtle: '#fde68a',
    particleColor: '#fef08a',
  },
  violet_twilight: {
    skyTop: '#0b071a',
    skyMid: '#241546',
    skyHorizon: '#562d73',
    accentPrimary: '#d8b4fe',
    accentSecondary: '#f9a8d4',
    glowSoft: 'rgba(216, 180, 254, 0.28)',
    silhouetteFar: '#190f31',
    silhouetteMid: '#100921',
    characterFill: '#090414',
    characterRim: '#e9d5ff',
    textPrimary: '#faf5ff',
    textSubtle: '#e9d5ff',
    particleColor: '#f3e8ff',
  },
  crimson_sunset: {
    skyTop: '#150811',
    skyMid: '#521528',
    skyHorizon: '#b94836',
    accentPrimary: '#fb923c',
    accentSecondary: '#fda4af',
    glowSoft: 'rgba(251, 146, 60, 0.30)',
    silhouetteFar: '#310f1b',
    silhouetteMid: '#1f0810',
    characterFill: '#120409',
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
    // Tokenize into words + whitespace tokens while keeping every character
    const tokens = para.match(/(\S+|\s+)/g) || [para];
    let currentLine = '';

    for (const token of tokens) {
      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else if (currentLine.trim().length === 0) {
        // Single long token wider than maxWidth: wrap cleanly by grapheme
        const chars = Array.from(token);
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
  '"Cormorant Garamond", "Noto Sans Tamil", "Nirmala UI", "Lohit Tamil", "Segoe UI Emoji", "Noto Color Emoji", Georgia, serif';
const FONT_STACK_SANS =
  '"Plus Jakarta Sans", "Noto Sans Tamil", "Nirmala UI", "Lohit Tamil", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';

interface ParticleSpec {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  drift: number;
  layer: number;
}

function createSceneParticles(seed: number, count: number): ParticleSpec[] {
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
  return items;
}

/**
 * Draws an articulated animated silhouette character with breathing, head tilt,
 * blinking eyes/glow, swaying hair/scarf, and expressive arms/hands.
 */
function drawAnimatedCharacter(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number; // feet baseline
    scale: number;
    t: number;
    facing: 1 | -1;
    pose: 'standing_warm' | 'reaching' | 'embracing' | 'looking_up' | 'walking_gentle' | 'celebrating';
    longHair: boolean;
    hasGlasses: boolean;
    hasScarf: boolean;
    fill: string;
    rim: string;
    accent: string;
    headTilt: number;
  }
): void {
  const { x, y, scale, t, facing, pose, longHair, hasGlasses, hasScarf, fill, rim, accent, headTilt } = opts;
  const breath = Math.sin(t * 2.1 + (facing > 0 ? 0 : 1.1)) * 2.2;
  const sway = Math.sin(t * 1.3 + (facing > 0 ? 0.3 : 1.7)) * 3.0;
  const walkPhase = pose === 'walking_gentle' ? Math.sin(t * 3.2) : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Ground shadow glow
  const shadowGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 56);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.48)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 2, 54, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = rim;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Legs
  ctx.lineWidth = 11;
  ctx.strokeStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-10, -72);
  ctx.quadraticCurveTo(-13 + walkPhase * 7, -36, -12 + walkPhase * 12, -2);
  ctx.moveTo(10, -72);
  ctx.quadraticCurveTo(13 - walkPhase * 7, -36, 12 - walkPhase * 12, -2);
  ctx.stroke();

  // Flowing coat/dress silhouette or tailored torso
  ctx.beginPath();
  ctx.moveTo(-20, -142 - breath * 0.5);
  ctx.bezierCurveTo(-24, -108, -28 + sway * 0.35, -70, longHair ? -32 + sway * 0.5 : -20, -52);
  ctx.lineTo(longHair ? 30 + sway * 0.45 : 20, -52);
  ctx.bezierCurveTo(25, -75, 23, -110, 20, -142 - breath * 0.5);
  ctx.closePath();
  ctx.fill();

  // Subtle rim highlight along front edge
  ctx.save();
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(19, -140 - breath * 0.5);
  ctx.bezierCurveTo(23, -108, 24, -76, longHair ? 28 + sway * 0.4 : 19, -54);
  ctx.stroke();
  ctx.restore();

  // Flowing scarf / shawl tail in wind
  if (hasScarf) {
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(-12, -142 - breath * 0.5);
    ctx.bezierCurveTo(
      -34 - Math.sin(t * 2.8) * 10,
      -134 + Math.cos(t * 2.2) * 8,
      -52 - Math.sin(t * 3.1) * 14,
      -114 + Math.sin(t * 2.5) * 12,
      -64 - Math.sin(t * 2.6) * 16,
      -96 + Math.cos(t * 2.9) * 10
    );
    ctx.lineTo(-48 - Math.sin(t * 2.6) * 12, -92 + Math.cos(t * 2.9) * 8);
    ctx.bezierCurveTo(-30, -118, -16, -128, 6, -138);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Animated Arms based on pose
  ctx.strokeStyle = fill;
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  if (pose === 'reaching') {
    const reachWave = Math.sin(t * 2.0) * 4;
    ctx.moveTo(16, -135 - breath * 0.5);
    ctx.quadraticCurveTo(38, -138, 56, -144 + reachWave);
    ctx.moveTo(-16, -135 - breath * 0.5);
    ctx.quadraticCurveTo(-24, -108, -16, -82);
  } else if (pose === 'embracing') {
    ctx.moveTo(15, -134 - breath * 0.5);
    ctx.quadraticCurveTo(36, -132, 46, -122 + Math.sin(t * 1.6) * 2);
    ctx.moveTo(-15, -134 - breath * 0.5);
    ctx.quadraticCurveTo(-22, -112, -10, -96);
  } else if (pose === 'celebrating') {
    const wave = Math.sin(t * 4.2) * 9;
    ctx.moveTo(16, -136 - breath * 0.5);
    ctx.quadraticCurveTo(32, -162, 44, -184 + wave);
    ctx.moveTo(-16, -136 - breath * 0.5);
    ctx.quadraticCurveTo(-30, -158, -42, -176 - wave * 0.7);
  } else if (pose === 'looking_up') {
    ctx.moveTo(16, -135 - breath * 0.5);
    ctx.quadraticCurveTo(22, -106, 12, -84);
    ctx.moveTo(-16, -135 - breath * 0.5);
    ctx.quadraticCurveTo(-24, -106, -14, -84);
  } else {
    ctx.moveTo(16, -135 - breath * 0.5);
    ctx.quadraticCurveTo(24, -105, 18 + Math.sin(t * 1.4) * 3, -78);
    ctx.moveTo(-16, -135 - breath * 0.5);
    ctx.quadraticCurveTo(-24, -105, -18 - Math.sin(t * 1.4) * 3, -78);
  }
  ctx.stroke();

  // Head + Hair + Facial expression profile hint
  ctx.save();
  ctx.translate(2, -164 - breath * 0.8);
  const lookAngle = pose === 'looking_up' ? -0.18 + headTilt : headTilt + Math.sin(t * 1.1) * 0.03;
  ctx.rotate(lookAngle);

  // Flowing long hair strands behind head
  if (longHair) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.bezierCurveTo(
      -26 - Math.sin(t * 2.4) * 6,
      10,
      -34 - Math.sin(t * 2.7) * 9,
      34,
      -24 - Math.sin(t * 2.2) * 10,
      54
    );
    ctx.quadraticCurveTo(-6, 44, -2, 16);
    ctx.closePath();
    ctx.fill();
  }

  // Head circle
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();

  // Face rim light
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.0;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.arc(0, 0, 17, -Math.PI * 0.35, Math.PI * 0.42);
  ctx.stroke();

  // Subtle blinking expressive eye-light & warm smile curve
  const blinkCycle = (t * 0.45 + (facing > 0 ? 0.1 : 0.6)) % 1;
  const isBlinking = blinkCycle > 0.94;
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.6;
  if (isBlinking) {
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(11, -3);
    ctx.stroke();
  } else {
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(9, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional glasses shimmer
  if (hasGlasses) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(9, -3, 4.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Renders one deterministic frame at time `tSec` onto `ctx`.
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

  // Dynamic emotional-arc color warming over the video
  let warmthBoost = 0;
  if (analysis.emotionalArc === 'apology_to_hope' || analysis.emotionalArc === 'bittersweet_lift') {
    warmthBoost = smoothstep(0.25, 0.88, progress) * 0.45;
  } else if (analysis.emotionalArc === 'joyful_crescendo') {
    warmthBoost = smoothstep(0.1, 0.9, progress) * 0.35;
  }

  const skyTop = warmthBoost > 0 ? lerpColor(basePalette.skyTop, '#1f1024', warmthBoost) : basePalette.skyTop;
  const skyMid = warmthBoost > 0 ? lerpColor(basePalette.skyMid, '#5c283e', warmthBoost) : basePalette.skyMid;
  const skyHorizon = warmthBoost > 0 ? lerpColor(basePalette.skyHorizon, '#c96f4b', warmthBoost) : basePalette.skyHorizon;

  const scaleUnit = Math.min(width, height) / 1080;
  const isPortrait = height > width;

  // Camera subtle cinematic dolly + gentle organic breathing drift
  const camZoom = 1 + Math.sin(progress * Math.PI) * 0.035;
  const camPanX = Math.sin(tSec * 0.28) * 14 * scaleUnit;
  const camPanY = Math.cos(tSec * 0.21) * 8 * scaleUnit;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Layer 1: Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(0.55, skyMid);
  skyGrad.addColorStop(1, skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Apply subtle camera framing for environmental layers
  ctx.save();
  ctx.translate(width / 2 + camPanX, height / 2 + camPanY);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-width / 2, -height / 2);

  // Layer 2: Lighting Mood (Moon / Golden Sun / Aurora / Candlelight Glow)
  const horizonY = height * (isPortrait ? 0.72 : 0.74);
  const orbX = width * (0.5 + Math.sin(tSec * 0.06) * 0.04);
  const orbY =
    settings.lighting === 'golden_hour' || settings.lighting === 'festive_radiant'
      ? horizonY - height * 0.14
      : height * 0.24;

  const orbRadius = Math.min(width, height) * (settings.lighting === 'moonlit_silver' ? 0.08 : 0.24);
  const glowGrad = ctx.createRadialGradient(orbX, orbY, orbRadius * 0.1, orbX, orbY, orbRadius * 3.2);
  glowGrad.addColorStop(0, basePalette.accentPrimary);
  glowGrad.addColorStop(0.28, basePalette.glowSoft);
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = settings.lighting === 'soft_rain_overcast' ? 0.35 + warmthBoost * 0.5 : 0.78;
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbRadius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (settings.lighting === 'moonlit_silver' || settings.environment === 'starry_shoreline') {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = basePalette.accentPrimary;
    ctx.shadowBlur = 34 * scaleUnit;
    ctx.beginPath();
    ctx.arc(orbX, orbY, Math.min(width, height) * 0.052, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Aurora Borealis flowing curtains for aurora_summit or celestial_glow
  if (settings.environment === 'aurora_summit' || settings.animationStyle === 'celestial_glow') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let band = 0; band < 3; band++) {
      const grad = ctx.createLinearGradient(0, height * 0.08, 0, height * 0.52);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, band % 2 === 0 ? basePalette.accentPrimary : basePalette.accentSecondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.16 + band * 0.04;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.45);
      for (let px = 0; px <= width; px += width / 16) {
        const wave =
          Math.sin(px * 0.005 + tSec * (0.45 + band * 0.15) + band) * 55 * scaleUnit +
          Math.cos(px * 0.009 - tSec * 0.3) * 28 * scaleUnit;
        ctx.lineTo(px, height * (0.22 + band * 0.05) + wave);
      }
      ctx.lineTo(width, height * 0.58);
      ctx.lineTo(0, height * 0.58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Twinkling Starfield + Occasional Shooting Star
  const stars = createSceneParticles(settings.seed, 85);
  ctx.save();
  for (const s of stars) {
    if (s.y > 0.72) continue;
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * (1.5 + s.speed * 2) + s.phase));
    ctx.globalAlpha = twinkle * (settings.lighting === 'golden_hour' ? 0.45 : 0.9);
    ctx.fillStyle = basePalette.particleColor;
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, s.size * 1.9 * scaleUnit, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shooting star sweep every ~7s
  const shootMod = (tSec + (settings.seed % 7)) % 7;
  if (shootMod < 1.3) {
    const sp = shootMod / 1.3;
    const sx = width * (0.18 + sp * 0.58);
    const sy = height * (0.12 + sp * 0.22);
    const grad = ctx.createLinearGradient(sx, sy, sx - 130 * scaleUnit, sy - 50 * scaleUnit);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.sin(sp * Math.PI);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.5 * scaleUnit;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 130 * scaleUnit, sy - 50 * scaleUnit);
    ctx.stroke();
  }
  ctx.restore();

  // Layer 3: Environment-Specific Parallax Landscape & Animated Elements
  drawEnvironmentLayer(ctx, width, height, horizonY, tSec, progress, settings.environment, basePalette, scaleUnit);

  // Layer 4: Animated Characters Choreographed by Relationship & Optional Personalization
  drawRelationshipCharacters(ctx, width, height, horizonY, tSec, progress, scene, basePalette, scaleUnit);

  // Layer 5: Foreground Animated Atmosphere (Lanterns, Blossoms, Raindrops, Sparklers, Bokeh)
  drawForegroundParticles(ctx, width, height, horizonY, tSec, settings.environment, settings.seed, basePalette, scaleUnit, warmthBoost);

  // Watercolor / Minimalist Gold artistic frame accent depending on AnimationStyle
  drawStyleOverlay(ctx, width, height, tSec, settings.animationStyle, basePalette, scaleUnit);

  ctx.restore(); // End camera transform

  // Vignette & Subtle Cinema Letterbox Contrast Scrim for Text Legibility
  const vig = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.3, width / 2, height / 2, Math.max(width, height) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,3,10,0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Layer 6: Typography & Exact Original Message Choreography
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
  palette: PaletteColors,
  scaleUnit: number
): void {
  // Distant layered hills/mountains
  ctx.fillStyle = palette.silhouetteFar;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, horizonY - 40 * scaleUnit);
  for (let x = 0; x <= width; x += width / 12) {
    const h =
      Math.sin(x * 0.004 + 0.5) * 38 * scaleUnit +
      Math.cos(x * 0.009) * 20 * scaleUnit;
    ctx.lineTo(x, horizonY - 30 * scaleUnit - h);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (env === 'starry_shoreline') {
    // Rippling animated ocean water + shimmering moonlight reflection column
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    waterGrad.addColorStop(0, palette.silhouetteMid);
    waterGrad.addColorStop(1, '#04040a');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.save();
    for (let r = 0; r < 18; r++) {
      const y = horizonY + ((r + 1) / 19) * (height - horizonY);
      const shimmerW = (28 + r * 6 + Math.sin(tSec * 2.4 + r) * 18) * scaleUnit;
      const offsetX = Math.sin(tSec * 1.9 + r * 0.8) * 14 * scaleUnit;
      ctx.globalAlpha = 0.14 + (1 - r / 18) * 0.25;
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.ellipse(width * 0.5 + offsetX, y, shimmerW, 2.2 * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gentle shoreline wave curve
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = palette.characterRim;
    ctx.lineWidth = 2.5 * scaleUnit;
    ctx.beginPath();
    const shoreY = height * 0.86 + Math.sin(tSec * 1.1) * 8 * scaleUnit;
    ctx.moveTo(0, shoreY);
    for (let x = 0; x <= width; x += 24) {
      ctx.lineTo(x, shoreY + Math.sin(x * 0.015 + tSec * 2.0) * 6 * scaleUnit);
    }
    ctx.stroke();
    ctx.restore();
  } else if (env === 'rainy_window') {
    // Cozy warm city bokeh lights outside + rain-streaked glass reflection pane
    ctx.fillStyle = palette.silhouetteMid;
    ctx.fillRect(0, horizonY, width, height - horizonY);
    const bokeh = createSceneParticles(551, 22);
    ctx.save();
    for (const b of bokeh) {
      const bx = b.x * width;
      const by = horizonY - b.y * height * 0.26;
      ctx.globalAlpha = 0.15 + 0.12 * Math.sin(tSec * 1.5 + b.phase);
      ctx.fillStyle = b.layer > 0.5 ? palette.accentPrimary : palette.accentSecondary;
      ctx.beginPath();
      ctx.arc(bx, by, (14 + b.size * 18) * scaleUnit, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Rolling meadow / cliff / sakura hill with swaying grass blades & silhouette tree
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

    // Swaying grass blades along ground horizon
    ctx.save();
    ctx.strokeStyle = palette.characterFill;
    ctx.lineWidth = 2.6 * scaleUnit;
    const bladeCount = 58;
    for (let i = 0; i < bladeCount; i++) {
      const gx = (i / bladeCount) * width;
      const gy = horizonY + 12 * scaleUnit + Math.sin(gx * 0.005 + 1.2) * 14 * scaleUnit;
      const bh = (18 + (i % 5) * 7) * scaleUnit;
      const wind = Math.sin(tSec * 2.1 + i * 0.35) * 9 * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 24 * scaleUnit);
      ctx.quadraticCurveTo(gx + wind * 0.5, gy, gx + wind, gy - bh);
      ctx.stroke();
    }
    ctx.restore();

    // Graceful swaying blossom/banyan canopy silhouette on edge
    if (env === 'cherry_blossom_breeze' || env === 'golden_meadow') {
      ctx.save();
      const treeX = width * 0.14;
      const treeY = horizonY + 25 * scaleUnit;
      const sway = Math.sin(tSec * 1.2 + progress) * 8 * scaleUnit;
      ctx.strokeStyle = palette.characterFill;
      ctx.lineWidth = 14 * scaleUnit;
      ctx.beginPath();
      ctx.moveTo(treeX, treeY + 60 * scaleUnit);
      ctx.quadraticCurveTo(treeX + 14 * scaleUnit, treeY - 70 * scaleUnit, treeX + 58 * scaleUnit + sway, treeY - 165 * scaleUnit);
      ctx.stroke();
      ctx.fillStyle = palette.characterFill;
      for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.arc(
          treeX + (25 + c * 26) * scaleUnit + sway,
          treeY - (145 + (c % 2) * 28) * scaleUnit,
          (42 - c * 3) * scaleUnit,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function drawRelationshipCharacters(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  tSec: number,
  progress: number,
  scene: SceneRenderContext,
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
  const recipientChildScale = /child|kid|baby|young|son|daughter|little/.test(`${ageText} ${input.relationship}`) ? 0.78 : 1.0;

  // Dynamic gap narrows gently on romantic/apology/forgiveness arcs!
  const approachFactor =
    analysis.emotionalArc === 'apology_to_hope' || analysis.emotionalArc === 'bittersweet_lift'
      ? smoothstep(0.15, 0.85, progress)
      : 0.7;

  const dynamic = analysis.relationshipDynamic;

  if (dynamic === 'distant_longing' || analysis.primaryEmotion === 'loneliness') {
    // One figure gazing across the glowing horizon toward a warm luminous beacon/distant silhouette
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
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentPrimary,
      headTilt: -0.05,
    });

    // Distant luminous memory silhouette across the water/meadow
    ctx.save();
    ctx.globalAlpha = 0.25 + approachFactor * 0.38;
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
    // Two figures drawn closer together, luminous warm aura connecting them
    const sep = (145 - approachFactor * 68) * scaleUnit;
    const centerX = width * 0.5;
    const heartPulse = 0.7 + 0.3 * Math.sin(tSec * 2.4);

    // Connecting heartlight aura between partners
    const linkGlow = ctx.createRadialGradient(
      centerX,
      charBaseY - 125 * charScale,
      4,
      centerX,
      charBaseY - 125 * charScale,
      110 * charScale
    );
    linkGlow.addColorStop(0, palette.accentSecondary);
    linkGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.24 * heartPulse;
    ctx.fillStyle = linkGlow;
    ctx.beginPath();
    ctx.arc(centerX, charBaseY - 125 * charScale, 110 * charScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawAnimatedCharacter(ctx, {
      x: centerX - sep * 0.55,
      y: charBaseY,
      scale: charScale * 1.02,
      t: tSec,
      facing: 1,
      pose: progress > 0.5 ? 'embracing' : 'reaching',
      longHair: gender === 'male' ? true : false,
      hasGlasses: false,
      hasScarf: true,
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
      pose: progress > 0.5 ? 'embracing' : 'reaching',
      longHair: recipientLongHair || gender === 'unspecified',
      hasGlasses: recipientGlasses,
      hasScarf: false,
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentSecondary,
      headTilt: -0.06,
    });
  } else if (dynamic === 'platonic_companionship' || dynamic === 'celebratory_bond') {
    // Two friends/companions standing joyfully side-by-side under festive light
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
      fill: palette.characterFill,
      rim: palette.characterRim,
      accent: palette.accentSecondary,
      headTilt: -0.04,
    });
  } else {
    // Familial warmth / Respectful gratitude (Parent/Child/Teacher/Mentor)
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
  const parts = createSceneParticles(seed + 303, 46);
  ctx.save();

  if (env === 'rainy_window' && warmthBoost < 0.38) {
    // Animated slanted rain streaks + subtle ripple rings
    ctx.strokeStyle = palette.particleColor;
    ctx.lineWidth = 1.6 * scaleUnit;
    for (const p of parts) {
      const rx = ((p.x * width + tSec * 110 * p.speed) % (width + 80)) - 40;
      const ry = ((p.y * height + tSec * 520 * p.speed) % (height + 80)) - 40;
      ctx.globalAlpha = 0.22 + p.layer * 0.25;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9 * scaleUnit, ry + 32 * scaleUnit);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (env === 'lantern_dusk') {
    // Floating glowing sky lanterns rising peacefully into night sky
    for (let i = 0; i < 18; i++) {
      const p = parts[i];
      const lx = p.x * width + Math.sin(tSec * 0.7 + p.phase) * 28 * scaleUnit;
      const ly = height - ((p.y * height + tSec * (28 + p.speed * 26)) % (height * 1.15));
      const ls = (9 + p.size * 11) * scaleUnit;
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, ls * 2.5);
      glow.addColorStop(0, palette.accentPrimary);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, ls * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.92;
      ctx.fillStyle = palette.accentPrimary;
      ctx.beginPath();
      ctx.roundRect(lx - ls * 0.48, ly - ls * 0.65, ls * 0.96, ls * 1.3, ls * 0.2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (env === 'cherry_blossom_breeze') {
    // Drifting glowing blossom petals curving in wind
    for (const p of parts) {
      const px = ((p.x * width + tSec * (45 + p.speed * 35)) % (width + 60)) - 30;
      const py = ((p.y * height + tSec * (24 + p.speed * 22) + Math.sin(tSec * 1.5 + p.phase) * 18) % (height + 40)) - 20;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tSec * p.speed + p.phase);
      ctx.globalAlpha = 0.55 + p.layer * 0.35;
      ctx.fillStyle = palette.accentSecondary;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5 * p.size * scaleUnit, 3.2 * p.size * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Default / Firefly / Golden Dust / Festive Sparkle bokeh motes
  for (const p of parts) {
    const px = p.x * width + Math.sin(tSec * (0.6 + p.speed * 0.4) + p.phase) * 35 * scaleUnit;
    const py =
      horizonY -
      p.y * height * 0.55 +
      Math.cos(tSec * (0.5 + p.speed * 0.3) + p.phase) * 28 * scaleUnit;
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 2.2 + p.phase));
    const r = (env === 'festive_sparkle' ? 6.5 : 4.2) * p.size * scaleUnit;

    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r * 3);
    g.addColorStop(0, palette.particleColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse * 0.72;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r * 3, 0, Math.PI * 2);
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
    ctx.globalAlpha = 0.28 + 0.08 * Math.sin(tSec * 1.4);
    ctx.lineWidth = 1.6 * scaleUnit;
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
    ctx.restore();
  } else if (style === 'cinematic_watercolor') {
    // Subtle translucent soft paper/glow wash corners
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(width * 0.15, height * 0.15, 10, width * 0.15, height * 0.15, Math.max(width, height) * 0.5);
    g.addColorStop(0, palette.glowSoft);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.4;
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
  const maxTextW = width * 0.82;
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

    ctx.font = `500 ${Math.round(24 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.textSubtle;
    const occLabel = input.occasion.toUpperCase();
    ctx.fillText(occLabel, width / 2, textCenterY - 64 * scaleUnit + rise);

    ctx.font = `600 ${Math.round(62 * scaleUnit)}px ${FONT_STACK_SERIF}`;
    ctx.fillStyle = palette.textPrimary;
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 22 * scaleUnit;
    const forPrefix = uiLanguage === 'ta' ? `அன்புள்ள ${input.recipientName}` : `For ${input.recipientName}`;
    ctx.fillText(forPrefix, width / 2, textCenterY + rise, maxTextW);

    ctx.font = `400 ${Math.round(22 * scaleUnit)}px ${FONT_STACK_SANS}`;
    ctx.fillStyle = palette.accentPrimary;
    ctx.fillText(input.relationship, width / 2, textCenterY + 56 * scaleUnit + rise);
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
      const glideY = (1 - fadeIn) * 20 * scaleUnit;

      const rawText = timing.segment.raw;
      const charLen = Array.from(rawText).length;
      const baseFontSize = charLen > 120 ? 34 : charLen > 75 ? 40 : 48;
      const fontSize = Math.round(baseFontSize * scaleUnit * (height > width ? 0.94 : 1));
      const lineHeight = fontSize * 1.42;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${fontSize}px ${FONT_STACK_SERIF}`;

      const lines = wrapTextLossless(ctx, rawText, maxTextW);
      const totalH = lines.length * lineHeight;

      // Soft translucent cinema backdrop card behind text for crisp readability
      const cardPadX = 36 * scaleUnit;
      const cardPadY = 26 * scaleUnit;
      ctx.fillStyle = 'rgba(8, 5, 16, 0.42)';
      ctx.beginPath();
      ctx.roundRect(
        width / 2 - maxTextW / 2 - cardPadX,
        textCenterY - totalH / 2 - cardPadY + glideY,
        maxTextW + cardPadX * 2,
        totalH + cardPadY * 2,
        24 * scaleUnit
      );
      ctx.fill();

      ctx.fillStyle = palette.textPrimary;
      ctx.shadowColor = 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = 18 * scaleUnit;

      lines.forEach((line, idx) => {
        const y = textCenterY - totalH / 2 + lineHeight * (idx + 0.5) + glideY;
        ctx.fillText(line, width / 2, y);
      });

      // Subtle step dots showing sentence progression
      if (timeline.segmentTimings.length > 1) {
        const dotY = textCenterY + totalH / 2 + cardPadY + 22 * scaleUnit;
        const dotSpacing = 14 * scaleUnit;
        const startDotX = width / 2 - ((timeline.segmentTimings.length - 1) * dotSpacing) / 2;
        for (let d = 0; d < timeline.segmentTimings.length; d++) {
          ctx.fillStyle = d === timing.segment.index ? palette.accentPrimary : 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.arc(startDotX + d * dotSpacing, dotY, (d === timing.segment.index ? 4.2 : 2.6) * scaleUnit, 0, Math.PI * 2);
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

  // Elevated translucent keepsake panel
  const panelW = width * 0.88;
  const panelTop = height * 0.1;
  const panelH = height * 0.62;
  ctx.fillStyle = 'rgba(7, 5, 14, 0.56)';
  ctx.strokeStyle = palette.accentPrimary;
  ctx.lineWidth = 1.4 * scaleUnit;
  ctx.beginPath();
  ctx.roundRect((width - panelW) / 2, panelTop, panelW, panelH, 26 * scaleUnit);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = fadeIn * 0.35;
  ctx.stroke();
  ctx.restore();

  // 1. Recipient Name header
  ctx.font = `700 ${Math.round(42 * scaleUnit)}px ${FONT_STACK_SERIF}`;
  ctx.fillStyle = palette.accentPrimary;
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 14 * scaleUnit;
  ctx.fillText(input.recipientName, width / 2, panelTop + 48 * scaleUnit, panelW * 0.9);

  // 2. Complete Exact Original Message (auto-scaled so 100% of characters fit cleanly & verbatim)
  const msgAreaW = panelW * 0.88;
  const msgAreaH = panelH * 0.54;
  let msgFontSize = Math.round(30 * scaleUnit);
  let msgLines: string[] = [];
  while (msgFontSize >= Math.round(14 * scaleUnit)) {
    ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
    msgLines = wrapTextLossless(ctx, fullOriginalMessage, msgAreaW);
    if (msgLines.length * msgFontSize * 1.4 <= msgAreaH) {
      break;
    }
    msgFontSize -= 2;
  }

  const msgLineH = msgFontSize * 1.38;
  const msgBlockH = msgLines.length * msgLineH;
  const msgCenterY = panelTop + panelH * 0.48;
  ctx.font = `500 ${msgFontSize}px ${FONT_STACK_SANS}`;
  ctx.fillStyle = palette.textPrimary;
  msgLines.forEach((line, idx) => {
    const y = msgCenterY - msgBlockH / 2 + msgLineH * (idx + 0.5);
    ctx.fillText(line, width / 2, y);
  });

  // 3. Explicit Visual Divider separating Original Message from AI Closing Line
  const dividerY = panelTop + panelH * 0.8;
  ctx.save();
  ctx.strokeStyle = palette.accentPrimary;
  ctx.globalAlpha = fadeIn * 0.45;
  ctx.lineWidth = 1.2 * scaleUnit;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 90 * scaleUnit, dividerY);
  ctx.lineTo(width / 2 + 90 * scaleUnit, dividerY);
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
