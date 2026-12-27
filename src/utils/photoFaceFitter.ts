import * as THREE from 'three';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import {
  loadHumanAssetBase,
  morphBody,
  paintSkinBaseToCanvas,
  smoothNormals,
  type LoadedHumanBase,
} from '../../shared/humanAvatarBuilder';
import type { CharacterAppearanceSpec } from '../../shared/types';

export interface PhotoFitResult {
  specPatch: Partial<CharacterAppearanceSpec>;
  summary: string;
  detectedYawDeg: number;
  usedFacePatch: boolean;
}

const MESH_LANDMARKS = 468;
const SOLVER_MODIFIERS = [
  'headWidth',
  'headLength',
  'chinWidth',
  'chinProminent',
  'cheekbones',
  'noseWidth',
  'noseLength',
  'noseSize',
  'noseDepth',
  'noseHump',
  'noseTip',
  'noseNostrils',
  'lips',
  'mouthWidth',
  'eyeSize',
] as const;

// Cache completed MediaPipe + 15-morph fits by file fingerprint so re-selecting avoids repeating heavy fitting
const photoFitCache = new Map<string, PhotoFitResult>();

const LEFT_EYE_LOOP = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
const RIGHT_EYE_LOOP = [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382];
const INNER_MOUTH_LOOP = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
const FACE_OVAL_LOOP = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];

const LIP_POINTS = new Set([
  0, 11, 12, 13, 14, 15, 16, 17, 37, 39, 40, 61, 78, 80, 81, 82, 84, 87, 88, 91, 95,
  146, 178, 181, 185, 191, 267, 269, 270, 291, 308, 310, 311, 312, 314, 317, 318, 321,
  324, 375, 402, 405, 409, 415,
]);
const EYE_POINTS = new Set([...LEFT_EYE_LOOP, ...RIGHT_EYE_LOOP]);

const EYE_IRIS_PALETTE: Array<{ hex: string; rgb: [number, number, number] }> = [
  { hex: '#2c1b12', rgb: [54, 35, 25] },
  { hex: '#6b4528', rgb: [112, 76, 46] },
  { hex: '#2f6b47', rgb: [58, 108, 76] },
  { hex: '#2c6a73', rgb: [52, 104, 114] },
  { hex: '#2b558a', rgb: [50, 90, 144] },
];

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const fileset = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      const createWith = (delegate: 'GPU' | 'CPU') =>
        FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: '/mediapipe/face_landmarker.task', delegate },
          runningMode: 'IMAGE',
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
        });
      try {
        return await createWith('GPU');
      } catch {
        return await createWith('CPU');
      }
    })();
    landmarkerPromise.catch(() => {
      landmarkerPromise = null;
    });
  }
  return landmarkerPromise;
}

// ---------------------------------------------------------------------------
// Color & Geometry Utilities (ported cleanly from MIT photo-fit helpers)
// ---------------------------------------------------------------------------

const toLinear = (c: number) => {
  const n = c / 255;
  return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
};

const toSRGB = (l: number) =>
  Math.max(0, Math.min(255, Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055))));

const luminance = (rgb: [number, number, number]) =>
  0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);

const lightness = (rgb: [number, number, number]) => {
  const y = luminance(rgb);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};

const rgbToHex = (rgb: [number, number, number]) =>
  '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[s.length >> 1];
}

function medianColor(px: Array<[number, number, number]>): [number, number, number] | null {
  if (!px.length) return null;
  return [
    median(px.map((p) => p[0])),
    median(px.map((p) => p[1])),
    median(px.map((p) => p[2])),
  ];
}

interface LandmarkDetection {
  pts: Float64Array;
  raw: Array<{ x: number; y: number; z: number }>;
  blend: Record<string, number>;
  yawDeg: number;
}

function detectFacePoints(lm: FaceLandmarker, source: HTMLCanvasElement): LandmarkDetection | null {
  const res = lm.detect(source);
  const raw = res.faceLandmarks?.[0];
  if (!raw || raw.length < MESH_LANDMARKS) return null;
  const W = source.width;
  const H = source.height;
  const pts = new Float64Array(MESH_LANDMARKS * 3);
  for (let i = 0; i < MESH_LANDMARKS; i++) {
    pts[i * 3] = raw[i].x * W;
    pts[i * 3 + 1] = -raw[i].y * H;
    pts[i * 3 + 2] = -raw[i].z * W;
  }
  const blend: Record<string, number> = {};
  for (const c of res.faceBlendshapes?.[0]?.categories ?? []) {
    blend[c.categoryName] = c.score;
  }
  let yawDeg = 0;
  const m = res.facialTransformationMatrixes?.[0]?.data;
  if (m && m.length >= 11) {
    yawDeg = Math.atan2(m[8], m[10]) * (180 / Math.PI);
  }
  return { pts, raw, blend, yawDeg };
}

function cropToMainFace(lm: FaceLandmarker, source: HTMLCanvasElement): { photo: HTMLCanvasElement; det: LandmarkDetection } | null {
  const first = detectFacePoints(lm, source);
  if (!first) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < MESH_LANDMARKS; i++) {
    const x = first.raw[i].x * source.width;
    const y = first.raw[i].y * source.height;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const side = Math.min(Math.max(source.width, source.height), 2.3 * Math.max(maxX - minX, maxY - minY));
  if (side < 0.72 * Math.min(source.width, source.height)) {
    const crop = document.createElement('canvas');
    crop.width = crop.height = 768;
    const cctx = crop.getContext('2d')!;
    cctx.drawImage(source, cx - side / 2, cy - side / 2, side, side, 0, 0, 768, 768);
    const refined = detectFacePoints(lm, crop);
    if (refined) return { photo: crop, det: refined };
  }
  return { photo: source, det: first };
}

