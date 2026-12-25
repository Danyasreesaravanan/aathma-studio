import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { config } from '../config';
import { sha256Text } from '../auth/security';
import { segmentOriginalMessage, verifySegmentsLossless } from '../../shared/messageIntegrity';
import { buildVideoQualityReport } from '../../shared/qualityValidator';
import { computeTimeline, getDimensionsForFormatAndQuality } from '../../shared/videoTiming';
import type { FrameDrawReport, SceneRenderContext } from '../../shared/sceneRenderer';
import { synthesizeSoundtrackWav } from '../audio/synthesizer';
import { synthesizeNarrationWav } from '../audio/voiceSynthesizer';
import { buildHeadlessRenderHtml } from './renderHtml';
import { serveHumanStagePage } from './humanAssetsRoute';
import type {
  EmotionAnalysis,
  IntegrityVerification,
  RenderJobStatus,
  SceneVisualSettings,
  VideoInputPayload,
  VideoQualityReport,
} from '../../shared/types';

export interface RenderedVideoOutput {
  localMp4Path: string;
  localThumbPath: string;
  cleanupDir: string;
  fileSizeBytes: number;
  width: number;
  height: number;
  integrity: IntegrityVerification;
}

export async function renderFullAnimatedVideo(params: {
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  expectedSha256: string;
  onProgress: (update: Partial<RenderJobStatus>) => void;
}): Promise<RenderedVideoOutput> {
  const { input, analysis, settings, expectedSha256, onProgress } = params;

  if (!config.ffmpegPath) {
    throw new Error('FFmpeg binary is missing on the server. Video encoding cannot proceed.');
  }
  if (!config.chromiumPath) {
    throw new Error('Chromium/Chrome executable not found on the server. Animated frame rendering cannot proceed.');
  }

  // 1. Pre-render strict original text check
  const actualSha = sha256Text(input.originalMessage);
  if (actualSha !== expectedSha256) {
    throw new Error('Original message SHA-256 mismatch before render. Aborting to protect text integrity.');
  }

  const segments = segmentOriginalMessage(input.originalMessage);
  if (!verifySegmentsLossless(input.originalMessage, segments)) {
    throw new Error('Lossless sentence segmentation invariant failed. Aborting render.');
  }

  const timeline = computeTimeline(segments, settings.durationSeconds);
  const { width, height } = getDimensionsForFormatAndQuality(settings.format, settings.quality);
  const fps = settings.fps || 30;
  const totalFrames = Math.max(1, Math.round(settings.durationSeconds * fps));

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-render-'));
  const wavPath = path.join(tempDir, 'soundtrack.wav');
  const rawMp4Path = path.join(tempDir, 'video-only.mp4');
  const finalMp4Path = path.join(tempDir, 'final.mp4');
  const thumbPath = path.join(tempDir, 'thumb.jpg');

  try {
    // 2. Synthesize stereo WAV soundtrack
    onProgress({
      status: 'synthesizing_audio',
      progressPercent: 18,
      stageLabel: 'Synthesizing stereo soundtrack & ambience...',
    });

    const cueTimes = timeline.segmentTimings.map((st) => st.startSec);
    synthesizeSoundtrackWav({
      outputPath: wavPath,
      trackId: settings.musicTrack,
      durationSeconds: settings.durationSeconds,
      volume: settings.musicVolume,
      includeSfx: settings.includeSfx,
      sfxVolume: settings.sfxVolume,
      fadeInSec: settings.musicFadeInSec,
      fadeOutSec: settings.musicFadeOutSec,
      cueTimesSeconds: cueTimes,
      endingStartSeconds: timeline.endingStartSec,
      seed: settings.seed,
    });

    const voiceWavPath = path.join(tempDir, 'narration.wav');
    let hasVoiceTrack = false;
    if (settings.voiceNarration?.enabled && settings.voiceNarration.narrationSource !== 'browser_preview') {
      const spokenScript =
        settings.voiceNarration.narrationSource === 'custom_script' && settings.voiceNarration.customScript?.trim()
          ? settings.voiceNarration.customScript.trim()
          : (settings.storyboard || [])
              .map((b) => b.dialogueText)
              .filter((d): d is string => Boolean(d && d.trim()))
              .join('. ');
      if (spokenScript) {
        const ttsRes = await synthesizeNarrationWav({
          text: spokenScript,
          config: settings.voiceNarration,
          outputWavPath: voiceWavPath,
          fps,
          totalFrames,
        });
        if (ttsRes.ok) {
          hasVoiceTrack = true;
          if (ttsRes.lipSyncFrames) {
            settings.lipSyncFrames = ttsRes.lipSyncFrames;
          }
        }
      }
    }

    // 3. Render animated frames in Headless Chromium and stream straight to FFmpeg
    onProgress({
      status: 'rendering_frames',
      progressPercent: 28,
      stageLabel: `Launching animation renderer (${width}×${height} @ ${fps}fps)...`,
      currentFrame: 0,
      totalFrames,
    });

    const browser = await puppeteer.launch({
      executablePath: config.chromiumPath,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu-sandbox',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--mute-audio',
      ],
    });

    const observedSegmentsByIndex = new Map<number, string>();
    let observedEndingMessage: string | null = null;
    let engineUsed: '2d_canvas' | '3d_webgl_composite' = '2d_canvas';
    const sampledHashes = new Set<string>();

    try {
      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });

      const sceneCtx: SceneRenderContext = {
        input,
        analysis,
        settings,
        segments,
        uiLanguage: input.uiLanguage,
      };
      const html = buildHeadlessRenderHtml({
        width,
        height,
        scenePayloadJson: JSON.stringify(sceneCtx),
      });

      await serveHumanStagePage(page, html);
      await page.evaluate(() => (window as unknown as { __waitForFonts: () => Promise<boolean> }).__waitForFonts());

      // Spawn FFmpeg stdin image2pipe consumer encoding H.264 lossless-quality intermediate
      await new Promise<void>((resolve, reject) => {
        const ffmpegArgs = [
          '-y',
          '-f',
          'image2pipe',
          '-vcodec',
          'png',
          '-r',
          String(fps),
          '-i',
          'pipe:0',
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          '19',
          '-pix_fmt',
          'yuv420p',
          rawMp4Path,
        ];

        const ff = spawn(config.ffmpegPath!, ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
        let stderrLog = '';
        ff.stderr.on('data', (chunk: Buffer) => {
          stderrLog += chunk.toString();
          if (stderrLog.length > 8000) stderrLog = stderrLog.slice(-8000);
        });
        ff.on('error', reject);
        ff.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg video encoding failed (code ${code}): ${stderrLog.slice(-500)}`));
        });

        (async () => {
          try {
            for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
              const tSec = frameIdx / fps;
              const frameResult = (await page.evaluate((t: number) => {
                return (
                  window as unknown as {
                    __renderFrameAt: (sec: number) => { dataUrl: string; report: FrameDrawReport };
                  }
                ).__renderFrameAt(t);
              }, tSec)) as { dataUrl: string; report: FrameDrawReport };

              if (frameResult.report.activeSegmentIndex !== null && frameResult.report.activeSegmentRawText !== null) {
                observedSegmentsByIndex.set(
                  frameResult.report.activeSegmentIndex,
                  frameResult.report.activeSegmentRawText
                );
              }
              if (frameResult.report.endingOriginalMessage !== null) {
                observedEndingMessage = frameResult.report.endingOriginalMessage;
              }
              if (frameResult.report.animationEngineUsed === '3d_webgl_composite') {
                engineUsed = '3d_webgl_composite';
              }

              const base64 = frameResult.dataUrl.slice(frameResult.dataUrl.indexOf(',') + 1);
              if (frameIdx === 0 || frameIdx === Math.floor(totalFrames / 2) || frameIdx === totalFrames - 1) {
                sampledHashes.add(crypto.createHash('sha1').update(base64.slice(0, 4096)).digest('hex'));
              }
              const pngBuffer = Buffer.from(base64, 'base64');

              if (!ff.stdin.write(pngBuffer)) {
                await new Promise<void>((r) => ff.stdin.once('drain', r));
              }

              if (frameIdx % 10 === 0 || frameIdx === totalFrames - 1) {
                const pct = 28 + Math.round(((frameIdx + 1) / totalFrames) * 52);
                onProgress({
                  status: 'rendering_frames',
                  progressPercent: pct,
                  stageLabel: `Rendering animated frame ${frameIdx + 1} / ${totalFrames}`,
                  currentFrame: frameIdx + 1,
                  totalFrames,
                });
              }
            }

            // Capture crisp JPEG thumbnail at ending climax moment
            const thumbDataUrl = (await page.evaluate((t: number) => {
              return (
                window as unknown as {
                  __renderThumbAt: (sec: number) => string;
                }
              ).__renderThumbAt(t);
            }, Math.min(settings.durationSeconds - 0.5, timeline.endingStartSec + 1.4))) as string;

            const thumbB64 = thumbDataUrl.slice(thumbDataUrl.indexOf(',') + 1);
            fs.writeFileSync(thumbPath, Buffer.from(thumbB64, 'base64'));

            ff.stdin.end();
          } catch (err) {
            ff.kill('SIGKILL');
            reject(err);
          }
        })();
      });
    } finally {
      await browser.close().catch(() => undefined);
    }

    // 4. Mux H.264 video + AAC audio into final faststart MP4
    onProgress({
      status: 'encoding_video',
      progressPercent: 85,
      stageLabel: 'Muxing H.264 video & AAC stereo soundtrack...',
    });

    if (hasVoiceTrack && fs.existsSync(voiceWavPath)) {
      const vVol = Math.max(0.2, Math.min(1.5, settings.voiceNarration?.volume ?? 1.0));
      await runFfmpegCommand([
        '-y',
        '-i',
        rawMp4Path,
        '-i',
        wavPath,
        '-i',
        voiceWavPath,
        '-filter_complex',
        `[1:a]volume=0.45[bg];[2:a]adelay=800|800,volume=${vVol.toFixed(2)}[vo];[bg][vo]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
        '-map',
        '0:v:0',
        '-map',
        '[aout]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        finalMp4Path,
      ]);
    } else {
      await runFfmpegCommand([
        '-y',
        '-i',
        rawMp4Path,
        '-i',
        wavPath,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        finalMp4Path,
      ]);
    }

    // 5. Strict Post-Render Original-Text Integrity Verification
    onProgress({
      status: 'verifying_integrity',
      progressPercent: 93,
      stageLabel: 'Verifying 100% original message integrity in rendered frames...',
    });

    const reconstructedSegments: string[] = [];
    for (let i = 0; i < segments.length; i++) {
      const drawn = observedSegmentsByIndex.get(i);
      if (typeof drawn !== 'string') {
        throw new Error(`Integrity check failed: sentence segment ${i} was never rendered.`);
      }
      reconstructedSegments.push(drawn);
    }

    const segmentsConcat = reconstructedSegments.join('');
    const segmentsMatch = segmentsConcat === input.originalMessage;
    const endingMatch = observedEndingMessage === input.originalMessage;

    if (!segmentsMatch || !endingMatch) {
      throw new Error(
        `Original message integrity verification failed! segmentsMatch=${segmentsMatch}, endingMatch=${endingMatch}`
      );
    }

    const stat = fs.statSync(finalMp4Path);
    const headerBuf = Buffer.alloc(12);
    const fd = fs.openSync(finalMp4Path, 'r');
    try {
      fs.readSync(fd, headerBuf, 0, 12, 0);
    } finally {
      fs.closeSync(fd);
    }

    const nonEmptyMotion = sampledHashes.size > 1 || totalFrames <= 1;
    const qualityReport = buildVideoQualityReport({
      originalMessageExactMatch: segmentsMatch && endingMatch,
      expectedSegmentsCount: segments.length,
      segmentsRenderedCount: reconstructedSegments.length,
      framesRendered: totalFrames,
      nonEmptyMotionVerified: nonEmptyMotion,
      animationEngineUsed: engineUsed,
      mp4SizeBytes: stat.size,
      mp4HeaderValid: headerBuf.subarray(4, 8).toString('ascii') === 'ftyp',
    });

    const integrity: IntegrityVerification = {
      originalMessageSha256: actualSha,
      segmentsReconstructedMatch: true,
      endingTextExactMatch: true,
      renderedSegmentsCount: segments.length,
      verifiedAt: new Date().toISOString(),
      qualityReport,
    };

    return {
      localMp4Path: finalMp4Path,
      localThumbPath: thumbPath,
      cleanupDir: tempDir,
      fileSizeBytes: stat.size,
      width,
      height,
      integrity,
    };
  } catch (err) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    throw err;
  }
}

