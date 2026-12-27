import * as THREE from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { loadBuiltHumanVRM } from './humanAvatarBuilder';
import type { PaletteColors } from './palettes';
import type {
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterIdentityDNA,
  CharacterVisualStyle,
  EmotionAnalysis,
  FacialExpressionType,
  LightingMood,
  SceneBeat,
  SceneVisualSettings,
  VideoInputPayload,
  VisualEnvironment,
  WeatherEffectType,
} from './types';

export interface RenderScene3DParams {
  beat: SceneBeat;
  localProgress: number;
  globalProgress: number;
  settings: SceneVisualSettings;
  dna: CharacterIdentityDNA;
  dynamic: string;
  palette: PaletteColors;
  transparentBg?: boolean;
  endingActive?: boolean;
}

export interface Scene3DSafeArea {
  minHeadTopY: number;
  maxChinY: number;
}

let lastScene3DSafeArea: Scene3DSafeArea | null = null;

export function getLastScene3DSafeArea(): Scene3DSafeArea | null {
  return lastScene3DSafeArea;
}

interface CharacterRig3D {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftEye: THREE.Object3D;
  rightEye: THREE.Object3D;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  blushLeft: THREE.Mesh;
  blushRight: THREE.Mesh;
  tearLeft: THREE.Mesh;
  tearRight: THREE.Mesh;
  hairBackGroup: THREE.Group;
  skirtMesh?: THREE.Mesh;
  baseScale: number;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  sway: number;
}

const TRACKED_VRM_BONES = [
  'hips', 'spine', 'chest', 'upperChest', 'neck', 'head',
  'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand',
  'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand',
  'leftUpperLeg', 'leftLowerLeg', 'leftFoot',
  'rightUpperLeg', 'rightLowerLeg', 'rightFoot',
] as const;

interface ActorPoseSnapshot {
  pos: THREE.Vector3;
  rotY: number;
  hipsY: number;
  bones: Record<string, THREE.Quaternion>;
}

interface PairPoseSnapshot {
  sender: ActorPoseSnapshot;
  recipient: ActorPoseSnapshot;
}

interface CameraSnapshot {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

interface WebGLStudioState {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fillLight: THREE.HemisphereLight;
  accentLight: THREE.PointLight;
  ringBoxGroup: THREE.Group;
  ringGlowLight: THREE.PointLight;
  benchGroup: THREE.Group;
  stageGroup?: THREE.Group;
  shadowFloor?: THREE.Mesh;
  contactShadowSender?: THREE.Mesh;
  contactShadowRecipient?: THREE.Mesh;
  envRT?: THREE.WebGLRenderTarget | null;
  waterPlane?: THREE.Mesh;
  senderRig?: CharacterRig3D;
  recipientRig?: CharacterRig3D;
  senderVRM?: VRM | null;
  recipientVRM?: VRM | null;
  senderLookTarget?: THREE.Object3D;
  recipientLookTarget?: THREE.Object3D;
  vrmSignature?: string;
  lastPoseTime?: number;
  lastRenderedTime?: number;
  lastBeatIdx?: number;
  beatBlendStartSec?: number;
  prevPoseSnapshot?: PairPoseSnapshot;
  curPoseSnapshot?: PairPoseSnapshot;
  prevCamSnapshot?: CameraSnapshot;
  curCamSnapshot?: CameraSnapshot;
  particles: ParticleItem[];
  fireflyOrbs: THREE.Mesh[];
  lanterns: THREE.Group[];
  skyMat?: THREE.ShaderMaterial;
  skyMesh?: THREE.Mesh;
  sunMoonMesh?: THREE.Mesh;
  sceneKey: string;
  lastWidth: number;
  lastHeight: number;
  webglUnavailable: boolean;
}

let studioState: WebGLStudioState | null = null;

function createRng(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function parseColor(hex: string, fallback = '#ffffff'): THREE.Color {
  try {
    return new THREE.Color(hex);
  } catch {
    return new THREE.Color(fallback);
  }
}

function getWebGLScale(width: number, height: number, isSoftwareGL: boolean): number {
  if (isSoftwareGL) return 0.55;
  // High fill sharpness on GPU while keeping 4K balanced for browser stability
  if (Math.max(width, height) >= 3000) return 0.72;
  if (Math.max(width, height) >= 1800) return 0.88;
  return 1.0;
}

function disposeObject3DTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (!m) continue;
      const anyM = m as unknown as Record<string, unknown>;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'emissiveMap']) {
        const tex = anyM[k] as THREE.Texture | undefined;
        if (tex && typeof tex.dispose === 'function') tex.dispose();
      }
      m.dispose();
    }
  });
}

function ensureStudio(width: number, height: number): WebGLStudioState | null {
  if (typeof document === 'undefined') return null;

  if (studioState) {
    if (studioState.webglUnavailable) return null;
    if (studioState.lastWidth !== width || studioState.lastHeight !== height) {
      const sw = studioState.canvas.dataset.sw === '1';
      const scale = getWebGLScale(width, height, sw);
      const rw = Math.max(256, Math.round(width * scale));
      const rh = Math.max(192, Math.round(height * scale));
      studioState.renderer.setSize(rw, rh, false);
      studioState.camera.aspect = width / Math.max(1, height);
      studioState.camera.updateProjectionMatrix();
      studioState.lastWidth = width;
      studioState.lastHeight = height;
    }
    return studioState;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const isAutomation = typeof navigator !== 'undefined' && navigator.webdriver === true;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });

    const gl = renderer.getContext();
    let rendererStr = '';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      rendererStr = String(
        (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || ''
      );
    } catch {
      // ignore extension lookup failure
    }
    // Judge actual software rasterizer rather than penalizing real GPU hardware under automation
    const isSoftwareGL = /swiftshader|llvmpipe|software/i.test(rendererStr) || (!rendererStr && isAutomation);
    canvas.dataset.sw = isSoftwareGL ? '1' : '0';

    const scale = getWebGLScale(width, height, isSoftwareGL);
    const rw = Math.max(256, Math.round(width * scale));
    const rh = Math.max(192, Math.round(height * scale));

    renderer.setPixelRatio(1);
    renderer.setSize(rw, rh, false);
    renderer.shadowMap.enabled = !isSoftwareGL;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 140);

    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGL) {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color('#241838');
        const cardGeo = new THREE.PlaneGeometry(5, 5);
        const keyMat = new THREE.MeshBasicMaterial({ color: '#fff7ed', side: THREE.DoubleSide });
        const keyCard = new THREE.Mesh(cardGeo, keyMat);
        keyCard.position.set(2.5, 3.6, 4.2);
        keyCard.lookAt(0, 0, 0);
        envScene.add(keyCard);
        const fillMat = new THREE.MeshBasicMaterial({ color: '#e9d5ff', side: THREE.DoubleSide });
        const fillCard = new THREE.Mesh(cardGeo, fillMat);
        fillCard.position.set(-3.2, 2.2, 1.8);
        fillCard.lookAt(0, 0, 0);
        envScene.add(fillCard);
        envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        cardGeo.dispose();
        keyMat.dispose();
        fillMat.dispose();
        pmrem.dispose();
      } catch {
        // ignore PMREM fallback on constrained contexts
      }
    }

    const fillLight = new THREE.HemisphereLight('#fff4f6', '#4a3856', isSoftwareGL ? 1.56 : 1.38);
    scene.add(fillLight);

    // Flattering ~30deg portrait key elevation prevents crushed brow shadows over eyes
    const keyLight = new THREE.DirectionalLight('#fff8f0', 2.25);
    keyLight.position.set(2.5, 3.5, 5.6);
    keyLight.castShadow = !isSoftwareGL;
    keyLight.shadow.mapSize.width = isSoftwareGL ? 512 : 1024;
    keyLight.shadow.mapSize.height = isSoftwareGL ? 512 : 1024;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -0.35;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.bias = -0.00025;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#f9a8d4', 0.86);
    rimLight.position.set(-4.2, 4.8, -4.6);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight('#fff8f2', 1.85, 16, 1.4);
    accentLight.position.set(0, 1.85, 3.2);
    scene.add(accentLight);

    const ringGlowLight = new THREE.PointLight('#fde68a', 0, 5, 1.8);
    scene.add(ringGlowLight);

    const ringBoxGroup = buildProposalRingBox();
    ringBoxGroup.visible = false;
    scene.add(ringBoxGroup);

    const benchGroup = buildRomanticBench();
    benchGroup.visible = false;
    scene.add(benchGroup);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ opacity: 0.34 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = 0.002;
    shadowFloor.receiveShadow = true;
    shadowFloor.visible = false;
    scene.add(shadowFloor);

    // Soft radial contact shadows under both actors so custom-background composites stay grounded even under software WebGL
    const makeContactShadow = (): THREE.Mesh => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      if (g) {
        const grad = g.createRadialGradient(64, 64, 8, 64, 64, 62);
        grad.addColorStop(0, 'rgba(8, 4, 18, 0.56)');
        grad.addColorStop(0.55, 'rgba(10, 6, 22, 0.24)');
        grad.addColorStop(1, 'rgba(10, 6, 22, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
      }
      const tex = new THREE.CanvasTexture(c);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.62), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.006;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    };
    const contactShadowSender = makeContactShadow();
    const contactShadowRecipient = makeContactShadow();

    studioState = {
      canvas,
      renderer,
      scene,
      camera,
      keyLight,
      rimLight,
      fillLight,
      accentLight,
      ringBoxGroup,
      ringGlowLight,
      benchGroup,
      stageGroup,
      shadowFloor,
      contactShadowSender,
      contactShadowRecipient,
      envRT,
      particles: [],
      fireflyOrbs: [],
      lanterns: [],
      sceneKey: '',
      lastWidth: width,
      lastHeight: height,
      webglUnavailable: false,
    };

    return studioState;
  } catch {
    studioState = {
      canvas: document.createElement('canvas'),
      renderer: null as unknown as THREE.WebGLRenderer,
      scene: null as unknown as THREE.Scene,
      camera: null as unknown as THREE.PerspectiveCamera,
      keyLight: null as unknown as THREE.DirectionalLight,
      rimLight: null as unknown as THREE.DirectionalLight,
      fillLight: null as unknown as THREE.HemisphereLight,
      accentLight: null as unknown as THREE.PointLight,
      ringBoxGroup: null as unknown as THREE.Group,
      ringGlowLight: null as unknown as THREE.PointLight,
      benchGroup: null as unknown as THREE.Group,
      particles: [],
      fireflyOrbs: [],
      lanterns: [],
      sceneKey: '',
      lastWidth: width,
      lastHeight: height,
      webglUnavailable: true,
    };
    return null;
  }
}

function buildProposalRingBox(): THREE.Group {
  const group = new THREE.Group();
  const velvetMat = new THREE.MeshStandardMaterial({
    color: '#7f1d1d',
    roughness: 0.72,
    metalness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.18,
    metalness: 0.92,
    emissive: '#78350f',
    emissiveIntensity: 0.25,
  });
  const diamondMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    roughness: 0.05,
    metalness: 0.4,
    emissive: '#bae6fd',
    emissiveIntensity: 0.95,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.22), velvetMat);
  group.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.2), velvetMat);
  lid.position.set(0, 0.12, -0.09);
  lid.rotation.x = -0.95;
  group.add(lid);

  const ringBand = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 12, 24), goldMat);
  ringBand.position.set(0, 0.09, 0.01);
  ringBand.rotation.x = Math.PI * 0.15;
  group.add(ringBand);

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), diamondMat);
  diamond.position.set(0, 0.15, 0.025);
  group.add(diamond);

  return group;
}

function buildRomanticBench(): THREE.Group {
  const bench = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.72, metalness: 0.08 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.75 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.62), woodMat);
  seat.position.set(0, 0.56, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  bench.add(seat);

  const backRestTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.08), woodMat);
  backRestTop.position.set(0, 1.06, -0.27);
  backRestTop.rotation.x = -0.14;
  backRestTop.castShadow = true;
  bench.add(backRestTop);

  const backRestMid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.07), woodMat);
  backRestMid.position.set(0, 0.82, -0.24);
  backRestMid.rotation.x = -0.14;
  backRestMid.castShadow = true;
  bench.add(backRestMid);

  for (const lx of [-1.02, 1.02]) {
    for (const lz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.56, 10), ironMat);
      leg.position.set(lx, 0.28, lz);
      leg.castShadow = true;
      bench.add(leg);
    }
    const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.65, 10), ironMat);
    backPost.position.set(lx, 0.86, -0.26);
    backPost.rotation.x = -0.14;
    bench.add(backPost);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.52), ironMat);
    arm.position.set(lx, 0.74, -0.02);
    bench.add(arm);
  }

  return bench;
}