function samplePhotoAttributes(
  canvas: HTMLCanvasElement,
  raw: Array<{ x: number; y: number; z: number }>,
  genderPres: CharacterAppearanceSpec['genderPresentation']
) {
  const W = canvas.width;
  const H = canvas.height;
  let ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    const copy2d = document.createElement('canvas');
    copy2d.width = W;
    copy2d.height = H;
    ctx = copy2d.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(canvas, 0, 0);
  }
  const data = ctx.getImageData(0, 0, W, H).data;
  const P = (i: number): [number, number] => [raw[i].x * W, raw[i].y * H];
  const pixel = (x: number, y: number): [number, number, number] | null => {
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (rx < 0 || ry < 0 || rx >= W || ry >= H) return null;
    const o = (ry * W + rx) * 4;
    return [data[o], data[o + 1], data[o + 2]];
  };

  const faceH = Math.hypot(P(10)[0] - P(152)[0], P(10)[1] - P(152)[1]) || H * 0.4;
  const disc = (cx: number, cy: number, r: number, inner = 0) => {
    const out: Array<[number, number, number]> = [];
    const step = Math.max(1, r / 6);
    for (let y = cy - r; y <= cy + r; y += step) {
      for (let x = cx - r; x <= cx + r; x += step) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r && d >= inner) {
          const p = pixel(x, y);
          if (p) out.push(p);
        }
      }
    }
    return out;
  };

  const leftCheek = medianColor([50, 205].flatMap((idx) => disc(...P(idx), faceH * 0.035)));
  const rightCheek = medianColor([280, 425].flatMap((idx) => disc(...P(idx), faceH * 0.035)));
  const skin = medianColor([50, 280, 151, 205, 425].flatMap((idx) => disc(...P(idx), faceH * 0.035)));
  const forehead = medianColor(disc(...P(151), faceH * 0.03));
  const brow = medianColor([105, 66, 334, 296].flatMap((idx) => disc(...P(idx), faceH * 0.015)));
  const chinJaw = medianColor([199, 175, 172, 397].flatMap((idx) => disc(...P(idx), faceH * 0.025)));

  const irisPx: Array<[number, number, number]> = [];
  const scleraPx: Array<[number, number, number]> = [];
  if (raw.length >= 478) {
    for (const [center, edge, corners] of [
      [468, 469, [33, 133]],
      [473, 474, [263, 362]],
    ] as Array<[number, number, [number, number]]>) {
      const [cx, cy] = P(center);
      const r = Math.hypot(P(edge)[0] - cx, P(edge)[1] - cy);
      if (r > 1) {
        irisPx.push(...disc(cx, cy, r * 0.8, r * 0.35));
        for (const k of corners) {
          const [kx, ky] = P(k);
          const len = Math.hypot(kx - cx, ky - cy);
          if (len < r * 1.3) continue;
          const t = (r * 1.2 + (len - r * 1.2) * 0.35) / len;
          scleraPx.push(...disc(cx + (kx - cx) * t, cy + (ky - cy) * t, Math.max(1, r * 0.18)));
        }
      }
    }
  }

  const iris = medianColor(irisPx);
  scleraPx.sort((a, b) => luminance(b) - luminance(a));
  let sclera = medianColor(scleraPx.slice(0, Math.max(1, scleraPx.length >> 1)));
  if (sclera && skin && luminance(sclera) < luminance(skin) * 1.1) sclera = null;

  // Sample hair band just above forehead/crown while rejecting foliage/sky background hues
  const up = (idx: number, f: number): [number, number] => {
    const [x, y] = P(idx);
    const [cx, cy] = P(152);
    return [x + (x - cx) * f, y + (y - cy) * f];
  };
  const isNaturalHairTone = (c: [number, number, number]) => {
    // Reject obvious sky-blue, cyan, foliage-green, or near-white studio walls
    if (c[1] > c[0] + 6 || c[2] > c[0] + 18) return false;
    const spread = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
    if (luminance(c) > 0.7 && spread < 20) return false;
    return true;
  };
  const unlikeSkin = (c: [number, number, number]) => {
    if (!skin || !isNaturalHairTone(c)) return false;
    const refSkin = forehead || skin;
    const distSkin = Math.hypot(c[0] - skin[0], c[1] - skin[1], c[2] - skin[2]);
    const distForehead = Math.hypot(c[0] - refSkin[0], c[1] - refSkin[1], c[2] - refSkin[2]);
    if (distSkin < 56 || distForehead < 56) return false;
    const lumC = luminance(c);
    const lumForehead = luminance(refSkin);
    const lumBrow = brow ? luminance(brow) : lumForehead * 0.5;
    // Reject bright forehead highlights or pale backdrops when eyebrows are noticeably darker than skin
    if (lumC >= lumForehead * 0.85 && lumBrow < lumForehead * 0.72) return false;
    // Reject warm peach skin/shadow tones when eyebrows clearly indicate dark brown/black hair
    const isWarmSkinTone = c[0] > c[1] + 14 && c[1] > c[2] + 8 && c[0] - c[2] > 28;
    if (isWarmSkinTone && lumBrow < 0.16 && lumC > lumBrow * 1.35) return false;
    return (
      Math.abs(lumC - lumForehead) / Math.max(0.01, lumForehead) > 0.3 ||
      distForehead > 56
    );
  };
  let hair: [number, number, number] | null = null;
  for (const f of [0.18, 0.23, 0.28, 0.34]) {
    const [cxTop, cyTop] = up(10, f);
    const samples = [
      [cxTop, cyTop],
      [cxTop - faceH * 0.11, cyTop + faceH * 0.02],
      [cxTop + faceH * 0.11, cyTop + faceH * 0.02],
    ].flatMap(([x, y]) => disc(x, y, faceH * 0.028)).filter((p) => unlikeSkin(p));
    if (samples.length >= 6) {
      // Take darker 30th percentile of hair pixels so studio sheen/highlights never wash dark hair into grey
      samples.sort((a, b) => luminance(a) - luminance(b));
      hair = samples[Math.floor(samples.length * 0.3)];
      break;
    }
  }
  if (!hair && brow && isNaturalHairTone(brow)) {
    hair = [
      Math.max(16, Math.round(brow[0] * 0.78)),
      Math.max(14, Math.round(brow[1] * 0.78)),
      Math.max(12, Math.round(brow[2] * 0.78)),
    ];
  }

  // Check hair cascading beside neck/ears to suggest long vs short hair
  let hairBesideNeck = false;
  if (hair) {
    const [lx, ly] = P(132);
    const [rx, ry] = P(361);
    const [chinX, chinY] = P(152);
    const sidePx = [
      ...disc(lx - faceH * 0.14, (ly + chinY) * 0.5 + faceH * 0.12, faceH * 0.045),
      ...disc(rx + faceH * 0.14, (ry + chinY) * 0.5 + faceH * 0.12, faceH * 0.045),
    ];
    const darkHairCount = sidePx.filter(
      (p) => Math.hypot(p[0] - hair![0], p[1] - hair![1], p[2] - hair![2]) < 55
    ).length;
    hairBesideNeck = sidePx.length > 0 && darkHairCount / sidePx.length > 0.45 && chinX > 0;
  }

  // Stubble detection comparing jaw/chin vs forehead brightness
  let inferredStubble: number | undefined;
  if (genderPres === 'masculine' && forehead && chinJaw) {
    const ratio = (luminance(chinJaw) + 0.03) / (luminance(forehead) + 0.03);
    if (ratio < 0.72) inferredStubble = 0.52;
    else if (ratio < 0.84) inferredStubble = 0.3;
    else inferredStubble = 0.08;
  }

  return { skin, leftCheek, rightCheek, forehead, iris, sclera, hair, hairBesideNeck, inferredStubble };
}

