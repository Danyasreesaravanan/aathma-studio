import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  CheckCircle2,
  Eye,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import type { CharacterAppearanceSpec, UILanguage, VideoInputPayload } from '../../shared/types';
import { loadBuiltHumanVRM } from '../../shared/humanAvatarBuilder';
import { fitCharacterFromPhoto } from '../utils/photoFaceFitter';

export const HAIR_STYLE_OPTIONS: Array<{
  value: CharacterAppearanceSpec['hairStyle'];
  label: string;
}> = [
  { value: 'long_flowing', label: 'Long Flowing' },
  { value: 'braided_waves', label: 'Classic Braid' },
  { value: 'ponytail_chic', label: 'High Ponytail' },
  { value: 'curly_bob', label: 'Curled Under Bob' },
  { value: 'blunt_bob_bangs', label: 'Blunt Bob + Bangs' },
  { value: 'straight_bangs', label: 'Soft Straight Bangs' },
  { value: 'inverted_bob', label: 'Inverted Sleek Bob' },
  { value: 'sleek_bob', label: 'Classic Chin Bob' },
  { value: 'afro_curls', label: 'Voluminous Afro Curls' },
  { value: 'short_tapered', label: 'Short Side Part' },
  { value: 'side_parted', label: 'Short Cropped' },
  { value: 'textured_crop', label: 'Textured Taper Crop' },
  { value: 'shaggy_layers', label: 'Soft Shaggy Layers' },
  { value: 'messy_waves', label: 'Tousled / Messy' },
];

export const OUTFIT_STYLE_OPTIONS: Array<{
  value: CharacterAppearanceSpec['outfitStyle'];
  label: string;
}> = [
  { value: 'flowing_dress', label: 'Romantic Long Dress' },
  { value: 'midi_halter_dress', label: 'Halter Midi Dress' },
  { value: 'lace_ruffle_dress', label: 'Lace Ruffle Celebration Dress' },
  { value: 'tiered_ethnic_dress', label: 'Tiered Festive Dress' },
  { value: 'evening_gown', label: 'Evening Keyhole Gown' },
  { value: 'bodice_skirt', label: 'Fitted Top & Long Skirt' },
  { value: 'turtleneck_skirt', label: 'Turtleneck Top & Flowing Skirt' },
  { value: 'traditional_saree', label: 'Traditional Festive Drape' },
  { value: 'festive_kurta', label: 'Festive Kurta & Trousers' },
  { value: 'festive_sherwani', label: 'Festive Sherwani Tunic' },
  { value: 'female_business_suit', label: 'Women’s Tailored Suit' },
  { value: 'tailored_coat', label: 'Classic Formal Suit' },
  { value: 'modern_jacket_suit', label: 'Modern Smart Jacket Suit' },
  { value: 'casual_suit', label: 'Smart Casual Blazer Suit' },
  { value: 'smart_polo_pants', label: 'Polo Shirt & Trousers' },
  { value: 'casual_knit', label: 'Cozy Knit Sweater' },
  { value: 'streetwear_casual', label: 'Relaxed Knit & Cargo Pants' },
  { value: 'casual_tee_pants', label: 'Casual T-Shirt & Pants' },
  { value: 'hoodie_casual', label: 'Relaxed Casual Top' },
];

interface CharacterPresetTemplate {
  id: string;
  label: string;
  patch: Partial<CharacterAppearanceSpec>;
}

const CHARACTER_PRESETS: CharacterPresetTemplate[] = [
  {
    id: 'indian_festive',
    label: 'Indian Festive Grace',
    patch: {
      outfitStyle: 'traditional_saree',
      outfitPrimaryHex: '#7e22ce',
      outfitAccentHex: '#f59e0b',
      hairColorHex: '#181414',
      defaultExpression: 'smiling',
    },
  },
  {
    id: 'royal_sherwani_formal',
    label: 'Festive Kurta / Sherwani',
    patch: {
      outfitStyle: 'festive_sherwani',
      outfitPrimaryHex: '#581c87',
      outfitAccentHex: '#fde68a',
      beardStyle: 'short_beard',
      defaultExpression: 'tender_gaze',
    },
  },
  {
    id: 'modern_cinema',
    label: 'Modern Cinema Look',
    patch: {
      outfitStyle: 'modern_jacket_suit',
      outfitPrimaryHex: '#1e293b',
      outfitAccentHex: '#cbd5e1',
      eyewearStyle: 'black_frames',
      hasGlasses: true,
    },
  },
  {
    id: 'warm_casual',
    label: 'Cozy Everyday Warmth',
    patch: {
      outfitStyle: 'casual_knit',
      outfitPrimaryHex: '#9d174d',
      outfitAccentHex: '#334155',
      hasGlasses: false,
      eyewearStyle: 'none',
      hatStyle: 'none',
    },
  },
  {
    id: 'evening_romance',
    label: 'Evening Gown / Suit',
    patch: {
      outfitStyle: 'evening_gown',
      outfitPrimaryHex: '#881337',
      outfitAccentHex: '#f59e0b',
      defaultExpression: 'blissful_closed',
      poseStyle: 'close_affectionate',
    },
  },
];

