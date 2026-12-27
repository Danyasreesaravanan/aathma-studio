import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { config } from '../config';
import { storageProvider } from '../storage/storageProvider';
import type { CustomMusicConfig } from '../../shared/types';

export const MAX_CUSTOM_BG_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_CUSTOM_MUSIC_BYTES = 25 * 1024 * 1024; // 25 MB

export interface ValidatedImageInfo {
  ext: 'jpg' | 'png' | 'webp';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  width?: number;
  height?: number;
}

export interface ValidatedAudioInfo {
  ext: 'mp3' | 'wav';
  mimeType: 'audio/mpeg' | 'audio/wav';
  durationSeconds: number;
}

function readJpegDimensions(buf: Buffer): { width?: number; height?: number } {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      i += 2;
      continue;
    }
    const len = buf.readUInt16BE(i + 2);
    if (len < 2) break;
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7)) {
      return {
        height: buf.readUInt16BE(i + 5),
        width: buf.readUInt16BE(i + 7),
      };
    }
    i += 2 + len;
  }
  return {};
}

function readWebpDimensions(buf: Buffer): { width?: number; height?: number } {
  if (buf.length < 30) return {};
  const chunk = buf.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8X') {
    const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width: w, height: h };
  }
  if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
    return {
      width: buf.readUInt16LE(26) & 0x3fff,
      height: buf.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2f) {
    const b0 = buf[21];
    const b1 = buf[22];
    const b2 = buf[23];
    const b3 = buf[24];
    const width = 1 + (b0 | ((b1 & 0x3f) << 8));
    const height = 1 + (((b1 & 0xc0) >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10));
    return { width, height };
  }
  return {};
}

export function validateBackgroundImageBuffer(buf: Buffer): ValidatedImageInfo {
  if (!Buffer.isBuffer(buf) || buf.length < 12) {
    throw new Error('Empty or invalid image file.');
  }
  if (buf.length > MAX_CUSTOM_BG_BYTES) {
    throw new Error('Background image exceeds the 15 MB size limit.');
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a &&
    buf.length >= 24
  ) {
    return {
      ext: 'png',
      mimeType: 'image/png',
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    const dim = readJpegDimensions(buf);
    return {
      ext: 'jpg',
      mimeType: 'image/jpeg',
      width: dim.width,
      height: dim.height,
    };
  }

  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    const dim = readWebpDimensions(buf);
    return {
      ext: 'webp',
      mimeType: 'image/webp',
      width: dim.width,
      height: dim.height,
    };
  }

  throw new Error('Unsupported background format. Please upload a valid JPG, JPEG, PNG, or WEBP image.');
}

function isWavBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 44 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WAVE'
  );
}

function isMp3Buffer(buf: Buffer): boolean {
  if (buf.length < 16) return false;
  if (buf.subarray(0, 3).toString('ascii') === 'ID3') return true;
  // Scan first 512 bytes for valid MPEG frame sync (11 set bits: 0xFFE0)
  const limit = Math.min(buf.length - 1, 512);
  for (let i = 0; i < limit; i++) {
    if (buf[i] === 0xff && (buf[i + 1] & 0xe0) === 0xe0 && (buf[i + 1] & 0x06) !== 0) {
      return true;
    }
  }
  return false;
}

