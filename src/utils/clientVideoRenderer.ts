import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import {
  getDimensionsForFormatAndQuality,
  renderSceneFrame,
  type SceneRenderContext,
} from '../../shared/sceneRenderer';
import type { EmotionAnalysis, MessageSegment, SceneVisualSettings, VideoInputPayload } from '../../shared/types';

export interface ClientRenderResult {
  videoMp4Blob: Blob;
  thumbJpegBlob: Blob;
  observedSegments: string[];
  observedEndingMessage: string;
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

  // Ensure Display, Tamil, and Noto Color Emoji unicode-range subsets for this exact message finish loading before drawing frame 0
  try {
    const textSample = `${input.originalMessage} ${input.recipientName} ${analysis.closingLineEn} ${analysis.closingLineTa} ✨💌🥹🫶❤️💍🌹🫂🎂🥳`;
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none;font-size:48px;font-family:"Cormorant Garamond","Plus Jakarta Sans","Noto Sans Tamil","Noto Color Emoji",sans-serif;';
    probe.textContent = textSample;
    document.body.appendChild(probe);

    await Promise.race([
      (async () => {
        await Promise.allSettled([
          document.fonts.ready,
          document.fonts.load('600 48px "Cormorant Garamond"', textSample),
          document.fonts.load('500 32px "Plus Jakarta Sans"', textSample),
          document.fonts.load('500 32px "Noto Sans Tamil"', textSample),
          document.fonts.load('400 48px "Noto Color Emoji"', textSample),
        ]);
        const pending = Array.from(document.fonts).filter((f) => f.status === 'loading');
        if (pending.length > 0) {
          await Promise.allSettled(pending.map((f) => f.loaded));
        }
      })(),
      new Promise((r) => setTimeout(r, 8000)),
    ]);
    probe.remove();
  } catch {
    // proceed with OS fonts
  }

  const codec = await pickSupportedH264Codec(width, height, bitrate, fps);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Failed to initialize 2D animation canvas context.');
  }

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

    if (frameIdx % 8 === 0 || frameIdx === totalFrames - 1) {
      const pct = 15 + Math.round(((frameIdx + 1) / totalFrames) * 65);
      onProgress({
        percent: pct,
        currentFrame: frameIdx + 1,
        totalFrames,
        stageLabel: `Animating frame ${frameIdx + 1} / ${totalFrames}...`,
      });
      // Yield to UI event loop so progress bar animates smoothly
      await new Promise((r) => setTimeout(r, 0));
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

  return {
    videoMp4Blob: new Blob([target.buffer], { type: 'video/mp4' }),
    thumbJpegBlob: thumbBlob,
    observedSegments,
    observedEndingMessage,
    width,
    height,
  };
}
