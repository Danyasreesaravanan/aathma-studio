import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin } from '@pixiv/three-vrm';
import type {
  CharacterAppearanceSpec,
  EmotionCategory,
  VideoInputPayload,
} from './types';

// ---------------------------------------------------------------------------
// Types for MakeHuman Web Asset Bundles & VRM 1.0 Serialization
// ---------------------------------------------------------------------------

type LayoutEntry = [offset: number, count: number, kind: 'f' | 'I' | 'h' | 'H', flag?: string];

interface MacroPart {
  lowest: number;
  highest: number;
  low?: string;
  high?: string;
}

interface SparseTarget {
  idx: Uint32Array;
  d: Int16Array;
}

interface BaseJson {
  vertexCount: number;
  unitsPerMeter: number;
  layout: Record<string, LayoutEntry>;
}

interface MacrosJson {
  quant: number;
  macro: {
    macrotargets: Record<string, { parts: MacroPart[] }>;
  };
  targets: Record<string, number>;
  layout: Record<string, LayoutEntry>;
  more?: {
    file: string;
    layout: Record<string, LayoutEntry>;
  };
}

interface ModifiersJson {
  modifiers: Array<{ id: string; decr?: string[]; incr?: string[] }>;
  targets: Record<string, number>;
  layout: Record<string, LayoutEntry>;
}

interface FacesJson {
  quant: number;
  targets: Record<string, number>;
  layout: Record<string, LayoutEntry>;
  expressions: Record<string, Array<[string, number]>>;
}

interface RigBoneDef {
  name: string;
  parent: number;
  head: { cube?: string; mean?: number[] };
  tail: { cube?: string; mean?: number[] };
}

interface RigJson {
  bones: RigBoneDef[];
  cubes: Record<string, number[]>;
  humanoid: Record<string, string>;
  layout: Record<string, LayoutEntry>;
}

interface IndexItemDef {
  id: string;
  label: string;
  skirt?: boolean;
  paint?: { amount: number };
}

interface AssetIndexJson {
  categories: Record<string, { items: IndexItemDef[] }>;
  always: string[];
  skins: Record<string, { texture: string; swatch: [number, number, number] }>;
  eyeColors: Record<string, string>;
  masks: string[];
}

interface ItemJson {
  vertexCount: number;
  cutout?: boolean;
  texture?: string;
  scale: Record<'x' | 'y' | 'z', [number, number, number] | null>;
  layout: Record<string, LayoutEntry>;
}

interface LoadedItem {
  id: string;
  info: ItemJson;
  source: Uint32Array;
  uv: Float32Array;
  indices: Uint32Array;
  refs: Uint32Array;
  weights: Float32Array;
  offsets: Float32Array;
  hides: Uint32Array;
  skin: { joints: Uint16Array; weights: Float32Array };
  faceShapes: Record<string, Float32Array>;
}

export interface LoadedHumanBase {
  assetBaseUrl: string;
  N: number;
  index: AssetIndexJson;
  rig: RigJson;
  targets: Record<string, SparseTarget>;
  ensureMoreMacros: () => Promise<void>;
  faceShapes: Record<string, Float32Array>;
  modifiers: ModifiersJson['modifiers'];
  expressions: FacesJson['expressions'];
  unitsPerMeter: number;
  macro: MacrosJson['macro'];
  quant: number;
  rest: Float32Array;
  body: { source: Uint32Array; uv: Float32Array; indices: Uint32Array };
  joints: Uint16Array;
  weights: Float32Array;
}

export interface HumanRecipe {
  signature: string;
  name: string;
  body: {
    gender: number;
    age: number;
    muscle: number;
    weight: number;
    race: { african: number; asian: number; caucasian: number };
  };
  skin: { tone: number; color: string | null };
  face: Record<string, number>;
  eyes: string;
  hair: { style: string; color: string };
  eyebrows: string;
  eyebrowHeight: number;
  stubbleAmount: number;
  glasses: string | null;
  hat: string | null;
  beard: string | null;
  moustache: string | null;
  outfit: string | null;
  top: string | null;
  bottom: string | null;
  shoes: string;
  lipTint: { amount: number; color: string };
  garmentTintHex: string | null;
  secondaryTintHex: string | null;
  facePhotoPatchUrl?: string;
  heightScale: number;
}

// ---------------------------------------------------------------------------
// Constants & Caches
// ---------------------------------------------------------------------------

const SKIRT_ITEM_IDS = new Set([
  'toigo_camisole_dress_with_full_skirt',
  'toigo_halter_dress_midi',
  'toigo_long_full_skirt',
  'mindfront_kimono',
]);

const RECOLORABLE_GARMENTS = new Set([
  'toigo_camisole_dress_with_full_skirt',
  'toigo_halter_dress_midi',
  'toigo_long_full_skirt',
  'toigo_bodice-style_top',
  'toigo_basic_tucked_t-shirt',
  'toigo_fisherman_sweater',
  'namuhekam_male_polo_shirt',
  'toigo_harem_pants',
  'mindfront_kimono',
]);

const VERIFIED_EYE_KEYS = ['brown', 'brownlight', 'green', 'bluegreen', 'blue'] as const;

const INFLATE: Record<string, number> = {
  top: 0.05,
  outfit: 0.03,
  bottom: 0.02,
  hat: 0.02,
  beard: 0.008,
  moustache: 0.008,
};

const TONGUE_TINT = 0x7a5a5a;

const baseCache = new Map<string, Promise<LoadedHumanBase>>();
const itemCache = new Map<string, Promise<LoadedItem>>();
const bitmapCache = new Map<string, Promise<ImageBitmap>>();
const glbBufferCache = new Map<string, Promise<ArrayBuffer>>();

// ---------------------------------------------------------------------------
// Low-level Binary, Fetch & Canvas Helpers
// ---------------------------------------------------------------------------

function typedView(buffer: ArrayBuffer, entry: LayoutEntry): Float32Array | Uint32Array | Int16Array | Uint16Array {
  const [offset, count, kind] = entry;
  switch (kind) {
    case 'f':
      return new Float32Array(buffer, offset, count);
    case 'I':
      return new Uint32Array(buffer, offset, count);
    case 'h':
      return new Int16Array(buffer, offset, count);
    case 'H':
      return new Uint16Array(buffer, offset, count);
  }
}

async function fetchRetry(url: string, tries = 3): Promise<Response> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return r;
      throw new Error(`HTTP ${r.status} fetching ${url}`);
    } catch (err) {
      if (i >= tries) throw err;
      await new Promise((res) => setTimeout(res, 200 * i));
    }
  }
}

async function fetchBin(url: string): Promise<ArrayBuffer> {
  const bytes = await (await fetchRetry(`${url}.gz`)).arrayBuffer();
  const head = new Uint8Array(bytes, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return bytes;
  return new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer();
}

function unplane(buffer: ArrayBuffer, layout: Record<string, LayoutEntry>): ArrayBuffer {
  for (const [offset, count, , flag] of Object.values(layout)) {
    if (flag !== 'planes' && flag !== 'xyz') continue;
    const u8 = new Uint8Array(buffer, offset, count * 2);
    const copy = u8.slice();
    if (flag === 'planes') {
      for (let i = 0; i < count; i++) {
        u8[i * 2] = copy[i];
        u8[i * 2 + 1] = copy[count + i];
      }
    } else {
      const n = count / 3;
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < n; i++) {
          const from = k * n + i;
          const to = (i * 3 + k) * 2;
          u8[to] = copy[from];
          u8[to + 1] = copy[count + from];
        }
      }
    }
  }
  return buffer;
}

function sparseTarget(buffer: ArrayBuffer, layout: Record<string, LayoutEntry>, name: string): SparseTarget {
  const gaps = typedView(buffer, layout[`${name}:g`]) as Uint16Array;
  const idx = new Uint32Array(gaps.length);
  for (let i = 0, v = -1; i < gaps.length; i++) {
    v += gaps[i];
    idx[i] = v;
  }
  return {
    idx,
    d: typedView(buffer, layout[`${name}:d`]) as Int16Array,
  };
}

function createCanvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function get2dContext(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  willReadFrequently = false
): OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { willReadFrequently }) as
    | OffscreenCanvasRenderingContext2D
    | CanvasRenderingContext2D
    | null;
  if (!ctx) throw new Error('2D canvas context unavailable for avatar composition.');
  return ctx;
}