export function probeAudioDurationWithFfmpeg(filePath: string): { hasAudio: boolean; durationSeconds: number } {
  if (!config.ffmpegPath) {
    throw new Error('FFmpeg is required on the server to process audio uploads.');
  }
  const probe = spawnSync(config.ffmpegPath, ['-v', 'info', '-i', filePath, '-f', 'null', '-'], {
    encoding: 'utf8',
    timeout: 15000,
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const stderr = probe.stderr || '';
  const hasAudio = /Stream\s+#\d+:\d+[^:]*:\s*Audio:/i.test(stderr);
  const durMatch = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/i);
  if (!hasAudio || !durMatch) {
    return { hasAudio: false, durationSeconds: 0 };
  }
  const hours = Number(durMatch[1]);
  const mins = Number(durMatch[2]);
  const secs = Number(durMatch[3]);
  const durationSeconds = Number((hours * 3600 + mins * 60 + secs).toFixed(2));
  return { hasAudio, durationSeconds };
}

export function validateAndProbeMusicBuffer(buf: Buffer, originalName?: string): ValidatedAudioInfo {
  if (!Buffer.isBuffer(buf) || buf.length < 1024) {
    throw new Error('Audio file is empty or too small.');
  }
  if (buf.length > MAX_CUSTOM_MUSIC_BYTES) {
    throw new Error('Audio file exceeds the 25 MB limit.');
  }

  let ext: 'wav' | 'mp3' | null = null;
  let mimeType: 'audio/wav' | 'audio/mpeg' | null = null;

  if (isWavBuffer(buf)) {
    ext = 'wav';
    mimeType = 'audio/wav';
  } else if (isMp3Buffer(buf) || /\.mp3$/i.test(originalName || '')) {
    if (!isMp3Buffer(buf)) {
      throw new Error('Uploaded file does not contain valid MP3 audio data.');
    }
    ext = 'mp3';
    mimeType = 'audio/mpeg';
  }

  if (!ext || !mimeType) {
    throw new Error('Unsupported audio format. Please upload a valid MP3 or WAV audio file.');
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-aud-probe-'));
  const tmpFile = path.join(tmpDir, `upload.${ext}`);
  try {
    fs.writeFileSync(tmpFile, buf);
    const { hasAudio, durationSeconds } = probeAudioDurationWithFfmpeg(tmpFile);
    if (!hasAudio || durationSeconds < 0.5) {
      throw new Error('Audio file is corrupted, unreadable, or shorter than 0.5 seconds.');
    }
    if (durationSeconds > 1800) {
      throw new Error('Audio file exceeds the maximum 30-minute duration.');
    }
    return { ext, mimeType, durationSeconds };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function buildCustomAssetKey(hostUserId: string, kind: 'bg' | 'aud', ext: string): string {
  const safeUser = hostUserId.replace(/[^a-zA-Z0-9_-]/g, '');
  const id = crypto.randomUUID();
  return `custom-assets/${safeUser}/${kind}-${id}.${ext}`;
}

export function isOwnedCustomAssetKey(key: string, hostUserId: string): boolean {
  const safeUser = hostUserId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!key || key.includes('..') || key.includes('\\')) return false;
  return key.startsWith(`custom-assets/${safeUser}/`);
}

export function guessCustomAssetMimeType(key: string): string {
  const ext = path.extname(key).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.wav') return 'audio/wav';
  return 'image/jpeg';
}

/**
 * Renders an uploaded user MP3/WAV custom music file into a clean 44.1 kHz stereo WAV track
 * matched to `durationSeconds` with start/end trimming, seamless looping if shorter, volume control,
 * fade-in/fade-out, and soft peak limiting so downstream MP4 mixing never clips or distorts.
 */
export async function renderCustomMusicToWav(params: {
  musicConfig: CustomMusicConfig;
  outputWavPath: string;
  durationSeconds: number;
  musicVolume: number;
  fadeInSec?: number;
  fadeOutSec?: number;
}): Promise<boolean> {
  if (!config.ffmpegPath) {
    throw new Error('FFmpeg is missing on server for custom music processing.');
  }
  const key = params.musicConfig.assetKey;
  if (!key || !(await storageProvider.exists(key))) {
    return false;
  }

  const rawBuf = await storageProvider.getBuffer(key);
  const ext = path.extname(key).toLowerCase() === '.wav' ? '.wav' : '.mp3';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-custom-mus-'));
  const srcPath = path.join(tmpDir, `src${ext}`);
  const clippedPath = path.join(tmpDir, 'clipped.wav');

  try {
    fs.writeFileSync(srcPath, rawBuf);
    const totalDur = Math.max(1, params.durationSeconds);
    const trimStart = Math.max(0, Number(params.musicConfig.trimStartSec) || 0);
    const origDur = Number(params.musicConfig.originalDurationSec) || 0;
    const rawTrimEnd =
      typeof params.musicConfig.trimEndSec === 'number' && params.musicConfig.trimEndSec > trimStart + 0.5
        ? params.musicConfig.trimEndSec
        : origDur > trimStart + 0.5
          ? origDur
          : 0;
    const clipLen = rawTrimEnd > trimStart + 0.5 ? rawTrimEnd - trimStart : 0;

    // Pass 1: accurately extract the trimmed stereo 44.1kHz segment so looping always loops ONLY the trimmed selection
    const pass1Args: string[] = ['-y'];
    if (trimStart > 0) {
      pass1Args.push('-ss', trimStart.toFixed(3));
    }
    pass1Args.push('-i', srcPath);
    if (clipLen > 0) {
      pass1Args.push('-t', clipLen.toFixed(3));
    }
    pass1Args.push('-vn', '-ac', '2', '-ar', '44100', '-c:a', 'pcm_s16le', clippedPath);
    const p1 = spawnSync(config.ffmpegPath, pass1Args, { stdio: ['ignore', 'ignore', 'pipe'], timeout: 30000 });
    if (p1.status !== 0 || !fs.existsSync(clippedPath) || fs.statSync(clippedPath).size <= 44) {
      throw new Error(`Unable to decode trimmed custom music segment: ${(p1.stderr?.toString() || '').slice(-250)}`);
    }

    // Pass 2: match video duration (seamless loop if shorter or silence-pad), apply volume, smooth fades, and anti-clip limiter
    const vol = Math.max(0, Math.min(1.5, params.musicVolume));
    const fadeIn = Math.max(0, Math.min(5, params.fadeInSec ?? 1.0));
    const fadeOut = Math.max(0, Math.min(6, params.fadeOutSec ?? 2.0));
    const fadeOutStart = Math.max(0, totalDur - fadeOut);

    const filterParts: string[] = ['[0:a]aformat=sample_rates=44100:channel_layouts=stereo'];
    if (!params.musicConfig.loopIfShorter) {
      filterParts.push(`apad=whole_dur=${totalDur.toFixed(3)}`);
    }
    filterParts.push(`atrim=0:${totalDur.toFixed(3)}`, 'asetpts=PTS-STARTPTS');
    filterParts.push(`volume=${vol.toFixed(3)}`);
    if (fadeIn > 0.05) {
      filterParts.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
    }
    if (fadeOut > 0.05) {
      filterParts.push(`afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOut.toFixed(2)}`);
    }
    filterParts.push('alimiter=limit=0.92:attack=5:release=60[aout]');

    const pass2Args: string[] = ['-y'];
    if (params.musicConfig.loopIfShorter) {
      pass2Args.push('-stream_loop', '-1');
    }
    pass2Args.push(
      '-i',
      clippedPath,
      '-filter_complex',
      filterParts.join(','),
      '-map',
      '[aout]',
      '-t',
      totalDur.toFixed(3),
      '-c:a',
      'pcm_s16le',
      params.outputWavPath
    );

    const p2 = spawnSync(config.ffmpegPath, pass2Args, { stdio: ['ignore', 'ignore', 'pipe'], timeout: 30000 });
    if (p2.status !== 0 || !fs.existsSync(params.outputWavPath)) {
      throw new Error(`Custom music mastering failed: ${(p2.stderr?.toString() || '').slice(-250)}`);
    }
    return true;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
