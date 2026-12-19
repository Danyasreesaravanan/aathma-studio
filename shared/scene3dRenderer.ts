import * as THREE from 'three';
import type { PaletteColors } from './palettes';
import type {
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterIdentityDNA,
  CharacterVisualStyle,
  FacialExpressionType,
  LightingMood,
  SceneBeat,
  SceneVisualSettings,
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
  waterPlane?: THREE.Mesh;
  senderRig?: CharacterRig3D;
  recipientRig?: CharacterRig3D;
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
  if (isSoftwareGL) return 0.54;
  // At 1080p/4K keep smooth hardware fill-rate while Canvas2D renders razor-sharp vector typography on top
  if (Math.max(width, height) >= 1800) return 0.72;
  return 1.0;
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
      antialias: !isAutomation,
      alpha: false,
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
    const isSoftwareGL = isAutomation || /swiftshader|llvmpipe|software/i.test(rendererStr);
    canvas.dataset.sw = isSoftwareGL ? '1' : '0';

    const scale = getWebGLScale(width, height, isSoftwareGL);
    const rw = Math.max(256, Math.round(width * scale));
    const rh = Math.max(192, Math.round(height * scale));

    renderer.setPixelRatio(1);
    renderer.setSize(rw, rh, false);
    renderer.shadowMap.enabled = !isSoftwareGL;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 140);

    const fillLight = new THREE.HemisphereLight('#ffd1dc', '#18182e', 0.85);
    scene.add(fillLight);

    const keyLight = new THREE.DirectionalLight('#fff1d6', 2.0);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = !isSoftwareGL;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#fb7185', 1.35);
    rimLight.position.set(-4.5, 5.2, -5.0);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight('#fbbf24', 2.2, 16, 1.5);
    accentLight.position.set(0, 2.4, 2.5);
    scene.add(accentLight);

    const ringGlowLight = new THREE.PointLight('#fde68a', 0, 5, 1.8);
    scene.add(ringGlowLight);

    const ringBoxGroup = buildProposalRingBox();
    ringBoxGroup.visible = false;
    scene.add(ringBoxGroup);

    const benchGroup = buildRomanticBench();
    benchGroup.visible = false;
    scene.add(benchGroup);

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
  seed: number
) {
  const { scene, ringBoxGroup, benchGroup } = state;

  // Keep permanent structural nodes (lights, ringBoxGroup, benchGroup), remove stage meshes
  const keepSet = new Set<THREE.Object3D>([
    state.keyLight,
    state.rimLight,
    state.fillLight,
    state.accentLight,
    state.ringGlowLight,
    ringBoxGroup,
    benchGroup,
  ]);
  for (let i = scene.children.length - 1; i >= 0; i--) {
    const child = scene.children[i];
    if (!keepSet.has(child)) {
      scene.remove(child);
    }
  }

  state.particles = [];
  state.fireflyOrbs = [];
  state.lanterns = [];
  state.waterPlane = undefined;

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
  scene.fog = new THREE.FogExp2(palette.skyHorizon, 0.022);

  // Sun / Moon orb (warm sunlit disk in daylight/beach/waterfall, soft moon at night)
  const isDawnOrGolden =
    palette.isDaylight ||
    env === 'mountain_temple_dawn' ||
    env === 'golden_meadow' ||
    env === 'cherry_blossom_breeze' ||
    env === 'sunlit_beach' ||
    env === 'emerald_waterfall';
  const sunMoonGeo = new THREE.SphereGeometry(isDawnOrGolden ? 3.1 : 2.5, 20, 16);
  const sunMoonMat = new THREE.MeshBasicMaterial({
    color: isDawnOrGolden ? palette.accentPrimary : '#fff7ed',
  });
  const sunMoonMesh = new THREE.Mesh(sunMoonGeo, sunMoonMat);
  sunMoonMesh.position.set(env === 'cozy_indoor_window' ? 2.4 : 0, 7.2, -26);
  sunMoonMesh.visible = env !== 'futuristic_skyline';
  scene.add(sunMoonMesh);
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
      roughness: 0.92,
      flatShading: true,
    });
    for (let i = 0; i < 9; i++) {
      const h = 3.2 + rng() * 4.8;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(3.8 + rng() * 2.4, h, 5), mtnMat);
      peak.position.set(-16 + i * 4.0 + (rng() - 0.5) * 1.4, h * 0.45, -16 - rng() * 7);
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
      ? new THREE.CylinderGeometry(0.012, 0.012, 0.42, 4)
      : weather === 'sakura_petals'
        ? new THREE.PlaneGeometry(0.11, 0.08)
        : new THREE.SphereGeometry(weather === 'snowflakes' ? 0.048 : 0.036, 5, 4);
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
    opacity: 0.84,
    side: THREE.DoubleSide,
  });

  const pCount = isSW ? 24 : weather === 'rain_puddles' ? 75 : 52;
  for (let i = 0; i < pCount; i++) {
    const m = new THREE.Mesh(particleGeo, particleMat);
    const baseX = (rng() - 0.5) * 11;
    const baseY = rng() * 6.5;
    const baseZ = -3.5 + rng() * 6.2;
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

  // 6. Build Sender + Recipient Character Rigs
  state.senderRig = buildCharacterRig3D(dna.sender, style, palette);
  state.recipientRig = buildCharacterRig3D(dna.recipient, style, palette);
  scene.add(state.senderRig.root);
  scene.add(state.recipientRig.root);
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
  action: CharacterActionType
) {
  const { camera } = state;
  const portraitBoost = aspect < 0.8 ? 1.48 : aspect < 1.15 ? 1.18 : 1.0;
  const ease = smoothstep(localProgress);

  const focusY = action === 'sitting_together' ? 1.18 : action === 'kneeling_proposal' ? 1.25 : 1.48;

  switch (shot) {
    case 'wide_establishing': {
      camera.fov = 46;
      camera.position.set(Math.sin(tSec * 0.25) * 0.6, 2.35, 6.4 * portraitBoost - ease * 0.5);
      camera.lookAt(0, focusY, 0);
      break;
    }
    case 'emotional_closeup': {
      camera.fov = 31;
      const closeZ = (2.7 - ease * 0.25) * (aspect < 0.8 ? 1.35 : 1.0);
      camera.position.set(Math.sin(tSec * 0.3) * 0.12, focusY + 0.24, closeZ);
      camera.lookAt(0, focusY + 0.22, 0);
      break;
    }
    case 'extreme_closeup': {
      camera.fov = 23;
      const extZ = (2.05 - ease * 0.2) * (aspect < 0.8 ? 1.35 : 1.0);
      camera.position.set(Math.sin(tSec * 0.25) * 0.08, focusY + 0.28, extZ);
      camera.lookAt(0, focusY + 0.26, 0);
      break;
    }
    case 'follow_character': {
      camera.fov = 40;
      const leadX = (1 - ease) * -1.45;
      camera.position.set(leadX + 0.65, focusY + 0.22, (4.3 - ease * 0.8) * portraitBoost);
      camera.lookAt(leadX * 0.85, focusY + 0.1, 0);
      break;
    }
    case 'dolly_push_in': {
      camera.fov = 39;
      camera.position.set(0, focusY + 0.18, (5.2 - ease * 1.45) * portraitBoost);
      camera.lookAt(0, focusY + 0.1, 0);
      break;
    }
    case 'tracking_side': {
      camera.fov = 40;
      camera.position.set(-1.35 + ease * 2.7, focusY + 0.25, 4.35 * portraitBoost);
      camera.lookAt(0, focusY + 0.08, 0);
      break;
    }
    case 'gentle_orbit': {
      camera.fov = 39;
      const ang = (ease - 0.5) * 0.72;
      const radius = 4.2 * portraitBoost;
      camera.position.set(Math.sin(ang) * radius, focusY + 0.35, Math.cos(ang) * radius);
      camera.lookAt(0, focusY + 0.06, 0);
      break;
    }
    case 'low_angle_hero': {
      camera.fov = 44;
      camera.position.set(0.25, 0.72, 3.85 * portraitBoost);
      camera.lookAt(0, focusY + 0.48, -0.5);
      break;
    }
    case 'pan_horizon': {
      camera.fov = 44;
      camera.position.set(0, 3.3 - ease * 1.6, 5.2 * portraitBoost);
      camera.lookAt(0, focusY + (1 - ease) * 1.8, -1.0);
      break;
    }
    case 'medium_two_shot':
    default: {
      camera.fov = 38;
      camera.position.set(Math.sin(tSec * 0.35) * 0.22, focusY + 0.18, 3.9 * portraitBoost);
      camera.lookAt(0, focusY + 0.05, 0);
      break;
    }
  }
  camera.updateProjectionMatrix();
}