let cachedToonGradient: THREE.DataTexture | null = null;
function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient) return cachedToonGradient;
  const tones = new Uint8Array([92, 185, 255]);
  const tex = new THREE.DataTexture(tones, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

function buildCharacterRig3D(
  spec: CharacterAppearanceSpec,
  style: CharacterVisualStyle,
  palette: PaletteColors
): CharacterRig3D {
  const isSilhouette = style === 'silhouette_poetic';
  const isFlatToon = style === 'painterly_anime' || style === 'warm_storybook';
  const skinColor = isSilhouette ? palette.characterFill : spec.skinToneHex;
  const outfitColor = isSilhouette ? palette.characterFill : spec.outfitPrimaryHex;
  const accentColor = isSilhouette ? palette.characterRim : spec.outfitAccentHex;
  const hairColor = isSilhouette ? '#090612' : spec.hairColorHex;
  const gradMap = getToonGradientMap();

  const skinMat: THREE.Material =
    isSilhouette || isFlatToon
      ? new THREE.MeshToonMaterial({
          color: skinColor,
          gradientMap: gradMap,
          emissive: isSilhouette ? palette.characterRim : skinColor,
          emissiveIntensity: isSilhouette ? 0.06 : 0.11,
        })
      : new THREE.MeshPhysicalMaterial({
          color: skinColor,
          roughness: 0.68,
          metalness: 0.0,
          clearcoat: 0.0,
          sheen: 0.32,
          sheenRoughness: 0.82,
          sheenColor: new THREE.Color('#fda4af'),
          emissive: skinColor,
          emissiveIntensity: 0.04,
        });

  const outfitMat: THREE.Material =
    isSilhouette || isFlatToon
      ? new THREE.MeshToonMaterial({
          color: outfitColor,
          gradientMap: gradMap,
          emissive: isSilhouette ? palette.characterRim : accentColor,
          emissiveIntensity: isSilhouette ? 0.08 : 0.05,
        })
      : new THREE.MeshPhysicalMaterial({
          color: outfitColor,
          roughness: 0.64,
          metalness: 0.02,
          side: THREE.DoubleSide,
          sheen: 0.55,
          sheenRoughness: 0.62,
          sheenColor: new THREE.Color(accentColor),
        });

  const accentMat: THREE.Material =
    isSilhouette || isFlatToon
      ? new THREE.MeshToonMaterial({
          color: accentColor,
          gradientMap: gradMap,
          emissive: accentColor,
          emissiveIntensity: isSilhouette ? 0.22 : 0.14,
        })
      : new THREE.MeshStandardMaterial({
          color: accentColor,
          roughness: 0.38,
          metalness: 0.22,
          emissive: accentColor,
          emissiveIntensity: 0.1,
        });

  const hairMat: THREE.Material =
    isSilhouette || isFlatToon
      ? new THREE.MeshToonMaterial({
          color: hairColor,
          gradientMap: gradMap,
        })
      : new THREE.MeshPhysicalMaterial({
          color: hairColor,
          roughness: 0.76,
          metalness: 0.0,
          sheen: 0.22,
          sheenRoughness: 0.78,
          sheenColor: new THREE.Color('#b48a64'),
        });

  const shoeMat: THREE.Material = isSilhouette
    ? new THREE.MeshToonMaterial({ color: '#1c1917', gradientMap: gradMap })
    : new THREE.MeshStandardMaterial({ color: '#171412', roughness: 0.38, metalness: 0.15 });

  const root = new THREE.Group();
  const baseScale = spec.ageScale || 1;
  root.scale.setScalar(baseScale);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.95, 0);
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 12), outfitMat);
  pelvisMesh.scale.set(1.06, 0.72, 0.85);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Anatomically proportioned realistic adult legs (slender thigh-to-calf taper)
  const makeLeg = (xOffset: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, -0.02, 0);
    pelvis.add(hip);

    const thighColor = spec.outfitStyle === 'flowing_dress' || spec.outfitStyle === 'traditional_saree' ? skinMat : outfitMat;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.44, 14), thighColor);
    thigh.position.set(0, -0.23, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.46, 0);
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.42, 14), spec.outfitStyle === 'flowing_dress' ? skinMat : outfitMat);
    calf.position.set(0, -0.22, 0);
    calf.castShadow = true;
    knee.add(calf);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10), shoeMat);
    shoe.scale.set(0.8, 0.48, 1.55);
    shoe.position.set(0, -0.44, 0.048);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-0.095);
  const rightLeg = makeLeg(0.095);

  // Sculpted Lathe Torso (natural chest-to-waist taper + hip flare instead of capsule block!)
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  const chestWidth = spec.genderPresentation === 'masculine' ? 0.215 : 0.18;
  const waistWidth = spec.genderPresentation === 'masculine' ? 0.155 : 0.132;
  const hipHalf = spec.genderPresentation === 'masculine' ? 0.168 : 0.185;
  const torsoProfile = [
    new THREE.Vector2(0.0, -0.05),
    new THREE.Vector2(hipHalf, 0.0),
    new THREE.Vector2(waistWidth, 0.2),
    new THREE.Vector2(chestWidth, 0.42),
    new THREE.Vector2(chestWidth * 0.74, 0.5),
    new THREE.Vector2(0.055, 0.53),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 22), outfitMat);
  torsoMesh.scale.set(1.04, 1.0, 0.68);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  // Natural tailored draped skirt (profile ordered bottom-to-top so front normals face outward!)
  let skirtMesh: THREE.Mesh | undefined;
  if (spec.outfitStyle === 'flowing_dress' || spec.outfitStyle === 'traditional_saree') {
    const skirtProfile = [
      new THREE.Vector2(hipHalf * 1.82, -0.71),
      new THREE.Vector2(hipHalf * 1.88, -0.68),
      new THREE.Vector2(hipHalf * 1.56, -0.36),
      new THREE.Vector2(hipHalf * 1.18, -0.08),
      new THREE.Vector2(waistWidth * 1.04, 0.07),
    ];
    skirtMesh = new THREE.Mesh(new THREE.LatheGeometry(skirtProfile, 28), outfitMat);
    skirtMesh.castShadow = true;
    torso.add(skirtMesh);

    const waistRibbon = new THREE.Mesh(new THREE.TorusGeometry(waistWidth * 1.06, 0.015, 10, 24), accentMat);
    waistRibbon.position.set(0, 0.075, 0);
    waistRibbon.rotation.x = Math.PI * 0.5;
    torso.add(waistRibbon);
  } else if (spec.outfitStyle === 'tailored_coat') {
    const shirtFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.22, 0.045),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 })
    );
    shirtFront.position.set(0, 0.36, 0.13);
    torso.add(shirtFront);
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, 0.03), accentMat);
    lapelL.position.set(-0.06, 0.3, 0.138);
    lapelL.rotation.z = -0.18;
    torso.add(lapelL);
    const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, 0.03), accentMat);
    lapelR.position.set(0.06, 0.3, 0.138);
    lapelR.rotation.z = 0.18;
    torso.add(lapelR);
  } else if (spec.outfitStyle === 'festive_kurta') {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.03), accentMat);
    placket.position.set(0, 0.3, 0.155);
    torso.add(placket);
  } else {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.028, 10, 20), accentMat);
    collar.position.set(0, 0.46, 0);
    collar.rotation.x = Math.PI / 2;
    torso.add(collar);
  }

  // Arms with articulated shoulder & hand articulation
  const makeArm = (xOffset: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 0.43, 0);
    torso.add(shoulder);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), outfitMat);
    shoulder.add(shoulderCap);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.23, 8, 14), outfitMat);
    upper.position.set(0, -0.15, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.21, 8, 14), skinMat);
    forearm.position.set(0, -0.13, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
    hand.scale.set(0.82, 1.18, 0.62);
    hand.position.set(0, -0.26, 0.01);
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const armSpan = chestWidth * 0.94 + 0.038;
  const leftArm = makeArm(-armSpan);
  const rightArm = makeArm(armSpan);

  // Realistic slim adult Neck + sculpted 1:7.2 Head, Jaw, Nose, Ears & Layered Hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.064, 0.145, 16), skinMat);
  neck.position.set(0, 0.54, 0);
  torso.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.73, 0.01);
  torso.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.156, 28, 22), skinMat);
  headMesh.scale.set(0.82, 1.11, 0.94);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Sculpted natural jaw/chin definition
  const chinSculpt = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), skinMat);
  chinSculpt.scale.set(0.86, 0.85, 0.88);
  chinSculpt.position.set(0, -0.072, 0.032);
  headGroup.add(chinSculpt);

  // Soft anatomical human ears
  for (const ex of [-0.128, 0.128]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), skinMat);
    ear.scale.set(0.38, 0.95, 0.62);
    ear.position.set(ex, -0.008, -0.008);
    headGroup.add(ear);
  }

  // Smooth anatomical nasal bridge + soft rounded nose tip
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.03, 6, 10), skinMat);
  noseBridge.position.set(0, -0.004, 0.145);
  noseBridge.rotation.x = 0.24;
  headGroup.add(noseBridge);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), skinMat);
  noseTip.position.set(0, -0.022, 0.154);
  headGroup.add(noseTip);

  // Natural layered hair crown + sculpted side temple locks framing cheekbones
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCrown.scale.set(0.86, 1.07, 0.96);
  hairCrown.position.set(0, 0.04, -0.014);
  hairCrown.rotation.x = -0.34;
  headGroup.add(hairCrown);

  // Side-swept soft temple hair locks tucked smoothly behind cheeks/ears without skin clipping
  for (const side of [-1, 1] as const) {
    const templeLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.13, 8, 12), hairMat);
    templeLock.scale.set(0.65, 1.0, 0.78);
    templeLock.position.set(side * 0.122, -0.025, -0.032);
    templeLock.rotation.z = side * 0.12;
    templeLock.rotation.x = 0.08;
    headGroup.add(templeLock);
  }

  const hairBackGroup = new THREE.Group();
  headGroup.add(hairBackGroup);

  if (spec.hairStyle === 'long_flowing' || spec.hairStyle === 'braided_waves') {
    for (const [lx, rotZ] of [
      [0, 0],
      [-0.075, -0.14],
      [0.075, 0.14],
    ] as Array<[number, number]>) {
      const waveLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 14), hairMat);
      waveLock.scale.set(1.05, 1.0, 0.52);
      waveLock.position.set(lx, -0.18, -0.105);
      waveLock.rotation.x = 0.14;
      waveLock.rotation.z = rotZ;
      hairBackGroup.add(waveLock);
    }
    if (spec.hairStyle === 'braided_waves') {
      const braidTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), accentMat);
      braidTip.position.set(0, -0.38, -0.14);
      hairBackGroup.add(braidTip);
    }
  } else if (spec.hairStyle === 'curly_bob') {
    for (const [px, py, pz] of [
      [-0.12, -0.02, -0.045],
      [0.12, -0.02, -0.045],
      [-0.07, -0.06, -0.12],
      [0.07, -0.06, -0.12],
      [0, -0.05, -0.135],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), hairMat);
      puff.position.set(px, py, pz);
      hairBackGroup.add(puff);
    }
  } else {
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.146, 16, 14), hairMat);
    backCap.position.set(0, 0.02, -0.048);
    hairBackGroup.add(backCap);
  }

  // Realistic Proportioned Almond Human 3D Eyes
  const eyeColor = isSilhouette ? palette.characterRim : spec.eyeColorHex;
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lashMat = new THREE.MeshBasicMaterial({ color: '#1b1114' });

  const makeEye = (ex: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.01, 0.136);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), scleraMat);
    sclera.scale.set(1.25, 0.72, 0.35);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), eyeMat);
    iris.position.set(0, 0, 0.006);
    iris.scale.set(0.95, 0.98, 0.4);
    eyeGroup.add(iris);

    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0032, 6, 14, Math.PI * 0.8), lashMat);
    lash.position.set(0, 0.003, 0.007);
    lash.rotation.z = Math.PI * 0.1;
    eyeGroup.add(lash);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), catchlightMat);
    glint.position.set(0.005, 0.005, 0.012);
    eyeGroup.add(glint);

    headGroup.add(eyeGroup);
    return eyeGroup;
  };
  const leftEye = makeEye(-0.052);
  const rightEye = makeEye(0.052);

  const browMat = new THREE.MeshToonMaterial({ color: hairColor, gradientMap: gradMap });
  const makeBrow = (bx: number) => {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0035, 0.026, 4, 8), browMat);
    brow.rotation.z = Math.PI / 2;
    brow.position.set(bx, 0.045, 0.138);
    headGroup.add(brow);
    return brow;
  };
  const leftBrow = makeBrow(-0.052);
  const rightBrow = makeBrow(0.052);

  const mouthMat = new THREE.MeshPhysicalMaterial({
    color: isSilhouette ? palette.characterRim : '#9b4a56',
    roughness: 0.45,
    clearcoat: 0.12,
  });
  const mouthMesh = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), mouthMat);
  mouthMesh.scale.set(0.95, 0.34, 0.38);
  mouthMesh.position.set(0, -0.056, 0.136);
  mouthMesh.rotation.z = Math.PI;
  headGroup.add(mouthMesh);

  const blushMat = new THREE.MeshBasicMaterial({
    color: '#fb7185',
    transparent: true,
    opacity: isSilhouette ? 0 : 0.24,
  });
  const blushLeft = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), blushMat);
  blushLeft.scale.set(1.1, 0.65, 0.3);
  blushLeft.position.set(-0.088, -0.024, 0.126);
  headGroup.add(blushLeft);

  const blushRight = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), blushMat);
  blushRight.scale.set(1.1, 0.65, 0.3);
  blushRight.position.set(0.088, -0.024, 0.126);
  headGroup.add(blushRight);

  const tearMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.85,
  });
  const tearLeft = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), tearMat);
  tearLeft.position.set(-0.052, -0.015, 0.145);
  tearLeft.visible = false;
  headGroup.add(tearLeft);

  const tearRight = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), tearMat);
  tearRight.position.set(0.052, -0.015, 0.145);
  tearRight.visible = false;
  headGroup.add(tearRight);

  if (spec.hasGlasses) {
    const rimMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.25 });
    for (const gx of [-0.052, 0.052]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 8, 20), rimMat);
      frame.position.set(gx, 0.012, 0.15);
      headGroup.add(frame);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.005, 0.005), rimMat);
    bridge.position.set(0, 0.014, 0.15);
    headGroup.add(bridge);
  }

  return {
    root,
    pelvis,
    torso,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    mouthMesh,
    blushLeft,
    blushRight,
    tearLeft,
    tearRight,
    hairBackGroup,
    skirtMesh,
    baseScale,
  };
}