const SKIN_SWATCHES: Array<{ label: string; tone: string; shadow: string }> = [
  { label: 'Fair', tone: '#f0cbb5', shadow: '#c5987e' },
  { label: 'Wheatish', tone: '#e0ab89', shadow: '#b87d5b' },
  { label: 'Golden Tan', tone: '#c78c66', shadow: '#9c6240' },
  { label: 'Warm Brown', tone: '#9c6445', shadow: '#72442c' },
  { label: 'Deep Brown', tone: '#6b422d', shadow: '#492b1c' },
];

const HAIR_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: 'Jet Black', hex: '#181414' },
  { label: 'Dark Brown', hex: '#312018' },
  { label: 'Chestnut', hex: '#543522' },
  { label: 'Auburn', hex: '#70321e' },
  { label: 'Blonde', hex: '#b8945e' },
  { label: 'Silver Grey', hex: '#8b8885' },
];

const EYE_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: 'Dark Brown', hex: '#2c1b12' },
  { label: 'Hazel', hex: '#6b4528' },
  { label: 'Green', hex: '#2f6b47' },
  { label: 'Blue-Green', hex: '#2c6a73' },
  { label: 'Blue', hex: '#2b558a' },
];

const OUTFIT_SWATCHES: string[] = [
  '#881337',
  '#be185d',
  '#1e293b',
  '#312e81',
  '#0f766e',
  '#b45309',
  '#581c87',
  '#d6d3d1',
];

const AGE_PRESETS: Array<{ label: string; years: number; ageScale: number }> = [
  { label: 'Teen / Youth (16y)', years: 16, ageScale: 0.8 },
  { label: 'Young Adult (24y)', years: 24, ageScale: 0.96 },
  { label: 'Adult (34y)', years: 34, ageScale: 1.0 },
  { label: 'Parent / Mature (48y)', years: 48, ageScale: 1.04 },
  { label: 'Senior (62y)', years: 62, ageScale: 1.05 },
];

const FACE_PROPORTION_CONTROLS: Array<{ id: string; label: string }> = [
  { id: 'headWidth', label: 'Face Width' },
  { id: 'headLength', label: 'Face Length' },
  { id: 'chinWidth', label: 'Jaw / Chin Width' },
  { id: 'cheekbones', label: 'Cheekbones' },
  { id: 'noseWidth', label: 'Nose Width' },
  { id: 'noseLength', label: 'Nose Length' },
  { id: 'lips', label: 'Lip Fullness' },
  { id: 'eyeSize', label: 'Eye Size' },
];

export function createDefaultCharacterSpec(
  role: 'sender' | 'recipient',
  genderPresentation: CharacterAppearanceSpec['genderPresentation'] = role === 'sender' ? 'feminine' : 'masculine'
): CharacterAppearanceSpec {
  const fem = genderPresentation === 'feminine';
  return {
    role,
    genderPresentation,
    skinToneHex: '#e0ab89',
    skinShadowHex: '#b87d5b',
    hairStyle: fem ? (role === 'sender' ? 'long_flowing' : 'ponytail_chic') : role === 'sender' ? 'short_tapered' : 'messy_waves',
    hairColorHex: fem ? '#2c1915' : '#181414',
    outfitStyle: fem ? (role === 'sender' ? 'midi_halter_dress' : 'flowing_dress') : 'tailored_coat',
    outfitPrimaryHex: fem ? '#881337' : '#1e293b',
    outfitAccentHex: '#e5c17d',
    eyeColorHex: '#2c1b12',
    hasGlasses: false,
    ageScale: fem ? 0.96 : 1.01,
    ageYears: 25,
    stubbleAmount: fem ? 0 : 0.25,
  };
}

// ---------------------------------------------------------------------------
// Live 3D Character Portrait/Outfit Preview Canvas
// ---------------------------------------------------------------------------