function updateLighting3D(state: WebGLStudioState, lighting: LightingMood, palette: PaletteColors, tSec: number) {
  state.rimLight.color.copy(parseColor(palette.characterRim));
  state.accentLight.color.copy(parseColor(palette.accentPrimary));

  switch (lighting) {
    case 'candlelight_warm':
    case 'golden_hour':
      state.keyLight.color.set('#fde68a');
      state.keyLight.intensity = 2.15 + Math.sin(tSec * 5.2) * 0.1;
      state.fillLight.color.set('#fda4af');
      state.fillLight.groundColor.set('#2a121f');
      state.fillLight.intensity = 0.92;
      break;
    case 'moonlit_silver':
    case 'soft_rain_overcast':
      state.keyLight.color.set('#bae6fd');
      state.keyLight.intensity = 1.65;
      state.fillLight.color.set('#93c5fd');
      state.fillLight.groundColor.set('#0f172a');
      state.fillLight.intensity = 0.85;
      break;
    case 'dramatic_spotlight':
      state.keyLight.color.set('#fffbeb');
      state.keyLight.intensity = 2.55;
      state.fillLight.intensity = 0.48;
      break;
    default:
      state.keyLight.color.copy(parseColor(palette.accentPrimary));
      state.keyLight.intensity = 2.0;
      state.fillLight.color.copy(parseColor(palette.accentSecondary));
      state.fillLight.intensity = 0.9;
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

  const { beat, localProgress, settings, dna, palette } = params;
  const charStyle = settings.characterStyle || 'stylized_3d';
  const sceneKey = [
    dna.consistencySeed,
    beat.environment,
    beat.weatherEffect,
    charStyle,
    palette.skyTop,
    palette.skyHorizon,
    palette.accentPrimary,
  ].join('|');

  if (state.sceneKey !== sceneKey || !state.senderRig || !state.recipientRig) {
    rebuildWorldStage(state, beat.environment, beat.weatherEffect, charStyle, dna, palette, settings.seed || 777);
    state.sceneKey = sceneKey;
  }

  updateLighting3D(state, beat.lighting, palette, tSec);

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

  choreographPair3D(state, beat.characterAction, beat.expression, tSec, localProgress, beat);
  positionCamera3D(state, beat.cameraShot, width / Math.max(1, height), localProgress, tSec, beat.characterAction);

  state.renderer.render(state.scene, state.camera);
  return state.canvas;
}
