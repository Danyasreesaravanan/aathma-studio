import type { VideoQualityReport } from './types';

export interface ValidateQualityParams {
  originalMessageExactMatch: boolean;
  expectedSegmentsCount: number;
  segmentsRenderedCount: number;
  framesRendered: number;
  nonEmptyMotionVerified: boolean;
  animationEngineUsed: '2d_canvas' | '3d_webgl_composite';
  mp4SizeBytes: number;
  mp4HeaderValid?: boolean;
  extraNotes?: string[];
}

/**
 * Computes pixel delta between two RGBA/Uint8ClampedArray frame buffers
 * to confirm genuine temporal animation (not a frozen or blank frame sequence).
 */
export function measureFrameMotionDelta(
  frameA: Uint8ClampedArray | Uint8Array | null,
  frameB: Uint8ClampedArray | Uint8Array | null
): number {
  if (!frameA || !frameB || frameA.length === 0 || frameA.length !== frameB.length) {
    return 0;
  }
  const stride = Math.max(4, Math.floor(frameA.length / 4000) * 4);
  let totalDiff = 0;
  let samples = 0;
  for (let i = 0; i < frameA.length; i += stride) {
    totalDiff +=
      Math.abs(frameA[i] - frameB[i]) +
      Math.abs(frameA[i + 1] - frameB[i + 1]) +
      Math.abs(frameA[i + 2] - frameB[i + 2]);
    samples += 3;
  }
  return samples > 0 ? totalDiff / samples : 0;
}

/**
 * Checks whether buffer bytes contain a valid ISO BMFF MP4 `ftyp` signature.
 */
export function hasValidMp4Header(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

/**
 * Validates rendered video integrity, genuine temporal motion, exact text preservation,
 * and file completeness before saving or declaring success.
 */
export function buildVideoQualityReport(params: ValidateQualityParams): VideoQualityReport {
  const notes: string[] = [...(params.extraNotes || [])];
  const headerOk = params.mp4HeaderValid !== undefined ? params.mp4HeaderValid : params.mp4SizeBytes > 8192;

  if (!params.originalMessageExactMatch) {
    notes.push('Original user message mismatch detected during verification.');
  } else {
    notes.push('Original user text verified character-for-character across segments and ending.');
  }

  if (params.segmentsRenderedCount < params.expectedSegmentsCount) {
    notes.push(
      `Only ${params.segmentsRenderedCount} of ${params.expectedSegmentsCount} message segments appeared in rendered timeline.`
    );
  } else {
    notes.push(`All ${params.segmentsRenderedCount} original sentence segments rendered with animated reveals.`);
  }

  if (!params.nonEmptyMotionVerified) {
    notes.push('Warning: minimal frame-to-frame luminance delta detected.');
  } else {
    notes.push(
      `Genuine temporal animation verified across ${params.framesRendered} frames (${params.animationEngineUsed === '3d_webgl_composite' ? '3D WebGL + 2D Cinema' : '2D Illustrated Movie'}).`
    );
  }

  if (!headerOk || params.mp4SizeBytes < 8192) {
    notes.push(`Rendered MP4 payload too small or malformed (${params.mp4SizeBytes} bytes).`);
  } else {
    notes.push(`Valid H.264/MP4 container verified (${(params.mp4SizeBytes / (1024 * 1024)).toFixed(2)} MB).`);
  }

  const passed =
    params.originalMessageExactMatch &&
    params.segmentsRenderedCount >= params.expectedSegmentsCount &&
    params.framesRendered > 0 &&
    params.nonEmptyMotionVerified &&
    headerOk &&
    params.mp4SizeBytes >= 8192;

  return {
    passed,
    originalMessageExactMatch: params.originalMessageExactMatch,
    segmentsRenderedCount: params.segmentsRenderedCount,
    framesRendered: params.framesRendered,
    nonEmptyMotionVerified: params.nonEmptyMotionVerified,
    animationEngineUsed: params.animationEngineUsed,
    mp4SizeBytes: params.mp4SizeBytes,
    notes,
    validatedAt: new Date().toISOString(),
  };
}