const LiveHumanPreviewCanvas: React.FC<{
  spec: CharacterAppearanceSpec;
  isSameGenderPair: boolean;
  relationship: string;
  occasion: string;
}> = ({ spec, isSameGenderPair, relationship, occasion }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'face' | 'full'>('face');
  const [loading, setLoading] = useState(true);
  const [previewErr, setPreviewErr] = useState<string | null>(null);
  const viewModeRef = useRef<'face' | 'full'>(viewMode);
  viewModeRef.current = viewMode;

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let builtVrm: Awaited<ReturnType<typeof loadBuiltHumanVRM>>['vrm'] | null = null;

    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        setPreviewErr(null);

        const dummyInput: VideoInputPayload = {
          originalMessage: 'Preview',
          recipientName: 'Preview',
          relationship: relationship || 'Partner',
          relationshipCategory: 'Partner',
          purpose: 'Expressing feelings',
          purposeCategory: 'Expressing feelings',
          occasion: occasion || 'Just Because',
          occasionCategory: 'Just Because',
          optional: {},
          uiLanguage: 'en',
        };

        const { vrm } = await loadBuiltHumanVRM({
          spec,
          input: dummyInput,
          isSameGenderPair,
          primaryEmotion: 'love_romance',
          assetBaseUrl: '/human-assets/',
        });

        if (cancelled) return;
        builtVrm = vrm;

        const w = 168;
        const h = 216;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.className = 'h-full w-full rounded-xl object-cover';
        container.replaceChildren(canvas);

        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.setSize(w, h, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#3b2260');
        let envRT: THREE.WebGLRenderTarget | null = null;
        // Soft procedural studio environment reflection for realistic eye catchlights in live preview
        try {
          const pmrem = new THREE.PMREMGenerator(renderer);
          const envScene = new THREE.Scene();
          envScene.background = new THREE.Color('#2a1845');
          const keyGeo = new THREE.PlaneGeometry(4, 4);
          const keyMat = new THREE.MeshBasicMaterial({ color: '#fff7ed', side: THREE.DoubleSide });
          const keyCard = new THREE.Mesh(keyGeo, keyMat);
          keyCard.position.set(2, 3, 4);
          keyCard.lookAt(0, 0, 0);
          envScene.add(keyCard);
          const rimMat = new THREE.MeshBasicMaterial({ color: '#f3e8ff', side: THREE.DoubleSide });
          const rimCard = new THREE.Mesh(keyGeo, rimMat);
          rimCard.position.set(-3, 2, -2);
          rimCard.lookAt(0, 0, 0);
          envScene.add(rimCard);
          envRT = pmrem.fromScene(envScene, 0.04);
          scene.environment = envRT.texture;
          keyGeo.dispose();
          keyMat.dispose();
          rimMat.dispose();
          pmrem.dispose();
        } catch {
          // ignore PMREM fallback
        }
        scene.add(new THREE.HemisphereLight('#fff0f7', '#2b1b47', 1.32));
        const key = new THREE.DirectionalLight('#fff7f2', 2.25);
        key.position.set(1.8, 3.2, 3.0);
        scene.add(key);
        const rim = new THREE.DirectionalLight('#e879f9', 0.85);
        rim.position.set(-2.2, 2.4, -2.5);
        scene.add(rim);

        const camera = new THREE.PerspectiveCamera(28, w / h, 0.05, 20);
        vrm.scene.rotation.y = 0.18;
        scene.add(vrm.scene);

        const headNode = vrm.humanoid.getNormalizedBoneNode('head');
        const headY = headNode ? headNode.getWorldPosition(new THREE.Vector3()).y : 1.5;

        setLoading(false);

        const t0 = performance.now();
        const tick = (now: number) => {
          if (cancelled || !renderer || !builtVrm) return;
          const t = (now - t0) / 1000;
          builtVrm.scene.rotation.y = 0.16 * Math.sin(t * 0.7);
          const em = builtVrm.expressionManager;
          if (em) {
            const blinkCyc = t % 3.5;
            em.setValue('happy', 0.45);
            em.setValue('blink', blinkCyc > 3.35 ? Math.sin(((blinkCyc - 3.35) / 0.15) * Math.PI) : 0);
          }
          if (viewModeRef.current === 'face') {
            camera.fov = 26;
            camera.position.set(0, headY + 0.04, 1.05);
            camera.lookAt(0, headY + 0.02, 0);
          } else {
            camera.fov = 34;
            camera.position.set(0, headY * 0.62, 2.85);
            camera.lookAt(0, headY * 0.56, 0);
          }
          camera.updateProjectionMatrix();
          builtVrm.update(0.016);
          renderer.render(scene, camera);
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        if (!cancelled) {
          setLoading(false);
          setPreviewErr(err instanceof Error ? err.message : 'Preview unavailable');
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (rafId) cancelAnimationFrame(rafId);
      renderer?.dispose();
    };
  }, [
    spec.genderPresentation,
    spec.skinToneHex,
    spec.hairStyle,
    spec.hairColorHex,
    spec.outfitStyle,
    spec.outfitPrimaryHex,
    spec.outfitAccentHex,
    spec.eyeColorHex,
    spec.hasGlasses,
    spec.eyewearStyle,
    spec.hatStyle,
    spec.beardStyle,
    spec.eyebrowHeight,
    spec.poseStyle,
    spec.defaultExpression,
    spec.animationPreference,
    spec.stubbleAmount,
    spec.ageYears,
    spec.ageScale,
    spec.facePhotoPatchUrl,
    JSON.stringify(spec.faceModifiers || {}),
    isSameGenderPair,
  ]);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative h-[216px] w-[168px] overflow-hidden rounded-xl border border-violet-300 bg-[#3b2260] shadow-inner">
        <div ref={hostRef} className="h-full w-full" />
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#24133e]/65 text-[10px] text-violet-100">
            <Sparkles className="mb-1 h-4 w-4 animate-spin text-violet-200" />
            <span>Rendering 3D…</span>
          </div>
        )}
        {previewErr && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#24133e]/80 p-2 text-center text-[10px] text-rose-200">
            {previewErr}
          </div>
        )}
      </div>
      <div className="flex rounded-lg border border-violet-300 bg-white/85 p-0.5 text-[10px]">
        <button
          type="button"
          onClick={() => setViewMode('face')}
          className={`rounded-md px-2 py-0.5 font-medium transition ${
            viewMode === 'face' ? 'bg-violet-600 text-white' : 'text-[#5b4482] hover:text-[#261642]'
          }`}
        >
          Face
        </button>
        <button
          type="button"
          onClick={() => setViewMode('full')}
          className={`rounded-md px-2 py-0.5 font-medium transition ${
            viewMode === 'full' ? 'bg-violet-600 text-white' : 'text-[#5b4482] hover:text-[#261642]'
          }`}
        >
          Full Look
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Single Character Editor Card
// ---------------------------------------------------------------------------

