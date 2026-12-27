import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Maximize2, RotateCcw, Sparkles, Trash2, Upload } from 'lucide-react';
import type {
  BackgroundFitMode,
  CustomBackgroundConfig,
  UILanguage,
  VisualEnvironment,
} from '../../../shared/types';
import { getCustomAssetUrl, uploadCustomBackground } from '../../api/client';

export const DEFAULT_CUSTOM_BACKGROUND: CustomBackgroundConfig = {
  mode: 'ai_auto',
  fitMode: 'cover',
  zoom: 1.0,
  offsetX: 0,
  offsetY: 0,
  blurAmount: 0,
  ambientBlend: 0.2,
};

interface BackgroundStudioPanelProps {
  uiLanguage: UILanguage;
  backgroundConfig: CustomBackgroundConfig;
  onChangeBackgroundConfig: (next: CustomBackgroundConfig) => void;
  preferredEnvironment: VisualEnvironment | 'auto';
  onChangePreferredEnvironment: (v: VisualEnvironment | 'auto') => void;
  environmentOptions: Array<VisualEnvironment | 'auto'>;
  environmentLabels: Record<VisualEnvironment, string>;
  autoRecommendedLabel: string;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
}

export const BackgroundStudioPanel: React.FC<BackgroundStudioPanelProps> = ({
  uiLanguage,
  backgroundConfig,
  onChangeBackgroundConfig,
  preferredEnvironment,
  onChangePreferredEnvironment,
  environmentOptions,
  environmentLabels,
  autoRecommendedLabel,
  isAuthenticated = true,
  onRequireAuth,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isCustom = backgroundConfig.mode === 'custom_image';
  const previewSrc = backgroundConfig.assetKey ? getCustomAssetUrl(backgroundConfig.assetKey) : null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setUploadError(null);
    const validType = /\.(jpe?g|png|webp)$/i.test(file.name) || /^image\/(jpeg|png|webp)$/i.test(file.type);
    if (!validType) {
      setUploadError('Unsupported image format. Please choose a JPG, JPEG, PNG, or WEBP photo.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Image exceeds the 15 MB upload limit.');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadCustomBackground(file);
      onChangeBackgroundConfig({
        ...DEFAULT_CUSTOM_BACKGROUND,
        ...backgroundConfig,
        mode: 'custom_image',
        assetKey: res.assetKey,
        fileName: res.fileName,
        mimeType: res.mimeType,
        width: res.width,
        height: res.height,
        zoom: 1.0,
        offsetX: 0,
        offsetY: 0,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Background image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-violet-300/75 bg-gradient-to-br from-[#faf5ff]/95 via-white/90 to-[#f3e8ff]/90 p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-violet-700" />
          <h3 className="text-sm font-bold text-[#261642]">
            {uiLanguage === 'ta' ? 'பின்னணி உலகம் & புகைப்படம்' : 'AI & Custom Background Studio'}
          </h3>
        </div>

        <div className="inline-flex rounded-xl border border-violet-300 bg-white/85 p-0.5 text-xs font-semibold">
          <button
            type="button"
            data-testid="bg-mode-ai"
            onClick={() => onChangeBackgroundConfig({ ...backgroundConfig, mode: 'ai_auto' })}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 transition ${
              !isCustom
                ? 'bg-gradient-to-r from-[#6d28d9] to-[#9333ea] text-white shadow-sm'
                : 'text-[#523c78] hover:text-[#261642]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>{uiLanguage === 'ta' ? 'AI பின்னணி உருவாக்கு' : 'Generate with AI'}</span>
          </button>
          <button
            type="button"
            data-testid="bg-mode-custom"
            onClick={() => onChangeBackgroundConfig({ ...backgroundConfig, mode: 'custom_image' })}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 transition ${
              isCustom
                ? 'bg-gradient-to-r from-[#6d28d9] to-[#9333ea] text-white shadow-sm'
                : 'text-[#523c78] hover:text-[#261642]'
            }`}
          >
            <Upload className="h-3 w-3" />
            <span>{uiLanguage === 'ta' ? 'என் படம்' : 'Upload My Background'}</span>
          </button>
        </div>
      </div>

      {!isCustom ? (
        <div className="space-y-2">
          <p className="text-xs text-[#5b4482]">
            AI generates coherent 3D/cinematic scenery tailored to your story, mood, and scenes. You can override the primary environment below:
          </p>
          <select
            value={preferredEnvironment}
            onChange={(e) => onChangePreferredEnvironment(e.target.value as VisualEnvironment | 'auto')}
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2.5 text-xs font-medium text-[#261642]"
          >
            {environmentOptions.map((env) => (
              <option key={env} value={env}>
                {env === 'auto' ? autoRecommendedLabel : environmentLabels[env]}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-violet-400/80 bg-white/80 p-3">
            <div className="text-xs text-[#4c3770]">
              <div className="font-semibold text-[#261642]">
                {backgroundConfig.fileName ? backgroundConfig.fileName : 'Upload JPG, JPEG, PNG, or WEBP background (max 15 MB)'}
              </div>
              {backgroundConfig.width && backgroundConfig.height && (
                <div className="text-[11px] text-violet-700">
                  Original resolution: {backgroundConfig.width}×{backgroundConfig.height}px · 3D actors render cleanly in foreground
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#9333ea] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>{previewSrc ? 'Replace Background' : 'Choose Image'}</span>
              </button>
              {previewSrc && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeBackgroundConfig({
                      ...DEFAULT_CUSTOM_BACKGROUND,
                      mode: 'ai_auto',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {uploadError}
            </div>
          )}

          {!previewSrc && !uploadError && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Upload a background image above before generating. Vidan Studio will never silently replace your choice with an AI background.
            </div>
          )}

          {previewSrc && (
            <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
              {/* Live framing & fit preview */}
              <div className="relative h-[220px] w-full overflow-hidden rounded-2xl border border-violet-300 bg-[#1a0f2e] shadow-inner">
                <img
                  src={previewSrc}
                  alt="Custom video background preview"
                  className="h-full w-full transition-transform duration-150"
                  style={{
                    objectFit:
                      backgroundConfig.fitMode === 'contain'
                        ? 'contain'
                        : backgroundConfig.fitMode === 'fill'
                          ? 'fill'
                          : 'cover',
                    transform: `translate(${backgroundConfig.offsetX * 25}%, ${backgroundConfig.offsetY * 25}%) scale(${backgroundConfig.zoom})`,
                    filter: backgroundConfig.blurAmount ? `blur(${(backgroundConfig.blurAmount * 8).toFixed(1)}px)` : undefined,
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
                <div className="pointer-events-none absolute bottom-2 left-2 right-2 rounded-lg bg-black/55 px-2 py-1 text-center text-[10px] font-medium text-violet-100 backdrop-blur-sm">
                  3D Characters Foreground Stage
                </div>
              </div>

              {/* Fit, Fill, Crop, Zoom & Positioning Controls */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 flex items-center gap-1 font-semibold text-[#4c3770]">
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Fit & Aspect Framing</span>
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['cover', 'contain', 'fill'] as BackgroundFitMode[]).map((fm) => (
                      <button
                        key={fm}
                        type="button"
                        onClick={() => onChangeBackgroundConfig({ ...backgroundConfig, fitMode: fm })}
                        className={`rounded-lg border px-2 py-1.5 font-semibold capitalize transition ${
                          backgroundConfig.fitMode === fm
                            ? 'border-violet-600 bg-violet-700 text-white'
                            : 'border-violet-200 bg-white text-[#4c3770] hover:border-violet-400'
                        }`}
                      >
                        {fm === 'cover' ? 'Crop Cover' : fm === 'contain' ? 'Fit Full' : 'Stretch Fill'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-medium text-[#4c3770]">
                    <span>Zoom / Crop Scale</span>
                    <span className="font-mono text-violet-800">{backgroundConfig.zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={2.4}
                    step={0.05}
                    value={backgroundConfig.zoom}
                    onChange={(e) => onChangeBackgroundConfig({ ...backgroundConfig, zoom: Number(e.target.value) })}
                    className="w-full accent-violet-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between font-medium text-[#4c3770]">
                      <span>Pan X</span>
                      <span className="font-mono text-violet-800">{Math.round(backgroundConfig.offsetX * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={backgroundConfig.offsetX}
                      onChange={(e) =>
                        onChangeBackgroundConfig({ ...backgroundConfig, offsetX: Number(e.target.value) })
                      }
                      className="w-full accent-violet-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium text-[#4c3770]">
                      <span>Pan Y</span>
                      <span className="font-mono text-violet-800">{Math.round(backgroundConfig.offsetY * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={backgroundConfig.offsetY}
                      onChange={(e) =>
                        onChangeBackgroundConfig({ ...backgroundConfig, offsetY: Number(e.target.value) })
                      }
                      className="w-full accent-violet-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between font-medium text-[#4c3770]">
                      <span>Soft Depth Blur</span>
                      <span className="font-mono text-violet-800">{Math.round((backgroundConfig.blurAmount ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={backgroundConfig.blurAmount ?? 0}
                      onChange={(e) =>
                        onChangeBackgroundConfig({ ...backgroundConfig, blurAmount: Number(e.target.value) })
                      }
                      className="w-full accent-violet-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium text-[#4c3770]">
                      <span>Stage Shadow Blend</span>
                      <span className="font-mono text-violet-800">{Math.round((backgroundConfig.ambientBlend ?? 0.2) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={backgroundConfig.ambientBlend ?? 0.2}
                      onChange={(e) =>
                        onChangeBackgroundConfig({ ...backgroundConfig, ambientBlend: Number(e.target.value) })
                      }
                      className="w-full accent-violet-600"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChangeBackgroundConfig({
                      ...backgroundConfig,
                      fitMode: 'cover',
                      zoom: 1,
                      offsetX: 0,
                      offsetY: 0,
                      blurAmount: 0,
                      ambientBlend: 0.2,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Framing (Keep Original Photo Unchanged)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