async function canvasToBytes(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/png',
  quality = 0.88
): Promise<Uint8Array> {
  if ('convertToBlob' in canvas && typeof canvas.convertToBlob === 'function') {
    const blob = await canvas.convertToBlob({ type: mimeType, quality });
    return new Uint8Array(await blob.arrayBuffer());
  }
  const htmlCanvas = canvas as HTMLCanvasElement;
  const blob = await new Promise<Blob>((resolve, reject) => {
    htmlCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Canvas toBlob failed.'))),
      mimeType,
      quality
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function loadBitmap(url: string): Promise<ImageBitmap> {
  if (url.startsWith('data:')) {
    return fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b));
  }
  const existing = bitmapCache.get(url);
  if (existing) return existing;
  const job = fetchRetry(url)
    .then((r) => r.blob())
    .then((b) => createImageBitmap(b));
  job.catch(() => bitmapCache.delete(url));
  bitmapCache.set(url, job);
  return job;
}

// ---------------------------------------------------------------------------
// Base Mesh Loading, Morphing, Rig Fitting & Skinning
// ---------------------------------------------------------------------------

export function loadHumanAssetBase(rawBaseUrl = '/human-assets/'): Promise<LoadedHumanBase> {
  const assetBaseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`;
  const cached = baseCache.get(assetBaseUrl);
  if (cached) return cached;

  const job = (async (): Promise<LoadedHumanBase> => {
    const getJSON = <T>(p: string): Promise<T> => fetchRetry(assetBaseUrl + p).then((r) => r.json() as Promise<T>);
    const getBin = (p: string) => fetchBin(assetBaseUrl + p);

    const [baseInfo, baseBin, macroInfo, macroBin, index, rig, skinBin, faceInfo, faceBin, modInfo, modBin] =
      await Promise.all([
        getJSON<BaseJson>('base.json'),
        getBin('base.bin'),
        getJSON<MacrosJson>('macros.json'),
        getBin('macros.bin'),
        getJSON<AssetIndexJson>('index.json'),
        getJSON<RigJson>('rig.json'),
        getBin('skin.bin'),
        getJSON<FacesJson>('faces.json'),
        getBin('faces.bin'),
        getJSON<ModifiersJson>('modifiers.json'),
        getBin('modifiers.bin'),
      ]);

    const N = baseInfo.vertexCount;
    for (const [bin, layout] of [
      [baseBin, baseInfo.layout],
      [macroBin, macroInfo.layout],
      [skinBin, rig.layout],
      [faceBin, faceInfo.layout],
      [modBin, modInfo.layout],
    ] as Array<[ArrayBuffer, Record<string, LayoutEntry>]>) {
      unplane(bin, layout);
    }

    const targets: Record<string, SparseTarget> = {};
    for (const name of Object.keys(macroInfo.targets)) {
      if (macroInfo.layout[`${name}:g`]) {
        targets[name] = sparseTarget(macroBin, macroInfo.layout, name);
      }
    }
    for (const name of Object.keys(modInfo.targets)) {
      targets[name] = sparseTarget(modBin, modInfo.layout, name);
    }

    const faceShapes: Record<string, Float32Array> = {};
    for (const name of Object.keys(faceInfo.targets)) {
      const { idx, d } = sparseTarget(faceBin, faceInfo.layout, name);
      const dense = new Float32Array(N * 3);
      const s = faceInfo.quant / baseInfo.unitsPerMeter;
      for (let i = 0; i < idx.length; i++) {
        for (let k = 0; k < 3; k++) {
          dense[idx[i] * 3 + k] = d[i * 3 + k] * s;
        }
      }
      faceShapes[name] = dense;
    }

    let morePromise: Promise<void> | null = null;
    const ensureMoreMacros = (): Promise<void> => {
      if (!macroInfo.more) return Promise.resolve();
      if (!morePromise) {
        const moreMeta = macroInfo.more;
        morePromise = fetchBin(assetBaseUrl + moreMeta.file)
          .then((bin) => {
            unplane(bin, moreMeta.layout);
            for (const name of Object.keys(macroInfo.targets)) {
              if (moreMeta.layout[`${name}:g`]) {
                targets[name] = sparseTarget(bin, moreMeta.layout, name);
              }
            }
          })
          .catch((err) => {
            morePromise = null;
            throw err;
          });
      }
      return morePromise;
    };

    return {
      assetBaseUrl,
      N,
      index,
      rig,
      targets,
      ensureMoreMacros,
      faceShapes,
      modifiers: modInfo.modifiers,
      expressions: faceInfo.expressions,
      unitsPerMeter: baseInfo.unitsPerMeter,
      macro: macroInfo.macro,
      quant: macroInfo.quant,
      rest: typedView(baseBin, baseInfo.layout.positions) as Float32Array,
      body: {
        source: typedView(baseBin, baseInfo.layout.source) as Uint32Array,
        uv: typedView(baseBin, baseInfo.layout.uv) as Float32Array,
        indices: typedView(baseBin, baseInfo.layout.indices) as Uint32Array,
      },
      joints: typedView(skinBin, rig.layout.joints) as Uint16Array,
      weights: typedView(skinBin, rig.layout.weights) as Float32Array,
    };
  })();

  job.catch(() => baseCache.delete(assetBaseUrl));
  baseCache.set(assetBaseUrl, job);
  return job;
}

function macroComponents(
  base: LoadedHumanBase,
  name: string,
  value: number
): Array<[string, number]> {
  const out: Array<[string, number]> = [];
  const def = base.macro.macrotargets[name];
  if (!def) return out;
  for (const p of def.parts) {
    if (value > p.lowest && value < p.highest) {
      const pct = (value - p.lowest) / (p.highest - p.lowest);
      if (p.low) out.push([p.low, 1 - pct]);
      if (p.high) out.push([p.high, pct]);
    }
  }
  return out;
}

export function morphBody(
  base: LoadedHumanBase,
  body: HumanRecipe['body'],
  face: Record<string, number> = {}
): Float32Array {
  const out = new Float32Array(base.N * 3);
  out.set(base.rest);

  const c: Record<'gender' | 'age' | 'muscle' | 'weight', Array<[string, number]>> = {
    gender: macroComponents(base, 'gender', body.gender),
    age: macroComponents(base, 'age', body.age),
    muscle: macroComponents(base, 'muscle', body.muscle),
    weight: macroComponents(base, 'weight', body.weight),
  };

  const race = body.race;
  const sum = race.african + race.asian + race.caucasian || 1;
  const stack: Array<[string, number]> = [];

  for (const [r, rw] of Object.entries(race)) {
    if (rw / sum <= 0.0001) continue;
    for (const [a, aw] of c.age) {
      for (const [g, gw] of c.gender) {
        stack.push([`${r}-${g}-${a}`, (rw / sum) * gw * aw]);
      }
    }
  }
  for (const [g, gw] of c.gender) {
    for (const [a, aw] of c.age) {
      for (const [mu, mw] of c.muscle) {
        for (const [we, ww] of c.weight) {
          stack.push([`universal-${g}-${a}-${mu}-${we}`, gw * aw * mw * ww]);
        }
      }
    }
  }
  for (const mod of base.modifiers) {
    const val = face[mod.id] ?? 0;
    if (Math.abs(val) <= 0.001) continue;
    const targets = val < 0 ? mod.decr : mod.incr;
    const cl = Math.min(1, Math.abs(val));
    for (const t of targets ?? []) {
      stack.push([t, cl]);
    }
  }

  for (const [name, w] of stack) {
    if (w <= 0.01) continue;
    const tgt = base.targets[name];
    if (!tgt) continue;
    const { idx, d } = tgt;
    const s = w * base.quant;
    for (let i = 0; i < idx.length; i++) {
      const v = idx[i] * 3;
      out[v] += d[i * 3] * s;
      out[v + 1] += d[i * 3 + 1] * s;
      out[v + 2] += d[i * 3 + 2] * s;
    }
  }
  return out;
}

function itemSkin(
  baseJoints: Uint16Array,
  baseWeights: Float32Array,
  refs: Uint32Array,
  refWeights: Float32Array
): { joints: Uint16Array; weights: Float32Array } {
  const n = refs.length / 3;
  const joints = new Uint16Array(n * 4);
  const weights = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const acc = new Map<number, number>();
    for (let r = 0; r < 3; r++) {
      const w = refWeights[v * 3 + r];
      const b = refs[v * 3 + r];
      if (!w) continue;
      for (let k = 0; k < 4; k++) {
        const bw = baseWeights[b * 4 + k];
        if (!bw) continue;
        const j = baseJoints[b * 4 + k];
        acc.set(j, (acc.get(j) ?? 0) + bw * w);
      }
    }
    const top = [...acc]
      .filter(([, w]) => w > 0.001)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const total = top.reduce((s, [, w]) => s + w, 0) || 1;
    top.forEach(([j, w], k) => {
      joints[v * 4 + k] = j;
      weights[v * 4 + k] = w / total;
    });
    if (!top.length) weights[v * 4] = 1;
  }
  return { joints, weights };
}

function itemDeltas(baseDelta: Float32Array, refs: Uint32Array, refWeights: Float32Array): Float32Array {
  const n = refs.length / 3;
  const out = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    for (let r = 0; r < 3; r++) {
      const w = refWeights[v * 3 + r];
      const b = refs[v * 3 + r] * 3;
      if (w) {
        for (let k = 0; k < 3; k++) {
          out[v * 3 + k] += w * baseDelta[b + k];
        }
      }
    }
  }
  return out;
}

export function loadItem(base: LoadedHumanBase, id: string): Promise<LoadedItem> {
  const cacheKey = `${base.assetBaseUrl}::${id}`;
  const existing = itemCache.get(cacheKey);
  if (existing) return existing;

  const job = (async (): Promise<LoadedItem> => {
    const [info, bin] = await Promise.all([
      fetchRetry(`${base.assetBaseUrl}items/${id}.json`).then((r) => r.json() as Promise<ItemJson>),
      fetchBin(`${base.assetBaseUrl}items/${id}.bin`),
    ]);
    const L = info.layout;
    unplane(bin, L);
    const refs = typedView(bin, L.refs) as Uint32Array;
    const weights = typedView(bin, L.weights) as Float32Array;
    const faceShapes: Record<string, Float32Array> = {};
    for (const [k, d] of Object.entries(base.faceShapes)) {
      faceShapes[k] = itemDeltas(d, refs, weights);
    }
    return {
      id,
      info,
      source: typedView(bin, L.source) as Uint32Array,
      uv: typedView(bin, L.uv) as Float32Array,
      indices: typedView(bin, L.indices) as Uint32Array,
      refs,
      weights,
      offsets: typedView(bin, L.offsets) as Float32Array,
      hides: typedView(bin, L.delete) as Uint32Array,
      skin: itemSkin(base.joints, base.weights, refs, weights),
      faceShapes,
    };
  })();

  job.catch(() => itemCache.delete(cacheKey));
  itemCache.set(cacheKey, job);
  return job;
}

export function fitItem(item: LoadedItem, current: Float32Array): Float32Array {
  const out = new Float32Array(item.info.vertexCount * 3);
  const sc = item.info.scale;
  const axisScale = (axis: 'x' | 'y' | 'z', k: number): number => {
    const cfg = sc[axis];
    if (!cfg) return 1;
    const denom = cfg[2] || 1;
    return Math.abs(current[cfg[0] * 3 + k] - current[cfg[1] * 3 + k]) / denom;
  };
  const s: [number, number, number] = [axisScale('x', 0), axisScale('y', 1), axisScale('z', 2)];
  const { refs, weights: w, offsets: o } = item;
  for (let i = 0; i < item.info.vertexCount; i++) {
    const r0 = refs[i * 3] * 3;
    const r1 = refs[i * 3 + 1] * 3;
    const r2 = refs[i * 3 + 2] * 3;
    const w0 = w[i * 3];
    const w1 = w[i * 3 + 1];
    const w2 = w[i * 3 + 2];
    for (let k = 0; k < 3; k++) {
      out[i * 3 + k] =
        w0 * current[r0 + k] + w1 * current[r1 + k] + w2 * current[r2 + k] + o[i * 3 + k] * s[k];
    }
  }
  return out;
}

export function smoothNormals(positions: Float32Array, source: Uint32Array, indices: Uint32Array): Float32Array {
  const acc = new Float32Array(positions.length);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    const ia = source[indices[i]] * 3;
    const ib = source[indices[i + 1]] * 3;
    const ic = source[indices[i + 2]] * 3;
    a.fromArray(positions, ia);
    b.fromArray(positions, ib).sub(a);
    c.fromArray(positions, ic).sub(a);
    b.cross(c);
    for (const v of [ia, ib, ic]) {
      acc[v] += b.x;
      acc[v + 1] += b.y;
      acc[v + 2] += b.z;
    }
  }
  for (let v = 0; v < acc.length; v += 3) {
    const l = Math.hypot(acc[v], acc[v + 1], acc[v + 2]);
    if (l > 0) {
      acc[v] /= l;
      acc[v + 1] /= l;
      acc[v + 2] /= l;
    } else {
      acc[v + 1] = 1;
    }
  }
  return acc;
}

export function visibleBodyIndices(base: LoadedHumanBase, items: LoadedItem[]): Uint32Array {
  const hidden = new Uint8Array(base.N);
  for (const it of items) {
    for (let i = 0; i < it.hides.length; i++) {
      hidden[it.hides[i]] = 1;
    }
  }
  const { source, indices } = base.body;
  const out: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    if (!hidden[source[a]] && !hidden[source[b]] && !hidden[source[c]]) {
      out.push(a, b, c);
    }
  }
  return new Uint32Array(out);
}

export function raiseAlongSkin(
  fitted: Float32Array,
  item: LoadedItem,
  bodyNormals: Float32Array,
  h: number
): void {
  if (!h) return;
  const { refs, weights } = item;
  for (let v = 0; v < item.info.vertexCount; v++) {
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let k = 0; k < 3; k++) {
      const w = weights[v * 3 + k];
      const r = refs[v * 3 + k] * 3;
      nx += w * bodyNormals[r];
      ny += w * bodyNormals[r + 1];
      nz += w * bodyNormals[r + 2];
    }
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    const tx = -ny * nx;
    const ty = 1 - ny * ny;
    const tz = -ny * nz;
    const tl = Math.hypot(tx, ty, tz) || 1;
    fitted[v * 3] += (h * tx) / tl;
    fitted[v * 3 + 1] += (h * ty) / tl;
    fitted[v * 3 + 2] += (h * tz) / tl;
  }
}

function inflateGarment(fitted: Float32Array, item: LoadedItem, d: number): void {
  if (!d) return;
  const n = smoothNormals(fitted, item.source, item.indices);
  for (let i = 0; i < fitted.length; i++) {
    fitted[i] += n[i] * d;
  }
}

function tuckBottomUnderTop(bottomFitted: Float32Array, bottomItem: LoadedItem, topFitted: Float32Array): void {
  let hem = Infinity;
  for (let i = 1; i < topFitted.length; i += 3) {
    hem = Math.min(hem, topFitted[i]);
  }
  hem += 0.05;
  const n = smoothNormals(bottomFitted, bottomItem.source, bottomItem.indices);
  for (let v = 0; v < bottomFitted.length / 3; v++) {
    const t = Math.min(1, Math.max(0, (bottomFitted[v * 3 + 1] - hem) / 0.15));
    if (t > 0) {
      const kScale = 0.1 * t * t * (3 - 2 * t);
      for (let k = 0; k < 3; k++) {
        bottomFitted[v * 3 + k] -= n[v * 3 + k] * kScale;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rigging, Skirt Draping, Hair Spring Chains & VRM 1.0 Assembly
// ---------------------------------------------------------------------------

interface ExportBone {
  name: string;
  parent: number;
  head: THREE.Vector3;
}

function rigPoint(rig: RigJson, current: Float32Array, end: RigBoneDef['head']): THREE.Vector3 {
  const list = end.cube ? rig.cubes[end.cube] : (end.mean ?? []);
  const p = new THREE.Vector3();
  for (const i of list) {
    p.x += current[i * 3];
    p.y += current[i * 3 + 1];
    p.z += current[i * 3 + 2];
  }
  return list.length ? p.divideScalar(list.length) : p;
}

function fitRig(rig: RigJson, current: Float32Array): { heads: THREE.Vector3[]; tails: THREE.Vector3[] } {
  return {
    heads: rig.bones.map((b) => rigPoint(rig, current, b.head)),
    tails: rig.bones.map((b) => rigPoint(rig, current, b.tail)),
  };
}

function tPoseMatrices(rig: RigJson, heads: THREE.Vector3[], tails: THREE.Vector3[]): THREE.Matrix4[] {
  const matrices = rig.bones.map(() => new THREE.Matrix4());
  const byName = Object.fromEntries(rig.bones.map((b, i) => [b.name, i]));
  for (const [side, sign] of [['l', 1], ['r', -1]] as Array<[string, number]>) {
    for (const part of ['upperarm', 'lowerarm', 'hand']) {
      const i = byName[`${part}_${side}`];
      const h = heads[i].clone().applyMatrix4(matrices[i]);
      const t = tails[i].clone().applyMatrix4(matrices[i]);
      const q = new THREE.Quaternion().setFromUnitVectors(
        t.sub(h).normalize(),
        new THREE.Vector3(sign, 0, 0)
      );
      const turn = new THREE.Matrix4()
        .makeTranslation(h.x, h.y, h.z)
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
        .multiply(new THREE.Matrix4().makeTranslation(-h.x, -h.y, -h.z));
      const moved = rig.bones.map(() => false);
      rig.bones.forEach((b, j) => {
        moved[j] = j === i || (b.parent >= 0 && moved[b.parent]);
      });
      moved.forEach((m, j) => {
        if (m) matrices[j].premultiply(turn);
      });
    }
  }
  return matrices;
}

function skinPositions(
  positions: Float32Array,
  joints: Uint16Array,
  weights: Float32Array,
  matrices: THREE.Matrix4[]
): Float32Array {
  const out = new Float32Array(positions.length);
  const elems = matrices.map((m) => m.elements);
  for (let v = 0; v < positions.length / 3; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    const z = positions[v * 3 + 2];
    let ox = 0;
    let oy = 0;
    let oz = 0;
    for (let k = 0; k < 4; k++) {
      const w = weights[v * 4 + k];
      if (!w) continue;
      const m = elems[joints[v * 4 + k]];
      ox += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      oy += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      oz += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    out[v * 3] = ox;
    out[v * 3 + 1] = oy;
    out[v * 3 + 2] = oz;
  }
  return out;
}

function smoothStepRange(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function skirtSkin(params: {
  bones: ExportBone[];
  positions: Float32Array;
  joints: Uint16Array;
  weights: Float32Array;
}): { joints: Uint16Array; weights: Float32Array } {
  const { bones, positions, joints, weights } = params;
  const at = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const L = bones[at.thigh_l].head;
  const R = bones[at.thigh_r].head;
  const hipY = (L.y + R.y) / 2;
  const cx = (L.x + R.x) / 2;
  const toLeft = Math.sign(L.x - cx) || 1;
  const top = hipY + 0.06;
  const mid = hipY + 0.01;
  const low = hipY - 0.07;
  const kneeY = (bones[at.calf_l].head.y + bones[at.calf_r].head.y) / 2;

  let lowest = Infinity;
  for (let v = 1; v < positions.length; v += 3) lowest = Math.min(lowest, positions[v]);
  const long = lowest < kneeY - 0.25;
  const shin = (y: number) =>
    long ? smoothStepRange(kneeY - 0.05, kneeY - 0.2, y) : 0.5 * smoothStepRange(kneeY + 0.1, kneeY - 0.02, y);

  const J = new Uint16Array(joints);
  const W = new Float32Array(weights);
  const arm = new Set(
    bones.flatMap((b, i) => (/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(b.name) ? [i] : []))
  );

  for (let v = 0; v < positions.length / 3; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    if (y >= top) continue;
    let onArm = 0;
    for (let k = 0; k < 4; k++) if (arm.has(J[v * 4 + k])) onArm += W[v * 4 + k];
    if (onArm > 0.3) continue;

    const a = smoothStepRange(top, mid, y);
    const leg = smoothStepRange(mid, low, y);
    const left = smoothStepRange(-0.05, 0.05, (x - cx) * toLeft);
    const mix = new Map<number, number>();
    for (let k = 0; k < 4; k++) {
      if (W[v * 4 + k] > 0) mix.set(J[v * 4 + k], (1 - a) * W[v * 4 + k]);
    }
    const c = shin(y);
    const entries: Array<[number, number]> = [
      [at.pelvis, 1 - leg],
      [at.thigh_l, leg * left * (1 - c)],
      [at.thigh_r, leg * (1 - left) * (1 - c)],
      [at.calf_l, leg * left * c],
      [at.calf_r, leg * (1 - left) * c],
    ];
    for (const [bone, w] of entries) {
      mix.set(bone, (mix.get(bone) ?? 0) + a * w);
    }
    const best = [...mix]
      .filter(([, w]) => w > 0.001)
      .sort((p, q) => q[1] - p[1])
      .slice(0, 4);
    const total = best.reduce((t, [, w]) => t + w, 0) || 1;
    for (let k = 0; k < 4; k++) {
      J[v * 4 + k] = best[k]?.[0] ?? 0;
      W[v * 4 + k] = best[k] ? best[k][1] / total : 0;
    }
  }
  return { joints: J, weights: W };
}

interface SpringChain {
  sector: number;
  angle: number;
  step: number;
  segments: number;
  joints: THREE.Vector3[];
  first: number;
}

interface SpringCollider {
  bone: string;
  shape:
    | { sphere: { offset: number[]; radius: number } }
    | { capsule: { offset: number[]; radius: number; tail: number[] } };
}

function addHairSprings(params: {
  bones: ExportBone[];
  hair: { positions: Float32Array; joints: Uint16Array; weights: Float32Array };
  body: { positions: Float32Array; ids: number[] };
}): {
  joints: Uint16Array;
  weights: Float32Array;
  springBone: { colliders: SpringCollider[]; chains: SpringChain[] };
} | null {
  const SECTORS = 8;
  const RAMP = 0.05;
  const SEGMENT = 0.07;
  const angleOf = (x: number, z: number) => Math.atan2(x, z);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

  const { bones, hair, body } = params;
  const byName = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  if (!('head' in byName) || !('eye_l' in byName)) return null;
  const eyeY = (bones[byName.eye_l].head.y + bones[byName.eye_r].head.y) / 2;
  const P = hair.positions;
  const n = P.length / 3;
  if (!n) return null;

  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    if (P[i * 3 + 1] > eyeY) {
      x0 = Math.min(x0, P[i * 3]);
      x1 = Math.max(x1, P[i * 3]);
      z0 = Math.min(z0, P[i * 3 + 2]);
      z1 = Math.max(z1, P[i * 3 + 2]);
    }
  }
  if (!isFinite(x0)) return null;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const yStart = eyeY - 0.05;

  const sectorOf = (i: number) =>
    ((Math.round(angleOf(P[i * 3] - cx, P[i * 3 + 2] - cz) / ((2 * Math.PI) / SECTORS)) % SECTORS) + SECTORS) %
    SECTORS;
  const members: number[][] = Array.from({ length: SECTORS }, () => []);
  for (let i = 0; i < n; i++) {
    if (P[i * 3 + 1] < yStart) members[sectorOf(i)].push(i);
  }

  const chains: SpringChain[] = [];
  for (let s = 0; s < SECTORS; s++) {
    const list = members[s];
    if (list.length < 30) continue;
    let low = Infinity;
    for (const i of list) low = Math.min(low, P[i * 3 + 1]);
    const length = yStart - low;
    if (length < 0.06) continue;
    const segments = Math.max(2, Math.min(5, Math.round(length / SEGMENT)));
    const step = length / segments;
    const jointsList: THREE.Vector3[] = [];
    let mx = 0;
    let mz = 0;
    for (const i of list) {
      mx += P[i * 3];
      mz += P[i * 3 + 2];
    }
    let last = new THREE.Vector3(mx / list.length, yStart, mz / list.length);
    for (let k = 0; k <= segments; k++) {
      const y = yStart - k * step;
      let sx = 0;
      let sz = 0;
      let c = 0;
      for (const i of list) {
        if (Math.abs(P[i * 3 + 1] - y) <= step / 2) {
          sx += P[i * 3];
          sz += P[i * 3 + 2];
          c++;
        }
      }
      const p = c ? new THREE.Vector3(sx / c, y, sz / c) : new THREE.Vector3(last.x, y, last.z);
      jointsList.push(p);
      last = p;
    }
    chains.push({
      sector: s,
      angle: (s * 2 * Math.PI) / SECTORS,
      step,
      segments,
      joints: jointsList,
      first: 0,
    });
  }
  if (!chains.length) return null;

  for (const c of chains) {
    c.first = bones.length;
    c.joints.forEach((p, k) => {
      bones.push({
        name: `hair_${c.sector}_${k}`,
        parent: k ? bones.length - 1 : byName.head,
        head: p,
      });
    });
  }

  chains.sort((a, b) => wrap(a.angle) - wrap(b.angle));
  const joints = new Uint16Array(hair.joints);
  const weights = new Float32Array(hair.weights);

  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1];
    if (y >= yStart) continue;
    const phi = angleOf(P[i * 3] - cx, P[i * 3 + 2] - cz);
    let best: Array<[SpringChain, number]> | null = null;
    for (let a = 0; a < chains.length; a++) {
      const A = chains[a];
      const B = chains[(a + 1) % chains.length];
      const gap =
        chains.length === 1
          ? 0
          : ((wrap(B.angle - A.angle) + 2 * Math.PI) % (2 * Math.PI)) || 2 * Math.PI;
      const into = (wrap(phi - A.angle) + 2 * Math.PI) % (2 * Math.PI);
      if (gap > 0 && gap <= Math.PI * 0.56 && into <= gap) {
        best = [
          [A, 1 - into / gap],
          [B, into / gap],
        ];
        break;
      }
    }
    if (!best) {
      const near = chains.reduce((m, c) =>
        Math.abs(wrap(phi - c.angle)) < Math.abs(wrap(phi - m.angle)) ? c : m
      );
      best = [[near, 1]];
    }
    const s = Math.min(1, (yStart - y) / RAMP);
    const mix = new Map<number, number>();
    for (let k = 0; k < 4; k++) {
      if (weights[i * 4 + k] > 0) mix.set(joints[i * 4 + k], (1 - s) * weights[i * 4 + k]);
    }
    for (const [c, cw] of best) {
      const a = Math.max(0, (yStart - y) / c.step - 0.5);
      const k0 = Math.min(c.segments - 1, Math.floor(a));
      const k1 = Math.min(c.segments - 1, k0 + 1);
      const f = Math.min(1, a - Math.floor(a));
      for (const [k, w] of [
        [k0, 1 - f],
        [k1, f],
      ]) {
        mix.set(c.first + k, (mix.get(c.first + k) ?? 0) + s * cw * w);
      }
    }
    const top = [...mix]
      .filter(([, w]) => w > 0.001)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const total = top.reduce((t, [, w]) => t + w, 0) || 1;
    for (let k = 0; k < 4; k++) {
      joints[i * 4 + k] = top[k]?.[0] ?? 0;
      weights[i * 4 + k] = top[k] ? top[k][1] / total : 0;
    }
  }

  // Build head/neck/torso/upperarm colliders so long hair flows over shoulders naturally
  const B = body.positions;
  const ids = body.ids;
  const slice = (y: number, half: number, maxX: number) => {
    let z0s = Infinity;
    let z1s = -Infinity;
    let x1s = 0;
    for (const v of ids) {
      const x = B[v * 3];
      const yy = B[v * 3 + 1];
      const z = B[v * 3 + 2];
      if (Math.abs(yy - y) > half || Math.abs(x) > maxX) continue;
      z0s = Math.min(z0s, z);
      z1s = Math.max(z1s, z);
      x1s = Math.max(x1s, Math.abs(x));
    }
    return isFinite(z0s) ? { r: (z1s - z0s) / 2, z: (z1s + z0s) / 2, w: x1s } : null;
  };
  const at = (name: string) => bones[byName[name]].head;
  const local = (name: string, p: THREE.Vector3) => [p.x - at(name).x, p.y - at(name).y, p.z - at(name).z];
  const colliders: SpringCollider[] = [];
  const head = slice(eyeY + 0.02, 0.01, 0.2);
  if (head) {
    colliders.push({
      bone: 'head',
      shape: {
        sphere: {
          offset: local('head', new THREE.Vector3(cx, eyeY + 0.01, cz)),
          radius: 0.85 * Math.min(head.w, head.r),
        },
      },
    });
  }
  const neckTop = at('head');
  const neckLow = at('neck_01');
  const neck = slice((neckTop.y + neckLow.y) / 2, 0.01, 0.1);
  if (neck) {
    colliders.push({
      bone: 'neck_01',
      shape: {
        capsule: {
          offset: local('neck_01', new THREE.Vector3(0, neckLow.y, neck.z)),
          radius: 0.8 * neck.r,
          tail: local('neck_01', new THREE.Vector3(0, neckTop.y, neck.z)),
        },
      },
    });
  }
  const shoulder = Math.abs(at('upperarm_l').x);
  for (const name of ['spine_03', 'spine_02']) {
    const y = at(name).y + (name === 'spine_03' ? 0.06 : 0.04);
    const s = slice(y, 0.015, 0.12);
    if (!s) continue;
    const r = 0.85 * s.r;
    const w = Math.max(0.01, shoulder - r);
    colliders.push({
      bone: name,
      shape: {
        capsule: {
          offset: local(name, new THREE.Vector3(-w, y, s.z)),
          radius: r,
          tail: local(name, new THREE.Vector3(w, y, s.z)),
        },
      },
    });
  }
  for (const side of ['l', 'r']) {
    const a = at(`upperarm_${side}`);
    const b = at(`lowerarm_${side}`);
    colliders.push({
      bone: `upperarm_${side}`,
      shape: {
        capsule: {
          offset: [0, 0, 0],
          radius: 0.045,
          tail: [b.x - a.x, b.y - a.y, b.z - a.z],
        },
      },
    });
  }

  return { joints, weights, springBone: { colliders, chains } };
}

function springBoneExtension(
  bones: ExportBone[],
  sb: { colliders: SpringCollider[]; chains: SpringChain[] }
) {
  const byName = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const settings = {
    hitRadius: 0.02,
    stiffness: 1.45,
    gravityPower: 0.28,
    gravityDir: [0, -1, 0],
    dragForce: 0.65,
  };
  return {
    specVersion: '1.0',
    colliders: sb.colliders.map((c) => ({ node: byName[c.bone], shape: c.shape })),
    colliderGroups: [{ name: 'body', colliders: sb.colliders.map((_, i) => i) }],
    springs: sb.chains.map((c) => ({
      name: `hair_${c.sector}`,
      colliderGroups: [0],
      joints: c.joints.map((_, k) => ({ node: c.first + k, ...settings })),
    })),
  };
}

// ---------------------------------------------------------------------------
// GLB / VRM 1.0 Binary Writer
// ---------------------------------------------------------------------------

const GLTF_FLOAT = 5126;
const GLTF_UINT = 5125;
const GLTF_USHORT = 5123;

interface VrmMeshInput {
  name: string;
  positions: Float32Array;
  normals: Float32Array;
  source: Uint32Array;
  uv: Float32Array;
  indices: Uint32Array;
  joints: Uint16Array;
  weights: Float32Array;
  image: { bytes: Uint8Array; mimeType: string } | null;
  color: number[];
  tint?: number[] | null;
  alpha: 'OPAQUE' | 'MASK';
  alphaCutoff?: number;
  roughness?: number;
  metallic?: number;
  doubleSided: boolean;
  morphs?: Record<string, Float32Array>;
  targetNames?: string[];
  node?: number;
}

class GlbBuilder {
  json: Record<string, unknown>;
  parts: Uint8Array[] = [];
  length = 0;

  constructor(json: Record<string, unknown>) {
    this.json = json;
  }

  view(bytes: ArrayBufferView, target?: number): number {
    const pad = (4 - (this.length % 4)) % 4;
    if (pad) {
      this.parts.push(new Uint8Array(pad));
      this.length += pad;
    }
    const u8 = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.parts.push(u8);
    const v: Record<string, number> = {
      buffer: 0,
      byteOffset: this.length,
      byteLength: u8.byteLength,
    };
    if (target) v.target = target;
    this.length += u8.byteLength;
    return (this.json.bufferViews as unknown[]).push(v) - 1;
  }

  accessor(
    array: Float32Array | Uint32Array | Uint16Array,
    type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4',
    componentType: number,
    opts: { target?: number; minmax?: boolean } = {}
  ): number {
    const sizeMap = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const size = sizeMap[type];
    const acc: Record<string, unknown> = {
      bufferView: this.view(array, opts.target),
      componentType,
      count: array.length / size,
      type,
    };
    if (opts.minmax) {
      const min = Array<number>(size).fill(Infinity);
      const max = Array<number>(size).fill(-Infinity);
      for (let i = 0; i < array.length; i++) {
        const k = i % size;
        min[k] = Math.min(min[k], array[i]);
        max[k] = Math.max(max[k], array[i]);
      }
      acc.min = min;
      acc.max = max;
    }
    return (this.json.accessors as unknown[]).push(acc) - 1;
  }

  sparseVec3(count: number, indices: Uint32Array, values: Float32Array): number {
    const hasZeros = indices.length < count;
    const min = [0, 1, 2].map((k) => {
      let m = hasZeros ? 0 : Infinity;
      for (let i = k; i < values.length; i += 3) m = Math.min(m, values[i]);
      return m;
    });
    const max = [0, 1, 2].map((k) => {
      let m = hasZeros ? 0 : -Infinity;
      for (let i = k; i < values.length; i += 3) m = Math.max(m, values[i]);
      return m;
    });
    return (
      (this.json.accessors as unknown[]).push({
        componentType: GLTF_FLOAT,
        count,
        type: 'VEC3',
        min,
        max,
        sparse: {
          count: indices.length,
          indices: { bufferView: this.view(indices), componentType: GLTF_UINT },
          values: { bufferView: this.view(values) },
        },
      }) - 1
    );
  }

  toArrayBuffer(): ArrayBuffer {
    this.json.buffers = [{ byteLength: this.length }];
    const jsonBytes = new TextEncoder().encode(JSON.stringify(this.json));
    const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
    const binPad = (4 - (this.length % 4)) % 4;
    const jsonLen = jsonBytes.length + jsonPad;
    const binLen = this.length + binPad;
    const total = 12 + 8 + jsonLen + 8 + binLen;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546c67, true);
    dv.setUint32(4, 2, true);
    dv.setUint32(8, total, true);
    dv.setUint32(12, jsonLen, true);
    dv.setUint32(16, 0x4e4f534a, true);
    out.set(jsonBytes, 20);
    out.fill(0x20, 20 + jsonBytes.length, 20 + jsonLen);
    let at = 20 + jsonLen;
    dv.setUint32(at, binLen, true);
    dv.setUint32(at + 4, 0x004e4942, true);
    at += 8;
    for (const p of this.parts) {
      out.set(p, at);
      at += p.byteLength;
    }
    return out.buffer;
  }
}

function writeVRM(params: {
  bones: ExportBone[];
  humanoid: Record<string, string>;
  meshes: VrmMeshInput[];
  expressions: Record<string, Array<[string, number]>>;
  springBone: ReturnType<typeof springBoneExtension> | null;
}): ArrayBuffer {
  const { bones, humanoid, meshes, expressions, springBone } = params;
  const nodes: Array<Record<string, unknown>> = [];
  const scenes = [{ nodes: [] as number[] }];
  const json: Record<string, unknown> = {
    asset: { version: '2.0', generator: 'VidanHumanEngine' },
    extensionsUsed: ['VRMC_vrm'],
    scene: 0,
    scenes,
    nodes,
    meshes: [] as unknown[],
    materials: [] as unknown[],
    textures: [] as unknown[],
    images: [] as unknown[],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
    skins: [] as unknown[],
    accessors: [] as unknown[],
    bufferViews: [] as unknown[],
  };
  const glb = new GlbBuilder(json);

  bones.forEach((b) => {
    const p = b.parent >= 0 ? bones[b.parent].head : new THREE.Vector3();
    nodes.push({
      name: b.name,
      translation: [b.head.x - p.x, b.head.y - p.y, b.head.z - p.z],
    });
  });
  bones.forEach((b, i) => {
    if (b.parent >= 0) {
      const children = (nodes[b.parent].children as number[] | undefined) ?? [];
      children.push(i);
      nodes[b.parent].children = children;
    }
  });
  const ibm = new Float32Array(bones.length * 16);
  bones.forEach((b, i) =>
    ibm.set(new THREE.Matrix4().makeTranslation(-b.head.x, -b.head.y, -b.head.z).elements, i * 16)
  );
  const root = bones.findIndex((b) => b.parent < 0);
  (json.skins as unknown[]).push({
    joints: bones.map((_, i) => i),
    inverseBindMatrices: glb.accessor(ibm, 'MAT4', GLTF_FLOAT),
    skeleton: root,
  });
  scenes[0].nodes.push(root);

  for (const m of meshes) {
    const n = m.source.length;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const jnt = new Uint16Array(n * 4);
    const wgt = new Float32Array(n * 4);
    for (let r = 0; r < n; r++) {
      const s = m.source[r];
      for (let k = 0; k < 3; k++) {
        pos[r * 3 + k] = m.positions[s * 3 + k];
        nor[r * 3 + k] = m.normals[s * 3 + k];
      }
      for (let k = 0; k < 4; k++) {
        jnt[r * 4 + k] = m.joints[s * 4 + k];
        wgt[r * 4 + k] = m.weights[s * 4 + k];
      }
      uv[r * 2] = m.uv[r * 2];
      uv[r * 2 + 1] = 1 - m.uv[r * 2 + 1];
    }

    const material: Record<string, unknown> = {
      name: m.name,
      doubleSided: m.doubleSided,
      alphaMode: m.alpha,
      pbrMetallicRoughness: {
        metallicFactor: m.metallic ?? 0,
        roughnessFactor: m.roughness ?? 0.68,
      },
    };
    const pbr = material.pbrMetallicRoughness as Record<string, unknown>;
    if (m.alpha === 'MASK') material.alphaCutoff = m.alphaCutoff ?? 0.5;
    if (m.image) {
      const imgIdx =
        (json.images as unknown[]).push({
          bufferView: glb.view(m.image.bytes),
          mimeType: m.image.mimeType,
          name: m.name,
        }) - 1;
      const texIdx = (json.textures as unknown[]).push({ source: imgIdx, sampler: 0 }) - 1;
      pbr.baseColorTexture = { index: texIdx };
      if (m.tint) pbr.baseColorFactor = m.tint;
    } else if (m.color) {
      pbr.baseColorFactor = m.color;
    }
    const materialIndex = (json.materials as unknown[]).push(material) - 1;

    const primitive: Record<string, unknown> = {
      attributes: {
        POSITION: glb.accessor(pos, 'VEC3', GLTF_FLOAT, { target: 34962, minmax: true }),
        NORMAL: glb.accessor(nor, 'VEC3', GLTF_FLOAT, { target: 34962 }),
        TEXCOORD_0: glb.accessor(uv, 'VEC2', GLTF_FLOAT, { target: 34962 }),
        JOINTS_0: glb.accessor(jnt, 'VEC4', GLTF_USHORT, { target: 34962 }),
        WEIGHTS_0: glb.accessor(wgt, 'VEC4', GLTF_FLOAT, { target: 34962 }),
      },
      indices: glb.accessor(new Uint32Array(m.indices), 'SCALAR', GLTF_UINT, { target: 34963 }),
      material: materialIndex,
    };

    m.targetNames = [];
    for (const [name, deltas] of Object.entries(m.morphs ?? {})) {
      const idx: number[] = [];
      const val: number[] = [];
      for (let r = 0; r < n; r++) {
        const s = m.source[r] * 3;
        const x = deltas[s];
        const y = deltas[s + 1];
        const z = deltas[s + 2];
        if (Math.abs(x) > 1e-6 || Math.abs(y) > 1e-6 || Math.abs(z) > 1e-6) {
          idx.push(r);
          val.push(x, y, z);
        }
      }
      if (!idx.length) continue;
      const targets = (primitive.targets as Array<Record<string, number>> | undefined) ?? [];
      targets.push({
        POSITION: glb.sparseVec3(n, new Uint32Array(idx), new Float32Array(val)),
      });
      primitive.targets = targets;
      m.targetNames.push(name);
    }

    const meshDef: Record<string, unknown> = { name: m.name, primitives: [primitive] };
    if (m.targetNames.length) {
      meshDef.weights = m.targetNames.map(() => 0);
      meshDef.extras = { targetNames: m.targetNames };
    }
    const meshIdx = (json.meshes as unknown[]).push(meshDef) - 1;
    m.node = nodes.push({ name: m.name, mesh: meshIdx, skin: 0 }) - 1;
    scenes[0].nodes.push(m.node);
  }

  const VRM_NAMES: Record<string, string> = { blink_left: 'blinkLeft', blink_right: 'blinkRight' };
  const preset: Record<string, unknown> = {};
  for (const [name, binds] of Object.entries(expressions)) {
    const morphTargetBinds: Array<{ node: number; index: number; weight: number }> = [];
    for (const [shape, weight] of binds) {
      for (const m of meshes) {
        const index = (m.targetNames ?? []).indexOf(shape);
        if (index >= 0 && m.node !== undefined) {
          morphTargetBinds.push({ node: m.node, index, weight });
        }
      }
    }
    preset[VRM_NAMES[name] ?? name] = {
      isBinary: false,
      overrideBlink: 'none',
      overrideLookAt: 'none',
      overrideMouth: 'none',
      morphTargetBinds,
    };
  }

  const humanBones: Record<string, { node: number }> = {};
  const byName = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  for (const [vrmBone, ours] of Object.entries(humanoid)) {
    if (ours in byName) humanBones[vrmBone] = { node: byName[ours] };
  }

  const vrm: Record<string, unknown> = {
    specVersion: '1.0',
    meta: {
      name: 'Vidan Human Character',
      version: '1',
      authors: ['Vidan Studio'],
      licenseUrl: 'https://vrm.dev/licenses/1.0/',
      avatarPermission: 'everyone',
      commercialUsage: 'corporation',
      creditNotation: 'unnecessary',
    },
    humanoid: { humanBones },
    expressions: { preset },
  };

  if (humanBones.leftEye && humanBones.rightEye && humanBones.head) {
    const eyes = [humanoid.leftEye, humanoid.rightEye].map((n) => bones[byName[n]].head);
    const head = bones[byName[humanoid.head]].head;
    const mid = eyes[0].clone().add(eyes[1]).multiplyScalar(0.5).sub(head);
    vrm.lookAt = {
      type: 'bone',
      offsetFromHeadBone: [mid.x, mid.y, mid.z],
      rangeMapHorizontalInner: { inputMaxValue: 40, outputScale: 22 },
      rangeMapHorizontalOuter: { inputMaxValue: 40, outputScale: 25 },
      rangeMapVerticalDown: { inputMaxValue: 30, outputScale: 15 },
      rangeMapVerticalUp: { inputMaxValue: 30, outputScale: 12 },
    };
  }

  json.extensions = { VRMC_vrm: vrm };
  if (springBone) {
    (json.extensions as Record<string, unknown>).VRMC_springBone = springBone;
    (json.extensionsUsed as string[]).push('VRMC_springBone');
  }
  return glb.toArrayBuffer();
}

// ---------------------------------------------------------------------------
// Texture Painting, Hair Recoloring & Garment Tinting
// ---------------------------------------------------------------------------

const maskCanvasCache = new Map<string, Promise<OffscreenCanvas | HTMLCanvasElement>>();
const beardShadeCache = new Map<string, Promise<OffscreenCanvas | HTMLCanvasElement>>();

function loadAlphaMask(assetBaseUrl: string, name: string): Promise<OffscreenCanvas | HTMLCanvasElement> {
  const key = `${assetBaseUrl}::${name}`;
  const existing = maskCanvasCache.get(key);
  if (existing) return existing;
  const job = (async () => {
    const img = await loadBitmap(`${assetBaseUrl}masks/mask_${name}.png`);
    const c = createCanvas(img.width, img.height);
    const ctx = get2dContext(c, true);
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i + 3] = data.data[i];
      data.data[i] = data.data[i + 1] = data.data[i + 2] = 255;
    }
    ctx.putImageData(data, 0, 0);
    return c;
  })();
  maskCanvasCache.set(key, job);
  return job;
}

function loadBeardShade(assetBaseUrl: string): Promise<OffscreenCanvas | HTMLCanvasElement> {
  const existing = beardShadeCache.get(assetBaseUrl);
  if (existing) return existing;
  const job = (async () => {
    const img = await loadBitmap(`${assetBaseUrl}masks/mask_beard.png`);
    const c = createCanvas(img.width, img.height);
    const ctx = get2dContext(c, true);
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.round(255 * Math.min(1, 0.45 + (0.75 * d[i]) / 255));
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    return c;
  })();
  beardShadeCache.set(assetBaseUrl, job);
  return job;
}

function skinBucket(age: number): 'young' | 'middleage' | 'old' {
  const years =
    age < 0.1875
      ? 1 + (age / 0.1875) * 10
      : age < 0.5
        ? 11 + ((age - 0.1875) / 0.3125) * 14
        : 25 + ((age - 0.5) / 0.5) * 65;
  return years < 38 ? 'young' : years < 60 ? 'middleage' : 'old';
}

function skinGender(gender: number): 'male' | 'female' {
  return gender >= 0.5 ? 'male' : 'female';
}

export async function paintSkinBaseToCanvas(
  base: LoadedHumanBase,
  canvas: OffscreenCanvas | HTMLCanvasElement,
  age: number,
  gender: number,
  skinTone: number,
  targetSkinHex?: string | null
): Promise<void> {
  const S = canvas.width;
  const ctx = get2dContext(canvas);
  const bucket = skinBucket(age);
  const g = skinGender(gender);
  const light = base.index.skins[`${bucket}_caucasian_${g}`];
  const dark = base.index.skins[`${bucket}_african_${g}`];

  const [lightImg, darkImg] = await Promise.all([
    loadBitmap(`${base.assetBaseUrl}textures/view/${light.texture}`),
    loadBitmap(`${base.assetBaseUrl}textures/view/${dark.texture}`),
  ]);

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(lightImg, 0, 0, S, S);
  ctx.globalAlpha = skinTone;
  ctx.drawImage(darkImg, 0, 0, S, S);

  // Warm soft-light bridge prevents ashy midtones on South Asian / caramel complexions
  const warm = Math.sin(Math.PI * skinTone) * 0.45;
  if (warm > 0.005) {
    ctx.globalAlpha = warm;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = '#c07548';
    ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (targetSkinHex) {
    // Gently align neck, ears & body undertone to the uploaded portrait complexion
    ctx.globalAlpha = 0.28;
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = targetSkinHex;
    ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

async function paintSkinTexture(base: LoadedHumanBase, recipe: HumanRecipe): Promise<{ bytes: Uint8Array; mimeType: string }> {
  const S = 2048;
  const canvas = createCanvas(S, S);
  const layer = createCanvas(S, S);
  const ctx = get2dContext(canvas);
  const lctx = get2dContext(layer);

  await paintSkinBaseToCanvas(
    base,
    canvas,
    recipe.body.age,
    recipe.body.gender,
    recipe.skin.tone,
    recipe.skin.color
  );

  if (recipe.facePhotoPatchUrl) {
    try {
      const faceBitmap = await loadBitmap(recipe.facePhotoPatchUrl);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.96;
      ctx.drawImage(faceBitmap, 0, 0, S, S);
      ctx.globalAlpha = 1;
    } catch (err) {
      console.warn('[HumanAvatar] Failed to blend photo face patch cleanly:', err);
    }
  }

  if (recipe.stubbleAmount > 0.02) {
    const [beardMask, beardShading] = await Promise.all([
      loadAlphaMask(base.assetBaseUrl, 'beard'),
      loadBeardShade(base.assetBaseUrl),
    ]);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, S, S);
    lctx.drawImage(beardMask, 0, 0, S, S);
    lctx.globalCompositeOperation = 'source-in';
    lctx.fillStyle = recipe.hair.color;
    lctx.fillRect(0, 0, S, S);
    lctx.globalCompositeOperation = 'multiply';
    lctx.drawImage(beardShading, 0, 0, S, S);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(beardMask, 0, 0, S, S);
    ctx.globalAlpha = recipe.stubbleAmount;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = recipe.stubbleAmount * 0.3;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(layer, 0, 0);
  }

  if (recipe.lipTint.amount > 0.02) {
    const lipsMask = await loadAlphaMask(base.assetBaseUrl, 'lips');
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, S, S);
    lctx.drawImage(lipsMask, 0, 0, S, S);
    lctx.globalCompositeOperation = 'source-in';
    lctx.fillStyle = recipe.lipTint.color;
    lctx.fillRect(0, 0, S, S);
    ctx.globalAlpha = recipe.lipTint.amount;
    ctx.globalCompositeOperation = 'color';
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = recipe.lipTint.amount * 0.45;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(layer, 0, 0);
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const bytes = await canvasToBytes(canvas, 'image/jpeg', 0.92);
  return { bytes, mimeType: 'image/jpeg' };
}

async function encodeItemTexture(
  assetBaseUrl: string,
  file: string,
  opts: { cutout: boolean; recolorHex?: string | null; hairScale?: number; garmentStrength?: number }
): Promise<{ bytes: Uint8Array; mimeType: string }> {
  const bitmap = await loadBitmap(`${assetBaseUrl}textures/view/${file}`);
  const maxSize = opts.cutout ? 768 : 1024;
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(64, Math.round(bitmap.width * scale));
  const h = Math.max(64, Math.round(bitmap.height * scale));
  const canvas = createCanvas(w, h);
  const ctx = get2dContext(canvas, Boolean(opts.recolorHex));
  ctx.drawImage(bitmap, 0, 0, w, h);

  if (opts.recolorHex && opts.hairScale !== undefined) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const src = imgData.data;
    const target = new THREE.Color(opts.recolorHex).multiplyScalar(opts.hairScale);
    const tr = Math.pow(target.r, 1 / 2.2) * 255;
    const tg = Math.pow(target.g, 1 / 2.2) * 255;
    const tb = Math.pow(target.b, 1 / 2.2) * 255;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < src.length; i += 4) {
      if (src[i + 3] > 128) {
        sum += 0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2];
        count++;
      }
    }
    const mean = sum / Math.max(count, 1) || 1;
    for (let i = 0; i < src.length; i += 4) {
      const lum = (0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]) / mean;
      const l = Math.max(0.32, Math.min(1.18, Math.pow(lum, 0.85)));
      src[i] = Math.min(255, tr * l);
      src[i + 1] = Math.min(255, tg * l);
      src[i + 2] = Math.min(255, tb * l);
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (opts.recolorHex && opts.garmentStrength) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const src = imgData.data;
    const target = new THREE.Color(opts.recolorHex);
    const tr = Math.pow(target.r, 1 / 2.2) * 255;
    const tg = Math.pow(target.g, 1 / 2.2) * 255;
    const tb = Math.pow(target.b, 1 / 2.2) * 255;
    const mix = Math.min(0.75, Math.max(0.15, opts.garmentStrength));
    for (let i = 0; i < src.length; i += 4) {
      const l = Math.min(1.25, (0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]) / 185);
      src[i] = Math.min(255, src[i] * (1 - mix) + tr * l * mix);
      src[i + 1] = Math.min(255, src[i + 1] * (1 - mix) + tg * l * mix);
      src[i + 2] = Math.min(255, src[i + 2] * (1 - mix) + tb * l * mix);
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const mimeType: 'image/jpeg' | 'image/png' = opts.cutout ? 'image/png' : 'image/jpeg';
  const bytes = await canvasToBytes(canvas, mimeType, 0.86);
  return { bytes, mimeType };
}

// ---------------------------------------------------------------------------
// Semantic Recipe Builder (Spec + Relationship -> Diverse Real Human Recipe)
// ---------------------------------------------------------------------------

function colorLuma(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
}

function closestEyeKey(hex: string): (typeof VERIFIED_EYE_KEYS)[number] {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.s < 0.18 || hsl.l < 0.26) return 'brown';
  if (hsl.h > 0.48 && hsl.h < 0.72) return 'blue';
  if (hsl.h >= 0.35 && hsl.h <= 0.48) return 'bluegreen';
  if (hsl.h > 0.2 && hsl.h < 0.35) return 'green';
  return hsl.l > 0.45 ? 'brownlight' : 'brown';
}

export function ageYearsToMakeHumanSlider(years: number): number {
  const y = Math.min(90, Math.max(2, years));
  if (y < 11) return ((y - 1) / 10) * 0.1875;
  if (y < 25) return 0.1875 + ((y - 11) / 14) * 0.3125;
  return Math.min(1, 0.5 + ((y - 25) / 65) * 0.5);
}

export function skinToneFromHex(hex: string): number {
  const luma = colorLuma(hex);
  return Math.min(0.8, Math.max(0.12, 0.92 - luma * 0.92));
}

function quickStringHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function buildHumanRecipeFromSpec(params: {
  spec: CharacterAppearanceSpec;
  input: VideoInputPayload;
  isSameGenderPair: boolean;
  primaryEmotion: EmotionCategory;
}): HumanRecipe {
  const { spec, input, isSameGenderPair, primaryEmotion } = params;
  const rel = `${input.relationship} ${input.relationshipCategory}`.toLowerCase();
  const occasion = `${input.occasion} ${input.occasionCategory} ${input.purpose} ${input.purposeCategory}`.toLowerCase();

  const isFeminine = spec.genderPresentation === 'feminine';
  const isNeutral = spec.genderPresentation === 'neutral';
  const gender = isFeminine ? 0.08 : isNeutral ? 0.42 : 0.92;

  let age = 0.5;
  const muscle = isFeminine ? 0.32 : 0.55;
  const isParentRole =
    spec.role === 'recipient' &&
    /\b(mother|father|mom|dad|amma|appa|teacher|guru|mentor|elder|grandma|grandpa)\b/.test(rel);
  const isChildRole =
    spec.role === 'recipient' && /\b(son|daughter|child|kid)\b/.test(rel);

  if (typeof spec.ageYears === 'number' && Number.isFinite(spec.ageYears)) {
    age = ageYearsToMakeHumanSlider(spec.ageYears);
  } else if (isParentRole || spec.ageScale >= 1.04) {
    age = 0.68;
  } else if (isChildRole || spec.ageScale < 0.85) {
    age = 0.29;
  } else if (spec.role === 'sender' && /\b(daughter|son)\b/.test(rel)) {
    age = 0.46;
  }

  const skinTone = skinToneFromHex(spec.skinToneHex);
  const race = {
    asian: 0.42,
    caucasian: Math.max(0.12, 0.42 - skinTone * 0.22),
    african: 0.14 + skinTone * 0.22,
  };

  // Hair selection: map explicit hairStyle presets cleanly to bundled MakeHuman assets
  let hairStyle = 'short02';
  switch (spec.hairStyle) {
    case 'long_flowing':
      hairStyle = 'long01';
      break;
    case 'braided_waves':
      hairStyle = 'braid01';
      break;
    case 'ponytail_chic':
      hairStyle = 'ponytail01';
      break;
    case 'curly_bob':
      hairStyle = 'toigo_curled_under_bob';
      break;
    case 'blunt_bob_bangs':
      hairStyle = 'toigo_blunt_bob_with_bangs';
      break;
    case 'straight_bangs':
      hairStyle = 'cortu_straight_bangs';
      break;
    case 'inverted_bob':
      hairStyle = 'toigo_inverted_bob';
      break;
    case 'sleek_bob':
      hairStyle = 'bob02';
      break;
    case 'afro_curls':
      hairStyle = 'afro01';
      break;
    case 'textured_crop':
      hairStyle = 'culturalibre_hair_05';
      break;
    case 'shaggy_layers':
      hairStyle = 'faydaen_hair_1';
      break;
    case 'short_tapered':
      hairStyle = isFeminine ? 'toigo_curled_under_bob' : 'short02';
      break;
    case 'side_parted':
      hairStyle = isFeminine ? 'ponytail01' : 'short04';
      break;
    case 'messy_waves':
    default:
      hairStyle = isFeminine ? 'ponytail01' : 'cortu_short_messy_hair';
      break;
  }

  // Outfit selection mapped cleanly to verified CC0 MakeHuman items
  let outfit: string | null = null;
  let top: string | null = null;
  let bottom: string | null = null;
  let shoes = isFeminine ? 'toigo_ankle_boots_female' : 'shoes02';

  const formalEvent =
    /\b(proposal|anniversary|wedding|valentine|date|marriage|engagement)\b/.test(occasion) ||
    primaryEmotion === 'love_romance';
  const festiveEvent = /\b(festival|diwali|pongal|birthday|celebration|traditional)\b/.test(occasion);

  switch (spec.outfitStyle) {
    case 'traditional_saree':
      outfit = 'mindfront_kimono';
      break;
    case 'tiered_ethnic_dress':
      outfit = 'toigo_dress_with_tiered_skirt';
      break;
    case 'lace_ruffle_dress':
      outfit = 'toigo_bodice_dress_with_lace_ruffle_skirt';
      break;
    case 'evening_gown':
      outfit = 'toigo_keyhole_neck_dress';
      break;
    case 'turtleneck_skirt':
      top = 'toigo_turtleneck_halter_top';
      bottom = 'toigo_long_full_skirt';
      break;
    case 'modern_jacket_suit':
      outfit = isFeminine ? 'female_casualsuit02' : 'male_casualsuit04';
      break;
    case 'streetwear_casual':
      top = 'toigo_fisherman_sweater';
      bottom = 'cortu_cargo_pants';
      break;
    case 'festive_sherwani':
      top = 'rehmanpolanski_viking_tunic';
      bottom = 'toigo_harem_pants';
      break;
    case 'midi_halter_dress':
      outfit = 'toigo_halter_dress_midi';
      break;
    case 'bodice_skirt':
      top = 'toigo_bodice-style_top';
      bottom = 'toigo_long_full_skirt';
      break;
    case 'female_business_suit':
      outfit = 'female_elegantsuit01';
      break;
    case 'flowing_dress':
      if (isFeminine) {
        if (isSameGenderPair && spec.role === 'recipient' && !spec.lockedFromPhoto) {
          top = 'toigo_bodice-style_top';
          bottom = 'toigo_wool_pants';
        } else {
          outfit =
            spec.role === 'recipient' || formalEvent
              ? 'toigo_camisole_dress_with_full_skirt'
              : 'toigo_halter_dress_midi';
        }
      } else {
        outfit = formalEvent ? 'male_elegantsuit01' : 'male_casualsuit01';
      }
      break;
    case 'tailored_coat':
      outfit = isFeminine
        ? 'female_elegantsuit01'
        : spec.role === 'sender' && !isParentRole && !formalEvent
          ? 'male_casualsuit01'
          : 'male_elegantsuit01';
      break;
    case 'casual_suit':
      outfit = isFeminine ? 'female_elegantsuit01' : 'male_casualsuit01';
      break;
    case 'smart_polo_pants':
      top = 'namuhekam_male_polo_shirt';
      bottom = 'toigo_wool_pants';
      break;
    case 'festive_kurta':
      if (isFeminine || festiveEvent) {
        if (isFeminine) {
          outfit = 'mindfront_kimono';
        } else {
          top = 'toigo_fisherman_sweater';
          bottom = 'toigo_harem_pants';
        }
      } else {
        top = 'toigo_fisherman_sweater';
        bottom = 'toigo_harem_pants';
      }
      break;
    case 'casual_knit':
      top = 'toigo_fisherman_sweater';
      bottom = isFeminine ? 'toigo_long_full_skirt' : 'toigo_wool_pants';
      break;
    case 'casual_tee_pants':
    case 'hoodie_casual':
    default:
      top = isFeminine && spec.role === 'sender' && !spec.lockedFromPhoto ? 'toigo_bodice-style_top' : 'toigo_basic_tucked_t-shirt';
      bottom = 'toigo_wool_pants';
      break;
  }

  const stubbleAmount =
    typeof spec.stubbleAmount === 'number'
      ? Math.max(0, Math.min(0.85, spec.stubbleAmount))
      : !isFeminine && !isNeutral && age >= 0.45
        ? isParentRole
          ? 0.55
          : spec.role === 'sender'
            ? 0.34
            : 0.25
        : 0;

  // Keep painted lip tint subtle if a photo face patch already carries authentic natural lips
  const lipTint = spec.facePhotoPatchUrl
    ? { amount: isFeminine ? 0.14 : 0.04, color: '#9e454b' }
    : isFeminine
      ? { amount: 0.3, color: '#9e454b' }
      : { amount: 0.12, color: '#8c4b4e' };

  const heightScale = isFeminine
    ? 0.96
    : isParentRole
      ? 1.03
      : age < 0.35
        ? 0.92
        : 1.01;

  const eyeKey = closestEyeKey(spec.eyeColorHex);
  const hairColor = spec.hairColorHex || '#1e1916';
  const face = spec.faceModifiers ? { ...spec.faceModifiers } : {};
  const patchHash = spec.facePhotoPatchUrl ? quickStringHash(spec.facePhotoPatchUrl) : null;

  const glassesId =
    spec.eyewearStyle && spec.eyewearStyle !== 'none'
      ? spec.eyewearStyle === 'black_frames'
        ? 'spamrakuen_tbm_glasses_frames_01'
        : spec.eyewearStyle === 'red_frames'
          ? 'spamrakuen_sagerfrogs_glasses_01'
          : spec.eyewearStyle === 'half_rim'
            ? 'spamrakuen_sagerfrogs_glasses_02'
            : spec.eyewearStyle === 'rimless'
              ? 'spamrakuen_sagerfrogs_glasses_03'
              : 'toigo_round_glasses_leopard'
      : spec.hasGlasses
        ? 'spamrakuen_sagerfrogs_glasses_01'
        : null;

  const hatId =
    spec.hatStyle === 'fedora'
      ? 'fedora01'
      : spec.hatStyle === 'fedora_tilted'
        ? 'fedora_cocked'
        : spec.hatStyle === 'cloche'
          ? 'aethelraed_unraed_cloche_hat'
          : null;

  const beardId =
    spec.beardStyle === 'short_beard'
      ? 'beard_short'
      : spec.beardStyle === 'goatee'
        ? 'beard_goatee'
        : spec.beardStyle === 'stubble'
          ? 'paint_stubble'
          : null;
  const moustacheId = spec.beardStyle === 'moustache' ? 'rehmanpolanski_moustache_viking' : null;

  const coreSig = JSON.stringify({
    gender,
    age,
    muscle,
    skinTone,
    face,
    patchHash,
    eyeKey,
    hairStyle,
    hairColor,
    stubbleAmount,
    eyebrowHeight: spec.eyebrowHeight ?? (isFeminine ? 0.85 : 0.72),
    glasses: glassesId,
    hat: hatId,
    beard: beardId,
    moustache: moustacheId,
    outfit,
    top,
    bottom,
    shoes,
    tint: spec.outfitPrimaryHex,
    accent: spec.outfitAccentHex,
    heightScale,
  });

  return {
    signature: coreSig,
    name: `${spec.role}-${spec.genderPresentation}`,
    body: {
      gender,
      age,
      muscle,
      weight: isParentRole ? 0.56 : 0.48,
      race,
    },
    skin: { tone: skinTone, color: spec.lockedFromPhoto ? spec.skinToneHex : null },
    face,
    eyes: eyeKey,
    hair: { style: hairStyle, color: hairColor },
    eyebrows: 'eyebrow001',
    eyebrowHeight: spec.eyebrowHeight ?? (isFeminine ? 0.85 : 0.72),
    stubbleAmount,
    glasses: glassesId,
    hat: hatId,
    beard: beardId,
    moustache: moustacheId,
    outfit,
    top,
    bottom,
    shoes,
    lipTint,
    garmentTintHex: spec.outfitPrimaryHex,
    secondaryTintHex: spec.outfitAccentHex,
    facePhotoPatchUrl: spec.facePhotoPatchUrl,
    heightScale,
  };
}

// ---------------------------------------------------------------------------
// Public Entry: Build VRM ArrayBuffer & Load Three-VRM Humanoid
// ---------------------------------------------------------------------------

export function buildHumanVRMArrayBuffer(
  recipe: HumanRecipe,
  assetBaseUrl = '/human-assets/'
): Promise<ArrayBuffer> {
  const cacheKey = `${assetBaseUrl}::${recipe.signature}`;
  const existing = glbBufferCache.get(cacheKey);
  if (existing) {
    // Refresh LRU order on cache hit so active characters stay resident
    glbBufferCache.delete(cacheKey);
    glbBufferCache.set(cacheKey, existing);
    return existing;
  }
  if (glbBufferCache.size >= 8) {
    const oldestKey = glbBufferCache.keys().next().value;
    if (oldestKey) glbBufferCache.delete(oldestKey);
  }

  const job = (async () => {
    const base = await loadHumanAssetBase(assetBaseUrl);
    if (recipe.body.age < 0.42 || recipe.body.age > 0.58) {
      await base.ensureMoreMacros();
    }

    const current = morphBody(base, recipe.body, recipe.face);
    const bodyNormals = smoothNormals(current, base.body.source, base.body.indices);

    const slotIds: Array<[string, string]> = [
      ['eyes', 'low-poly'],
      ['eyelashes01', 'eyelashes01'],
      ['teeth_front', 'teeth_front'],
      ['tongue01', 'tongue01'],
      ['hair', recipe.hair.style],
      ['eyebrows', recipe.eyebrows],
      ['shoes', recipe.shoes],
    ];
    if (recipe.glasses) slotIds.push(['glasses', recipe.glasses]);
    if (recipe.hat) slotIds.push(['hat', recipe.hat]);
    if (recipe.beard) slotIds.push(['beard', recipe.beard]);
    if (recipe.moustache) slotIds.push(['moustache', recipe.moustache]);
    if (recipe.outfit) slotIds.push(['outfit', recipe.outfit]);
    if (recipe.top) slotIds.push(['top', recipe.top]);
    if (recipe.bottom) slotIds.push(['bottom', recipe.bottom]);

    const loadedEntries = await Promise.all(
      slotIds.map(async ([slot, id]) => {
        const item = await loadItem(base, id);
        const fitted = fitItem(item, current);
        if (slot === 'eyebrows') {
          raiseAlongSkin(fitted, item, bodyNormals, recipe.eyebrowHeight / 10);
        }
        if (INFLATE[slot]) {
          inflateGarment(fitted, item, INFLATE[slot]);
        }
        return { slot, item, fitted };
      })
    );

    const bySlot = new Map(loadedEntries.map((e) => [e.slot, e]));
    const topEntry = bySlot.get('top');
    const bottomEntry = bySlot.get('bottom');
    if (topEntry && bottomEntry) {
      tuckBottomUnderTop(bottomEntry.fitted, bottomEntry.item, topEntry.fitted);
    }

    const visBodyIndices = visibleBodyIndices(
      base,
      loadedEntries.map((e) => e.item)
    );

    const { heads, tails } = fitRig(base.rig, current);
    const matrices = tPoseMatrices(base.rig, heads, tails);
    const bodyPosed = skinPositions(current, base.joints, base.weights, matrices);

    let lowest = Infinity;
    for (let r = 0; r < base.body.source.length; r++) {
      lowest = Math.min(lowest, bodyPosed[base.body.source[r] * 3 + 1]);
    }
    const u = base.unitsPerMeter;
    const toMeters = (a: Float32Array): Float32Array => {
      const o = new Float32Array(a.length);
      for (let i = 0; i < a.length; i += 3) {
        o[i] = a[i] / u;
        o[i + 1] = (a[i + 1] - lowest) / u;
        o[i + 2] = a[i + 2] / u;
      }
      return o;
    };

    const bones: ExportBone[] = base.rig.bones.map((b, i) => {
      const h = heads[i].clone().applyMatrix4(matrices[i]);
      return {
        name: b.name,
        parent: b.parent,
        head: new THREE.Vector3(h.x / u, (h.y - lowest) / u, h.z / u),
      };
    });

    const bodyPos = toMeters(bodyPosed);
    const visibleBodyIdSet = [...new Set(base.body.source)];
    const skinImage = await paintSkinTexture(base, recipe);

    const meshes: VrmMeshInput[] = [
      {
        name: 'body',
        positions: bodyPos,
        normals: smoothNormals(bodyPos, base.body.source, visBodyIndices),
        source: base.body.source,
        uv: base.body.uv,
        indices: visBodyIndices,
        joints: base.joints,
        weights: base.weights,
        morphs: base.faceShapes,
        image: skinImage,
        color: [1, 1, 1, 1],
        alpha: 'OPAQUE',
        roughness: 0.48,
        doubleSided: false,
      },
    ];

    let springs: ReturnType<typeof addHairSprings> = null;

    const itemTextures = await Promise.all(
      loadedEntries.map(async ({ slot, item }) => {
        const texFile = slot === 'eyes' ? base.index.eyeColors[recipe.eyes] : item.info.texture;
        if (!texFile) return null;
        const cut = Boolean(item.info.cutout);
        if (slot === 'hair' || slot === 'eyebrows') {
          return encodeItemTexture(base.assetBaseUrl, texFile, {
            cutout: cut,
            recolorHex: recipe.hair.color,
            hairScale: slot === 'eyebrows' ? 0.58 : 0.72,
          });
        }
        if (slot === 'shoes') {
          return encodeItemTexture(base.assetBaseUrl, texFile, {
            cutout: cut,
            recolorHex: '#231c1a',
            garmentStrength: 0.76,
          });
        }
        if ((slot === 'top' || slot === 'outfit') && RECOLORABLE_GARMENTS.has(item.id) && recipe.garmentTintHex) {
          return encodeItemTexture(base.assetBaseUrl, texFile, {
            cutout: cut,
            recolorHex: recipe.garmentTintHex,
            garmentStrength: slot === 'outfit' ? 0.42 : 0.52,
          });
        }
        if (slot === 'bottom' && RECOLORABLE_GARMENTS.has(item.id) && recipe.secondaryTintHex) {
          return encodeItemTexture(base.assetBaseUrl, texFile, {
            cutout: cut,
            recolorHex: recipe.secondaryTintHex,
            garmentStrength: 0.4,
          });
        }
        return encodeItemTexture(base.assetBaseUrl, texFile, { cutout: cut });
      })
    );

    for (let idx = 0; idx < loadedEntries.length; idx++) {
      const { slot, item, fitted } = loadedEntries[idx];
      const pos = toMeters(skinPositions(fitted, item.skin.joints, item.skin.weights, matrices));
      let skin = item.skin;
      if (slot === 'hair') {
        springs = addHairSprings({
          bones,
          hair: { positions: pos, joints: skin.joints, weights: skin.weights },
          body: { positions: bodyPos, ids: visibleBodyIdSet },
        });
        if (springs) skin = { joints: springs.joints, weights: springs.weights };
      }
      if ((slot === 'bottom' || slot === 'outfit') && SKIRT_ITEM_IDS.has(item.id)) {
        skin = skirtSkin({
          bones,
          positions: pos,
          joints: skin.joints,
          weights: skin.weights,
        });
      }
      const cut = Boolean(item.info.cutout);
      const isMouth = slot === 'teeth_front' || slot === 'tongue01';
      const isHair = slot === 'hair';
      const isEye = slot === 'eyes';
      const meshRoughness = isEye
        ? 0.05
        : isMouth
          ? 0.20
          : isHair || slot === 'eyebrows' || slot === 'eyelashes01'
            ? 0.42
            : 0.72;
      meshes.push({
        name: isEye ? 'eyes' : item.id,
        positions: pos,
        normals: smoothNormals(pos, item.source, item.indices),
        source: item.source,
        uv: item.uv,
        indices: item.indices,
        joints: skin.joints,
        weights: skin.weights,
        morphs: item.faceShapes,
        image: itemTextures[idx],
        color: isEye ? [1, 1, 1, 1] : [0.95, 0.94, 0.91, 1],
        tint: slot === 'tongue01' ? [...new THREE.Color(TONGUE_TINT).toArray(), 1] : null,
        alpha: cut ? 'MASK' : 'OPAQUE',
        alphaCutoff: slot === 'eyebrows' || slot === 'eyelashes01' ? 0.09 : isHair ? 0.36 : 0.5,
        roughness: meshRoughness,
        doubleSided: !isMouth && !isEye,
      });
    }

    return writeVRM({
      bones,
      humanoid: base.rig.humanoid,
      meshes,
      expressions: base.expressions,
      springBone: springs ? springBoneExtension(bones, springs.springBone) : null,
    });
  })();

  job.catch(() => glbBufferCache.delete(cacheKey));
  glbBufferCache.set(cacheKey, job);
  return job;
}

let cachedSkinMicroNormal: THREE.CanvasTexture | null = null;

function getSkinMicroNormalTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return null;
  if (cachedSkinMicroNormal) return cachedSkinMicroNormal;
  try {
    const N = 256;
    const c = createCanvas(N, N);
    const ctx = get2dContext(c, true);
    const img = ctx.createImageData(N, N);
    const h = new Float32Array(N * N);
    let s = 918273;
    for (let i = 0; i < N * N; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const cellX = i % N;
      const cellY = (i / N) | 0;
      const fineNoise = ((s & 255) / 255) - 0.5;
      const poreGrid =
        Math.sin(cellX * 0.62 + Math.cos(cellY * 0.41)) *
        Math.sin(cellY * 0.64 + Math.cos(cellX * 0.39)) *
        0.45;
      h[i] = fineNoise * 0.55 + poreGrid;
    }
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const xm = (x - 1 + N) % N;
        const xp = (x + 1) % N;
        const ym = (y - 1 + N) % N;
        const yp = (y + 1) % N;
        const dx = (h[y * N + xm] - h[y * N + xp]) * 0.85;
        const dy = (h[ym * N + x] - h[yp * N + x]) * 0.85;
        const inv = 1 / Math.hypot(dx, dy, 1);
        const idx = (y * N + x) * 4;
        img.data[idx] = Math.round(((dx * inv) * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round(((dy * inv) * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round(((inv) * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c as unknown as HTMLCanvasElement);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 9);
    tex.needsUpdate = true;
    cachedSkinMicroNormal = tex;
    return tex;
  } catch {
    return null;
  }
}

function upgradePbrMaterialForRealism(
  meshName: string,
  mat: THREE.Material,
  lightweightShader = false
): THREE.Material {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
  const lower = meshName.toLowerCase();
  const isEye = lower === 'eyes';
  const isBody = lower === 'body';
  const isMouth = lower.includes('teeth') || lower.includes('tongue');
  const isHairOrBrow =
    lower.includes('eyebrow') ||
    lower.includes('eyelash') ||
    lower.includes('hair') ||
    lower.includes('braid') ||
    lower.includes('ponytail') ||
    lower.includes('bob') ||
    lower.includes('short0') ||
    lower.includes('long0') ||
    lower.includes('afro') ||
    lower.includes('beard') ||
    lower.includes('moustache');

  // Software WebGL (SwiftShader) stays 4-5x faster on single-lobe MeshStandardMaterial without anisotropy/PMREM overhead
  if (lightweightShader) {
    if (mat.map) mat.map.anisotropy = 1;
    if (isEye) {
      mat.roughness = 0.06;
      mat.metalness = 0.0;
    } else if (isBody) {
      mat.roughness = 0.49;
    } else if (isMouth) {
      mat.roughness = 0.26;
    } else if (isHairOrBrow) {
      mat.roughness = 0.56;
    } else {
      mat.roughness = 0.72;
    }
    return mat;
  }

  const phys = new THREE.MeshPhysicalMaterial({
    name: mat.name,
    color: mat.color.clone(),
    map: mat.map,
    alphaTest: mat.alphaTest,
    transparent: mat.transparent,
    opacity: mat.opacity,
    side: mat.side,
    depthWrite: mat.depthWrite,
    alphaToCoverage: mat.alphaTest > 0 && isHairOrBrow,
    roughness: mat.roughness,
    metalness: mat.metalness,
  });

  if (phys.map) {
    phys.map.anisotropy = 4;
  }

  if (isEye) {
    phys.roughness = 0.04;
    phys.metalness = 0.0;
    phys.clearcoat = 1.0;
    phys.clearcoatRoughness = 0.03;
    phys.ior = 1.42;
    phys.reflectivity = 0.95;
    phys.envMapIntensity = 1.45;
  } else if (isBody) {
    const dermalNormal = getSkinMicroNormalTexture();
    if (dermalNormal) {
      phys.normalMap = dermalNormal;
      phys.normalScale = new THREE.Vector2(0.16, 0.16);
    }
    phys.roughness = 0.48;
    phys.sheen = 0.34;
    phys.sheenRoughness = 0.68;
    phys.sheenColor = new THREE.Color('#fda4af');
    phys.clearcoat = 0.07;
    phys.clearcoatRoughness = 0.42;
    phys.envMapIntensity = 0.62;
  } else if (isMouth) {
    phys.roughness = 0.19;
    phys.clearcoat = 0.65;
    phys.clearcoatRoughness = 0.14;
    phys.envMapIntensity = 0.9;
  } else if (isHairOrBrow) {
    // Warm dark sheen avoids silver/ashy dust cast over black and dark brown hair textures
    phys.roughness = 0.54;
    phys.sheen = 0.16;
    phys.sheenRoughness = 0.66;
    phys.sheenColor = new THREE.Color('#4f3c33');
    phys.clearcoat = 0.06;
    phys.clearcoatRoughness = 0.48;
    phys.envMapIntensity = 0.36;
  } else {
    phys.roughness = 0.72;
    phys.sheen = 0.25;
    phys.sheenRoughness = 0.76;
    phys.envMapIntensity = 0.55;
  }

  mat.dispose();
  return phys;
}

export async function loadBuiltHumanVRM(
  params: {
    spec: CharacterAppearanceSpec;
    input: VideoInputPayload;
    isSameGenderPair: boolean;
    primaryEmotion: EmotionCategory;
    assetBaseUrl?: string;
    lightweightShader?: boolean;
  }
): Promise<{ vrm: VRM; recipe: HumanRecipe }> {
  const recipe = buildHumanRecipeFromSpec(params);
  const buffer = await buildHumanVRMArrayBuffer(recipe, params.assetBaseUrl ?? '/human-assets/');
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.parseAsync(buffer, '');
  const vrm = gltf.userData.vrm as VRM | undefined;
  if (!vrm) {
    throw new Error('Failed to instantiate VRM 1.0 character from generated GLB buffer.');
  }

  vrm.scene.scale.setScalar(recipe.heightScale);
  vrm.scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = !mesh.name.toLowerCase().includes('hair');
      mesh.frustumCulled = false;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) =>
          upgradePbrMaterialForRealism(mesh.name, m, Boolean(params.lightweightShader))
        );
      } else if (mesh.material) {
        mesh.material = upgradePbrMaterialForRealism(
          mesh.name,
          mesh.material,
          Boolean(params.lightweightShader)
        );
      }
    }
  });

  // Natural relaxed standing arm posture right away so raw rest doesn't flash in T-pose
  const leftArm = vrm.humanoid.getNormalizedBoneNode('leftUpperArm');
  const rightArm = vrm.humanoid.getNormalizedBoneNode('rightUpperArm');
  if (leftArm) leftArm.rotation.z = -1.24;
  if (rightArm) rightArm.rotation.z = 1.24;
  vrm.update(0);

  return { vrm, recipe };
}