interface SingleCharacterCardProps {
  title: string;
  role: 'sender' | 'recipient';
  spec: CharacterAppearanceSpec;
  isSameGenderPair: boolean;
  relationship: string;
  occasion: string;
  photoPreviewUrl: string | null;
  onPhotoPreviewUrl: (url: string | null) => void;
  onChange: (next: CharacterAppearanceSpec) => void;
  onResetAuto?: () => void;
}

const SingleCharacterCard: React.FC<SingleCharacterCardProps> = ({
  title,
  role,
  spec,
  isSameGenderPair,
  relationship,
  occasion,
  photoPreviewUrl,
  onPhotoPreviewUrl,
  onChange,
  onResetAuto,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fitting, setFitting] = useState(false);
  const [fitStatus, setFitStatus] = useState<string | null>(null);
  const [fitError, setFitError] = useState<string | null>(null);
  const [showFaceSliders, setShowFaceSliders] = useState(false);

  const patch = (p: Partial<CharacterAppearanceSpec>) => {
    onChange({ ...spec, ...p, role });
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFitting(true);
    setFitError(null);
    setFitStatus('Preparing photo...');

    const objUrl = URL.createObjectURL(file);
    onPhotoPreviewUrl(objUrl);

    try {
      const result = await fitCharacterFromPhoto({
        file,
        baseSpec: spec,
        assetBaseUrl: '/human-assets/',
        onStatus: (stage) => setFitStatus(stage),
      });
      onChange({
        ...spec,
        ...result.specPatch,
        role,
      });
      setFitStatus(result.summary);
    } catch (err) {
      setFitError(err instanceof Error ? err.message : 'Could not fit face from this photo.');
      setFitStatus(null);
    } finally {
      setFitting(false);
    }
  };

  const clearPhotoMatch = () => {
    onPhotoPreviewUrl(null);
    setFitStatus(null);
    setFitError(null);
    patch({
      facePhotoPatchUrl: undefined,
      referencePhotoUrl: undefined,
      faceModifiers: undefined,
      lockedFromPhoto: false,
    });
  };

  const selectedAgePreset =
    typeof spec.ageYears === 'number'
      ? AGE_PRESETS.reduce((best, cur) =>
          Math.abs(cur.years - spec.ageYears!) < Math.abs(best.years - spec.ageYears!) ? cur : best
        )
      : AGE_PRESETS[1];

  return (
    <div className="rounded-2xl border border-violet-300/80 bg-white/85 p-4 shadow-md shadow-violet-900/5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-violet-700" />
          <h3 className="text-sm font-semibold text-[#261642]">{title}</h3>
          {spec.lockedFromPhoto && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
              <CheckCircle2 className="h-3 w-3" />
              Photo Matched
            </span>
          )}
        </div>
        {onResetAuto && (
          <button
            type="button"
            onClick={onResetAuto}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-2 py-1 text-[10px] text-[#4c3770] hover:bg-violet-100"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Auto</span>
          </button>
        )}
      </div>

      {/* Photo Upload Row + Live 3D Human Preview */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <LiveHumanPreviewCanvas
          spec={spec}
          isSameGenderPair={isSameGenderPair}
          relationship={relationship}
          occasion={occasion}
        />

        <div className="flex flex-1 flex-col justify-between gap-2.5">
          {/* Reference Photo Box */}
          <div className="rounded-xl border border-dashed border-violet-400/70 bg-[#f4edfe] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-violet-800">
                <Camera className="h-3.5 w-3.5" />
                <span>Photo Face Match (Optional)</span>
              </div>
              {photoPreviewUrl || spec.referencePhotoUrl || spec.facePhotoPatchUrl ? (
                <button
                  type="button"
                  onClick={clearPhotoMatch}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              ) : null}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <div className="flex items-center gap-3">
              {photoPreviewUrl || spec.referencePhotoUrl ? (
                <img
                  src={photoPreviewUrl || spec.referencePhotoUrl}
                  alt={`${title} reference`}
                  className="h-12 w-12 shrink-0 rounded-lg border border-violet-300 object-cover"
                />
              ) : spec.facePhotoPatchUrl ? (
                <img
                  src={spec.facePhotoPatchUrl}
                  alt={title}
                  className="h-12 w-12 shrink-0 rounded-lg border border-emerald-400 bg-violet-100 object-cover"
                />
              ) : null}

              <button
                type="button"
                disabled={fitting}
                onClick={() => fileRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-violet-400/70 bg-gradient-to-r from-[#6d28d9] to-[#8b5cf6] px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{fitting ? 'Matching Face...' : photoPreviewUrl ? 'Change Photo' : 'Upload Face Photo'}</span>
              </button>
            </div>

            {fitStatus && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-emerald-700">{fitStatus}</p>
            )}
            {fitError && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-rose-700">{fitError}</p>
            )}
            {!fitStatus && !fitError && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-[#6b5392]">
                Runs locally in your browser (₹0): locks the same fitted 3D VRM face shape, skin tone, eyes, hair color & UV face projection across every scene. Side-profile/hair/neural likeness limits apply without paid GPU diffusion APIs.
              </p>
            )}
          </div>

          {/* Core Identity Controls */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] font-medium text-[#543d78]">Character Gender</label>
              <select
                value={spec.genderPresentation}
                onChange={(e) => {
                  const gp = e.target.value as CharacterAppearanceSpec['genderPresentation'];
                  const def = createDefaultCharacterSpec(role, gp);
                  patch({
                    genderPresentation: gp,
                    hairStyle: def.hairStyle,
                    outfitStyle: def.outfitStyle,
                    stubbleAmount: gp === 'feminine' ? 0 : spec.stubbleAmount ?? 0.25,
                  });
                }}
                className="w-full rounded-lg border border-violet-300 bg-white px-2.5 py-1.5 text-xs text-[#261642] outline-none"
              >
                <option value="feminine">Female</option>
                <option value="masculine">Male</option>
                <option value="neutral">Neutral</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-medium text-[#543d78]">Age Look</label>
              <select
                value={selectedAgePreset.years}
                onChange={(e) => {
                  const picked = AGE_PRESETS.find((a) => a.years === Number(e.target.value)) || AGE_PRESETS[1];
                  patch({ ageYears: picked.years, ageScale: picked.ageScale });
                }}
                className="w-full rounded-lg border border-violet-300 bg-white px-2.5 py-1.5 text-xs text-[#261642] outline-none"
              >
                {AGE_PRESETS.map((a) => (
                  <option key={a.years} value={a.years}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Appearance, Hair & Dress Customization Grid */}
      <div className="space-y-3 border-t border-violet-200 pt-3">
        {/* Skin Tone Swatches */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-[#543d78]">
            <span>Skin Tone</span>
            <input
              type="color"
              value={spec.skinToneHex}
              onChange={(e) => patch({ skinToneHex: e.target.value })}
              className="h-4 w-7 cursor-pointer rounded border border-violet-300 bg-transparent"
              title="Custom skin tone"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SKIN_SWATCHES.map((sw) => (
              <button
                key={sw.label}
                type="button"
                onClick={() => patch({ skinToneHex: sw.tone, skinShadowHex: sw.shadow })}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition ${
                  spec.skinToneHex.toLowerCase() === sw.tone.toLowerCase()
                    ? 'border-violet-600 bg-violet-100 font-medium text-violet-950'
                    : 'border-violet-200 bg-white text-[#4c3770] hover:border-violet-400'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full border border-violet-300" style={{ background: sw.tone }} />
                <span>{sw.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Curated Look Presets */}
        <div>
          <span className="mb-1.5 block text-[10px] font-medium text-[#543d78]">Quick Character Look Presets</span>
          <div className="flex flex-wrap gap-1.5">
            {CHARACTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => patch({ ...preset.patch, presetId: preset.id })}
                className={`rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                  spec.presetId === preset.id
                    ? 'border-violet-600 bg-violet-700 text-white'
                    : 'border-violet-200 bg-violet-50/70 text-[#3c2463] hover:border-violet-400'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hair Style & Color */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-medium text-[#543d78]">Hair Style</label>
            <select
              value={spec.hairStyle}
              onChange={(e) => patch({ hairStyle: e.target.value as CharacterAppearanceSpec['hairStyle'] })}
              className="w-full rounded-lg border border-violet-300 bg-white px-2.5 py-1.5 text-xs text-[#261642] outline-none"
            >
              {HAIR_STYLE_OPTIONS.map((hs) => (
                <option key={hs.value} value={hs.value}>
                  {hs.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-[#543d78]">
              <span>Hair Color</span>
              <input
                type="color"
                value={spec.hairColorHex}
                onChange={(e) => patch({ hairColorHex: e.target.value })}
                className="h-4 w-7 cursor-pointer rounded border border-violet-300 bg-transparent"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HAIR_SWATCHES.map((hc) => (
                <button
                  key={hc.label}
                  type="button"
                  title={hc.label}
                  onClick={() => patch({ hairColorHex: hc.hex })}
                  className={`h-5 w-5 rounded-full border-2 transition ${
                    spec.hairColorHex.toLowerCase() === hc.hex.toLowerCase()
                      ? 'scale-110 border-violet-700 ring-2 ring-violet-300'
                      : 'border-violet-200'
                  }`}
                  style={{ backgroundColor: hc.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Dress / Outfit & Colors */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-medium text-[#543d78]">Dress / Outfit Style</label>
            <select
              value={spec.outfitStyle}
              onChange={(e) => patch({ outfitStyle: e.target.value as CharacterAppearanceSpec['outfitStyle'] })}
              className="w-full rounded-lg border border-violet-300 bg-white px-2.5 py-1.5 text-xs text-[#261642] outline-none"
            >
              {OUTFIT_STYLE_OPTIONS.map((os) => (
                <option key={os.value} value={os.value}>
                  {os.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-[#543d78]">
              <span>Dress Colors (Primary / Secondary)</span>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={spec.outfitPrimaryHex}
                  onChange={(e) => patch({ outfitPrimaryHex: e.target.value })}
                  className="h-4 w-6 cursor-pointer rounded border border-violet-300 bg-transparent"
                  title="Primary dress/top color"
                />
                <input
                  type="color"
                  value={spec.outfitAccentHex}
                  onChange={(e) => patch({ outfitAccentHex: e.target.value })}
                  className="h-4 w-6 cursor-pointer rounded border border-violet-300 bg-transparent"
                  title="Secondary pants/skirt accent color"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {OUTFIT_SWATCHES.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => patch({ outfitPrimaryHex: col })}
                  className={`h-5 w-5 rounded-full border-2 transition ${
                    spec.outfitPrimaryHex.toLowerCase() === col.toLowerCase()
                      ? 'scale-110 border-violet-700 ring-2 ring-violet-300'
                      : 'border-violet-200'
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Eyes, Glasses & Stubble */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-violet-600" />
            <span className="text-[10px] font-medium text-[#543d78]">Eyes:</span>
            {EYE_SWATCHES.map((ew) => (
              <button
                key={ew.label}
                type="button"
                title={ew.label}
                onClick={() => patch({ eyeColorHex: ew.hex })}
                className={`h-4 w-4 rounded-full border transition ${
                  spec.eyeColorHex.toLowerCase() === ew.hex.toLowerCase()
                    ? 'scale-110 border-violet-700 ring-2 ring-violet-300'
                    : 'border-violet-300'
                }`}
                style={{ backgroundColor: ew.hex }}
              />
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#3b265f]">
            <input
              type="checkbox"
              checked={spec.hasGlasses}
              onChange={(e) =>
                patch({
                  hasGlasses: e.target.checked,
                  eyewearStyle: e.target.checked
                    ? spec.eyewearStyle && spec.eyewearStyle !== 'none'
                      ? spec.eyewearStyle
                      : 'red_frames'
                    : 'none',
                })
              }
              className="h-3.5 w-3.5 accent-violet-600"
            />
            <span>Glasses</span>
          </label>
        </div>

        {/* Accessories: Eyewear Frame, Hat, Beard Style */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-[#543d78]">Eyewear Frame</label>
            <select
              value={spec.eyewearStyle || (spec.hasGlasses ? 'red_frames' : 'none')}
              onChange={(e) => {
                const ew = e.target.value as NonNullable<CharacterAppearanceSpec['eyewearStyle']>;
                patch({ eyewearStyle: ew, hasGlasses: ew !== 'none' });
              }}
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-[#261642]"
            >
              <option value="none">No Glasses</option>
              <option value="black_frames">Classic Black Frames</option>
              <option value="red_frames">Warm Statement Frames</option>
              <option value="half_rim">Half-Rim Scholar</option>
              <option value="rimless">Minimal Rimless</option>
              <option value="round_tinted">Round Retro</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-[#543d78]">Hat / Headwear</label>
            <select
              value={spec.hatStyle || 'none'}
              onChange={(e) =>
                patch({ hatStyle: e.target.value as NonNullable<CharacterAppearanceSpec['hatStyle']> })
              }
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-[#261642]"
            >
              <option value="none">No Hat</option>
              <option value="fedora">Classic Fedora</option>
              <option value="fedora_tilted">Tilted Fedora</option>
              <option value="cloche">Vintage Cloche Hat</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-[#543d78]">Facial Hair</label>
            <select
              value={spec.beardStyle || 'none'}
              onChange={(e) =>
                patch({ beardStyle: e.target.value as NonNullable<CharacterAppearanceSpec['beardStyle']> })
              }
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-[#261642]"
            >
              <option value="none">Clean / Auto</option>
              <option value="stubble">Light Stubble</option>
              <option value="short_beard">Short Neat Beard</option>
              <option value="goatee">Trimmed Goatee</option>
              <option value="moustache">Classic Moustache</option>
            </select>
          </div>
        </div>

        {/* Expression, Posture & Animation Preference */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-[#543d78]">Expression Mood</label>
            <select
              value={spec.defaultExpression || 'auto'}
              onChange={(e) =>
                patch({ defaultExpression: e.target.value as CharacterAppearanceSpec['defaultExpression'] })
              }
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-[#261642]"
            >
              <option value="auto">AI Scene Auto</option>
              <option value="smiling">Warm Smile</option>
              <option value="tender_gaze">Tender Loving Gaze</option>
              <option value="laughing">Joyful Laugh</option>
              <option value="touched_amazed">Deeply Touched</option>
              <option value="teary_sad">Mist-Eyed Longing</option>
              <option value="blissful_closed">Blissful Peace</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-[#543d78]">Posture / Pose</label>
            <select
              value={spec.poseStyle || 'auto'}
              onChange={(e) =>
                patch({ poseStyle: e.target.value as NonNullable<CharacterAppearanceSpec['poseStyle']> })
              }
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-[#261642]"
            >
              <option value="auto">Story Auto</option>
              <option value="standing_warm">Standing Warm</option>
              <option value="close_affectionate">Closer Affectionate</option>
              <option value="relaxed_casual">Relaxed Casual</option>
              <option value="graceful_formal">Graceful Formal</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-[#543d78]">Animation Energy</label>
            <select
              value={spec.animationPreference || 'auto'}
              onChange={(e) =>
                patch({
                  animationPreference: e.target.value as NonNullable<CharacterAppearanceSpec['animationPreference']>,
                })
              }
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-[#261642]"
            >
              <option value="auto">Balanced Natural</option>
              <option value="gentle_subtle">Gentle & Subtle</option>
              <option value="expressive_dynamic">Expressive & Dynamic</option>
              <option value="story_focused">Dialogue & Story Focus</option>
            </select>
          </div>
        </div>

        {/* Stubble Slider + Expandable 3D Face Proportions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex flex-1 items-center gap-2 text-[10px] font-medium text-[#543d78]">
            <span>Facial Stubble</span>
            <input
              type="range"
              min={0}
              max={0.75}
              step={0.05}
              value={spec.stubbleAmount ?? (spec.genderPresentation === 'feminine' ? 0 : 0.25)}
              onChange={(e) => patch({ stubbleAmount: Number(e.target.value) })}
              className="flex-1 accent-violet-600"
            />
          </label>
          <button
            type="button"
            onClick={() => setShowFaceSliders(!showFaceSliders)}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1 text-[10px] text-[#432c68] hover:bg-violet-100"
          >
            <Sliders className="h-3 w-3 text-violet-700" />
            <span>{showFaceSliders ? 'Hide Face Shape' : 'Fine Face Shape'}</span>
          </button>
        </div>

        {showFaceSliders && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-violet-200 bg-[#f6f0fe] p-2.5">
            {FACE_PROPORTION_CONTROLS.map((ctrl) => {
              const val = spec.faceModifiers?.[ctrl.id] ?? 0;
              return (
                <label key={ctrl.id} className="text-[10px] text-[#4a3470]">
                  <div className="flex justify-between">
                    <span>{ctrl.label}</span>
                    <span className="font-mono text-violet-700">{val.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-0.85}
                    max={0.85}
                    step={0.05}
                    value={val}
                    onChange={(e) =>
                      patch({
                        faceModifiers: {
                          ...(spec.faceModifiers || {}),
                          [ctrl.id]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-violet-600"
                  />
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Pair Container Component (Sender + Recipient Customization)
// ---------------------------------------------------------------------------

export interface CharacterCustomizerSectionProps {
  uiLanguage: UILanguage;
  recipientName: string;
  relationship: string;
  occasion: string;
  senderSpec: CharacterAppearanceSpec;
  recipientSpec: CharacterAppearanceSpec;
  senderPhotoUrl: string | null;
  recipientPhotoUrl: string | null;
  onSenderPhotoUrl: (url: string | null) => void;
  onRecipientPhotoUrl: (url: string | null) => void;
  onSenderChange: (next: CharacterAppearanceSpec) => void;
  onRecipientChange: (next: CharacterAppearanceSpec) => void;
  onResetAll?: () => void;
}

export const CharacterCustomizerSection: React.FC<CharacterCustomizerSectionProps> = ({
  recipientName,
  relationship,
  occasion,
  senderSpec,
  recipientSpec,
  senderPhotoUrl,
  recipientPhotoUrl,
  onSenderPhotoUrl,
  onRecipientPhotoUrl,
  onSenderChange,
  onRecipientChange,
  onResetAll,
}) => {
  const isSameGenderPair =
    senderSpec.genderPresentation === recipientSpec.genderPresentation &&
    senderSpec.genderPresentation !== 'neutral';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-violet-800">
          <Users className="h-4 w-4" />
          <span>Sender & Recipient Photos, Appearance, Hair & Dress Style</span>
        </div>
        {onResetAll && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] text-[#432c68] hover:bg-violet-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Both to Relationship Defaults</span>
          </button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SingleCharacterCard
          title="Sender Character (You)"
          role="sender"
          spec={senderSpec}
          isSameGenderPair={isSameGenderPair}
          relationship={relationship}
          occasion={occasion}
          photoPreviewUrl={senderPhotoUrl}
          onPhotoPreviewUrl={onSenderPhotoUrl}
          onChange={onSenderChange}
        />
        <SingleCharacterCard
          title={`Recipient Character (${recipientName || 'Recipient'})`}
          role="recipient"
          spec={recipientSpec}
          isSameGenderPair={isSameGenderPair}
          relationship={relationship}
          occasion={occasion}
          photoPreviewUrl={recipientPhotoUrl}
          onPhotoPreviewUrl={onRecipientPhotoUrl}
          onChange={onRecipientChange}
        />
      </div>
    </div>
  );
};