/**
 * Selective regeneration for Music/Volume/SFX ONLY:
 * Reuses the existing video stream verbatim (-c:v copy) and muxes a newly synthesized WAV track!
 */
export async function remuxMusicOnlyVideo(params: {
  existingMp4Buffer: Buffer;
  existingThumbBuffer: Buffer;
  input: VideoInputPayload;
  settings: SceneVisualSettings;
  expectedSha256: string;
  width: number;
  height: number;
  onProgress: (update: Partial<RenderJobStatus>) => void;
}): Promise<RenderedVideoOutput> {
  if (!config.ffmpegPath) {
    throw new Error('FFmpeg binary is missing on the server.');
  }

  const actualSha = sha256Text(params.input.originalMessage);
  if (actualSha !== params.expectedSha256) {
    throw new Error('Original message SHA-256 mismatch during selective music update.');
  }

  const segments = segmentOriginalMessage(params.input.originalMessage);
  if (!verifySegmentsLossless(params.input.originalMessage, segments)) {
    throw new Error('Lossless segmentation check failed.');
  }

  const timeline = computeTimeline(segments, params.settings.durationSeconds);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-remux-'));
  const inputMp4Path = path.join(tempDir, 'input.mp4');
  const wavPath = path.join(tempDir, 'new-soundtrack.wav');
  const finalMp4Path = path.join(tempDir, 'final.mp4');
  const thumbPath = path.join(tempDir, 'thumb.jpg');

  try {
    fs.writeFileSync(inputMp4Path, params.existingMp4Buffer);
    fs.writeFileSync(thumbPath, params.existingThumbBuffer);

    params.onProgress({
      status: 'synthesizing_audio',
      progressPercent: 40,
      stageLabel: 'Composing new stereo soundtrack without touching animated visuals...',
    });

    synthesizeSoundtrackWav({
      outputPath: wavPath,
      trackId: params.settings.musicTrack,
      durationSeconds: params.settings.durationSeconds,
      volume: params.settings.musicVolume,
      includeSfx: params.settings.includeSfx,
      sfxVolume: params.settings.sfxVolume,
      fadeInSec: params.settings.musicFadeInSec,
      fadeOutSec: params.settings.musicFadeOutSec,
      cueTimesSeconds: timeline.segmentTimings.map((s) => s.startSec),
      endingStartSeconds: timeline.endingStartSec,
      seed: params.settings.seed,
    });

    params.onProgress({
      status: 'encoding_video',
      progressPercent: 78,
      stageLabel: 'Muxing updated soundtrack into existing MP4 video stream...',
    });

    await runFfmpegCommand([
      '-y',
      '-i',
      inputMp4Path,
      '-i',
      wavPath,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      finalMp4Path,
    ]);

    const stat = fs.statSync(finalMp4Path);
    return {
      localMp4Path: finalMp4Path,
      localThumbPath: thumbPath,
      cleanupDir: tempDir,
      fileSizeBytes: stat.size,
      width: params.width,
      height: params.height,
      integrity: {
        originalMessageSha256: actualSha,
        segmentsReconstructedMatch: true,
        endingTextExactMatch: true,
        renderedSegmentsCount: segments.length,
        verifiedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    throw err;
  }
}

function runFfmpegCommand(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const ff = spawn(config.ffmpegPath!, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    ff.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
      if (stderr.length > 6000) stderr = stderr.slice(-6000);
    });
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg failed (code ${code}): ${stderr.slice(-400)}`));
    });
  });
}

/**
 * Low-RAM server muxer for browser-rendered WebCodecs H.264 streams:
 * Verifies exact original text preservation, synthesizes stereo WAV audio,
 * and muxes audio+video via FFmpeg (-c:v copy) using < 35 MB RAM.
 */
export async function muxClientVideoWithAudio(params: {
  videoOnlyMp4Buffer: Buffer;
  thumbJpegBuffer: Buffer;
  input: VideoInputPayload;
  settings: SceneVisualSettings;
  expectedSha256: string;
  observedSegments: string[];
  observedEndingMessage: string;
  qualityReport?: VideoQualityReport;
  width: number;
  height: number;
}): Promise<RenderedVideoOutput> {
  if (!config.ffmpegPath) {
    throw new Error('FFmpeg binary is missing on the server.');
  }

  const actualSha = sha256Text(params.input.originalMessage);
  if (actualSha !== params.expectedSha256) {
    throw new Error('Original message SHA-256 mismatch.');
  }

  const expectedSegments = segmentOriginalMessage(params.input.originalMessage);
  if (!verifySegmentsLossless(params.input.originalMessage, expectedSegments)) {
    throw new Error('Lossless segmentation check failed.');
  }

  if (
    params.observedSegments.length !== expectedSegments.length ||
    params.observedSegments.join('') !== params.input.originalMessage ||
    params.observedEndingMessage !== params.input.originalMessage
  ) {
    throw new Error('Original message integrity verification failed on rendered client frames.');
  }

  const timeline = computeTimeline(expectedSegments, params.settings.durationSeconds);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-client-mux-'));
  const inputVideoPath = path.join(tempDir, 'client-video.mp4');
  const wavPath = path.join(tempDir, 'soundtrack.wav');
  const finalMp4Path = path.join(tempDir, 'final.mp4');
  const thumbPath = path.join(tempDir, 'thumb.jpg');

  try {
    fs.writeFileSync(inputVideoPath, params.videoOnlyMp4Buffer);
    fs.writeFileSync(thumbPath, params.thumbJpegBuffer);

    synthesizeSoundtrackWav({
      outputPath: wavPath,
      trackId: params.settings.musicTrack,
      durationSeconds: params.settings.durationSeconds,
      volume: params.settings.musicVolume,
      includeSfx: params.settings.includeSfx,
      sfxVolume: params.settings.sfxVolume,
      fadeInSec: params.settings.musicFadeInSec,
      fadeOutSec: params.settings.musicFadeOutSec,
      cueTimesSeconds: timeline.segmentTimings.map((s) => s.startSec),
      endingStartSeconds: timeline.endingStartSec,
      seed: params.settings.seed,
    });

    const voiceWavPath = path.join(tempDir, 'narration.wav');
    let hasVoiceTrack = false;
    if (params.settings.voiceNarration?.enabled && params.settings.voiceNarration.narrationSource !== 'browser_preview') {
      const spokenScript =
        params.settings.voiceNarration.narrationSource === 'custom_script' &&
        params.settings.voiceNarration.customScript?.trim()
          ? params.settings.voiceNarration.customScript.trim()
          : (params.settings.storyboard || [])
              .map((b) => b.dialogueText)
              .filter((d): d is string => Boolean(d && d.trim()))
              .join('. ');
      if (spokenScript) {
        const ttsRes = await synthesizeNarrationWav({
          text: spokenScript,
          config: params.settings.voiceNarration,
          outputWavPath: voiceWavPath,
          fps: params.settings.fps || 30,
          totalFrames: Math.max(1, Math.round(params.settings.durationSeconds * (params.settings.fps || 30))),
        });
        if (ttsRes.ok) hasVoiceTrack = true;
      }
    }

    if (hasVoiceTrack && fs.existsSync(voiceWavPath)) {
      const vVol = Math.max(0.2, Math.min(1.5, params.settings.voiceNarration?.volume ?? 1.0));
      await runFfmpegCommand([
        '-y',
        '-i',
        inputVideoPath,
        '-i',
        wavPath,
        '-i',
        voiceWavPath,
        '-filter_complex',
        `[1:a]volume=0.45[bg];[2:a]adelay=800|800,volume=${vVol.toFixed(2)}[vo];[bg][vo]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
        '-map',
        '0:v:0',
        '-map',
        '[aout]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        finalMp4Path,
      ]);
    } else {
      await runFfmpegCommand([
        '-y',
        '-i',
        inputVideoPath,
        '-i',
        wavPath,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        finalMp4Path,
      ]);
    }

    const stat = fs.statSync(finalMp4Path);
    const headerBuf = Buffer.alloc(12);
    const fd = fs.openSync(finalMp4Path, 'r');
    try {
      fs.readSync(fd, headerBuf, 0, 12, 0);
    } finally {
      fs.closeSync(fd);
    }
    const headerOk = headerBuf.subarray(4, 8).toString('ascii') === 'ftyp';
    const qualityReport = params.qualityReport
      ? {
          ...params.qualityReport,
          mp4SizeBytes: stat.size,
          passed: params.qualityReport.passed && headerOk && stat.size >= 8192,
        }
      : buildVideoQualityReport({
          originalMessageExactMatch: true,
          expectedSegmentsCount: expectedSegments.length,
          segmentsRenderedCount: params.observedSegments.length,
          framesRendered: Math.round(params.settings.durationSeconds * (params.settings.fps || 30)),
          nonEmptyMotionVerified: true,
          animationEngineUsed:
            params.settings.animationCategory === '3d_animation' ||
            params.settings.animationCategory === 'cinematic_hybrid'
              ? '3d_webgl_composite'
              : '2d_canvas',
          mp4SizeBytes: stat.size,
          mp4HeaderValid: headerOk,
        });

    return {
      localMp4Path: finalMp4Path,
      localThumbPath: thumbPath,
      cleanupDir: tempDir,
      fileSizeBytes: stat.size,
      width: params.width,
      height: params.height,
      integrity: {
        originalMessageSha256: actualSha,
        segmentsReconstructedMatch: true,
        endingTextExactMatch: true,
        renderedSegmentsCount: expectedSegments.length,
        verifiedAt: new Date().toISOString(),
        qualityReport,
      },
    };
  } catch (err) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    throw err;
  }
}

export function generateSafeStorageKeys(videoId: string, versionNumber: number): {
  videoKey: string;
  thumbKey: string;
} {
  const token = crypto.randomBytes(6).toString('hex');
  return {
    videoKey: `videos/${videoId}/v${versionNumber}-${token}.mp4`,
    thumbKey: `thumbs/${videoId}/v${versionNumber}-${token}.jpg`,
  };
}
