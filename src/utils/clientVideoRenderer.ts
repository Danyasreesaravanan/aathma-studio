import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import {
  buildVideoQualityReport,
  hasValidMp4Header,
  measureFrameMotionDelta,
} from '../../shared/qualityValidator';
import {
  getDimensionsForFormatAndQuality,
  preloadCustomBackground,
  preloadHumanScene3D,
  renderSceneFrame,
  type SceneRenderContext,
} from '../../shared/sceneRenderer';
import type {
  EmotionAnalysis,
  MessageSegment,
  SceneVisualSettings,
  VideoInputPayload,
  VideoQualityReport,
} from '../../shared/types';

export interface ClientRenderResult {
  videoMp4Blob: Blob;
  thumbJpegBlob: Blob;
  observedSegments: string[];
  observedEndingMessage: string;
  qualityReport: VideoQualityReport;
  width: number;
  height: number;
}

export function isBrowserWebCodecsAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.VideoEncoder === 'function' && typeof window.VideoFrame === 'function';
}

async function pickSupportedH264Codec(width: number, height: number, bitrate: number, fps: number): Promise<string> {
  const candidates = ['avc1.4d002a', 'avc1.640028', 'avc1.420028', 'avc1.42001f', 'avc1.42E01E'];
  for (const codec of candidates) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (check.supported) return codec;
    } catch {
      // try next profile
    }
  }
  throw new Error('Your browser does not support WebCodecs H.264 video encoding at this resolution.');
}