function alignFlat(p: Float64Array, ref: Float64Array, w: Float64Array | null = null): Float64Array {
  const n = p.length / 3;
  const wi = (i: number) => (w ? w[i] : 1);
  let total = 0;
  let px = 0;
  let py = 0;
  let rx = 0;
  let ry = 0;
  for (let i = 0; i < n; i++) {
    const q = wi(i);
    total += q;
    px += q * p[i * 3];
    py += q * p[i * 3 + 1];
    rx += q * ref[i * 3];
    ry += q * ref[i * 3 + 1];
  }
  px /= total || 1;
  py /= total || 1;
  rx /= total || 1;
  ry /= total || 1;
  let a = 0;
  let b = 0;
  let pp = 0;
  for (let i = 0; i < n; i++) {
    const q = wi(i);
    const x = p[i * 3] - px;
    const y = p[i * 3 + 1] - py;
    const u = ref[i * 3] - rx;
    const v = ref[i * 3 + 1] - ry;
    a += q * (x * u + y * v);
    b += q * (x * v - y * u);
    pp += q * (x * x + y * y);
  }
  const c = a / (pp || 1);
  const s = b / (pp || 1);
  const out = new Float64Array(p.length);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3] - px;
    const y = p[i * 3 + 1] - py;
    out[i * 3] = c * x - s * y + rx;
    out[i * 3 + 1] = s * x + c * y + ry;
  }
  return out;
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    }
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) continue;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]));
}

function solveBounded(
  J: number[][],
  r: number[],
  x: number[],
  lo: number[],
  hi: number[],
  lambda: number,
  wt: number[]
): number[] {
  const n = J.length;
  const free = new Array<boolean>(n).fill(true);
  const d = new Array<number>(n).fill(0);
  const JtJ = J.map((a) =>
    J.map((b) => {
      let s = 0;
      for (let k = 0; k < r.length; k++) s += a[k] * b[k] * wt[k];
      return s;
    })
  );
  const Jtr = J.map((a) => {
    let s = 0;
    for (let k = 0; k < r.length; k++) s += a[k] * r[k] * wt[k];
    return s;
  });
  const scale = JtJ.reduce((s, row, i) => s + row[i], 0) / n || 1;
  for (let round = 0; round < n; round++) {
    const idx = Array.from({ length: n }, (_, i) => i).filter((i) => free[i]);
    const A = idx.map((i) => idx.map((j) => JtJ[i][j] + (i === j ? lambda * scale : 0)));
    const b = idx.map((i) => {
      let s = Jtr[i] - lambda * scale * x[i];
      for (let j = 0; j < n; j++) if (!free[j]) s -= JtJ[i][j] * d[j];
      return s;
    });
    const sol = solveLinearSystem(A, b);
    let pinned = false;
    idx.forEach((i, k) => {
      d[i] = sol[k];
      if (x[i] + d[i] < lo[i]) {
        d[i] = lo[i] - x[i];
        free[i] = false;
        pinned = true;
      } else if (x[i] + d[i] > hi[i]) {
        d[i] = hi[i] - x[i];
        free[i] = false;
        pinned = true;
      }
    });
    if (!pinned) break;
  }
  return d;
}

// ---------------------------------------------------------------------------
// 2D Delaunay Triangulation & Affine UV Texture Projection
// ---------------------------------------------------------------------------

function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

interface Tri {
  a: number;
  b: number;
  c: number;
  cx: number;
  cy: number;
  r2: number;
}

function makeTri(pts: Array<[number, number]>, a: number, b: number, c: number): Tri | null {
  const [ax, ay] = pts[a];
  const [bx, by] = pts[b];
  const [cx, cy] = pts[c];
  const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(D) < 1e-5) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D;
  const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D;
  return { a, b, c, cx: ux, cy: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 };
}