function rebuildWorldStage(
  state: WebGLStudioState,
  env: VisualEnvironment,
  weather: WeatherEffectType,
  style: CharacterVisualStyle,
  dna: CharacterIdentityDNA,
  palette: PaletteColors,
  seed: number,
  transparentCustomBg = false
) {
  const { scene: rootScene, stageGroup } = state;
  const stage = stageGroup || rootScene;

  if (stageGroup) {
    disposeObject3DTree(stageGroup);
    stageGroup.clear();
  }
  if (state.shadowFloor) {
    state.shadowFloor.visible = transparentCustomBg;
  }
  if (state.contactShadowSender) {
    state.contactShadowSender.visible = transparentCustomBg;
  }
  if (state.contactShadowRecipient) {
    state.contactShadowRecipient.visible = transparentCustomBg;
  }

  state.particles = [];
  state.fireflyOrbs = [];
  state.lanterns = [];
  state.waterPlane = undefined;
  state.skyMat = undefined;
  state.skyMesh = undefined;
  state.sunMoonMesh = undefined;

  // Ensure VRM characters are attached to rootScene when ready; fallback rigs live in stage
  if (!state.senderVRM || !state.recipientVRM) {
    state.senderRig = buildCharacterRig3D(dna.sender, style, palette);
    state.recipientRig = buildCharacterRig3D(dna.recipient, style, palette);
    stage.add(state.senderRig.root);
    stage.add(state.recipientRig.root);
  } else {
    state.senderRig = undefined;
    state.recipientRig = undefined;
    if (!state.senderVRM.scene.parent) rootScene.add(state.senderVRM.scene);
    if (!state.recipientVRM.scene.parent) rootScene.add(state.recipientVRM.scene);
  }

  if (transparentCustomBg) {
    // Transparent canvas with grounded character shadows + subtle atmospheric particles over user's photo!
    rootScene.fog = null;
    state.renderer.setClearColor(0x000000, 0);
    return;
  }

  state.renderer.setClearColor(0x05030a, 1);
  const scene = stage;
  const rng = createRng(seed + env.length * 97);

  // 1. Atmospheric Sky Gradient Dome
  const skyGeo = new THREE.SphereGeometry(62, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: parseColor(palette.skyTop) },
      uMid: { value: parseColor(palette.skyMid) },
      uBot: { value: parseColor(palette.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp((normalize(vWorldPos).y + 0.15) / 0.95, 0.0, 1.0);
        vec3 col = mix(uBot, uMid, smoothstep(0.0, 0.45, h));
        col = mix(col, uTop, smoothstep(0.45, 1.0, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);
  state.skyMat = skyMat;
  state.skyMesh = skyMesh;
  rootScene.fog = new THREE.FogExp2(palette.skyHorizon, 0.022);

  // Sun / Moon orb (warm sunlit disk in daylight/beach/waterfall, soft moon at night)
  const isDawnOrGolden =
    palette.isDaylight ||
    env === 'mountain_temple_dawn' ||
    env === 'golden_meadow' ||
    env === 'cherry_blossom_breeze' ||
    env === 'sunlit_beach' ||
    env === 'emerald_waterfall';
  const sunMoonGeo = new THREE.SphereGeometry(isDawnOrGolden ? 1.85 : 1.55, 36, 24);
  const sunMoonMat = new THREE.MeshBasicMaterial({
    color: isDawnOrGolden ? palette.accentPrimary : '#fff7ed',
    transparent: true,
    opacity: 0.82,
  });
  const sunMoonMesh = new THREE.Mesh(sunMoonGeo, sunMoonMat);
  sunMoonMesh.position.set(env === 'cozy_indoor_window' ? 2.4 : -2.6, 6.4, -27);
  sunMoonMesh.visible = env !== 'futuristic_skyline';
  scene.add(sunMoonMesh);
  if (sunMoonMesh.visible) {
    const haloMesh = new THREE.Mesh(
      new THREE.SphereGeometry(isDawnOrGolden ? 3.2 : 2.8, 32, 20),
      new THREE.MeshBasicMaterial({
        color: isDawnOrGolden ? palette.accentPrimary : '#fef3c7',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    haloMesh.position.copy(sunMoonMesh.position);
    scene.add(haloMesh);
  }
  state.sunMoonMesh = sunMoonMesh;

  // 2. Ground / Water / Indoor Hardwood Stage
  const isWaterStage =
    env === 'starry_shoreline' ||
    env === 'sunlit_beach' ||
    env === 'emerald_waterfall' ||
    env === 'rainy_window' ||
    env === 'monsoon_rooftop' ||
    env === 'rainy_neon_street';
  const groundGeo = new THREE.PlaneGeometry(58, 42, 6, 4);
  const groundColor =
    env === 'sunlit_beach'
      ? '#0ea5e9'
      : env === 'emerald_waterfall'
        ? '#0d9488'
        : env === 'rainy_neon_street'
          ? '#0f172a'
          : env === 'cozy_indoor_window'
            ? '#451a03'
            : isWaterStage
              ? palette.skyMid
              : palette.silhouetteMid;
  const groundMat = new THREE.MeshStandardMaterial({
    color: groundColor,
    roughness: env === 'rainy_neon_street' ? 0.08 : isWaterStage ? 0.14 : 0.78,
    metalness: env === 'rainy_neon_street' ? 0.85 : isWaterStage ? 0.62 : 0.08,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  if (isWaterStage) {
    ground.position.y = -0.02;
    state.waterPlane = ground;
    const stageColor = env === 'sunlit_beach' ? '#f5d0a9' : env === 'rainy_neon_street' ? '#1e293b' : palette.silhouetteFar;
    const sandStage = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.8, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: stageColor, roughness: 0.88 })
    );
    sandStage.position.set(0, -0.04, 0);
    sandStage.receiveShadow = true;
    scene.add(sandStage);
  }

  // 3. Distant Hills / Skyline Backdrop (omitted cleanly for indoor room!)
  if (env !== 'cozy_indoor_window' && env !== 'rainy_neon_street' && env !== 'futuristic_skyline') {
    const mtnMat = new THREE.MeshStandardMaterial({
      color: palette.silhouetteFar,
      roughness: 0.94,
      flatShading: false,
    });
    for (let i = 0; i < 9; i++) {
      const h = 2.8 + rng() * 4.2;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(4.2 + rng() * 2.5, h, 16), mtnMat);
      peak.position.set(-16 + i * 4.0 + (rng() - 0.5) * 1.4, h * 0.42, -17 - rng() * 7);
      scene.add(peak);
    }
  }

  // 4. Environment-specific Landmarks
  if (env === 'cherry_blossom_breeze' || env === 'candlelight_garden' || env === 'golden_meadow') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2316', roughness: 0.85 });
    const foliageMat = new THREE.MeshStandardMaterial({
      color: env === 'cherry_blossom_breeze' ? '#fda4af' : palette.accentSecondary,
      roughness: 0.65,
      emissive: env === 'cherry_blossom_breeze' ? '#9f1239' : '#000000',
      emissiveIntensity: 0.18,
    });
    for (const tx of [-3.4, 3.5]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.2, 10), trunkMat);
      trunk.position.set(tx, 1.5, -2.6);
      trunk.castShadow = true;
      scene.add(trunk);
      for (let c = 0; c < 4; c++) {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 + rng() * 0.4, 1), foliageMat);
        crown.position.set(tx + (rng() - 0.5) * 1.2, 2.7 + rng() * 0.8, -2.5 + (rng() - 0.5) * 0.9);
        scene.add(crown);
      }
    }
  }

  if (env === 'mountain_temple_dawn') {
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.55 });
    for (const gx of [-2.2, 2.2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 12), pillarMat);
      p.position.set(gx, 1.7, -3.5);
      p.castShadow = true;
      scene.add(p);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.24, 0.3), pillarMat);
    lintel.position.set(0, 3.35, -3.5);
    scene.add(lintel);
  }

  if (env === 'firefly_bamboo_forest') {
    const bambooMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.5 });
    for (let i = 0; i < 14; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7.5, 8), bambooMat);
      const side = i % 2 === 0 ? -1 : 1;
      stalk.position.set(side * (2.6 + rng() * 4.5), 3.6, -1.5 - rng() * 7.5);
      stalk.rotation.z = (rng() - 0.5) * 0.09;
      scene.add(stalk);
    }
  }

  if (env === 'candlelight_garden' || env === 'festive_sparkle' || env === 'lantern_dusk') {
    // Romantic fairy-light arch behind characters
    const archMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.5 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.045, 8, 36, Math.PI), archMat);
    arch.position.set(0, 0.85, -1.4);
    scene.add(arch);

    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    for (let b = 0; b <= 12; b++) {
      const ang = (b / 12) * Math.PI;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bulbMat);
      bulb.position.set(Math.cos(ang) * 2.5, 0.85 + Math.sin(ang) * 2.5, -1.36);
      scene.add(bulb);
      state.fireflyOrbs.push(bulb);
    }
  }

  // Floating 3D Lanterns
  if (env === 'lantern_dusk' || weather === 'floating_lanterns') {
    const lanternPaper = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f97316',
      emissiveIntensity: 1.5,
      roughness: 0.4,
    });
    for (let i = 0; i < 16; i++) {
      const lg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.28, 12), lanternPaper);
      lg.add(body);
      lg.position.set((rng() - 0.5) * 14, 1.2 + rng() * 6.0, -2.5 - rng() * 11);
      lg.userData = { baseY: lg.position.y, speed: 0.35 + rng() * 0.45, phase: rng() * Math.PI * 2 };
      scene.add(lg);
      state.lanterns.push(lg);
    }
  }

  // New Worlds: Waterfall, Sunlit Beach, Rainy Neon City, Fantasy Kingdom, Cozy Indoor, Futuristic Skyline
  if (env === 'emerald_waterfall') {
    const cliffMat = new THREE.MeshStandardMaterial({ color: '#064e3b', roughness: 0.85, flatShading: true });
    for (const cx of [-2.8, 2.8]) {
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 6.2, 6), cliffMat);
      cliff.position.set(cx, 2.8, -6.5);
      scene.add(cliff);
    }
    const fallMat = new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#0891b2',
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.82,
    });
    const falls = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.2, 0.35), fallMat);
    falls.position.set(0, 2.9, -6.4);
    scene.add(falls);
  } else if (env === 'sunlit_beach') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.6 });
    for (const [px, tilt] of [[-3.3, 0.14], [3.4, -0.15]] as Array<[number, number]>) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 3.8, 8), trunkMat);
      trunk.position.set(px, 1.8, -2.8);
      trunk.rotation.z = tilt;
      scene.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 5), leafMat);
        frond.position.set(px - tilt * 2.2, 3.6, -2.8);
        frond.rotation.z = Math.PI * 0.4 + f * 0.9;
        frond.rotation.y = f * 1.25;
        scene.add(frond);
      }
    }
  } else if (env === 'rainy_neon_street' || env === 'futuristic_skyline') {
    const bldgMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.4 });
    const neonMat = new THREE.MeshBasicMaterial({ color: env === 'futuristic_skyline' ? '#22d3ee' : '#f472b6' });
    for (let i = 0; i < 12; i++) {
      const bw = 1.1 + rng() * 1.2;
      const bh = 3.2 + rng() * 7.2;
      const bx = -13 + i * 2.35;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 1.6), bldgMat);
      b.position.set(bx, bh / 2, -10 - rng() * 4);
      scene.add(b);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.72, 0.12, 0.08), neonMat);
      strip.position.set(bx, bh * 0.72, b.position.z + 0.85);
      scene.add(strip);
    }
    if (env === 'rainy_neon_street') {
      const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8 });
      const lampMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
      for (const lx of [-2.4, 2.4]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 8), poleMat);
        pole.position.set(lx, 1.7, -1.8);
        scene.add(pole);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), lampMat);
        globe.position.set(lx, 3.45, -1.8);
        scene.add(globe);
        state.fireflyOrbs.push(globe);
      }
    } else {
      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(6.2, 0.08, 8, 48),
        new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.72 })
      );
      haloRing.position.set(0, 4.2, -12);
      haloRing.rotation.x = 1.28;
      scene.add(haloRing);
    }
  } else if (env === 'fantasy_kingdom') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#3b2d54', roughness: 0.75 });
    const spireMat = new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#7e22ce', emissiveIntensity: 0.35 });
    for (const [fx, fy, fz, sc] of [[-4.2, 3.6, -9, 1.0], [4.3, 4.1, -10.5, 1.2], [0, 5.2, -14, 1.4]]) {
      const isle = new THREE.Mesh(new THREE.ConeGeometry(1.5 * sc, 1.4 * sc, 6), stoneMat);
      isle.position.set(fx, fy - 0.8 * sc, fz);
      isle.rotation.z = Math.PI;
      scene.add(isle);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * sc, 0.34 * sc, 1.6 * sc, 8), stoneMat);
      tower.position.set(fx, fy + 0.6 * sc, fz);
      scene.add(tower);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.4 * sc, 0.9 * sc, 8), spireMat);
      roof.position.set(fx, fy + 1.8 * sc, fz);
      scene.add(roof);
    }
  } else if (env === 'cozy_indoor_window') {
    const wallMat = new THREE.MeshStandardMaterial({ color: '#2c1810', roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 0.4), wallMat);
    backWall.position.set(0, 4.2, -4.5);
    scene.add(backWall);
    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.0),
      new THREE.MeshBasicMaterial({ color: '#fed7aa' })
    );
    windowGlow.position.set(0, 2.7, -4.25);
    scene.add(windowGlow);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 0.12), wallMat);
    mullion.position.set(0, 2.7, -4.2);
    scene.add(mullion);
    const vertMullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 0.12), wallMat);
    vertMullion.position.set(0, 2.7, -4.2);
    scene.add(vertMullion);
  }

  // 5. 3D Starfield (ONLY when night/cosmic outdoors — never on bright daylight or indoor room!)
  const isSW = state.canvas.dataset.sw === '1';
  const showStars3D =
    !palette.isDaylight &&
    env !== 'sunlit_beach' &&
    env !== 'emerald_waterfall' &&
    env !== 'cozy_indoor_window' &&
    env !== 'rainy_neon_street';
  if (showStars3D) {
    const starGeo = new THREE.BufferGeometry();
    const starCount = isSW ? 110 : 240;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (rng() - 0.5) * 56;
      starPos[i * 3 + 1] = 2.0 + rng() * 24;
      starPos[i * 3 + 2] = -12 - rng() * 28;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#fef9c3', size: 0.16, transparent: true, opacity: 0.85 })
    );
    scene.add(starPoints);
  }

  const particleGeo =
    weather === 'rain_puddles'
      ? new THREE.CylinderGeometry(0.01, 0.01, 0.38, 4)
      : weather === 'sakura_petals'
        ? new THREE.PlaneGeometry(0.09, 0.065)
        : new THREE.SphereGeometry(weather === 'snowflakes' ? 0.036 : 0.026, 6, 5);
  const particleMat = new THREE.MeshBasicMaterial({
    color:
      weather === 'sakura_petals'
        ? '#fda4af'
        : weather === 'rain_puddles'
          ? '#93c5fd'
          : weather === 'snowflakes'
            ? '#f8fafc'
            : palette.particleColor,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  const pCount = isSW ? 24 : weather === 'rain_puddles' ? 75 : 52;
  for (let i = 0; i < pCount; i++) {
    const m = new THREE.Mesh(particleGeo, particleMat);
    const baseX = (rng() - 0.5) * 11;
    const baseY = rng() * 6.5;
    const baseZ = -4.2 + rng() * 5.0;
    m.position.set(baseX, baseY, baseZ);
    scene.add(m);
    state.particles.push({
      mesh: m,
      baseX,
      baseY,
      baseZ,
      speed: weather === 'rain_puddles' ? 4.8 + rng() * 2.2 : 0.4 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
      sway: 0.2 + rng() * 0.45,
    });
  }
}

function resetRigPose(rig: CharacterRig3D) {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.pelvis.position.set(0, 0.95, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, 0.14);
  rig.leftElbow.rotation.set(-0.18, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, -0.14);
  rig.rightElbow.rotation.set(-0.18, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
}

function applyFacialExpression(
  rig: CharacterRig3D,
  expression: FacialExpressionType,
  tSec: number,
  seedOffset: number,
  isSpeaking = false
) {
  // Natural eye blink every ~3.6 seconds
  const blinkCycle = (tSec + seedOffset * 0.7) % 3.6;
  const isBlinking = blinkCycle > 3.45;
  let eyeScaleY = isBlinking ? 0.12 : 1.12;

  rig.tearLeft.visible = false;
  rig.tearRight.visible = false;
  rig.leftBrow.rotation.z = Math.PI / 2;
  rig.rightBrow.rotation.z = Math.PI / 2;
  rig.leftBrow.position.y = 0.065;
  rig.rightBrow.position.y = 0.065;
  rig.mouthMesh.rotation.z = Math.PI;
  rig.mouthMesh.scale.set(1, 1, 1);

  switch (expression) {
    case 'smiling':
    case 'tender_gaze':
      rig.mouthMesh.scale.set(1.15, 0.95, 1);
      break;
    case 'laughing':
      eyeScaleY = 0.45;
      rig.mouthMesh.scale.set(1.45, 1.4, 1);
      rig.leftBrow.position.y = 0.075;
      rig.rightBrow.position.y = 0.075;
      break;
    case 'touched_amazed':
      eyeScaleY = isBlinking ? 0.12 : 1.25;
      rig.leftBrow.position.y = 0.08;
      rig.rightBrow.position.y = 0.08;
      rig.mouthMesh.scale.set(0.65, 1.1, 1);
      break;
    case 'teary_sad':
      rig.leftBrow.rotation.z = Math.PI / 2 + 0.25;
      rig.rightBrow.rotation.z = Math.PI / 2 - 0.25;
      rig.mouthMesh.rotation.z = 0; // Sad downward curve
      rig.tearLeft.visible = true;
      rig.tearRight.visible = true;
      break;
    case 'blissful_closed':
      eyeScaleY = 0.16;
      rig.mouthMesh.scale.set(1.1, 0.85, 1);
      break;
    case 'peaceful_calm':
    default:
      rig.mouthMesh.scale.set(0.85, 0.65, 1);
      break;
  }

  if (isSpeaking) {
    const speakOpen = 0.8 + Math.max(0, Math.sin(tSec * 14.0)) * 1.45;
    rig.mouthMesh.scale.set(1.12, speakOpen, 1);
  }

  rig.leftEye.scale.y = eyeScaleY;
  rig.rightEye.scale.y = eyeScaleY;
}

function choreographPair3D(
  state: WebGLStudioState,
  action: CharacterActionType,
  expression: FacialExpressionType,
  tSec: number,
  localProgress: number,
  beat?: SceneBeat
) {
  const s = state.senderRig!;
  const r = state.recipientRig!;
  resetRigPose(s);
  resetRigPose(r);

  const ease = smoothstep(localProgress);
  const breathe = Math.sin(tSec * 2.1) * 0.025;
  state.benchGroup.visible = false;
  state.ringBoxGroup.visible = false;
  state.ringGlowLight.intensity = 0;

  // Base facing slightly angled toward partner + camera
  s.root.position.set(-0.62, 0, 0);
  s.root.rotation.y = 0.85;
  r.root.position.set(0.62, 0, 0);
  r.root.rotation.y = -0.85;

  switch (action) {
    case 'walking_in': {
      const dist = 2.1 - ease * 1.48;
      const stride = Math.sin(tSec * 4.8) * (1 - smoothstep(clamp01((localProgress - 0.72) / 0.28)));
      s.root.position.set(-dist, 0, 0);
      r.root.position.set(dist, 0, 0);
      s.root.rotation.y = 1.25 - ease * 0.4;
      r.root.rotation.y = -1.25 + ease * 0.4;

      s.pelvis.position.y = 0.95 + Math.abs(stride) * 0.04;
      r.pelvis.position.y = 0.95 + Math.abs(stride) * 0.04;
      s.leftHip.rotation.x = stride * 0.5;
      s.rightHip.rotation.x = -stride * 0.5;
      s.leftKnee.rotation.x = Math.max(0, -stride * 0.45);
      s.rightKnee.rotation.x = Math.max(0, stride * 0.45);
      s.rightShoulder.rotation.x = stride * 0.45;
      s.leftShoulder.rotation.x = -stride * 0.45;

      r.leftHip.rotation.x = -stride * 0.5;
      r.rightHip.rotation.x = stride * 0.5;
      r.leftKnee.rotation.x = Math.max(0, stride * 0.45);
      r.rightKnee.rotation.x = Math.max(0, -stride * 0.45);
      r.leftShoulder.rotation.x = stride * 0.45;
      r.rightShoulder.rotation.x = -stride * 0.45;
      break;
    }

    case 'kneeling_proposal': {
      const kneel = smoothstep(clamp01(localProgress * 1.35));
      s.root.position.set(-0.66, 0, 0.1);
      s.root.rotation.y = 1.22;
      r.root.position.set(0.46, 0, 0);
      r.root.rotation.y = -1.15;

      // Drop sender onto right knee
      s.pelvis.position.y = 0.95 - kneel * 0.42;
      s.leftHip.rotation.x = -kneel * 1.32;
      s.leftKnee.rotation.x = kneel * 1.32;
      s.rightHip.rotation.x = kneel * 0.35;
      s.rightKnee.rotation.x = kneel * 1.55;

      // Extend hands holding velvet ring box
      s.torso.rotation.x = kneel * 0.18;
      s.headGroup.rotation.x = -kneel * 0.25;
      s.leftShoulder.rotation.x = -kneel * 1.05;
      s.leftElbow.rotation.x = -kneel * 0.4;
      s.rightShoulder.rotation.x = -kneel * 1.05;
      s.rightElbow.rotation.x = -kneel * 0.4;

      // Ring box positioned cleanly between characters
      state.ringBoxGroup.visible = kneel > 0.25;
      state.ringBoxGroup.position.set(-0.08, 0.85 - (1 - kneel) * 0.2, 0.16);
      state.ringBoxGroup.rotation.y = Math.sin(tSec * 1.5) * 0.2 + 0.4;
      state.ringBoxGroup.scale.setScalar(kneel * 1.35);
      state.ringGlowLight.position.set(-0.08, 1.05, 0.22);
      state.ringGlowLight.intensity = kneel * (2.4 + Math.sin(tSec * 4) * 0.5);

      // Recipient touched reaction: hand near heart/mouth
      r.rightShoulder.rotation.x = -0.95 * kneel;
      r.rightShoulder.rotation.z = -0.45 * kneel;
      r.rightElbow.rotation.x = -1.2 * kneel;
      r.headGroup.rotation.x = 0.15 * kneel;
      break;
    }

    case 'hugging': {
      const close = 0.65 - ease * 0.35;
      s.root.position.set(-close, 0, 0);
      r.root.position.set(close, 0, 0);
      s.root.rotation.y = 1.48;
      r.root.rotation.y = -1.48;

      const sway = Math.sin(tSec * 1.7) * 0.04;
      s.torso.rotation.x = 0.14;
      s.torso.rotation.z = sway;
      r.torso.rotation.x = 0.14;
      r.torso.rotation.z = -sway;

      // Wrap arms around partner
      s.leftShoulder.rotation.x = -1.25;
      s.leftShoulder.rotation.z = -0.35;
      s.leftElbow.rotation.x = -0.85;
      s.rightShoulder.rotation.x = -1.25;
      s.rightShoulder.rotation.z = 0.35;
      s.rightElbow.rotation.x = -0.85;

      r.leftShoulder.rotation.x = -1.18;
      r.leftShoulder.rotation.z = -0.38;
      r.leftElbow.rotation.x = -0.85;
      r.rightShoulder.rotation.x = -1.18;
      r.rightShoulder.rotation.z = 0.38;
      r.rightElbow.rotation.x = -0.85;

      s.headGroup.rotation.z = -0.18;
      r.headGroup.rotation.z = 0.18;
      break;
    }

    case 'romantic_kiss': {
      const close = 0.45 - ease * 0.17;
      s.root.position.set(-close, 0, 0);
      r.root.position.set(close, 0, 0);
      s.root.rotation.y = 1.52;
      r.root.rotation.y = -1.52;

      s.torso.rotation.x = 0.12;
      r.torso.rotation.x = 0.14;
      s.headGroup.rotation.x = -0.08;
      s.headGroup.rotation.z = 0.16;
      r.headGroup.rotation.x = -0.12;
      r.headGroup.rotation.z = -0.16;

      // Gentle hand on cheek / waist
      s.leftShoulder.rotation.x = -1.05;
      s.leftElbow.rotation.x = -0.95;
      r.rightShoulder.rotation.x = -0.9;
      r.rightElbow.rotation.x = -0.85;
      break;
    }

    case 'sitting_together': {
      state.benchGroup.visible = true;
      state.benchGroup.position.set(0, 0, -0.12);

      s.root.position.set(-0.34, 0, 0);
      r.root.position.set(0.34, 0, 0);
      s.root.rotation.y = 0.25;
      r.root.rotation.y = -0.32;

      // Seated pelvis + 90deg thighs + hanging shins
      s.pelvis.position.y = 0.62;
      r.pelvis.position.y = 0.62;
      s.leftHip.rotation.x = -1.48;
      s.rightHip.rotation.x = -1.48;
      s.leftKnee.rotation.x = 1.48;
      s.rightKnee.rotation.x = 1.48;

      r.leftHip.rotation.x = -1.48;
      r.rightHip.rotation.x = -1.48;
      r.leftKnee.rotation.x = 1.48;
      r.rightKnee.rotation.x = 1.48;

      // Tender head rest toward sender
      r.torso.rotation.z = 0.1;
      r.headGroup.rotation.z = 0.22;
      s.headGroup.rotation.y = 0.25;
      s.leftShoulder.rotation.x = -0.55;
      r.rightShoulder.rotation.x = -0.55;
      break;
    }

    case 'holding_hands': {
      s.root.position.set(-0.52, 0, 0);
      r.root.position.set(0.52, 0, 0);
      s.root.rotation.y = 0.72;
      r.root.rotation.y = -0.72;

      s.rightShoulder.rotation.x = -0.45;
      s.rightShoulder.rotation.z = -0.42;
      s.rightElbow.rotation.x = -0.35;

      r.leftShoulder.rotation.x = -0.45;
      r.leftShoulder.rotation.z = 0.42;
      r.leftElbow.rotation.x = -0.35;

      s.torso.rotation.z = Math.sin(tSec * 1.4) * 0.03;
      r.torso.rotation.z = -Math.sin(tSec * 1.4) * 0.03;
      break;
    }

    case 'dancing_sway': {
      const waltz = Math.sin(tSec * 2.4);
      s.root.position.set(-0.42 + Math.sin(tSec * 1.2) * 0.15, 0, 0);
      r.root.position.set(0.42 + Math.sin(tSec * 1.2) * 0.15, 0, 0);
      s.root.rotation.y = 1.35 + waltz * 0.22;
      r.root.rotation.y = -1.35 + waltz * 0.22;

      s.pelvis.position.y = 0.95 + Math.abs(waltz) * 0.05;
      r.pelvis.position.y = 0.95 + Math.abs(waltz) * 0.05;
      s.leftShoulder.rotation.x = -1.1;
      s.leftShoulder.rotation.z = -0.45;
      s.rightShoulder.rotation.x = -0.75;
      r.rightShoulder.rotation.x = -1.1;
      r.rightShoulder.rotation.z = 0.45;
      r.leftShoulder.rotation.x = -0.75;
      break;
    }

    case 'waving_celebrating': {
      const bounce = Math.abs(Math.sin(tSec * 4.2)) * 0.08;
      s.root.position.set(-0.58, bounce, 0);
      r.root.position.set(0.58, bounce * 0.85, 0);
      s.root.rotation.y = 0.45;
      r.root.rotation.y = -0.45;

      s.leftShoulder.rotation.z = -(2.35 + Math.sin(tSec * 6) * 0.35);
      r.rightShoulder.rotation.z = 2.35 + Math.sin(tSec * 6) * 0.35;
      break;
    }

    case 'running_towards': {
      const dist = 2.8 - ease * 2.25;
      const stride = Math.sin(tSec * 9.5) * (1 - smoothstep(clamp01((localProgress - 0.82) / 0.18)));
      s.root.position.set(-dist, Math.abs(stride) * 0.08, 0);
      r.root.position.set(dist, Math.abs(stride) * 0.08, 0);
      s.root.rotation.y = 1.38 - ease * 0.45;
      r.root.rotation.y = -1.38 + ease * 0.45;
      s.torso.rotation.x = 0.22 * (1 - ease * 0.7);
      r.torso.rotation.x = 0.22 * (1 - ease * 0.7);
      s.leftHip.rotation.x = stride * 0.72;
      s.rightHip.rotation.x = -stride * 0.72;
      s.leftKnee.rotation.x = Math.max(0, -stride * 0.85);
      s.rightKnee.rotation.x = Math.max(0, stride * 0.85);
      s.rightShoulder.rotation.x = stride * 0.65 - 0.3;
      s.leftShoulder.rotation.x = -stride * 0.65 - 0.3;

      r.leftHip.rotation.x = -stride * 0.72;
      r.rightHip.rotation.x = stride * 0.72;
      r.leftKnee.rotation.x = Math.max(0, stride * 0.85);
      r.rightKnee.rotation.x = Math.max(0, -stride * 0.85);
      r.leftShoulder.rotation.x = stride * 0.65 - 0.3;
      r.rightShoulder.rotation.x = -stride * 0.65 - 0.3;
      break;
    }

    case 'crying_comfort': {
      s.root.position.set(-0.36, 0, 0);
      r.root.position.set(0.34, 0, 0);
      s.root.rotation.y = 0.88;
      r.root.rotation.y = -0.75;
      r.torso.rotation.x = 0.14;
      r.headGroup.rotation.x = 0.18;
      r.leftShoulder.rotation.x = -1.35;
      r.leftElbow.rotation.x = -1.45;
      // Sender gently wraps comforting arm around shoulder + reaches reassuringly
      s.torso.rotation.x = 0.1;
      s.rightShoulder.rotation.x = -0.72;
      s.rightShoulder.rotation.z = -0.82;
      s.rightElbow.rotation.x = -0.58;
      break;
    }

    case 'comfort_shoulder': {
      s.root.position.set(-0.4, 0, 0);
      r.root.position.set(0.38, 0, 0);
      s.root.rotation.y = 0.65;
      r.root.rotation.y = -0.35;
      s.rightShoulder.rotation.x = -0.55;
      s.rightShoulder.rotation.z = -0.85;
      s.rightElbow.rotation.x = -0.5;
      r.headGroup.rotation.z = 0.14;
      break;
    }

    case 'patting_head': {
      const recipientPats = beat?.actorRole === 'recipient_to_sender';
      const patOsc = Math.sin(tSec * 5.0) * 0.08;
      s.root.position.set(-0.34, 0, 0);
      r.root.position.set(0.34, 0, 0);
      s.root.rotation.y = 1.28;
      r.root.rotation.y = -1.28;
      if (recipientPats) {
        r.rightShoulder.rotation.x = -1.62 + patOsc;
        r.rightShoulder.rotation.z = -0.32;
        r.rightElbow.rotation.x = -0.58;
        s.headGroup.rotation.z = -0.14;
      } else {
        s.leftShoulder.rotation.x = -1.62 + patOsc;
        s.leftShoulder.rotation.z = -0.32;
        s.leftElbow.rotation.x = -0.58;
        r.headGroup.rotation.z = 0.14;
      }
      break;
    }

    case 'talking_dialogue': {
      const speakerRight = beat?.dialogueSpeaker === 'recipient';
      const talkOsc = Math.sin(tSec * 4.4) * 0.14;
      s.root.position.set(-0.56, 0, 0);
      r.root.position.set(0.56, 0, 0);
      s.root.rotation.y = 0.96;
      r.root.rotation.y = -0.96;
      if (speakerRight) {
        r.leftShoulder.rotation.x = -0.82 + talkOsc;
        r.leftElbow.rotation.x = -0.68;
        s.headGroup.rotation.x = Math.sin(tSec * 2.2) * 0.05;
      } else {
        s.rightShoulder.rotation.x = -0.82 + talkOsc;
        s.rightElbow.rotation.x = -0.68;
        r.headGroup.rotation.x = Math.sin(tSec * 2.2) * 0.05;
      }
      break;
    }

    case 'looking_back': {
      s.root.position.set(-0.62, 0, 0);
      r.root.position.set(0.68 + ease * 0.25, 0, 0);
      s.root.rotation.y = 0.95;
      r.root.rotation.y = 0.55;
      r.headGroup.rotation.y = -1.18;
      break;
    }

    case 'turning_around': {
      s.root.position.set(-0.55, 0, 0);
      r.root.position.set(0.55, 0, 0);
      s.root.rotation.y = 0.9;
      r.root.rotation.y = Math.PI - ease * 2.1;
      break;
    }

    case 'looking_at_partner':
    case 'standing_gaze':
    default: {
      s.root.position.set(-0.58, 0, 0);
      r.root.position.set(0.58, 0, 0);
      s.root.rotation.y = 0.92;
      r.root.rotation.y = -0.92;
      s.torso.rotation.x = breathe;
      r.torso.rotation.x = breathe;
      s.headGroup.rotation.y = Math.sin(tSec * 0.8) * 0.08 + 0.15;
      r.headGroup.rotation.y = -Math.sin(tSec * 0.8) * 0.08 - 0.15;
      break;
    }
  }

  const speakingSide: 'sender' | 'recipient' =
    beat?.dialogueSpeaker || (beat?.actorRole === 'recipient_to_sender' || beat?.actorRole === 'recipient' ? 'recipient' : 'sender');
  const hasSpoken = Boolean(beat?.dialogueText || action === 'talking_dialogue');
  applyFacialExpression(
    s,
    expression,
    tSec,
    0.3,
    hasSpoken && speakingSide === 'sender'
  );
  applyFacialExpression(
    r,
    action === 'kneeling_proposal' ? 'touched_amazed' : action === 'crying_comfort' ? 'teary_sad' : expression,
    tSec,
    1.9,
    hasSpoken && speakingSide === 'recipient'
  );
}

function positionCamera3D(
  state: WebGLStudioState,
  shot: CameraShotType,
  aspect: number,
  localProgress: number,
  tSec: number,
  action: CharacterActionType,
  camBlend = 1,
  endingActive = false
) {
  const { camera } = state;
  const portraitBoost = aspect < 0.8 ? 1.48 : aspect < 1.15 ? 1.18 : 1.0;
  const ease = smoothstep(localProgress);

  const focusY = action === 'sitting_together' ? 1.04 : action === 'kneeling_proposal' ? 1.12 : 1.32;
  const targetLook = new THREE.Vector3(0, focusY + 0.05, 0);

  switch (shot) {
    case 'wide_establishing': {
      camera.fov = 46;
      camera.position.set(Math.sin(tSec * 0.25) * 0.6, 2.25, 6.2 * portraitBoost - ease * 0.5);
      targetLook.set(0, focusY, 0);
      break;
    }
    case 'emotional_closeup': {
      camera.fov = 30;
      const endingPull = endingActive ? (aspect < 0.8 ? 1.22 : 1.34) : 1.0;
      const closeZ = (2.42 - ease * 0.2) * (aspect < 0.8 ? 1.35 : 1.0) * endingPull;
      camera.position.set(Math.sin(tSec * 0.3) * 0.1, focusY + 0.18, closeZ);
      targetLook.set(0, focusY + 0.15, 0);
      break;
    }
    case 'extreme_closeup': {
      camera.fov = 22;
      const endingPull = endingActive ? (aspect < 0.8 ? 1.25 : 1.42) : 1.0;
      const extZ = (1.92 - ease * 0.16) * (aspect < 0.8 ? 1.35 : 1.0) * endingPull;
      camera.position.set(Math.sin(tSec * 0.25) * 0.06, focusY + 0.2, extZ);
      targetLook.set(0, focusY + 0.18, 0);
      break;
    }
    case 'follow_character': {
      camera.fov = 40;
      const leadX = (1 - ease) * -1.45;
      camera.position.set(leadX + 0.65, focusY + 0.22, (4.3 - ease * 0.8) * portraitBoost);
      targetLook.set(leadX * 0.85, focusY + 0.1, 0);
      break;
    }
    case 'dolly_push_in': {
      camera.fov = 39;
      camera.position.set(0, focusY + 0.18, (5.2 - ease * 1.45) * portraitBoost);
      targetLook.set(0, focusY + 0.1, 0);
      break;
    }
    case 'tracking_side': {
      camera.fov = 40;
      camera.position.set(-1.35 + ease * 2.7, focusY + 0.25, 4.35 * portraitBoost);
      targetLook.set(0, focusY + 0.08, 0);
      break;
    }
    case 'gentle_orbit': {
      camera.fov = 39;
      const ang = (ease - 0.5) * 0.72;
      const radius = 4.2 * portraitBoost;
      camera.position.set(Math.sin(ang) * radius, focusY + 0.35, Math.cos(ang) * radius);
      targetLook.set(0, focusY + 0.06, 0);
      break;
    }
    case 'low_angle_hero': {
      camera.fov = 44;
      camera.position.set(0.25, 0.72, 3.85 * portraitBoost);
      targetLook.set(0, focusY + 0.48, -0.5);
      break;
    }
    case 'pan_horizon': {
      camera.fov = 44;
      camera.position.set(0, 3.3 - ease * 1.6, 5.2 * portraitBoost);
      targetLook.set(0, focusY + (1 - ease) * 1.8, -1.0);
      break;
    }
    case 'medium_two_shot':
    default: {
      camera.fov = 38;
      camera.position.set(Math.sin(tSec * 0.35) * 0.22, focusY + 0.18, 3.9 * portraitBoost);
      targetLook.set(0, focusY + 0.05, 0);
      break;
    }
  }

  if (endingActive) {
    // Shift camera target downward to frame faces cleanly inside the upper safe zone above the lower-third ending card
    const shiftDown =
      shot === 'emotional_closeup' || shot === 'extreme_closeup'
        ? (aspect < 0.8 ? 0.34 : 0.24)
        : shot === 'wide_establishing'
          ? 0.42
          : 0.30;
    targetLook.y -= shiftDown;
    camera.position.y -= shiftDown * 0.35;
  }

  if (state.prevCamSnapshot && camBlend < 0.999) {
    const k = smoothstep(camBlend);
    camera.position.lerpVectors(state.prevCamSnapshot.pos, camera.position.clone(), k);
    targetLook.lerpVectors(state.prevCamSnapshot.target, targetLook.clone(), k);
    camera.fov = THREE.MathUtils.lerp(state.prevCamSnapshot.fov, camera.fov, k);
  }
  camera.lookAt(targetLook);
  camera.updateProjectionMatrix();

  state.curCamSnapshot = {
    pos: camera.position.clone(),
    target: targetLook.clone(),
    fov: camera.fov,
  };
}

// ---------------------------------------------------------------------------
// Real VRM Humanoid Posing, Expressions, Lip-Sync & Preloader
// ---------------------------------------------------------------------------

const _vrmU = new THREE.Vector3();
const _vrmX = new THREE.Vector3();
const _vrmY = new THREE.Vector3();
const _vrmZ = new THREE.Vector3();
const _vrmPole = new THREE.Vector3();
const _vrmMat = new THREE.Matrix4();
const _vrmInvQ = new THREE.Quaternion();
const _vrmLocalDir = new THREE.Vector3();
const _vrmLocalPole = new THREE.Vector3();

function aimBoneAxis(
  bone: THREE.Object3D | null,
  axis: '+X' | '-X' | '-Y',
  dirX: number,
  dirY: number,
  dirZ: number,
  poleX: number,
  poleY: number,
  poleZ: number
): void {
  if (!bone) return;
  _vrmU.set(dirX, dirY, dirZ);
  if (_vrmU.lengthSq() < 1e-8) return;
  _vrmU.normalize();
  _vrmPole.set(poleX, poleY, poleZ);
  if (_vrmPole.lengthSq() < 1e-8) _vrmPole.set(0, 0.25, 1);
  _vrmPole.normalize();

  // Smooth orthogonal pole safeguard avoids abrupt 180-deg flip near gimbal alignment
  if (Math.abs(_vrmU.dot(_vrmPole)) > 0.96) {
    _vrmPole.set(Math.abs(_vrmU.x) < 0.8 ? 1 : 0, Math.abs(_vrmU.y) < 0.8 ? 1 : 0, 0.25).normalize();
  }

  if (axis === '+X') {
    _vrmX.copy(_vrmU);
    _vrmY.crossVectors(_vrmPole, _vrmX).normalize();
    _vrmZ.crossVectors(_vrmX, _vrmY).normalize();
    _vrmMat.makeBasis(_vrmX, _vrmY, _vrmZ);
  } else if (axis === '-X') {
    _vrmX.copy(_vrmU).negate();
    _vrmY.crossVectors(_vrmPole, _vrmX).normalize();
    _vrmZ.crossVectors(_vrmX, _vrmY).normalize();
    _vrmMat.makeBasis(_vrmX, _vrmY, _vrmZ);
  } else {
    _vrmY.copy(_vrmU).negate();
    _vrmX.crossVectors(_vrmY, _vrmPole).normalize();
    _vrmZ.crossVectors(_vrmX, _vrmY).normalize();
    _vrmMat.makeBasis(_vrmX, _vrmY, _vrmZ);
  }
  bone.quaternion.setFromRotationMatrix(_vrmMat);
}

function aimArmChainVRM(
  vrm: VRM,
  side: 'left' | 'right',
  upperDir: [number, number, number],
  lowerDir: [number, number, number],
  pole: [number, number, number] = [0, 0.25, 1],
  gripStrength = 1.0
): void {
  const upper = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftUpperArm' : 'rightUpperArm');
  const lower = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftLowerArm' : 'rightLowerArm');
  const hand = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftHand' : 'rightHand');
  const axis: '+X' | '-X' = side === 'left' ? '+X' : '-X';
  if (!upper) return;

  aimBoneAxis(upper, axis, upperDir[0], upperDir[1], upperDir[2], pole[0], pole[1], pole[2]);

  if (lower) {
    _vrmInvQ.copy(upper.quaternion).invert();
    _vrmLocalDir.set(lowerDir[0], lowerDir[1], lowerDir[2]).normalize().applyQuaternion(_vrmInvQ);
    _vrmLocalPole.set(pole[0], pole[1], pole[2]).normalize().applyQuaternion(_vrmInvQ);
    aimBoneAxis(
      lower,
      axis,
      _vrmLocalDir.x,
      _vrmLocalDir.y,
      _vrmLocalDir.z,
      _vrmLocalPole.x,
      _vrmLocalPole.y,
      _vrmLocalPole.z
    );
  }

  if (hand) {
    hand.rotation.set(0, 0, side === 'left' ? -0.06 : 0.06);
  }

  // Natural curved three-joint finger curl prevents stiff claw hands on hugs/gestures
  const curlSign = side === 'left' ? -1 : 1;
  const fingers =
    side === 'left'
      ? ([
          ['leftIndexProximal', 'leftIndexIntermediate', 'leftIndexDistal'],
          ['leftMiddleProximal', 'leftMiddleIntermediate', 'leftMiddleDistal'],
          ['leftRingProximal', 'leftRingIntermediate', 'leftRingDistal'],
          ['leftLittleProximal', 'leftLittleIntermediate', 'leftLittleDistal'],
        ] as const)
      : ([
          ['rightIndexProximal', 'rightIndexIntermediate', 'rightIndexDistal'],
          ['rightMiddleProximal', 'rightMiddleIntermediate', 'rightMiddleDistal'],
          ['rightRingProximal', 'rightRingIntermediate', 'rightRingDistal'],
          ['rightLittleProximal', 'rightLittleIntermediate', 'rightLittleDistal'],
        ] as const);

  const g = clamp01(gripStrength);
  for (let i = 0; i < fingers.length; i++) {
    const baseAngle = (0.28 + i * 0.06) * g + 0.14;
    const prox = vrm.humanoid.getNormalizedBoneNode(fingers[i][0]);
    const inter = vrm.humanoid.getNormalizedBoneNode(fingers[i][1]);
    const dist = vrm.humanoid.getNormalizedBoneNode(fingers[i][2]);
    if (prox) prox.rotation.set(0, -curlSign * baseAngle * 0.72, curlSign * 0.18);
    if (inter) inter.rotation.set(0, -curlSign * baseAngle * 0.92, 0);
    if (dist) dist.rotation.set(0, -curlSign * baseAngle * 0.65, 0);
  }
  const thumbProx = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftThumbProximal' : 'rightThumbProximal');
  const thumbDist = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftThumbDistal' : 'rightThumbDistal');
  if (thumbProx) thumbProx.rotation.set(0.18, -curlSign * (0.22 * g + 0.1), curlSign * 0.16);
  if (thumbDist) thumbDist.rotation.set(0, -curlSign * 0.25 * g, 0);
}

function aimLegChainVRM(
  vrm: VRM,
  side: 'left' | 'right',
  upperDir: [number, number, number],
  lowerDir: [number, number, number]
): void {
  const upper = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftUpperLeg' : 'rightUpperLeg');
  const lower = vrm.humanoid.getNormalizedBoneNode(side === 'left' ? 'leftLowerLeg' : 'rightLowerLeg');
  if (!upper) return;

  aimBoneAxis(upper, '-Y', upperDir[0], upperDir[1], upperDir[2], 0, 0, 1);
  if (lower) {
    _vrmInvQ.copy(upper.quaternion).invert();
    _vrmLocalDir.set(lowerDir[0], lowerDir[1], lowerDir[2]).normalize().applyQuaternion(_vrmInvQ);
    _vrmLocalPole.set(0, 0, 1).applyQuaternion(_vrmInvQ);
    aimBoneAxis(
      lower,
      '-Y',
      _vrmLocalDir.x,
      _vrmLocalDir.y,
      _vrmLocalDir.z,
      _vrmLocalPole.x,
      _vrmLocalPole.y,
      _vrmLocalPole.z
    );
  }
}

function resetVRMHumanPose(vrm: VRM): void {
  vrm.humanoid.resetNormalizedPose();
  vrm.scene.position.set(0, 0, 0);
  vrm.scene.rotation.set(0, 0, 0);
  const hips = vrm.humanoid.getNormalizedBoneNode('hips');
  if (hips) {
    if (typeof vrm.scene.userData.baseHipsY !== 'number') {
      vrm.scene.userData.baseHipsY = hips.position.y;
    }
    hips.position.y = vrm.scene.userData.baseHipsY as number;
  }
  aimArmChainVRM(vrm, 'left', [0.22, -0.96, 0.08], [0.14, -0.92, 0.28]);
  aimArmChainVRM(vrm, 'right', [-0.22, -0.96, 0.08], [-0.14, -0.92, 0.28]);
  aimLegChainVRM(vrm, 'left', [0.03, -1, 0], [0.02, -1, 0]);
  aimLegChainVRM(vrm, 'right', [-0.03, -1, 0], [-0.02, -1, 0]);
}

function applyVRMExpression(
  vrm: VRM,
  expression: FacialExpressionType,
  tSec: number,
  seedOffset: number,
  isSpeaking: boolean,
  forceEyesClosed = false,
  lipAmplitude: number | null = null,
): void {
  const em = vrm.expressionManager;
  if (!em) return;
  em.resetValues();

  // Organic varied blink rhythm (avoids fixed metronomic period)
  const slot = Math.floor((tSec + seedOffset * 1.1) / 3.2);
  const pseudoPeriod = 2.5 + ((Math.abs(Math.sin(slot * 12.9898 + seedOffset) * 43758.5453) % 1) * 1.7);
  const blinkPhase = (tSec + seedOffset * 0.7) % pseudoPeriod;
  const blinkWeight = forceEyesClosed
    ? 0.92
    : blinkPhase > pseudoPeriod - 0.16
      ? Math.sin(((blinkPhase - (pseudoPeriod - 0.16)) / 0.16) * Math.PI)
      : 0;
  em.setValue('blink', clamp01(blinkWeight));

  const microSmileLift = Math.sin(tSec * 1.3 + seedOffset) * 0.06;
  switch (expression) {
    case 'smiling':
      em.setValue('happy', clamp01(0.76 + microSmileLift));
      break;
    case 'tender_gaze':
      em.setValue('happy', clamp01(0.46 + microSmileLift * 0.7));
      em.setValue('relaxed', 0.44);
      break;
    case 'laughing':
      em.setValue('happy', clamp01(0.92 + Math.abs(microSmileLift)));
      break;
    case 'touched_amazed':
      em.setValue('surprised', 0.36);
      em.setValue('happy', clamp01(0.50 + microSmileLift));
      break;
    case 'teary_sad':
      em.setValue('sad', 0.82);
      break;
    case 'blissful_closed':
      em.setValue('relaxed', 0.82);
      em.setValue('happy', 0.55);
      em.setValue('blink', 0.95);
      break;
    case 'peaceful_calm':
    default:
      em.setValue('relaxed', 0.46);
      em.setValue('happy', clamp01(0.24 + microSmileLift * 0.5));
      break;
  }

  if (lipAmplitude !== null && lipAmplitude > 0.03) {
    const amp = clamp01(lipAmplitude);
    const syl = Math.sin(tSec * 13.8 + seedOffset * 1.7);
    const form2 = Math.cos(tSec * 8.9 + seedOffset * 0.6);
    em.setValue('aa', amp * (0.48 + 0.36 * Math.max(0, syl)));
    em.setValue('oh', amp * (0.30 + 0.28 * Math.max(0, -syl)));
    em.setValue('ee', amp * (0.22 * (0.5 + 0.5 * form2)));
    em.setValue('ih', amp * (0.18 * (0.5 - 0.5 * form2)));
    em.setValue('ou', amp * 0.16);
  } else if (isSpeaking) {
    const waveA = Math.max(0, Math.sin(tSec * 11.4 + seedOffset)) * 0.56;
    const waveO = Math.max(0, Math.sin(tSec * 7.6 + 1.1)) * 0.36;
    const waveE = Math.max(0, Math.cos(tSec * 9.1 + 0.5)) * 0.28;
    em.setValue('aa', waveA);
    em.setValue('oh', waveO);
    em.setValue('ee', waveE);
    em.setValue('ih', waveE * 0.6);
  }
}

function captureActorPose(vrm: VRM): ActorPoseSnapshot {
  const bones: Record<string, THREE.Quaternion> = {};
  for (const name of TRACKED_VRM_BONES) {
    const node = vrm.humanoid.getNormalizedBoneNode(name);
    if (node) bones[name] = node.quaternion.clone();
  }
  const hips = vrm.humanoid.getNormalizedBoneNode('hips');
  return {
    pos: vrm.scene.position.clone(),
    rotY: vrm.scene.rotation.y,
    hipsY: hips ? hips.position.y : (vrm.scene.userData.baseHipsY as number) || 0.9,
    bones,
  };
}

function blendActorFromSnapshot(vrm: VRM, snap: ActorPoseSnapshot, weight: number): void {
  const w = clamp01(weight);
  vrm.scene.position.lerpVectors(snap.pos, vrm.scene.position.clone(), w);
  vrm.scene.rotation.y = THREE.MathUtils.lerp(snap.rotY, vrm.scene.rotation.y, w);
  const hips = vrm.humanoid.getNormalizedBoneNode('hips');
  if (hips) {
    hips.position.y = THREE.MathUtils.lerp(snap.hipsY, hips.position.y, w);
  }
  for (const name of TRACKED_VRM_BONES) {
    const prevQ = snap.bones[name];
    const node = vrm.humanoid.getNormalizedBoneNode(name);
    if (prevQ && node) {
      node.quaternion.slerpQuaternions(prevQ, node.quaternion.clone(), w);
    }
  }
}

function clonePairSnapshot(snap: PairPoseSnapshot): PairPoseSnapshot {
  const copyActor = (a: ActorPoseSnapshot): ActorPoseSnapshot => ({
    pos: a.pos.clone(),
    rotY: a.rotY,
    hipsY: a.hipsY,
    bones: Object.fromEntries(Object.entries(a.bones).map(([k, q]) => [k, q.clone()])),
  });
  return { sender: copyActor(snap.sender), recipient: copyActor(snap.recipient) };
}

function choreographPairVRM(
  state: WebGLStudioState,
  action: CharacterActionType,
  expression: FacialExpressionType,
  tSec: number,
  localProgress: number,
  beat?: SceneBeat,
  settings?: SceneVisualSettings,
  dna?: CharacterIdentityDNA,
  poseBlend = 1
): void {
  const s = state.senderVRM!;
  const r = state.recipientVRM!;

  resetVRMHumanPose(s);
  resetVRMHumanPose(r);

  const sBaseY = (s.scene.userData.baseHipsY as number) || 0.9;
  const rBaseY = (r.scene.userData.baseHipsY as number) || 0.9;
  const sHips = s.humanoid.getNormalizedBoneNode('hips');
  const rHips = r.humanoid.getNormalizedBoneNode('hips');
  const sSpine = s.humanoid.getNormalizedBoneNode('spine');
  const rSpine = r.humanoid.getNormalizedBoneNode('spine');
  const sChest = s.humanoid.getNormalizedBoneNode('chest');
  const rChest = r.humanoid.getNormalizedBoneNode('chest');
  const sHead = s.humanoid.getNormalizedBoneNode('head');
  const rHead = r.humanoid.getNormalizedBoneNode('head');

  const ease = smoothstep(localProgress);
  const breathe = Math.sin(tSec * 2.1) * 0.018;
  state.benchGroup.visible = false;
  state.ringBoxGroup.visible = false;
  state.ringGlowLight.intensity = 0;

  s.scene.position.set(-0.56, 0, 0);
  s.scene.rotation.y = 0.95;
  r.scene.position.set(0.56, 0, 0);
  r.scene.rotation.y = -0.95;

  let eyesClosedOnClose = false;

  switch (action) {
    case 'walking_in': {
      const dist = 2.0 - ease * 1.44;
      const walkFade = 1 - smoothstep(clamp01((localProgress - 0.72) / 0.28));
      const stride = Math.sin(tSec * 4.8) * walkFade;
      s.scene.position.set(-dist, 0, 0);
      r.scene.position.set(dist, 0, 0);
      s.scene.rotation.y = 1.32 - ease * 0.37;
      r.scene.rotation.y = -1.32 + ease * 0.37;

      if (sHips) sHips.position.y = sBaseY + Math.abs(stride) * 0.03;
      if (rHips) rHips.position.y = rBaseY + Math.abs(stride) * 0.03;

      const legSwing = stride * 0.55;
      aimLegChainVRM(s, 'left', [0.02, -Math.cos(legSwing), Math.sin(legSwing)], [0.02, -Math.cos(legSwing * 0.4), Math.min(0.05, Math.sin(legSwing * 0.4) - Math.max(0, -stride) * 0.45)]);
      aimLegChainVRM(s, 'right', [-0.02, -Math.cos(-legSwing), Math.sin(-legSwing)], [-0.02, -Math.cos(-legSwing * 0.4), Math.min(0.05, Math.sin(-legSwing * 0.4) - Math.max(0, stride) * 0.45)]);
      aimArmChainVRM(s, 'left', [0.18, -0.94, -stride * 0.42], [0.12, -0.88, -stride * 0.32 + 0.28]);
      aimArmChainVRM(s, 'right', [-0.18, -0.94, stride * 0.42], [-0.12, -0.88, stride * 0.32 + 0.28]);

      aimLegChainVRM(r, 'left', [0.02, -Math.cos(-legSwing), Math.sin(-legSwing)], [0.02, -Math.cos(-legSwing * 0.4), Math.min(0.05, Math.sin(-legSwing * 0.4) - Math.max(0, stride) * 0.45)]);
      aimLegChainVRM(r, 'right', [-0.02, -Math.cos(legSwing), Math.sin(legSwing)], [-0.02, -Math.cos(legSwing * 0.4), Math.min(0.05, Math.sin(legSwing * 0.4) - Math.max(0, -stride) * 0.45)]);
      aimArmChainVRM(r, 'left', [0.18, -0.94, stride * 0.42], [0.12, -0.88, stride * 0.32 + 0.28]);
      aimArmChainVRM(r, 'right', [-0.18, -0.94, -stride * 0.42], [-0.12, -0.88, -stride * 0.32 + 0.28]);
      break;
    }

    case 'running_towards': {
      const dist = 2.6 - ease * 2.1;
      const runFade = 1 - smoothstep(clamp01((localProgress - 0.8) / 0.2));
      const stride = Math.sin(tSec * 9.0) * runFade;
      s.scene.position.set(-dist, Math.abs(stride) * 0.06, 0);
      r.scene.position.set(dist, Math.abs(stride) * 0.06, 0);
      s.scene.rotation.y = 1.42 - ease * 0.42;
      r.scene.rotation.y = -1.42 + ease * 0.42;
      if (sSpine) sSpine.rotation.x = 0.2 * (1 - ease * 0.7);
      if (rSpine) rSpine.rotation.x = 0.2 * (1 - ease * 0.7);

      const legSwing = stride * 0.78;
      aimLegChainVRM(s, 'left', [0.02, -Math.cos(legSwing), Math.sin(legSwing)], [0.02, -0.65, -Math.abs(stride) * 0.55 - 0.15]);
      aimLegChainVRM(s, 'right', [-0.02, -Math.cos(-legSwing), Math.sin(-legSwing)], [-0.02, -0.65, -Math.abs(-stride) * 0.55 - 0.15]);
      aimArmChainVRM(s, 'left', [0.18, -0.78, -stride * 0.65 + 0.25], [0.1, 0.15, 0.92]);
      aimArmChainVRM(s, 'right', [-0.18, -0.78, stride * 0.65 + 0.25], [-0.1, 0.15, 0.92]);

      aimLegChainVRM(r, 'left', [0.02, -Math.cos(-legSwing), Math.sin(-legSwing)], [0.02, -0.65, -Math.abs(stride) * 0.55 - 0.15]);
      aimLegChainVRM(r, 'right', [-0.02, -Math.cos(legSwing), Math.sin(legSwing)], [-0.02, -0.65, -Math.abs(stride) * 0.55 - 0.15]);
      aimArmChainVRM(r, 'left', [0.18, -0.78, stride * 0.65 + 0.25], [0.1, 0.15, 0.92]);
      aimArmChainVRM(r, 'right', [-0.18, -0.78, -stride * 0.65 + 0.25], [-0.1, 0.15, 0.92]);
      break;
    }

    case 'kneeling_proposal': {
      const kneel = smoothstep(clamp01(localProgress * 1.35));
      s.scene.position.set(-0.62, 0, 0.06);
      s.scene.rotation.y = 1.25;
      r.scene.position.set(0.45, 0, 0);
      r.scene.rotation.y = -1.18;

      if (sHips) sHips.position.y = sBaseY - kneel * 0.36;
      if (kneel > 0.1) {
        aimLegChainVRM(
          s,
          'left',
          [0.08, -1 + kneel * 1.06, kneel * 0.96],
          [0.04, -1 + kneel * 0.05, -kneel * 0.18]
        );
        aimLegChainVRM(
          s,
          'right',
          [-0.08, -0.95, -kneel * 0.36],
          [-0.04, -1 + kneel * 0.68, -kneel * 0.92]
        );
      }

      if (sSpine) sSpine.rotation.x = kneel * 0.1;
      if (sHead) sHead.rotation.x = -kneel * 0.24;
      aimArmChainVRM(s, 'left', [0.14, -0.45 + kneel * 0.15, 0.88], [-0.22, 0.18 * kneel, 0.94]);
      aimArmChainVRM(s, 'right', [-0.14, -0.45 + kneel * 0.15, 0.88], [0.22, 0.18 * kneel, 0.94]);

      state.ringBoxGroup.visible = kneel > 0.22;
      state.ringBoxGroup.position.set(-0.08, 0.9 - (1 - kneel) * 0.18, 0.14);
      state.ringBoxGroup.rotation.y = Math.sin(tSec * 1.5) * 0.18 + 0.4;
      state.ringBoxGroup.scale.setScalar(kneel * 1.25);
      state.ringGlowLight.position.set(-0.08, 1.08, 0.22);
      state.ringGlowLight.intensity = kneel * (2.5 + Math.sin(tSec * 4) * 0.5);

      if (rHead) rHead.rotation.x = 0.14 * kneel;
      aimArmChainVRM(r, 'right', [-0.15, -0.78, 0.58], [0.46, 0.78 * kneel - (1 - kneel) * 0.6, 0.38], [0.45, 0.25, 0.85]);
      break;
    }

    case 'hugging': {
      const arrive = smoothstep(clamp01(localProgress / 0.34));
      const scaleAvg = ((s.scene.scale.y || 1) + (r.scene.scale.y || 1)) * 0.5;
      const close = (0.49 - arrive * 0.21) * scaleAvg;
      s.scene.position.set(-close, 0, 0);
      r.scene.position.set(close, 0, 0);
      s.scene.rotation.y = 1.46;
      r.scene.rotation.y = -1.46;

      const sway = Math.sin(tSec * 1.7) * 0.028;
      if (sSpine) {
        sSpine.rotation.x = 0.11;
        sSpine.rotation.z = sway;
      }
      if (rSpine) {
        rSpine.rotation.x = 0.11;
        rSpine.rotation.z = -sway;
      }

      // Calibrated embrace keeping elbows curved around upper shoulders & palms cupped onto back without mesh clipping
      aimArmChainVRM(s, 'left', [0.38, -0.08, 0.88], [-0.72, -0.18, 0.46], [0.4, 0.45, 0.75], 0.88);
      aimArmChainVRM(s, 'right', [-0.4, -0.48, 0.74], [0.76, -0.12, 0.48], [-0.4, 0.2, 0.9], 0.88);
      aimArmChainVRM(r, 'right', [-0.38, -0.08, 0.88], [0.72, -0.18, 0.46], [-0.4, 0.45, 0.75], 0.88);
      aimArmChainVRM(r, 'left', [0.4, -0.48, 0.74], [-0.76, -0.12, 0.48], [0.4, 0.2, 0.9], 0.88);

      // Turn heads to opposite cheeks cleanly so noses/foreheads never intersect
      if (sHead) {
        sHead.rotation.z = -0.14;
        sHead.rotation.y = -0.28;
      }
      if (rHead) {
        rHead.rotation.z = 0.14;
        rHead.rotation.y = 0.28;
      }
      break;
    }

    case 'romantic_kiss': {
      const arrive = smoothstep(clamp01(localProgress / 0.36));
      const scaleAvg = ((s.scene.scale.y || 1) + (r.scene.scale.y || 1)) * 0.5;
      const close = (0.37 - arrive * 0.14) * scaleAvg;
      s.scene.position.set(-close, 0, 0);
      r.scene.position.set(close, 0, 0);
      s.scene.rotation.y = 1.50;
      r.scene.rotation.y = -1.50;
      eyesClosedOnClose = true;

      if (sSpine) sSpine.rotation.x = 0.09;
      if (rSpine) rSpine.rotation.x = 0.11;
      if (sHead) {
        sHead.rotation.x = -0.08;
        sHead.rotation.z = 0.11;
        sHead.rotation.y = -0.12;
      }
      if (rHead) {
        rHead.rotation.x = 0.05;
        rHead.rotation.z = -0.11;
        rHead.rotation.y = 0.12;
      }

      // Sender: one hand rests softly over partner shoulder/lapel, other wraps smoothly around waist
      aimArmChainVRM(s, 'left', [0.22, -0.58, 0.76], [-0.48, 0.52, 0.52], [0.35, 0.25, 0.9], 0.85);
      aimArmChainVRM(s, 'right', [-0.36, -0.62, 0.68], [0.72, 0.06, 0.52], [-0.35, 0.2, 0.9], 0.85);
      // Recipient: right hand gently touches partner jawline, left wraps around upper back
      aimArmChainVRM(r, 'right', [-0.24, -0.55, 0.78], [0.54, 0.48, 0.48], [-0.35, 0.25, 0.9], 0.78);
      aimArmChainVRM(r, 'left', [0.38, -0.45, 0.8], [-0.76, -0.06, 0.46], [0.35, 0.2, 0.9], 0.85);
      break;
    }

    case 'sitting_together': {
      state.benchGroup.visible = true;
      state.benchGroup.position.set(0, 0, -0.14);

      s.scene.position.set(-0.36, 0, 0.02);
      r.scene.position.set(0.36, 0, 0.02);
      s.scene.rotation.y = 0.25;
      r.scene.rotation.y = -0.28;

      if (sHips) sHips.position.y = Math.max(0.58, sBaseY - 0.28);
      if (rHips) rHips.position.y = Math.max(0.58, rBaseY - 0.28);

      aimLegChainVRM(s, 'left', [0.04, 0.05, 0.99], [0.02, -0.98, -0.12]);
      aimLegChainVRM(s, 'right', [-0.04, 0.05, 0.99], [-0.02, -0.98, -0.12]);
      aimLegChainVRM(r, 'left', [0.04, 0.05, 0.99], [0.02, -0.98, -0.12]);
      aimLegChainVRM(r, 'right', [-0.04, 0.05, 0.99], [-0.02, -0.98, -0.12]);

      if (rSpine) rSpine.rotation.z = 0.08;
      if (rHead) rHead.rotation.z = 0.2;
      if (sHead) sHead.rotation.y = 0.22;
      aimArmChainVRM(s, 'right', [-0.18, -0.78, 0.58], [0.22, -0.18, 0.95]);
      aimArmChainVRM(r, 'left', [0.18, -0.78, 0.58], [-0.22, -0.18, 0.95]);
      break;
    }

    case 'holding_hands': {
      s.scene.position.set(-0.38, 0, 0);
      r.scene.position.set(0.38, 0, 0);
      s.scene.rotation.y = 0.72;
      r.scene.rotation.y = -0.72;
      if (sSpine) sSpine.rotation.z = Math.sin(tSec * 1.4) * 0.025;
      if (rSpine) rSpine.rotation.z = -Math.sin(tSec * 1.4) * 0.025;
      aimArmChainVRM(s, 'right', [-0.36, -0.76, 0.54], [0.05, -0.62, 0.78]);
      aimArmChainVRM(r, 'left', [0.36, -0.76, 0.54], [-0.05, -0.62, 0.78]);
      break;
    }

    case 'patting_head': {
      const recipientPats = beat?.actorRole === 'recipient_to_sender';
      const patOsc = Math.sin(tSec * 5.0) * 0.14;
      s.scene.position.set(-0.27, 0, 0);
      r.scene.position.set(0.27, 0, 0);
      s.scene.rotation.y = 1.42;
      r.scene.rotation.y = -1.42;
      if (recipientPats) {
        const rSh = r.humanoid.getNormalizedBoneNode('rightShoulder');
        if (rSh) rSh.rotation.z = -0.22;
        aimArmChainVRM(r, 'right', [-0.14, 0.78 + patOsc * 0.2, 0.6], [0.22, -0.04 + patOsc * 0.35, 0.92], [0.25, -0.25, 1]);
        if (sHead) sHead.rotation.z = -0.1;
      } else {
        const sSh = s.humanoid.getNormalizedBoneNode('leftShoulder');
        if (sSh) sSh.rotation.z = 0.22;
        aimArmChainVRM(s, 'left', [0.14, 0.88 + patOsc * 0.2, 0.45], [-0.22, 0.36 + patOsc * 0.35, 0.88], [-0.25, -0.25, 1]);
        if (rHead) rHead.rotation.z = 0.1;
      }
      break;
    }

    case 'crying_comfort': {
      s.scene.position.set(-0.36, 0, 0);
      r.scene.position.set(0.34, 0, 0);
      s.scene.rotation.y = 0.94;
      r.scene.rotation.y = -0.78;
      if (rSpine) rSpine.rotation.x = 0.12;
      if (rHead) rHead.rotation.x = 0.18;
      aimArmChainVRM(r, 'left', [0.16, -0.45, 0.88], [-0.36, 0.82, 0.2]);
      if (sSpine) sSpine.rotation.x = 0.08;
      aimArmChainVRM(s, 'right', [-0.26, -0.2, 0.94], [0.22, -0.08, 0.96]);
      aimArmChainVRM(s, 'left', [0.2, -0.58, 0.78], [-0.12, 0.15, 0.95]);
      break;
    }

    case 'comfort_shoulder': {
      s.scene.position.set(-0.38, 0, 0);
      r.scene.position.set(0.36, 0, 0);
      s.scene.rotation.y = 0.7;
      r.scene.rotation.y = -0.42;
      aimArmChainVRM(s, 'right', [-0.28, -0.22, 0.92], [0.24, -0.08, 0.96]);
      if (rHead) rHead.rotation.z = 0.14;
      break;
    }

    case 'dancing_sway': {
      const waltz = Math.sin(tSec * 2.4);
      s.scene.position.set(-0.4 + Math.sin(tSec * 1.2) * 0.12, 0, 0);
      r.scene.position.set(0.4 + Math.sin(tSec * 1.2) * 0.12, 0, 0);
      s.scene.rotation.y = 1.35 + waltz * 0.22;
      r.scene.rotation.y = -1.35 + waltz * 0.22;
      if (sHips) sHips.position.y = sBaseY + Math.abs(waltz) * 0.035;
      if (rHips) rHips.position.y = rBaseY + Math.abs(waltz) * 0.035;
      aimArmChainVRM(s, 'left', [0.42, 0.12, 0.88], [-0.15, 0.45, 0.86]);
      aimArmChainVRM(s, 'right', [-0.36, -0.35, 0.85], [0.22, 0.22, 0.94]);
      aimArmChainVRM(r, 'right', [-0.42, 0.12, 0.88], [0.15, 0.45, 0.86]);
      aimArmChainVRM(r, 'left', [0.36, -0.35, 0.85], [-0.22, 0.22, 0.94]);
      break;
    }

    case 'waving_celebrating': {
      const bounce = Math.abs(Math.sin(tSec * 4.2)) * 0.05;
      const waveOsc = Math.sin(tSec * 6.0) * 0.25;
      s.scene.position.set(-0.54, bounce, 0);
      r.scene.position.set(0.54, bounce * 0.85, 0);
      s.scene.rotation.y = 0.42;
      r.scene.rotation.y = -0.42;
      aimArmChainVRM(s, 'left', [0.58 + waveOsc * 0.2, 0.72, 0.32], [0.28 + waveOsc * 0.4, 0.9, 0.2]);
      aimArmChainVRM(r, 'right', [-0.58 - waveOsc * 0.2, 0.72, 0.32], [-0.28 - waveOsc * 0.4, 0.9, 0.2]);
      break;
    }

    case 'talking_dialogue': {
      const speakerRight = beat?.dialogueSpeaker === 'recipient';
      const talkOsc = Math.sin(tSec * 4.4) * 0.15;
      s.scene.position.set(-0.52, 0, 0);
      r.scene.position.set(0.52, 0, 0);
      s.scene.rotation.y = 0.98;
      r.scene.rotation.y = -0.98;
      if (speakerRight) {
        aimArmChainVRM(r, 'left', [0.2, -0.58, 0.78], [-0.22, 0.38 + talkOsc, 0.88]);
        if (sHead) sHead.rotation.x = Math.sin(tSec * 2.2) * 0.04;
      } else {
        aimArmChainVRM(s, 'right', [-0.2, -0.58, 0.78], [0.22, 0.38 + talkOsc, 0.88]);
        if (rHead) rHead.rotation.x = Math.sin(tSec * 2.2) * 0.04;
      }
      break;
    }

    case 'looking_back': {
      s.scene.position.set(-0.58, 0, 0);
      r.scene.position.set(0.62 + ease * 0.22, 0, 0);
      s.scene.rotation.y = 0.95;
      r.scene.rotation.y = 0.52;
      if (rChest) rChest.rotation.y = -0.28;
      if (rHead) rHead.rotation.y = -0.82;
      break;
    }

    case 'turning_around': {
      s.scene.position.set(-0.52, 0, 0);
      r.scene.position.set(0.52, 0, 0);
      s.scene.rotation.y = 0.9;
      r.scene.rotation.y = Math.PI - ease * 2.1;
      break;
    }

    case 'looking_at_partner':
    case 'standing_gaze':
    default: {
      s.scene.position.set(-0.52, 0, 0);
      r.scene.position.set(0.52, 0, 0);
      s.scene.rotation.y = 0.95;
      r.scene.rotation.y = -0.95;
      if (sSpine) sSpine.rotation.x = breathe;
      if (rSpine) rSpine.rotation.x = breathe;
      if (sHead) sHead.rotation.y = Math.sin(tSec * 0.8) * 0.06 + 0.14;
      if (rHead) rHead.rotation.y = -Math.sin(tSec * 0.8) * 0.06 - 0.14;
      break;
    }
  }

  // Apply user-chosen poseSpacing overrides cleanly before camera & lookAt sync
  if (dna?.sender.poseStyle === 'close_affectionate' || dna?.recipient.poseStyle === 'close_affectionate') {
    s.scene.position.x *= 0.86;
    r.scene.position.x *= 0.86;
  } else if (dna?.sender.poseStyle === 'relaxed_casual') {
    if (sHead) sHead.rotation.y += 0.05 * Math.sin(tSec * 1.1);
  }

  const speakingSide: 'sender' | 'recipient' =
    beat?.dialogueSpeaker ||
    (beat?.actorRole === 'recipient_to_sender' || beat?.actorRole === 'recipient' ? 'recipient' : 'sender');
  const hasSpoken = Boolean(beat?.dialogueText || action === 'talking_dialogue');

  let lipAmplitude: number | null = null;
  if (settings?.lipSyncFrames && settings.lipSyncFrames.length > 0 && settings.voiceNarration?.enableLipSync !== false) {
    const lipFps = Math.max(12, settings.lipSyncFrames.length / Math.max(1, settings.durationSeconds));
    const frameIdx = Math.min(settings.lipSyncFrames.length - 1, Math.max(0, Math.round(tSec * lipFps)));
    lipAmplitude = settings.lipSyncFrames[frameIdx] ?? 0;
  }

  // Smooth cross-beat skeletal SLERP prevents jerky pose teleports at scene boundaries
  if (state.prevPoseSnapshot && poseBlend < 0.999) {
    const w = smoothstep(poseBlend);
    blendActorFromSnapshot(s, state.prevPoseSnapshot.sender, w);
    blendActorFromSnapshot(r, state.prevPoseSnapshot.recipient, w);
  }
  state.curPoseSnapshot = {
    sender: captureActorPose(s),
    recipient: captureActorPose(r),
  };

  const senderExpression =
    dna?.sender.defaultExpression && dna.sender.defaultExpression !== 'auto'
      ? dna.sender.defaultExpression
      : expression;
  const recipientExpression =
    action === 'kneeling_proposal'
      ? 'touched_amazed'
      : action === 'crying_comfort'
        ? 'teary_sad'
        : dna?.recipient.defaultExpression && dna.recipient.defaultExpression !== 'auto'
          ? dna.recipient.defaultExpression
          : expression;

  const senderHasAudioLip = lipAmplitude !== null && lipAmplitude > 0.03 && speakingSide === 'sender';
  const recipientHasAudioLip = lipAmplitude !== null && lipAmplitude > 0.03 && speakingSide === 'recipient';

  applyVRMExpression(
    s,
    senderExpression,
    tSec,
    0.3,
    hasSpoken && speakingSide === 'sender',
    eyesClosedOnClose,
    senderHasAudioLip ? lipAmplitude : null,
  );
  applyVRMExpression(
    r,
    recipientExpression,
    tSec,
    1.9,
    hasSpoken && speakingSide === 'recipient',
    eyesClosedOnClose,
    recipientHasAudioLip ? lipAmplitude : null,
  );

  // Subtle natural chest breathing + speaking/listening head micro-life prevents frozen mannequins
  if (sChest) sChest.rotation.x += Math.sin(tSec * 1.9 + 0.2) * 0.014;
  if (rChest) rChest.rotation.x += Math.sin(tSec * 1.9 + 1.5) * 0.014;
  if (sHead) {
    sHead.rotation.x += Math.sin(tSec * (hasSpoken && speakingSide === 'sender' ? 4.2 : 1.3) + 0.4) * (hasSpoken && speakingSide === 'sender' ? 0.036 : 0.016);
    sHead.rotation.z += Math.sin(tSec * 0.85 + 0.7) * 0.018;
  }
  if (rHead) {
    rHead.rotation.x += Math.sin(tSec * (hasSpoken && speakingSide === 'recipient' ? 4.2 : 1.2) + 1.6) * (hasSpoken && speakingSide === 'recipient' ? 0.036 : 0.016);
    rHead.rotation.z += Math.cos(tSec * 0.82 + 1.1) * 0.018;
  }

  // Sync eye gaze targets with subtle organic saccades so eyes stay alive across scenes
  s.scene.updateMatrixWorld(true);
  r.scene.updateMatrixWorld(true);
  if (state.senderLookTarget && rHead) {
    rHead.getWorldPosition(state.senderLookTarget.position);
    state.senderLookTarget.position.x += Math.sin(tSec * 0.7 + 0.3) * 0.035;
    state.senderLookTarget.position.y += 0.06 + Math.cos(tSec * 0.9) * 0.02;
  }
  if (state.recipientLookTarget && sHead) {
    sHead.getWorldPosition(state.recipientLookTarget.position);
    state.recipientLookTarget.position.x += Math.cos(tSec * 0.65 + 1.2) * 0.035;
    state.recipientLookTarget.position.y += 0.06 + Math.sin(tSec * 0.85) * 0.02;
  }

  const rawDt = state.lastPoseTime !== undefined ? tSec - state.lastPoseTime : 1 / 30;
  const prevSX = s.scene.userData.prevX as number | undefined;
  const prevRX = r.scene.userData.prevX as number | undefined;
  const seekedOrDisjoint =
    prevSX === undefined ||
    prevRX === undefined ||
    Math.abs(rawDt) > 0.25 ||
    (Math.abs(prevSX - s.scene.position.x) > 0.45 && poseBlend >= 0.999);

  s.scene.userData.prevX = s.scene.position.x;
  r.scene.userData.prevX = r.scene.position.x;
  state.lastPoseTime = tSec;

  if (seekedOrDisjoint) {
    s.update(0);
    r.update(0);
    s.springBoneManager?.reset();
    r.springBoneManager?.reset();
    s.update(0);
    r.update(0);
  } else {
    const dt = Math.min(0.05, Math.max(0.008, rawDt));
    s.update(dt);
    r.update(dt);
  }
}

export async function preloadHumanScene3D(params: {
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  width?: number;
  height?: number;
  assetBaseUrl?: string;
}): Promise<boolean> {
  const effectiveCategory =
    params.settings.animationCategory || params.analysis.recommendedAnimationCategory || '3d_animation';
  if (effectiveCategory !== '3d_animation' && effectiveCategory !== 'cinematic_hybrid') {
    return false;
  }

  const state = ensureStudio(params.width || 720, params.height || 1280);
  if (!state) return false;

  const dna = params.settings.characterDNA || params.analysis.characterDNA;
  if (!dna) return false;

  const assetBaseUrl = params.assetBaseUrl ?? '/human-assets/';
  const isSameGenderPair =
    dna.sender.genderPresentation === dna.recipient.genderPresentation &&
    dna.sender.genderPresentation !== 'neutral';

  const sig = JSON.stringify({
    seed: dna.consistencySeed,
    s: dna.sender,
    r: dna.recipient,
    rel: params.input.relationship,
    occ: params.input.occasion,
    emo: params.analysis.primaryEmotion,
    base: assetBaseUrl,
  });

  if (state.vrmSignature === sig && state.senderVRM && state.recipientVRM) {
    if (!state.senderVRM.scene.parent) state.scene.add(state.senderVRM.scene);
    if (!state.recipientVRM.scene.parent) state.scene.add(state.recipientVRM.scene);
    return true;
  }

  const useSwFastPath = state.canvas.dataset.sw === '1';
  try {
    const [{ vrm: senderVRM }, { vrm: recipientVRM }] = await Promise.all([
      loadBuiltHumanVRM({
        spec: dna.sender,
        input: params.input,
        isSameGenderPair,
        primaryEmotion: params.analysis.primaryEmotion,
        assetBaseUrl,
        lightweightShader: useSwFastPath,
      }),
      loadBuiltHumanVRM({
        spec: dna.recipient,
        input: params.input,
        isSameGenderPair,
        primaryEmotion: params.analysis.primaryEmotion,
        assetBaseUrl,
        lightweightShader: useSwFastPath,
      }),
    ]);

    if (state.senderVRM?.scene) state.scene.remove(state.senderVRM.scene);
    if (state.recipientVRM?.scene) state.scene.remove(state.recipientVRM.scene);
    if (state.senderRig?.root) {
      state.scene.remove(state.senderRig.root);
      state.senderRig = undefined;
    }
    if (state.recipientRig?.root) {
      state.scene.remove(state.recipientRig.root);
      state.recipientRig = undefined;
    }

    if (!state.senderLookTarget) {
      state.senderLookTarget = new THREE.Object3D();
      state.scene.add(state.senderLookTarget);
    }
    if (!state.recipientLookTarget) {
      state.recipientLookTarget = new THREE.Object3D();
      state.scene.add(state.recipientLookTarget);
    }
    if (senderVRM.lookAt) senderVRM.lookAt.target = state.senderLookTarget;
    if (recipientVRM.lookAt) recipientVRM.lookAt.target = state.recipientLookTarget;

    state.senderVRM = senderVRM;
    state.recipientVRM = recipientVRM;
    state.vrmSignature = sig;
    state.scene.add(senderVRM.scene);
    state.scene.add(recipientVRM.scene);

    // Pre-compile WebGL shaders & upload VRM textures before frame 0 loop so rendering stays smooth
    try {
      state.renderer.compile(state.scene, state.camera);
    } catch {
      // ignore shader compile warm-up failure
    }
    return true;
  } catch (err) {
    console.warn('[Vidan Human VRM] Falling back to procedural rig:', err);
    state.senderVRM = null;
    state.recipientVRM = null;
    return false;
  }
}

function updateLighting3D(state: WebGLStudioState, lighting: LightingMood, palette: PaletteColors, tSec: number, isCloseup = false) {
  state.rimLight.color.copy(parseColor(palette.characterRim));
  state.accentLight.color.set('#fff7ee').lerp(parseColor(palette.accentPrimary), 0.16);
  state.accentLight.intensity = isCloseup ? 2.45 : 2.05;

  switch (lighting) {
    case 'candlelight_warm':
    case 'golden_hour':
      state.keyLight.color.set('#fff0d9').lerp(parseColor('#fde68a'), 0.28);
      state.keyLight.intensity = 2.35 + Math.sin(tSec * 5.2) * 0.06;
      state.fillLight.color.set('#ffe4ea');
      state.fillLight.groundColor.set('#533f4d');
      state.fillLight.intensity = 1.44;
      break;
    case 'moonlit_silver':
    case 'soft_rain_overcast':
      state.keyLight.color.set('#eaf4ff');
      state.keyLight.intensity = 2.05;
      state.fillLight.color.set('#d8e8ff');
      state.fillLight.groundColor.set('#374662');
      state.fillLight.intensity = 1.38;
      break;
    case 'dramatic_spotlight':
      state.keyLight.color.set('#fff8eb');
      state.keyLight.intensity = 2.55;
      state.fillLight.color.set('#f1f5f9');
      state.fillLight.groundColor.set('#3d3848');
      state.fillLight.intensity = 1.08;
      break;
    default:
      state.keyLight.color.set('#fff8f0').lerp(parseColor(palette.accentPrimary), 0.14);
      state.keyLight.intensity = 2.28;
      state.fillLight.color.set('#fceee9').lerp(parseColor(palette.accentSecondary), 0.18);
      state.fillLight.groundColor.set('#4a3a58');
      state.fillLight.intensity = 1.42;
      break;
  }
}

export function renderScene3DToCanvas(
  width: number,
  height: number,
  tSec: number,
  params: RenderScene3DParams
): HTMLCanvasElement | null {
  const state = ensureStudio(width, height);
  if (!state) return null;

  const { beat, localProgress, settings, dna, palette, transparentBg, endingActive } = params;
  const charStyle = settings.characterStyle || 'realistic_cinematic';
  const sceneKey = [
    dna.consistencySeed,
    beat.environment,
    beat.weatherEffect,
    charStyle,
    palette.skyTop,
    palette.skyHorizon,
    palette.accentPrimary,
    transparentBg ? 'trans' : 'opaque',
  ].join('|');

  const isContiguous =
    state.lastRenderedTime !== undefined &&
    tSec >= state.lastRenderedTime &&
    tSec - state.lastRenderedTime < 0.25;
  if (!isContiguous) {
    state.prevPoseSnapshot = undefined;
    state.prevCamSnapshot = undefined;
    state.beatBlendStartSec = undefined;
    state.lastBeatIdx = beat.sceneIndex;
  } else if (state.lastBeatIdx !== undefined && state.lastBeatIdx !== beat.sceneIndex) {
    if (state.curPoseSnapshot) {
      state.prevPoseSnapshot = clonePairSnapshot(state.curPoseSnapshot);
    }
    if (state.curCamSnapshot) {
      state.prevCamSnapshot = {
        pos: state.curCamSnapshot.pos.clone(),
        target: state.curCamSnapshot.target.clone(),
        fov: state.curCamSnapshot.fov,
      };
    }
    state.beatBlendStartSec = tSec;
    state.lastBeatIdx = beat.sceneIndex;
  } else {
    state.lastBeatIdx = beat.sceneIndex;
  }
  state.lastRenderedTime = tSec;

  const beatBlend =
    state.beatBlendStartSec !== undefined ? clamp01((tSec - state.beatBlendStartSec) / 0.45) : 1;

  const hasCharacters = Boolean(
    (state.senderVRM && state.recipientVRM) || (state.senderRig && state.recipientRig)
  );
  if (state.sceneKey !== sceneKey || !hasCharacters) {
    rebuildWorldStage(
      state,
      beat.environment,
      beat.weatherEffect,
      charStyle,
      dna,
      palette,
      settings.seed || 777,
      Boolean(transparentBg)
    );
    state.sceneKey = sceneKey;
  }

  const isCloseupShot = beat.cameraShot === 'emotional_closeup' || beat.cameraShot === 'extreme_closeup';
  updateLighting3D(state, beat.lighting, palette, tSec, isCloseupShot);

  // Animate 3D weather particles
  for (const p of state.particles) {
    if (beat.weatherEffect === 'rain_puddles') {
      const y = ((p.baseY - tSec * p.speed) % 6.5 + 6.5) % 6.5;
      p.mesh.position.set(p.baseX - tSec * 0.4, y, p.baseZ);
      p.mesh.rotation.z = 0.14;
    } else if (beat.weatherEffect === 'snowflakes' || beat.weatherEffect === 'sakura_petals') {
      const y = ((p.baseY - tSec * p.speed * 0.65) % 6.5 + 6.5) % 6.5;
      const x = p.baseX + Math.sin(tSec * 1.4 + p.phase) * p.sway;
      p.mesh.position.set(x, y, p.baseZ);
      p.mesh.rotation.x = tSec * 1.5 + p.phase;
      p.mesh.rotation.y = tSec * 1.1;
    } else {
      const y = (p.baseY + tSec * p.speed * 0.35) % 6.5;
      const x = p.baseX + Math.sin(tSec * 1.2 + p.phase) * p.sway;
      p.mesh.position.set(x, y, p.baseZ);
    }
  }

  // Animate floating 3D lanterns
  for (const l of state.lanterns) {
    const ud = l.userData as { baseY: number; speed: number; phase: number };
    l.position.y = ud.baseY + Math.sin(tSec * ud.speed + ud.phase) * 0.45 + tSec * 0.12;
    l.rotation.y = Math.sin(tSec * 0.7 + ud.phase) * 0.25;
  }

  // Animate fairy bulbs twinkle
  state.fireflyOrbs.forEach((orb, idx) => {
    const pulse = 0.78 + 0.32 * Math.sin(tSec * 3.4 + idx * 0.9);
    orb.scale.setScalar(pulse);
  });

  // Gentle water ripple
  if (state.waterPlane) {
    state.waterPlane.position.y = -0.02 + Math.sin(tSec * 1.8) * 0.012;
  }

  if (state.senderVRM && state.recipientVRM) {
    choreographPairVRM(state, beat.characterAction, beat.expression, tSec, localProgress, beat, settings, dna, beatBlend);
    if (state.contactShadowSender && state.contactShadowSender.visible) {
      state.contactShadowSender.position.set(state.senderVRM.scene.position.x, 0.006, state.senderVRM.scene.position.z);
    }
    if (state.contactShadowRecipient && state.contactShadowRecipient.visible) {
      state.contactShadowRecipient.position.set(state.recipientVRM.scene.position.x, 0.006, state.recipientVRM.scene.position.z);
    }
  } else {
    choreographPair3D(state, beat.characterAction, beat.expression, tSec, localProgress, beat);
    if (state.contactShadowSender && state.contactShadowSender.visible && state.senderRig) {
      state.contactShadowSender.position.set(state.senderRig.root.position.x, 0.006, state.senderRig.root.position.z);
    }
    if (state.contactShadowRecipient && state.contactShadowRecipient.visible && state.recipientRig) {
      state.contactShadowRecipient.position.set(state.recipientRig.root.position.x, 0.006, state.recipientRig.root.position.z);
    }
  }
  positionCamera3D(state, beat.cameraShot, width / Math.max(1, height), localProgress, tSec, beat.characterAction, beatBlend, Boolean(endingActive));

  // Compute exact screen-space vertical bounds of both actors' heads/chins for overlap-free ending card placement
  state.scene.updateMatrixWorld(true);
  state.camera.updateMatrixWorld(true);
  let minHeadTopY = 1;
  let maxChinY = 0;
  const projVec = new THREE.Vector3();
  const sampleHeadPoints = (obj: THREE.Object3D | null | undefined, topOff: number, chinOff: number) => {
    if (!obj) return;
    obj.getWorldPosition(projVec);
    projVec.y += topOff;
    projVec.project(state.camera);
    const topScreen = (1 - projVec.y) * 0.5;
    obj.getWorldPosition(projVec);
    projVec.y -= chinOff;
    projVec.project(state.camera);
    const chinScreen = (1 - projVec.y) * 0.5;
    if (Number.isFinite(topScreen)) minHeadTopY = Math.min(minHeadTopY, topScreen);
    if (Number.isFinite(chinScreen)) maxChinY = Math.max(maxChinY, chinScreen);
  };
  if (state.senderVRM && state.recipientVRM) {
    sampleHeadPoints(state.senderVRM.humanoid.getNormalizedBoneNode('head'), 0.24, 0.08);
    sampleHeadPoints(state.recipientVRM.humanoid.getNormalizedBoneNode('head'), 0.24, 0.08);
  } else if (state.senderRig && state.recipientRig) {
    sampleHeadPoints(state.senderRig.headGroup, 0.22, 0.14);
    sampleHeadPoints(state.recipientRig.headGroup, 0.22, 0.14);
  }
  lastScene3DSafeArea =
    minHeadTopY < maxChinY
      ? {
          minHeadTopY: clamp01(minHeadTopY),
          maxChinY: clamp01(maxChinY),
        }
      : null;

  state.renderer.render(state.scene, state.camera);
  return state.canvas;
}