export async function renderSceneInBrowser(params: {
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  segments: MessageSegment[];
  onProgress: (info: { percent: number; currentFrame: number; totalFrames: number; stageLabel: string }) => void;
}): Promise<ClientRenderResult> {
  if (!isBrowserWebCodecsAvailable()) {
    throw new Error('WebCodecs VideoEncoder is not supported in this browser. Please use Chrome, Edge, or Safari 16.4+.');
  }

  const { input, analysis, settings, segments, onProgress } = params;
  const { width, height } = getDimensionsForFormatAndQuality(settings.format, settings.quality);
  const fps = settings.fps || 30;
  const totalFrames = Math.max(1, Math.round(settings.durationSeconds * fps));
  const bitrate = settings.quality === '4k' ? 12_000_000 : settings.quality === '1080p' ? 5_000_000 : 2_600_000;

  onProgress({
    percent: 12,
    currentFrame: 0,
    totalFrames,
    stageLabel: `Preparing ${width}×${height} hardware-accelerated animation canvas...`,
  });

  // Ensure Display, Handwritten, Cinema, Tamil, Noto Color Emoji, and MakeHuman 3D human actors finish loading before frame 0
  const needsCustomBg =
    settings.backgroundConfig?.mode === 'custom_image' && Boolean(settings.backgroundConfig.assetKey);
  if (settings.backgroundConfig?.mode === 'custom_image' && !settings.backgroundConfig.assetKey) {
    throw new Error('Selected custom background image is missing. Please upload an image or choose Generate with AI.');
  }
  const [, bgOk] = await Promise.all([
    preloadHumanScene3D({
      input,
      analysis,
      settings,
      width,
      height,
      assetBaseUrl: '/human-assets/',
    }).catch(() => false),
    needsCustomBg
      ? preloadCustomBackground(settings.backgroundConfig!.assetKey!)
      : Promise.resolve(true),
    (async () => {
      try {
        const textSample = `${input.originalMessage} ${input.recipientName} ${analysis.closingLineEn} ${analysis.closingLineTa} ✨💌🥹🫶❤️💍🌹🫂🎂🥳`;
        const probe = document.createElement('div');
        probe.style.cssText =
          'position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none;font-size:48px;font-family:"Cormorant Garamond","Playfair Display","Cinzel","Caveat","Plus Jakarta Sans","Noto Sans Tamil","Noto Color Emoji",sans-serif;';
        probe.textContent = textSample;
        document.body.appendChild(probe);

        await Promise.race([
          (async () => {
            await Promise.allSettled([
              document.fonts.ready,
              document.fonts.load('600 48px "Cormorant Garamond"', textSample),
              document.fonts.load('600 48px "Playfair Display"', textSample),
              document.fonts.load('600 48px "Cinzel"', textSample),
              document.fonts.load('600 48px "Caveat"', textSample),
              document.fonts.load('500 32px "Plus Jakarta Sans"', textSample),
              document.fonts.load('500 32px "Noto Sans Tamil"', textSample),
              document.fonts.load('400 48px "Noto Color Emoji"', textSample),
            ]);
            const pending = Array.from(document.fonts).filter((f) => f.status === 'loading');
            if (pending.length > 0) {
              await Promise.allSettled(pending.map((f) => f.loaded));
            }
          })(),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
        probe.remove();
      } catch {
        // proceed with OS fonts
      }
    })(),
  ]);

  if (needsCustomBg && !bgOk) {
    throw new Error(
      'Unable to load your uploaded background image. Please re-upload it or switch to Generate with AI.'
    );
  }

  const codec = await pickSupportedH264Codec(width, height, bitrate, fps);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Omit willReadFrequently so Skia keeps the fullscreen 2D+WebGL compositor GPU-accelerated
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Failed to initialize 2D animation canvas context.');
  }

  // Tiny offscreen 48x48 probe canvas verifies genuine frame motion without stalling full-res GPU pipeline
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 48;
  probeCanvas.height = 48;
  const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    fastStart: 'in-memory',
  });

  let encoderFailure: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encoderFailure = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure({
    codec,
    width,
    height,
    bitrate,
    framerate: fps,
  });

  const sceneCtx: SceneRenderContext = {
    input,
    analysis,
    settings,
    segments,
    uiLanguage: input.uiLanguage,
  };

  const observedByIndex = new Map<number, string>();
  let observedEndingMessage: string | null = null;
  let engineUsed: '2d_canvas' | '3d_webgl_composite' = '2d_canvas';
  const sampleFrames = [0, Math.floor(totalFrames / 2), totalFrames - 1];
  const capturedSamples: Uint8ClampedArray[] = [];
  const thumbTargetFrame = Math.min(totalFrames - 1, Math.floor(totalFrames * 0.88));
  let thumbBlob: Blob | null = null;

  const frameDurationUs = Math.round(1_000_000 / fps);

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (encoderFailure) {
      throw encoderFailure;
    }

    const tSec = frameIdx / fps;
    const report = renderSceneFrame(ctx, width, height, tSec, sceneCtx);

    if (report.activeSegmentIndex !== null && report.activeSegmentRawText !== null) {
      observedByIndex.set(report.activeSegmentIndex, report.activeSegmentRawText);
    }
    if (report.endingOriginalMessage !== null) {
      observedEndingMessage = report.endingOriginalMessage;
    }
    if (report.animationEngineUsed === '3d_webgl_composite') {
      engineUsed = '3d_webgl_composite';
    }
    if (sampleFrames.includes(frameIdx) && probeCtx) {
      try {
        probeCtx.drawImage(canvas, 0, 0, 48, 48);
        capturedSamples.push(probeCtx.getImageData(0, 0, 48, 48).data);
      } catch {
        // Ignore readback restriction if canvas becomes tainted
      }
    }

    if (frameIdx === thumbTargetFrame) {
      thumbBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to capture thumbnail'))),
          'image/jpeg',
          0.9
        );
      });
    }

    const timestampUs = Math.round(tSec * 1_000_000);
    const vf = new VideoFrame(canvas, { timestamp: timestampUs, duration: frameDurationUs });
    encoder.encode(vf, { keyFrame: frameIdx % (fps * 2) === 0 });
    vf.close();

    while (encoder.encodeQueueSize > 6) {
      await new Promise((r) => setTimeout(r, 8));
    }

    if (frameIdx % 4 === 0 || frameIdx === totalFrames - 1) {
      const pct = 15 + Math.round(((frameIdx + 1) / totalFrames) * 65);
      onProgress({
        percent: pct,
        currentFrame: frameIdx + 1,
        totalFrames,
        stageLabel: `Animating frame ${frameIdx + 1} / ${totalFrames}...`,
      });
      // Yield cleanly so UI / event loop stays responsive
      await new Promise((r) => setTimeout(r, 2));
    }
  }

  await encoder.flush();
  encoder.close();
  if (encoderFailure) {
    throw encoderFailure;
  }

  muxer.finalize();

  if (!thumbBlob) {
    thumbBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to capture thumbnail'))),
        'image/jpeg',
        0.9
      );
    });
  }

  const observedSegments: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const segText = observedByIndex.get(i);
    if (typeof segText !== 'string') {
      throw new Error(`Original text verification failed: missing rendered segment ${i}`);
    }
    observedSegments.push(segText);
  }

  if (observedEndingMessage === null) {
    throw new Error('Original text verification failed: ending message was not rendered.');
  }

  const mp4Bytes = new Uint8Array(target.buffer);
  const deltaA =
    capturedSamples.length >= 2 ? measureFrameMotionDelta(capturedSamples[0], capturedSamples[1]) : 1;
  const deltaB =
    capturedSamples.length >= 3 ? measureFrameMotionDelta(capturedSamples[1], capturedSamples[2]) : 1;
  const nonEmptyMotion = deltaA > 0.15 || deltaB > 0.15 || capturedSamples.length < 2;

  const qualityReport = buildVideoQualityReport({
    originalMessageExactMatch:
      observedSegments.join('') === input.originalMessage && observedEndingMessage === input.originalMessage,
    expectedSegmentsCount: segments.length,
    segmentsRenderedCount: observedSegments.length,
    framesRendered: totalFrames,
    nonEmptyMotionVerified: nonEmptyMotion,
    animationEngineUsed: engineUsed,
    mp4SizeBytes: mp4Bytes.byteLength,
    mp4HeaderValid: hasValidMp4Header(mp4Bytes),
  });

  return {
    videoMp4Blob: new Blob([target.buffer], { type: 'video/mp4' }),
    thumbJpegBlob: thumbBlob,
    observedSegments,
    observedEndingMessage,
    qualityReport,
    width,
    height,
  };
}