function delaunay2D(validIndices: number[], coords: Array<[number, number]>, span: number): Array<[number, number, number]> {
  const st0 = coords.length;
  const st1 = st0 + 1;
  const st2 = st0 + 2;
  const allPts: Array<[number, number]> = [
    ...coords,
    [-span, -span],
    [3 * span, -span],
    [span * 0.5, 3 * span],
  ];
  const init = makeTri(allPts, st0, st1, st2);
  if (!init) return [];
  let tris: Tri[] = [init];

  for (const pIdx of validIndices) {
    const [px, py] = allPts[pIdx];
    const bad: Tri[] = [];
    const good: Tri[] = [];
    for (const t of tris) {
      if ((px - t.cx) ** 2 + (py - t.cy) ** 2 <= t.r2 + 1e-6) bad.push(t);
      else good.push(t);
    }
    const edgeCount = new Map<string, [number, number, number]>();
    for (const t of bad) {
      for (const [u, v] of [
        [t.a, t.b],
        [t.b, t.c],
        [t.c, t.a],
      ]) {
        const key = u < v ? `${u}_${v}` : `${v}_${u}`;
        const prev = edgeCount.get(key);
        edgeCount.set(key, [u, v, (prev?.[2] ?? 0) + 1]);
      }
    }
    tris = good;
    for (const [, [u, v, count]] of edgeCount) {
      if (count === 1) {
        const nt = makeTri(allPts, u, v, pIdx);
        if (nt) tris.push(nt);
      }
    }
  }

  return tris
    .filter((t) => t.a < st0 && t.b < st0 && t.c < st0)
    .map((t) => [t.a, t.b, t.c]);
}

function warpTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  sx2: number,
  sy2: number,
  dx0: number,
  dy0: number,
  dx1: number,
  dy1: number,
  dx2: number,
  dy2: number
) {
  const denom = sx0 * (sy1 - sy2) - sx1 * (sy0 - sy2) + sx2 * (sy0 - sy1);
  if (Math.abs(denom) < 1e-4) return;
  const detDst = (dx1 - dx0) * (dy2 - dy0) - (dx2 - dx0) * (dy1 - dy0);
  if (Math.abs(detDst) < 1.2) return;

  // Slightly pad clip vertices outward (~0.6px) from centroid to prevent hairline anti-aliasing seams
  const cx = (dx0 + dx1 + dx2) / 3;
  const cy = (dy0 + dy1 + dy2) / 3;
  const pad = (x: number, y: number): [number, number] => {
    const vx = x - cx;
    const vy = y - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [x + (vx / len) * 0.65, y + (vy / len) * 0.65];
  };
  const [p0x, p0y] = pad(dx0, dy0);
  const [p1x, p1y] = pad(dx1, dy1);
  const [p2x, p2y] = pad(dx2, dy2);

  const a = (dx0 * (sy1 - sy2) - dx1 * (sy0 - sy2) + dx2 * (sy0 - sy1)) / denom;
  const b = (dy0 * (sy1 - sy2) - dy1 * (sy0 - sy2) + dy2 * (sy0 - sy1)) / denom;
  const c = (dx0 * (sx2 - sx1) - dx1 * (sx2 - sx0) + dx2 * (sx1 - sx0)) / denom;
  const d = (dy0 * (sx2 - sx1) - dy1 * (sx2 - sx0) + dy2 * (sx1 - sx0)) / denom;
  const e = (dx0 * (sx1 * sy2 - sx2 * sy1) - dx1 * (sx0 * sy2 - sx2 * sy0) + dx2 * (sx0 * sy1 - sx1 * sy0)) / denom;
  const f = (dy0 * (sx1 * sy2 - sx2 * sy1) - dy1 * (sx0 * sy2 - sx2 * sy0) + dy2 * (sx0 * sy1 - sx1 * sy0)) / denom;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0x, p0y);
  ctx.lineTo(p1x, p1y);
  ctx.lineTo(p2x, p2y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(src, 0, 0);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Headless Offscreen MakeHuman Head Renderer (Solver + 12-bit UV Lookup)
// ---------------------------------------------------------------------------

interface HeadFitterRig {
  base: LoadedHumanBase;
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  bodyGeom: THREE.BufferGeometry;
  litMat: THREE.MeshStandardMaterial;
  uvMat: THREE.ShaderMaterial;
  bodyMesh: THREE.Mesh;
  skinCanvas: HTMLCanvasElement;
  skinTex: THREE.CanvasTexture;
  faceHeightM: number;
  headY: number;
  bodyState: { gender: number; age: number; muscle: number; weight: number; race: { african: number; asian: number; caucasian: number } };
  skinTone: number;
  applyMorphs: (modMap: Record<string, number>) => void;
  renderLit: (yaw: number, pitch: number) => void;
  renderUv: () => Uint8Array;
  dispose: () => void;
}

async function createHeadFitterRig(
  spec: CharacterAppearanceSpec,
  skinTone: number,
  assetBaseUrl: string
): Promise<HeadFitterRig> {
  const base = await loadHumanAssetBase(assetBaseUrl);
  const gender = spec.genderPresentation === 'feminine' ? 0.08 : spec.genderPresentation === 'neutral' ? 0.42 : 0.92;
  const age = typeof spec.ageYears === 'number' ? Math.min(1, Math.max(0.18, 0.25 + (spec.ageYears - 15) * 0.012)) : 0.5;
  if (age < 0.42 || age > 0.58) {
    await base.ensureMoreMacros();
  }
  const bodyState = {
    gender,
    age,
    muscle: spec.genderPresentation === 'feminine' ? 0.32 : 0.55,
    weight: 0.48,
    race: {
      asian: 0.42,
      caucasian: Math.max(0.12, 0.42 - skinTone * 0.22),
      african: 0.14 + skinTone * 0.22,
    },
  };

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f2228);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(0.6, 1.8, 2.5);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 10);

  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = skinCanvas.height = 1024;
  await paintSkinBaseToCanvas(base, skinCanvas, age, gender, skinTone);
  const skinTex = new THREE.CanvasTexture(skinCanvas);
  skinTex.colorSpace = THREE.SRGBColorSpace;
  skinTex.needsUpdate = true;

  const bodySource = base.body.source;
  const bodyGeom = new THREE.BufferGeometry();
  bodyGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bodySource.length * 3), 3));
  bodyGeom.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bodySource.length * 3), 3));
  bodyGeom.setAttribute('uv', new THREE.BufferAttribute(base.body.uv, 2));
  bodyGeom.setIndex(new THREE.BufferAttribute(base.body.indices, 1));

  const litMat = new THREE.MeshStandardMaterial({ roughness: 0.72, map: skinTex });
  // 12-bit UV lookup shader (maps surface pixel back to exact top-down MakeHuman skin texture coordinates)
  const uvMat = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec2 vUvCoord;
      void main() {
        vUvCoord = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUvCoord;
      void main() {
        float u = clamp(vUvCoord.x, 0.0, 0.9999);
        float v = clamp(1.0 - vUvCoord.y, 0.0, 0.9999);
        float u4095 = floor(u * 4095.0);
        float v4095 = floor(v * 4095.0);
        float uHi = floor(u4095 / 16.0);
        float vHi = floor(v4095 / 16.0);
        float uLo = mod(u4095, 16.0);
        float vLo = mod(v4095, 16.0);
        float packedLo = uLo * 16.0 + vLo;
        gl_FragColor = vec4(uHi / 255.0, vHi / 255.0, packedLo / 255.0, 1.0);
      }
    `,
  });

  const bodyMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(bodyGeom, litMat);
  bodyMesh.scale.setScalar(1 / base.unitsPerMeter);
  scene.add(bodyMesh);

  let headY = 1.55;
  const applyMorphs = (modMap: Record<string, number>) => {
    const current = morphBody(base, bodyState, modMap);
    const norms = smoothNormals(current, bodySource, base.body.indices);
    const pos = bodyGeom.attributes.position.array as Float32Array;
    const nor = bodyGeom.attributes.normal.array as Float32Array;
    let lowest = Infinity;
    for (let r = 0; r < bodySource.length; r++) {
      const v = bodySource[r] * 3;
      pos[r * 3] = current[v];
      pos[r * 3 + 1] = current[v + 1];
      pos[r * 3 + 2] = current[v + 2];
      nor[r * 3] = norms[v];
      nor[r * 3 + 1] = norms[v + 1];
      nor[r * 3 + 2] = norms[v + 2];
      lowest = Math.min(lowest, current[v + 1]);
    }
    bodyGeom.attributes.position.needsUpdate = true;
    bodyGeom.attributes.normal.needsUpdate = true;
    bodyMesh.position.y = -lowest / base.unitsPerMeter;
    const hc = base.rig.cubes['joint-head'];
    headY = (hc.reduce((s, v) => s + current[v * 3 + 1], 0) / hc.length - lowest) / base.unitsPerMeter + 0.02;
  };

  applyMorphs({});

  const positionHeadCam = (yaw: number, pitch: number) => {
    const dist = 0.92;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      headY + Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(0, headY, 0);
  };

  return {
    base,
    canvas,
    renderer,
    scene,
    camera,
    bodyGeom,
    litMat,
    uvMat,
    bodyMesh,
    skinCanvas,
    skinTex,
    faceHeightM: headY,
    headY,
    bodyState,
    skinTone,
    applyMorphs,
    renderLit(yaw: number, pitch: number) {
      scene.background = new THREE.Color(0x1f2228);
      bodyMesh.material = litMat;
      positionHeadCam(yaw, pitch);
      renderer.render(scene, camera);
    },
    renderUv() {
      scene.background = new THREE.Color(0x000000);
      bodyMesh.material = uvMat;
      positionHeadCam(0, 0);
      renderer.render(scene, camera);
      const gl = renderer.getContext();
      const buf = new Uint8Array(size * size * 4);
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      return buf;
    },
    dispose() {
      bodyGeom.dispose();
      litMat.dispose();
      uvMat.dispose();
      skinTex.dispose();
      renderer.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Public API: Photo Upload -> Face Shape + Color + UV Face Patch
// ---------------------------------------------------------------------------

export async function fitCharacterFromPhoto(params: {
  file: File;
  baseSpec: CharacterAppearanceSpec;
  assetBaseUrl?: string;
  onStatus?: (stage: string) => void;
}): Promise<PhotoFitResult> {
  const { file, baseSpec, assetBaseUrl = '/human-assets/', onStatus } = params;
  const cacheKey = `${file.name}:${file.size}:${file.lastModified}:${baseSpec.genderPresentation}:${assetBaseUrl}`;
  const cached = photoFitCache.get(cacheKey);
  if (cached) {
    photoFitCache.delete(cacheKey);
    photoFitCache.set(cacheKey, cached);
    onStatus?.('Loaded cached face identity match...');
    return cached;
  }

  onStatus?.('Reading uploaded portrait...');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = Math.max(64, Math.round(bitmap.width * scale));
  rawCanvas.height = Math.max(64, Math.round(bitmap.height * scale));
  rawCanvas.getContext('2d')!.drawImage(bitmap, 0, 0, rawCanvas.width, rawCanvas.height);

  onStatus?.('Loading local face landmark engine...');
  const lm = await getFaceLandmarker();

  onStatus?.('Detecting facial structure & proportions...');
  const found = cropToMainFace(lm, rawCanvas);
  if (!found) {
    throw new Error(
      'No face was detected in this photo. Please try a clearer, straight-on portrait in good light.'
    );
  }

  const { photo, det: theirs } = found;
  const pc = samplePhotoAttributes(photo, theirs.raw, baseSpec.genderPresentation);

  // Calibrate MakeHuman skin tone & natural hex swatch from sampled cheek luminance
  let skinTone = 0.36;
  let skinToneHex = baseSpec.skinToneHex;
  let skinShadowHex = baseSpec.skinShadowHex;
  if (pc.skin) {
    const l = lightness(pc.skin);
    skinTone = Math.round(Math.min(0.78, Math.max(0.14, (74 - l) / 23)) * 100) / 100;
    skinToneHex = rgbToHex(pc.skin);
    skinShadowHex = rgbToHex([
      Math.max(20, pc.skin[0] * 0.78),
      Math.max(15, pc.skin[1] * 0.74),
      Math.max(12, pc.skin[2] * 0.7),
    ]);
  }

  // Match iris eye color
  let eyeColorHex = baseSpec.eyeColorHex;
  if (pc.iris) {
    const chroma = (rgb: [number, number, number]) => {
      const lin = rgb.map(toLinear);
      const s = lin[0] + lin[1] + lin[2] + 1e-6;
      return [lin[0] / s, lin[1] / s, lin[2] / s, Math.log(s + 0.01)];
    };
    const want = chroma(pc.iris);
    const sorted = [...EYE_IRIS_PALETTE].sort((a, b) => {
      const ga = chroma(a.rgb);
      const gb = chroma(b.rgb);
      const da = Math.hypot(ga[0] - want[0], ga[1] - want[1], ga[2] - want[2]) + 0.3 * Math.abs(ga[3] - want[3]);
      const db = Math.hypot(gb[0] - want[0], gb[1] - want[1], gb[2] - want[2]) + 0.3 * Math.abs(gb[3] - want[3]);
      return da - db;
    });
    eyeColorHex = sorted[0].hex;
  }

  // Solve 3D face morphs + bake UV face likeness patch via neutral MakeHuman head rig
  let faceModifiers: Record<string, number> = { ...(baseSpec.faceModifiers || {}) };
  let facePhotoPatchUrl: string | undefined;

  onStatus?.('Matching 3D facial proportions & texture...');
  const rig = await createHeadFitterRig(baseSpec, skinTone, assetBaseUrl);

  try {
    rig.renderLit(0, 0);
    const oursInitial = detectFacePoints(lm, rig.canvas);

    let bestYaw = 0;
    let bestPitch = 0;

    if (oursInitial) {
      const P = oursInitial.pts;
      const browY = (P[105 * 3 + 1] + P[334 * 3 + 1]) / 2;
      const faceH = P[10 * 3 + 1] - P[152 * 3 + 1] || 1;
      const smile = Math.max(
        theirs.blend.mouthSmileLeft ?? 0,
        theirs.blend.mouthSmileRight ?? 0,
        (theirs.blend.jawOpen ?? 0) * 2
      );
      const squint = Math.max(
        theirs.blend.eyeSquintLeft ?? 0,
        theirs.blend.eyeSquintRight ?? 0,
        theirs.blend.eyeBlinkLeft ?? 0,
        theirs.blend.eyeBlinkRight ?? 0
      );
      const lipWt = Math.max(0.1, 1 - smile * 1.2);
      const eyeWt = Math.max(0.2, 1 - squint);
      const pointWt = new Float64Array(MESH_LANDMARKS).map(
        (_, i) => (P[i * 3 + 1] > browY + 0.04 * faceH ? 0.15 : 1) * (LIP_POINTS.has(i) ? lipWt : EYE_POINTS.has(i) ? eyeWt : 1)
      );
      const wt = new Float64Array(MESH_LANDMARKS * 3).map((_, k) =>
        k % 3 === 2 ? 0 : pointWt[(k - (k % 3)) / 3]
      );

      // Estimate head angle in photo
      const misfitAt = (yaw: number, pitch: number): number => {
        rig.renderLit(yaw, pitch);
        const f = detectFacePoints(lm, rig.canvas);
        if (!f) return Infinity;
        const a = alignFlat(theirs.pts, f.pts, pointWt);
        let s = 0;
        for (let k = 0; k < a.length; k++) s += wt[k] * (a[k] - f.pts[k]) ** 2;
        return s;
      };
      let best = { yaw: 0, pitch: 0, m: misfitAt(0, 0) };
      for (const step of [0.18, 0.09]) {
        for (let moved = true, tries = 0; moved && tries < 3; tries++) {
          moved = false;
          for (const [dy, dp] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ]) {
            const yaw = best.yaw + dy * step;
            const pitch = best.pitch + dp * step * 0.6;
            if (Math.abs(yaw) > 0.65 || Math.abs(pitch) > 0.36) continue;
            const m = misfitAt(yaw, pitch);
            if (m < best.m) {
              best = { yaw, pitch, m };
              moved = true;
            }
          }
        }
      }
      bestYaw = best.yaw;
      bestPitch = best.pitch;

      // Bounded multi-round Gauss-Newton fitting MakeHuman's 3D face morph sliders
      const x = SOLVER_MODIFIERS.map((id) => faceModifiers[id] ?? 0);
      const lo = SOLVER_MODIFIERS.map(() => -0.95);
      const hi = SOLVER_MODIFIERS.map(() => 0.95);
      const dampings = [0.18, 0.10, 0.06];
      const hStep = 0.2;

      for (let round = 0; round < dampings.length; round++) {
        rig.applyMorphs(Object.fromEntries(SOLVER_MODIFIERS.map((id, i) => [id, x[i]])));
        rig.renderLit(bestYaw, bestPitch);
        const cur = detectFacePoints(lm, rig.canvas);
        if (!cur) break;
        const target = alignFlat(theirs.pts, cur.pts, pointWt);
        const rVec: number[] = [];
        const wVec: number[] = [];
        for (let k = 0; k < target.length; k++) {
          rVec.push(target[k] - cur.pts[k]);
          wVec.push(wt[k]);
        }
        const J: number[][] = [];
        for (let i = 0; i < SOLVER_MODIFIERS.length; i++) {
          const dVal = x[i] + hStep <= hi[i] ? hStep : -hStep;
          const perturbed = [...x];
          perturbed[i] += dVal;
          rig.applyMorphs(Object.fromEntries(SOLVER_MODIFIERS.map((id, k) => [id, perturbed[k]])));
          rig.renderLit(bestYaw, bestPitch);
          const mDet = detectFacePoints(lm, rig.canvas);
          const col = new Array<number>(target.length).fill(0);
          if (mDet) {
            const aligned = alignFlat(mDet.pts, cur.pts, pointWt);
            for (let k = 0; k < aligned.length; k++) col[k] = (aligned[k] - cur.pts[k]) / dVal;
          }
          J.push(col);
          if (i % 3 === 2) await new Promise((r) => setTimeout(r, 0));
        }
        const delta = solveBounded(J, rVec, x, lo, hi, dampings[round], wVec);
        for (let i = 0; i < x.length; i++) {
          x[i] = Math.round(Math.max(lo[i], Math.min(hi[i], x[i] + delta[i])) * 100) / 100;
        }
      }
      faceModifiers = Object.fromEntries(SOLVER_MODIFIERS.map((id, i) => [id, x[i]]));
    }

    // Bake high-resolution MakeHuman-UV aligned face skin patch from photo
    onStatus?.('Projecting natural facial skin likeness...');
    rig.applyMorphs(faceModifiers);
    rig.renderLit(0, 0);
    const mhFrontal = detectFacePoints(lm, rig.canvas);
    const mhSkinAttrs = mhFrontal ? samplePhotoAttributes(rig.canvas, mhFrontal.raw, baseSpec.genderPresentation) : null;
    const uvPixels = rig.renderUv();

    if (mhFrontal) {
      const PATCH = 1024;
      const W = rig.canvas.width;
      const H = rig.canvas.height;
      const mhUvPts: Array<[number, number]> = [];
      const validIds: number[] = [];

      const sampleUvPixel = (fx: number, fy: number): [number, number] | null => {
        const cx = Math.max(0, Math.min(W - 1, Math.round(fx)));
        const cy = Math.max(0, Math.min(H - 1, Math.round(fy)));
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const px = Math.max(0, Math.min(W - 1, cx + dx));
          const py = Math.max(0, Math.min(H - 1, cy + dy));
          // WebGL readPixels origin is bottom-left!
          const glY = H - 1 - py;
          const off = (glY * W + px) * 4;
          const r = uvPixels[off];
          const g = uvPixels[off + 1];
          const b = uvPixels[off + 2];
          if (r === 0 && g === 0 && b === 0) continue;
          const uLo = Math.floor(b / 16);
          const vLo = b % 16;
          const u = ((r * 16 + uLo) / 4095) * PATCH;
          const v = ((g * 16 + vLo) / 4095) * PATCH;
          if (u > PATCH * 0.04 && u < PATCH * 0.96 && v > PATCH * 0.04 && v < PATCH * 0.96) {
            return [u, v];
          }
        }
        return null;
      };

      for (let i = 0; i < MESH_LANDMARKS; i++) {
        const uvPt = sampleUvPixel(mhFrontal.raw[i].x * W, mhFrontal.raw[i].y * H);
        if (uvPt) {
          mhUvPts.push(uvPt);
          validIds.push(i);
        } else {
          mhUvPts.push([-999, -999]);
        }
      }

      if (validIds.length >= 260) {
        const photoHarm = document.createElement('canvas');
        photoHarm.width = photo.width;
        photoHarm.height = photo.height;
        const pCtx = photoHarm.getContext('2d', { willReadFrequently: true })!;
        pCtx.drawImage(photo, 0, 0);

        // Equalize harsh side shadow and match skin brightness & white-balance smoothly to MakeHuman UV neck target
        if (pc.skin && mhSkinAttrs?.skin) {
          const img = pCtx.getImageData(0, 0, photoHarm.width, photoHarm.height);
          const d = img.data;
          const rG = Math.max(0.62, Math.min(1.55, mhSkinAttrs.skin[0] / Math.max(18, pc.skin[0])));
          const gG = Math.max(0.62, Math.min(1.55, mhSkinAttrs.skin[1] / Math.max(18, pc.skin[1])));
          const bG = Math.max(0.62, Math.min(1.55, mhSkinAttrs.skin[2] / Math.max(18, pc.skin[2])));
          const noseCenterX = theirs.raw[1].x;
          const lLum = pc.leftCheek ? luminance(pc.leftCheek) : luminance(pc.skin);
          const rLum = pc.rightCheek ? luminance(pc.rightCheek) : luminance(pc.skin);
          const avgLum = Math.max(0.05, (lLum + rLum) * 0.5);
          const sideTilt = Math.max(-0.24, Math.min(0.24, (avgLum - lLum) / avgLum - (avgLum - rLum) / avgLum));
          const pw = photoHarm.width;
          for (let k = 0; k < d.length; k += 4) {
            const px = (k / 4) % pw;
            const normX = Math.max(-1, Math.min(1, (px / pw - noseCenterX) * 4));
            const shadeLift = 1 + normX * sideTilt * 0.55;
            d[k] = Math.min(255, d[k] * (0.32 + 0.68 * rG) * shadeLift);
            d[k + 1] = Math.min(255, d[k + 1] * (0.32 + 0.68 * gG) * shadeLift);
            d[k + 2] = Math.min(255, d[k + 2] * (0.32 + 0.68 * bG) * shadeLift);
          }
          pCtx.putImageData(img, 0, 0);
        }

        const tris = delaunay2D(validIds, mhUvPts, PATCH);
        const leftEyePoly = LEFT_EYE_LOOP.map((i) => mhUvPts[i]).filter(([u]) => u > 0);
        const rightEyePoly = RIGHT_EYE_LOOP.map((i) => mhUvPts[i]).filter(([u]) => u > 0);
        const mouthPoly = INNER_MOUTH_LOOP.map((i) => mhUvPts[i]).filter(([u]) => u > 0);

        const patchCanvas = document.createElement('canvas');
        patchCanvas.width = patchCanvas.height = PATCH;
        const patchCtx = patchCanvas.getContext('2d')!;

        for (const [ia, ib, ic] of tris) {
          const [du0, dv0] = mhUvPts[ia];
          const [du1, dv1] = mhUvPts[ib];
          const [du2, dv2] = mhUvPts[ic];
          const cu = (du0 + du1 + du2) / 3;
          const cv = (dv0 + dv1 + dv2) / 3;

          // Keep VRM 3D movable eyes + animated inner mouth clean
          if (leftEyePoly.length >= 6 && pointInPolygon(cu, cv, leftEyePoly)) continue;
          if (rightEyePoly.length >= 6 && pointInPolygon(cu, cv, rightEyePoly)) continue;
          if (mouthPoly.length >= 6 && pointInPolygon(cu, cv, mouthPoly)) continue;

          // Skip excessively stretched UV triangles crossing seams
          const maxEdge = Math.max(
            Math.hypot(du1 - du0, dv1 - dv0),
            Math.hypot(du2 - du1, dv2 - dv1),
            Math.hypot(du0 - du2, dv0 - dv2)
          );
          if (maxEdge > PATCH * 0.16) continue;

          warpTexturedTriangle(
            patchCtx,
            photoHarm,
            theirs.raw[ia].x * photo.width,
            theirs.raw[ia].y * photo.height,
            theirs.raw[ib].x * photo.width,
            theirs.raw[ib].y * photo.height,
            theirs.raw[ic].x * photo.width,
            theirs.raw[ic].y * photo.height,
            du0,
            dv0,
            du1,
            dv1,
            du2,
            dv2
          );
        }

        // Feather face patch edges smoothly into base UV skin while keeping eyebrows/cheeks/jaw crisp
        const ovalPts = FACE_OVAL_LOOP.map((i) => mhUvPts[i]).filter(([u]) => u > 0);
        if (ovalPts.length >= 16) {
          // Gentle edge-preserving unsharp pass restores fine brow/lash/lip texture crispness after triangle warp
          try {
            const srcImg = patchCtx.getImageData(0, 0, PATCH, PATCH);
            const srcData = srcImg.data;
            const copy = new Uint8ClampedArray(srcData);
            const stride = PATCH * 4;
            for (let y = 1; y < PATCH - 1; y++) {
              for (let x = 1; x < PATCH - 1; x++) {
                const i = y * stride + x * 4;
                if (copy[i + 3] < 200) continue;
                for (let c = 0; c < 3; c++) {
                  const avg =
                    (copy[i - 4 + c] + copy[i + 4 + c] + copy[i - stride + c] + copy[i + stride + c]) * 0.25;
                  const diff = copy[i + c] - avg;
                  if (Math.abs(diff) > 3 && Math.abs(diff) < 38) {
                    srcData[i + c] = Math.max(0, Math.min(255, Math.round(copy[i + c] + diff * 0.26)));
                  }
                }
              }
            }
            patchCtx.putImageData(srcImg, 0, 0);
          } catch {
            // proceed without sharpening if canvas memory is constrained
          }

          const ocx = ovalPts.reduce((s, [u]) => s + u, 0) / ovalPts.length;
          const ocy = ovalPts.reduce((s, [, v]) => s + v, 0) / ovalPts.length;
          const maskC = document.createElement('canvas');
          maskC.width = maskC.height = PATCH;
          const mCtx = maskC.getContext('2d')!;
          mCtx.filter = 'blur(16px)';
          mCtx.fillStyle = '#ffffff';
          mCtx.beginPath();
          ovalPts.forEach(([u, v], idx) => {
            const su = ocx + (u - ocx) * 0.89;
            const sv = ocy + (v - ocy) * 0.86;
            if (idx === 0) mCtx.moveTo(su, sv);
            else mCtx.lineTo(su, sv);
          });
          mCtx.closePath();
          mCtx.fill();
          mCtx.filter = 'none';

          patchCtx.globalCompositeOperation = 'destination-in';
          patchCtx.drawImage(maskC, 0, 0);
          patchCtx.globalCompositeOperation = 'source-over';
        }

        const webpUrl = patchCanvas.toDataURL('image/webp', 0.94);
        facePhotoPatchUrl = webpUrl.startsWith('data:image/webp')
          ? webpUrl
          : patchCanvas.toDataURL('image/png');
      }
    }
  } finally {
    rig.dispose();
  }

  let hairColorHex = baseSpec.hairColorHex;
  if (pc.hair) {
    hairColorHex = rgbToHex([
      toSRGB(Math.min(1, toLinear(pc.hair[0]))),
      toSRGB(Math.min(1, toLinear(pc.hair[1]))),
      toSRGB(Math.min(1, toLinear(pc.hair[2]))),
    ]);
  }

  let hairStyle = baseSpec.hairStyle;
  if (baseSpec.genderPresentation === 'feminine') {
    hairStyle = pc.hairBesideNeck ? 'long_flowing' : hairStyle;
  }

  let referencePhotoUrl: string | undefined;
  try {
    const thumbMax = 224;
    const scale = Math.min(1, thumbMax / Math.max(photo.width, photo.height));
    const tw = Math.max(48, Math.round(photo.width * scale));
    const th = Math.max(48, Math.round(photo.height * scale));
    const tCanvas = document.createElement('canvas');
    tCanvas.width = tw;
    tCanvas.height = th;
    tCanvas.getContext('2d')!.drawImage(photo, 0, 0, tw, th);
    referencePhotoUrl = tCanvas.toDataURL('image/jpeg', 0.82);
  } catch {
    referencePhotoUrl = undefined;
  }

  const specPatch: Partial<CharacterAppearanceSpec> = {
    skinToneHex,
    skinShadowHex,
    eyeColorHex,
    hairColorHex,
    hairStyle,
    ...(pc.inferredStubble !== undefined ? { stubbleAmount: pc.inferredStubble } : {}),
    faceModifiers,
    ...(facePhotoPatchUrl ? { facePhotoPatchUrl } : {}),
    ...(referencePhotoUrl ? { referencePhotoUrl } : {}),
    lockedFromPhoto: true,
  };

  const result: PhotoFitResult = {
    specPatch,
    detectedYawDeg: Math.round(theirs.yawDeg),
    usedFacePatch: Boolean(facePhotoPatchUrl),
    summary: `Matched 3D facial shape, skin tone (${skinToneHex}), eye & hair color${
      facePhotoPatchUrl ? ' + facial skin texture projection' : ''
    }.`,
  };
  if (photoFitCache.size >= 6) {
    const oldest = photoFitCache.keys().next().value;
    if (oldest) photoFitCache.delete(oldest);
  }
  photoFitCache.set(cacheKey, result);
  return result;
}
