import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import express, { type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { db } from './db/database';
import { storageProvider } from './storage/storageProvider';
import {
  generateShareSlug,
  getShareCookieName,
  hashPassword,
  HOST_COOKIE_NAME,
  isShareUnlockedForRequest,
  requireHostAuth,
  sha256Text,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth/security';
import { analyzeEmotionalContext, buildDefaultVisualSettings, regenerateSingleSceneBeat } from './ai/emotionAnalyzer';
import { synthesizeSoundtrackWav } from './audio/synthesizer';
import {
  buildCustomAssetKey,
  guessCustomAssetMimeType,
  isOwnedCustomAssetKey,
  validateAndProbeMusicBuffer,
  validateBackgroundImageBuffer,
} from './media/customMediaService';
import {
  detectVoiceCapabilities,
  NARRATION_MUX_DELAY_SECONDS,
  resolveNarrationScript,
  synthesizeNarrationWav,
} from './audio/voiceSynthesizer';
import {
  generateSafeStorageKeys,
  muxClientVideoWithAudio,
  remuxMusicOnlyVideo,
  renderFullAnimatedVideo,
} from './render/videoRenderer';
import { segmentOriginalMessage } from '../shared/messageIntegrity';
import { getDimensionsForFormatAndQuality } from '../shared/videoTiming';
import type {
  EmotionAnalysis,
  MusicTrackId,
  RenderJobStatus,
  SceneBeat,
  SceneVisualSettings,
  SystemCapabilities,
  UILanguage,
  VideoInputPayload,
} from '../shared/types';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));
app.use(cookieParser());

const isProd = config.nodeEnv === 'production';

// Sliding window rate limiter for auth, generate, and share password endpoints
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(bucketKey: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimitBuckets.get(bucketKey);
  if (!entry || now > entry.resetAt) {
    rateLimitBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function hashClientIp(ip: string): string {
  return crypto.createHmac('sha256', config.appSecret).update(ip || 'unknown').digest('hex').slice(0, 16);
}

function isShareExpired(expiresAt: string | null | undefined): boolean {
  if (!expiresAt) return false;
  const ms = Date.parse(expiresAt);
  return Number.isFinite(ms) && ms < Date.now();
}

async function checkOllamaAvailable(): Promise<boolean> {
  if (!config.ollamaModel) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 900);
    const res = await fetch(`${config.ollamaUrl}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

function getRequestPublicBaseUrl(req: Request): string | null {
  if (config.publicBaseUrl) return config.publicBaseUrl;
  const host = req.get('host');
  if (!host) return null;
  const isLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(host);
  if (isLocal) return null;
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  return `${proto}://${host}`;
}

// Serialize DB job progress writes per jobId so async Postgres writes never reorder
const jobQueue = new Map<string, Promise<void>>();

function updateJob(hostUserId: string, jobId: string, videoId: string, patch: Partial<RenderJobStatus>): Promise<void> {
  const prev = jobQueue.get(jobId) || Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(async () => {
      const current = await db.getRenderJob(jobId);
      await db.upsertRenderJob({
        jobId,
        videoId,
        hostUserId,
        status: patch.status ?? current?.status ?? 'queued',
        progressPercent: patch.progressPercent ?? current?.progressPercent ?? 0,
        stageLabel: patch.stageLabel ?? current?.stageLabel ?? '',
        currentFrame: patch.currentFrame ?? current?.currentFrame,
        totalFrames: patch.totalFrames ?? current?.totalFrames,
        error: patch.error,
        retryable: patch.retryable ?? true,
        versionId: patch.versionId ?? current?.versionId,
      });
    });
  jobQueue.set(jobId, next);
  return next;
}

function sanitizeDownloadFilename(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return safe || 'surprise-video';
}

async function streamStoredMp4(
  req: Request,
  res: Response,
  storageKey: string,
  downloadFilename?: string
): Promise<void> {
  const exists = await storageProvider.exists(storageKey);
  if (!exists) {
    res.status(404).json({ error: 'Video file not found in storage' });
    return;
  }

  const rangeHeader = req.headers.range;
  const obj = await storageProvider.getStream(storageKey, downloadFilename ? undefined : rangeHeader);

  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, no-store');

  if (downloadFilename) {
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFilename}"`);
    res.setHeader('Content-Length', String(obj.totalSize));
    res.status(200);
  } else if (obj.isRange) {
    res.setHeader('Content-Range', `bytes ${obj.start}-${obj.end}/${obj.totalSize}`);
    res.setHeader('Content-Length', String(obj.contentLength));
    res.status(206);
  } else {
    res.setHeader('Content-Length', String(obj.totalSize));
    res.status(200);
  }

  obj.stream.on('error', () => {
    if (!res.headersSent) res.status(500).end();
    else res.end();
  });
  obj.stream.pipe(res);
}

// ---------------- HEALTH & CAPABILITIES ----------------

const BUILD_COMMIT_SHORT = (() => {
  const fromEnv = (process.env.RENDER_GIT_COMMIT || process.env.BUILD_GIT_COMMIT || '').trim();
  if (fromEnv) return fromEnv.slice(0, 12);
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
})();

app.get('/api/health', async (_req, res) => {
  res.json({
    ok: true,
    dbReady: db.isReady,
    storageMode: storageProvider.mode,
    databaseMode: db.mode,
    ffmpegAvailable: Boolean(config.ffmpegPath),
    chromiumAvailable: Boolean(config.chromiumPath),
    gitCommit: BUILD_COMMIT_SHORT,
  });
});

app.get('/api/capabilities', async (req, res) => {
  const totalRamGb = os.totalmem() / 1024 ** 3;
  const ffmpegAvailable = Boolean(config.ffmpegPath);
  const browserExecutableFound = Boolean(config.chromiumPath);
  const serverRenderAvailable = ffmpegAvailable && browserExecutableFound && totalRamGb >= 1.5;
  const ollamaAvailable = await checkOllamaAvailable();
  const detectedBase = getRequestPublicBaseUrl(req);
  const isRemoteHosted = Boolean(
    detectedBase || process.env.RAILWAY_ENVIRONMENT || process.env.RENDER || process.env.SPACE_ID || process.env.SPACE_HOST
  );

  const canRenderVideo = ffmpegAvailable;
  const canRender4K = serverRenderAvailable && totalRamGb >= 7.5;

  const caps: SystemCapabilities = {
    storageMode: storageProvider.mode,
    databaseMode: db.mode,
    isRemoteHosted,
    publicBaseUrl: detectedBase,
    supportedFormats: ['9:16', '16:9', '1:1', '4:5'],
    supportedQualities: [
      {
        quality: '720p',
        available: canRenderVideo,
        note: canRenderVideo
          ? serverRenderAvailable
            ? 'Fast HD rendering'
            : 'HD rendering via browser WebCodecs + server FFmpeg audio muxing'
          : 'Requires FFmpeg',
      },
      {
        quality: '1080p',
        available: canRenderVideo,
        note: canRenderVideo
          ? serverRenderAvailable
            ? 'Full HD cinema rendering'
            : 'Full HD rendering via browser WebCodecs + server FFmpeg audio muxing'
          : 'Requires FFmpeg',
      },
      {
        quality: '4k',
        available: canRender4K,
        note: canRender4K
          ? `Available locally (${totalRamGb.toFixed(1)} GB RAM detected), slower CPU encoding`
          : 'Unavailable: 4K rendering is disabled on low-RAM (<8 GB) or cloud free-tier environments to prevent OOM crashes',
      },
    ],
    ffmpegAvailable,
    browserExecutableFound,
    serverRenderAvailable,
    ollamaAvailable,
    voiceTts: detectVoiceCapabilities(),
    disclosures: [
      '₹0 Budget Architecture: Uses headless Chromium Canvas2D animation + FFmpeg H.264/AAC encoding + mathematical DSP music synthesis. No paid AI video diffusion APIs (Runway, Sora, Veo) are called.',
      'Long-Term Link Availability: This app never sets automatic expiration dates on share links. However, true multi-year availability requires deploying to a remote host + persistent database (e.g., Neon Postgres) + persistent object storage (such as Backblaze B2 10GB free, Railway Bucket, or a persistent Docker volume). Links served from localhost only work while your computer is switched on.',
      'Free-Tier Infrastructure Limits: All ₹0 cloud providers enforce resource quotas (e.g., idle sleep after inactivity, 512MB–16GB RAM caps, monthly bandwidth/storage quotas like 10GB, or account inactivity rules). No ₹0 provider offers an unconditional lifetime SLA—always download backups of irreplaceable videos.',
    ],
  };

  res.json(caps);
});

// ---------------- HOST AUTHENTICATION ----------------

app.get('/api/auth/me', async (req, res) => {
  const token = req.cookies?.[HOST_COOKIE_NAME] as string | undefined;
  const verified = verifySessionToken(token);
  if (!verified || verified.typ !== 'host') {
    res.json({ user: null });
    return;
  }
  const user = await db.findUserById(verified.sub);
  if (!user) {
    res.json({ user: null });
    return;
  }
  res.json({ user: { id: user.id, email: user.email, name: user.name } });
});

app.post('/api/auth/register', async (req, res) => {
  if (!checkRateLimit(`reg:${req.ip || 'unknown'}`, 12, 10 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many sign-up attempts. Please wait a few minutes.' });
    return;
  }
  const { email, name, password } = req.body as { email?: string; name?: string; password?: string };
  if (!email || !name || !password || !email.includes('@') || password.length < 6 || name.trim().length < 1) {
    res.status(400).json({ error: 'Valid name, email, and password (min 6 characters) are required.' });
    return;
  }
  if (await db.findUserByEmail(email)) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }
  const user = await db.createUser(email, name, hashPassword(password));
  const token = signSessionToken({ sub: user.id, typ: 'host' }, 60 * 60 * 24 * 30);
  res.cookie(HOST_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && req.secure,
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name } });
});

app.post('/api/auth/login', async (req, res) => {
  if (!checkRateLimit(`login:${req.ip || 'unknown'}`, 20, 5 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
    return;
  }
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const user = await db.findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signSessionToken({ sub: user.id, typ: 'host' }, 60 * 60 * 24 * 30);
  res.cookie(HOST_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && req.secure,
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  res.json({ user: { id: user.id, email: user.email, name: user.name } });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(HOST_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

// ---------------- USER CUSTOM BACKGROUND & MUSIC UPLOADS ----------------

app.post(
  '/api/media/upload-background',
  requireHostAuth,
  express.raw({ type: ['image/*', 'application/octet-stream'], limit: '16mb' }),
  async (req: AuthenticatedRequest, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Empty image upload.' });
      return;
    }
    try {
      const info = validateBackgroundImageBuffer(req.body);
      const assetKey = buildCustomAssetKey(req.hostUserId!, 'bg', info.ext);
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-bg-up-'));
      const tmpPath = path.join(tmpDir, `bg.${info.ext}`);
      try {
        fs.writeFileSync(tmpPath, req.body);
        await storageProvider.putFile(assetKey, tmpPath, info.mimeType);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
      const rawName = decodeURIComponent(req.get('x-file-name') || '').slice(0, 120) || `background.${info.ext}`;
      res.status(201).json({
        assetKey,
        previewUrl: `/api/media/asset?key=${encodeURIComponent(assetKey)}`,
        mimeType: info.mimeType,
        sizeBytes: req.body.length,
        width: info.width,
        height: info.height,
        fileName: rawName,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid background image.' });
    }
  }
);

app.post(
  '/api/media/upload-music',
  requireHostAuth,
  express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '26mb' }),
  async (req: AuthenticatedRequest, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Empty audio upload.' });
      return;
    }
    try {
      const rawName = decodeURIComponent(req.get('x-file-name') || '').slice(0, 120) || 'custom-music.mp3';
      const info = validateAndProbeMusicBuffer(req.body, rawName);
      const assetKey = buildCustomAssetKey(req.hostUserId!, 'aud', info.ext);
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-aud-up-'));
      const tmpPath = path.join(tmpDir, `aud.${info.ext}`);
      try {
        fs.writeFileSync(tmpPath, req.body);
        await storageProvider.putFile(assetKey, tmpPath, info.mimeType);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
      res.status(201).json({
        assetKey,
        previewUrl: `/api/media/asset?key=${encodeURIComponent(assetKey)}`,
        mimeType: info.mimeType,
        sizeBytes: req.body.length,
        durationSeconds: info.durationSeconds,
        fileName: rawName,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid audio upload.' });
    }
  }
);

app.get('/api/media/asset', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const key = String(req.query.key || '');
  if (!isOwnedCustomAssetKey(key, req.hostUserId!)) {
    res.status(403).json({ error: 'Forbidden asset key.' });
    return;
  }
  if (!(await storageProvider.exists(key))) {
    res.status(404).json({ error: 'Asset not found.' });
    return;
  }
  const obj = await storageProvider.getStream(key, req.headers.range);
  res.setHeader('Content-Type', guessCustomAssetMimeType(key));
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  if (obj.isRange) {
    res.setHeader('Content-Range', `bytes ${obj.start}-${obj.end}/${obj.totalSize}`);
    res.setHeader('Content-Length', String(obj.contentLength));
    res.status(206);
  } else {
    res.setHeader('Content-Length', String(obj.totalSize));
    res.status(200);
  }
  obj.stream.on('error', () => {
    if (!res.headersSent) res.status(500).end();
    else res.end();
  });
  obj.stream.pipe(res);
});

// ---------------- AUDIO PREVIEW & EMOTION ANALYSIS ----------------

app.get('/api/audio-preview', (req, res) => {
  const track = (req.query.track as MusicTrackId) || 'moonlit_piano';
  const volume = Math.max(0, Math.min(1, Number(req.query.volume ?? 0.75)));
  const sfxVolume = req.query.sfxVolume !== undefined ? Number(req.query.sfxVolume) : undefined;
  const fadeInSec = req.query.fadeInSec !== undefined ? Number(req.query.fadeInSec) : undefined;
  const fadeOutSec = req.query.fadeOutSec !== undefined ? Number(req.query.fadeOutSec) : undefined;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-aud-'));
  const wavPath = path.join(tempDir, 'preview.wav');
  try {
    synthesizeSoundtrackWav({
      outputPath: wavPath,
      trackId: track,
      durationSeconds: 7,
      volume,
      includeSfx: false,
      sfxVolume,
      fadeInSec,
      fadeOutSec,
      cueTimesSeconds: [],
      endingStartSeconds: 6.5,
      seed: 101,
    });
    const buf = fs.readFileSync(wavPath);
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Cache-Control', 'no-store');
    res.send(buf);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

app.post('/api/analyze', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const input = req.body as VideoInputPayload;
  if (
    !input ||
    typeof input.originalMessage !== 'string' ||
    input.originalMessage.trim().length === 0 ||
    !input.recipientName?.trim() ||
    !input.relationship?.trim() ||
    !input.purpose?.trim() ||
    !input.occasion?.trim()
  ) {
    res.status(400).json({
      error: 'Original message, recipient name, relationship, purpose, and occasion are required.',
    });
    return;
  }
  const analysis = await analyzeEmotionalContext(input);
  const segments = segmentOriginalMessage(input.originalMessage);
  res.json({
    analysis,
    segmentsCount: segments.length,
    originalMessageSha256: sha256Text(input.originalMessage),
  });
});

app.post('/api/analyze/scene', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const { input, existingBeat, sceneIndex } = req.body as {
    input?: VideoInputPayload;
    existingBeat?: SceneBeat;
    sceneIndex?: number;
  };
  if (!input || !existingBeat || typeof sceneIndex !== 'number') {
    res.status(400).json({ error: 'Input payload, existingBeat, and sceneIndex are required.' });
    return;
  }
  const beat = regenerateSingleSceneBeat({ input, existingBeat, sceneIndex });
  res.json({ beat });
});

// ---------------- WIZARD DRAFTS AUTO-SAVE ----------------

app.get('/api/drafts', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const drafts = await db.listDrafts(req.hostUserId!);
  res.json({ drafts });
});

app.post('/api/drafts', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const { id, title, stepIndex, input } = req.body as {
    id?: string;
    title?: string;
    stepIndex?: number;
    input?: VideoInputPayload;
  };
  if (!input || typeof input.originalMessage !== 'string') {
    res.status(400).json({ error: 'Draft input payload is required.' });
    return;
  }
  const resolvedTitle =
    title?.trim() ||
    input.optional?.videoTitle?.trim() ||
    (input.recipientName?.trim()
      ? `${input.recipientName.trim()}${input.occasion?.trim() ? ` — ${input.occasion.trim()}` : ''}`
      : 'Untitled Draft');
  const draft = await db.upsertDraft({
    id,
    hostUserId: req.hostUserId!,
    title: resolvedTitle.slice(0, 120),
    stepIndex: typeof stepIndex === 'number' ? Math.max(0, Math.min(6, stepIndex)) : 0,
    input,
  });
  if (!draft) {
    res.status(404).json({ error: 'Draft not found' });
    return;
  }
  res.json({ draft });
});

app.delete('/api/drafts/:draftId', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const ok = await db.deleteDraft(String(req.params.draftId), req.hostUserId!);
  if (!ok) {
    res.status(404).json({ error: 'Draft not found' });
    return;
  }
  res.json({ ok: true });
});

// ---------------- VIDEO CREATION & RENDER PIPELINE ----------------

app.post('/api/videos/generate', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  if (!checkRateLimit(`gen:${req.hostUserId}`, 15, 5 * 60 * 1000)) {
    res.status(429).json({ error: 'Generation rate limit reached. Please wait a moment.' });
    return;
  }
  const body = req.body as { input?: VideoInputPayload; sharePassword?: string };
  const input = body?.input;
  const sharePassword = body?.sharePassword;

  if (
    !input ||
    typeof input.originalMessage !== 'string' ||
    input.originalMessage.trim().length === 0 ||
    !input.recipientName?.trim() ||
    !input.relationship?.trim() ||
    !input.purpose?.trim() ||
    !input.occasion?.trim()
  ) {
    res.status(400).json({
      error: 'Original message, recipient name, relationship, purpose, and occasion are all required.',
    });
    return;
  }

  if (!sharePassword || sharePassword.trim().length < 4) {
    res.status(400).json({ error: 'A recipient share password (minimum 4 characters) is required.' });
    return;
  }

  const hostUserId = req.hostUserId!;
  const hostUser = await db.findUserById(hostUserId);
  const videoId = crypto.randomUUID();
  const shareSlug = generateShareSlug();
  const jobId = crypto.randomUUID();

  // Preserve originalMessage 100% verbatim—never trim or alter!
  const exactOriginalSha = sha256Text(input.originalMessage);
  const sharePasswordHash = hashPassword(sharePassword);

  await db.createVideoRecord({
    id: videoId,
    hostUserId,
    shareSlug,
    title: input.optional?.videoTitle,
    senderDisplayName: hostUser?.name,
    input,
    originalMessageSha256: exactOriginalSha,
    sharePasswordHash,
  });

  await updateJob(hostUserId, jobId, videoId, {
    status: 'analyzing',
    progressPercent: 8,
    stageLabel: 'Understanding emotional context & narrative arc...',
  });

  res.status(202).json({ jobId, videoId, shareSlug });

  // Run async rendering pipeline
  (async () => {
    let cleanupDir: string | null = null;
    try {
      const analysis = await analyzeEmotionalContext(input);
      const settings = buildDefaultVisualSettings(input, analysis);

      // Guard 4K on constrained environments
      if (settings.quality === '4k' && os.totalmem() < 7.5 * 1024 ** 3) {
        settings.quality = '1080p';
      }

      const rendered = await renderFullAnimatedVideo({
        input,
        analysis,
        settings,
        expectedSha256: exactOriginalSha,
        onProgress: (patch) => {
          void updateJob(hostUserId, jobId, videoId, patch);
        },
      });
      cleanupDir = rendered.cleanupDir;

      await updateJob(hostUserId, jobId, videoId, {
        status: 'uploading',
        progressPercent: 97,
        stageLabel: 'Saving rendered MP4 video to persistent storage...',
      });

      const { videoKey, thumbKey } = generateSafeStorageKeys(videoId, 1);
      await storageProvider.putFile(videoKey, rendered.localMp4Path, 'video/mp4');
      await storageProvider.putFile(thumbKey, rendered.localThumbPath, 'image/jpeg');

      const version = await db.addVideoVersion({
        videoId,
        versionNumber: 1,
        versionLabel: 'v1 — Original Direction',
        settings,
        analysis,
        integrity: rendered.integrity,
        videoStorageKey: videoKey,
        thumbStorageKey: thumbKey,
        fileSizeBytes: rendered.fileSizeBytes,
        durationSeconds: settings.durationSeconds,
        width: rendered.width,
        height: rendered.height,
      });

      await updateJob(hostUserId, jobId, videoId, {
        status: 'completed',
        progressPercent: 100,
        stageLabel: 'Animated video ready!',
        versionId: version.id,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected video rendering error';
      await updateJob(hostUserId, jobId, videoId, {
        status: 'failed',
        progressPercent: 0,
        stageLabel: 'Generation failed',
        error: message,
        retryable: true,
      });
    } finally {
      if (cleanupDir) {
        fs.rmSync(cleanupDir, { recursive: true, force: true });
      }
      jobQueue.delete(jobId);
    }
  })();
});

app.get('/api/jobs/active', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const jobs = await db.listActiveJobs(req.hostUserId!);
  res.json({ jobs });
});

app.get('/api/jobs/:jobId', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const job = await db.getRenderJob(String(req.params.jobId));
  if (!job || job.hostUserId !== req.hostUserId) {
    res.status(404).json({ error: 'Render job not found' });
    return;
  }
  res.json(job);
});

// ---------------- LOW-RAM CLIENT WEBCODECS PREPARE & COMMIT ----------------

interface StagedClientRender {
  hostUserId: string;
  videoId: string;
  versionNumber: number;
  versionLabel: string;
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  expectedSha256: string;
  thumbBuffer?: Buffer;
  voiceWavTempDir?: string;
  preRenderedVoiceWavPath?: string;
  expiresAt: number;
}

const stagedClientRenders = new Map<string, StagedClientRender>();

function sweepExpiredStagedRenders() {
  const now = Date.now();
  for (const [k, v] of stagedClientRenders.entries()) {
    if (v.expiresAt < now) {
      if (v.voiceWavTempDir) {
        try {
          fs.rmSync(v.voiceWavTempDir, { recursive: true, force: true });
        } catch {
          // ignore cleanup failure
        }
      }
      stagedClientRenders.delete(k);
    }
  }
}

async function prepareClientVoiceNarration(
  input: VideoInputPayload,
  settings: SceneVisualSettings
): Promise<{ voiceWavTempDir?: string; preRenderedVoiceWavPath?: string }> {
  const spokenScript = resolveNarrationScript(input, settings);
  if (!spokenScript || !settings.voiceNarration) return {};

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-voice-'));
  const wavPath = path.join(dir, 'narration.wav');
  const fps = settings.fps || 30;
  const totalFrames = Math.max(1, Math.round(settings.durationSeconds * fps));
  try {
    const ttsRes = await synthesizeNarrationWav({
      text: spokenScript,
      config: settings.voiceNarration,
      outputWavPath: wavPath,
      fps,
      totalFrames,
      delaySeconds: NARRATION_MUX_DELAY_SECONDS,
    });
    if (ttsRes.ok && fs.existsSync(wavPath)) {
      if (ttsRes.lipSyncFrames) {
        settings.lipSyncFrames = ttsRes.lipSyncFrames;
      }
      return { voiceWavTempDir: dir, preRenderedVoiceWavPath: wavPath };
    }
  } catch {
    // Graceful fallback: music still renders without failing video creation
  }
  fs.rmSync(dir, { recursive: true, force: true });
  return {};
}

app.post('/api/videos/prepare-client', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  sweepExpiredStagedRenders();
  if (!config.ffmpegPath) {
    res.status(503).json({ error: 'FFmpeg binary is missing on the server. Audio/video muxing cannot proceed.' });
    return;
  }
  const body = req.body as { input?: VideoInputPayload; sharePassword?: string };
  const input = body?.input;
  const sharePassword = body?.sharePassword;

  if (
    !input ||
    typeof input.originalMessage !== 'string' ||
    input.originalMessage.trim().length === 0 ||
    !input.recipientName?.trim() ||
    !input.relationship?.trim() ||
    !input.purpose?.trim() ||
    !input.occasion?.trim()
  ) {
    res.status(400).json({
      error: 'Original message, recipient name, relationship, purpose, and occasion are all required.',
    });
    return;
  }
  if (!sharePassword || sharePassword.trim().length < 4) {
    res.status(400).json({ error: 'A recipient share password (minimum 4 characters) is required.' });
    return;
  }

  const hostUserId = req.hostUserId!;
  const hostUser = await db.findUserById(hostUserId);
  const videoId = crypto.randomUUID();
  const shareSlug = generateShareSlug();
  const renderToken = crypto.randomUUID();

  const exactOriginalSha = sha256Text(input.originalMessage);
  const sharePasswordHash = hashPassword(sharePassword);

  await db.createVideoRecord({
    id: videoId,
    hostUserId,
    shareSlug,
    title: input.optional?.videoTitle,
    senderDisplayName: hostUser?.name,
    input,
    originalMessageSha256: exactOriginalSha,
    sharePasswordHash,
  });

  const analysis = await analyzeEmotionalContext(input);
  const settings = buildDefaultVisualSettings(input, analysis);
  if (settings.quality === '4k' && os.totalmem() < 7.5 * 1024 ** 3) {
    settings.quality = '1080p';
  }
  const voicePrep = await prepareClientVoiceNarration(input, settings);
  const segments = segmentOriginalMessage(input.originalMessage);

  stagedClientRenders.set(renderToken, {
    hostUserId,
    videoId,
    versionNumber: 1,
    versionLabel: 'v1 — Original Direction',
    input,
    analysis,
    settings,
    expectedSha256: exactOriginalSha,
    ...voicePrep,
    expiresAt: Date.now() + 30 * 60 * 1000,
  });

  res.status(201).json({
    renderToken,
    videoId,
    shareSlug,
    input,
    analysis,
    settings,
    segments,
    originalMessageSha256: exactOriginalSha,
  });
});

function mergeRegeneratedSettings(
  baseSettings: SceneVisualSettings,
  settingsPatch: Partial<SceneVisualSettings> | undefined,
  mode: 'full' | 'selective',
  freshAnalysis?: EmotionAnalysis
): { newSettings: SceneVisualSettings; visualsChanged: boolean } {
  const patch = settingsPatch || {};
  const preservedDNA = mode === 'selective' ? baseSettings.characterDNA : freshAnalysis?.characterDNA || baseSettings.characterDNA;
  let mergedStoryboard = patch.storyboard ?? (mode === 'full' ? freshAnalysis?.storyboard : baseSettings.storyboard);

  if (
    mode === 'selective' &&
    !patch.storyboard &&
    mergedStoryboard &&
    mergedStoryboard.length > 0 &&
    (patch.environment || patch.lighting)
  ) {
    mergedStoryboard = mergedStoryboard.map((beat) => ({
      ...beat,
      environment: patch.environment ?? beat.environment,
      lighting: patch.lighting ?? beat.lighting,
    }));
  }

  const newSettings: SceneVisualSettings = {
    ...baseSettings,
    ...patch,
    ...(preservedDNA && !patch.characterDNA ? { characterDNA: preservedDNA } : {}),
    ...(mergedStoryboard ? { storyboard: mergedStoryboard } : {}),
    seed: mode === 'full' ? Math.floor(Math.random() * 999999) + 1 : baseSettings.seed,
  };

  if (newSettings.quality === '4k' && os.totalmem() < 7.5 * 1024 ** 3) {
    newSettings.quality = '1080p';
  }

  const visualsChanged =
    mode === 'full' ||
    newSettings.environment !== baseSettings.environment ||
    newSettings.animationStyle !== baseSettings.animationStyle ||
    newSettings.palette !== baseSettings.palette ||
    newSettings.lighting !== baseSettings.lighting ||
    newSettings.format !== baseSettings.format ||
    newSettings.quality !== baseSettings.quality ||
    newSettings.durationSeconds !== baseSettings.durationSeconds ||
    newSettings.animationCategory !== baseSettings.animationCategory ||
    newSettings.characterStyle !== baseSettings.characterStyle ||
    newSettings.storyStructure !== baseSettings.storyStructure ||
    JSON.stringify(newSettings.characterDNA) !== JSON.stringify(baseSettings.characterDNA) ||
    JSON.stringify(newSettings.typography) !== JSON.stringify(baseSettings.typography) ||
    JSON.stringify(newSettings.storyboard) !== JSON.stringify(baseSettings.storyboard) ||
    JSON.stringify(newSettings.backgroundConfig || null) !== JSON.stringify(baseSettings.backgroundConfig || null);

  return { newSettings, visualsChanged };
}

app.post('/api/videos/:videoId/prepare-client-regen', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  sweepExpiredStagedRenders();
  if (!config.ffmpegPath) {
    res.status(503).json({ error: 'FFmpeg binary is missing on the server. Audio/video muxing cannot proceed.' });
    return;
  }
  const videoId = String(req.params.videoId);
  const video = await db.getVideoById(videoId);
  if (!video || video.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const activeVer = await db.getActiveVersionForVideo(videoId);
  if (!activeVer) {
    res.status(400).json({ error: 'No completed base version exists.' });
    return;
  }

  const { mode, settingsPatch, versionLabel } = req.body as {
    mode: 'full' | 'selective';
    settingsPatch?: Partial<SceneVisualSettings>;
    versionLabel?: string;
  };

  const baseSettings = JSON.parse(activeVer.settings_json) as SceneVisualSettings;
  const baseAnalysis = JSON.parse(activeVer.analysis_json) as EmotionAnalysis;
  const existingVersions = await db.getVersionsForVideo(videoId);
  const nextVersionNumber = (existingVersions[0]?.version_number ?? 1) + 1;

  const input = db.getVideoInput(video);
  input.originalMessage = video.original_message;
  const freshAnalysis =
    mode === 'full'
      ? await analyzeEmotionalContext(input, {
          excludeClosingEn: baseAnalysis.closingLineEn,
          excludeClosingTa: baseAnalysis.closingLineTa,
        })
      : baseAnalysis;

  const { newSettings } = mergeRegeneratedSettings(baseSettings, settingsPatch, mode, freshAnalysis);
  const voicePrep = await prepareClientVoiceNarration(input, newSettings);
  const segments = segmentOriginalMessage(video.original_message);
  const renderToken = crypto.randomUUID();
  const label =
    versionLabel ||
    (mode === 'full'
      ? `v${nextVersionNumber} — Full Regeneration`
      : `v${nextVersionNumber} — Selective Visual & Style Update`);

  stagedClientRenders.set(renderToken, {
    hostUserId: req.hostUserId!,
    videoId,
    versionNumber: nextVersionNumber,
    versionLabel: label,
    input,
    analysis: freshAnalysis,
    settings: newSettings,
    expectedSha256: video.original_message_sha256,
    ...voicePrep,
    expiresAt: Date.now() + 30 * 60 * 1000,
  });

  res.status(201).json({
    renderToken,
    videoId,
    shareSlug: video.share_slug,
    input,
    analysis: freshAnalysis,
    settings: newSettings,
    segments,
    originalMessageSha256: video.original_message_sha256,
  });
});

app.post(
  '/api/client-render/:renderToken/thumb',
  requireHostAuth,
  express.raw({ type: ['image/jpeg', 'application/octet-stream'], limit: '8mb' }),
  (req: AuthenticatedRequest, res) => {
    const staged = stagedClientRenders.get(String(req.params.renderToken));
    if (!staged || staged.hostUserId !== req.hostUserId) {
      res.status(404).json({ error: 'Render session expired or not found' });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Empty thumbnail upload' });
      return;
    }
    staged.thumbBuffer = req.body;
    res.json({ ok: true });
  }
);

app.post(
  '/api/client-render/:renderToken/commit',
  requireHostAuth,
  express.raw({ type: ['video/mp4', 'application/octet-stream'], limit: '120mb' }),
  async (req: AuthenticatedRequest, res) => {
    const token = String(req.params.renderToken);
    const staged = stagedClientRenders.get(token);
    if (!staged || staged.hostUserId !== req.hostUserId) {
      res.status(404).json({ error: 'Render session expired or not found' });
      return;
    }
    if (!staged.thumbBuffer || !Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Thumbnail or video payload missing' });
      return;
    }

    const proofHeader = req.get('x-integrity-proof');
    if (!proofHeader) {
      res.status(400).json({ error: 'Missing original text integrity proof header' });
      return;
    }

    let cleanupDir: string | null = null;
    try {
      const proof = JSON.parse(Buffer.from(proofHeader, 'base64').toString('utf8')) as {
        observedSegments: string[];
        observedEndingMessage: string;
        qualityReport?: import('../shared/types').VideoQualityReport;
      };
      const { width, height } = getDimensionsForFormatAndQuality(staged.settings.format, staged.settings.quality);

      const rendered = await muxClientVideoWithAudio({
        videoOnlyMp4Buffer: req.body,
        thumbJpegBuffer: staged.thumbBuffer,
        input: staged.input,
        settings: staged.settings,
        expectedSha256: staged.expectedSha256,
        observedSegments: proof.observedSegments,
        observedEndingMessage: proof.observedEndingMessage,
        qualityReport: proof.qualityReport,
        preRenderedVoiceWavPath: staged.preRenderedVoiceWavPath,
        width,
        height,
      });
      cleanupDir = rendered.cleanupDir;

      const { videoKey, thumbKey } = generateSafeStorageKeys(staged.videoId, staged.versionNumber);
      await storageProvider.putFile(videoKey, rendered.localMp4Path, 'video/mp4');
      await storageProvider.putFile(thumbKey, rendered.localThumbPath, 'image/jpeg');

      await db.addVideoVersion({
        videoId: staged.videoId,
        versionNumber: staged.versionNumber,
        versionLabel: staged.versionLabel,
        settings: staged.settings,
        analysis: staged.analysis,
        integrity: rendered.integrity,
        videoStorageKey: videoKey,
        thumbStorageKey: thumbKey,
        fileSizeBytes: rendered.fileSizeBytes,
        durationSeconds: staged.settings.durationSeconds,
        width: rendered.width,
        height: rendered.height,
      });

      if (staged.voiceWavTempDir) {
        try {
          fs.rmSync(staged.voiceWavTempDir, { recursive: true, force: true });
        } catch {
          // ignore cleanup failure
        }
      }
      stagedClientRenders.delete(token);
      const updated = await db.getVideoById(staged.videoId);
      res.json({ video: updated ? await db.toVideoDTO(updated) : null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to mux or store video';
      res.status(400).json({ error: msg });
    } finally {
      if (cleanupDir) {
        fs.rmSync(cleanupDir, { recursive: true, force: true });
      }
    }
  }
);

// ---------------- REGENERATION & SELECTIVE EDITING ----------------

app.post('/api/videos/:videoId/regenerate', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const video = await db.getVideoById(videoId);
  if (!video || video.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }

  const activeVer = await db.getActiveVersionForVideo(videoId);
  if (!activeVer) {
    res.status(400).json({ error: 'No completed base version exists to regenerate from.' });
    return;
  }

  const { mode, settingsPatch, versionLabel } = req.body as {
    mode: 'full' | 'selective';
    settingsPatch?: Partial<SceneVisualSettings>;
    versionLabel?: string;
  };

  const baseSettings = JSON.parse(activeVer.settings_json) as SceneVisualSettings;
  const baseAnalysis = JSON.parse(activeVer.analysis_json) as EmotionAnalysis;
  const existingVersions = await db.getVersionsForVideo(videoId);
  const nextVersionNumber = (existingVersions[0]?.version_number ?? 1) + 1;

  const input = db.getVideoInput(video);
  // Enforce non-negotiable invariant: exact stored original_message from DB
  input.originalMessage = video.original_message;

  const versionAnalysis =
    mode === 'full'
      ? await analyzeEmotionalContext(input, {
          excludeClosingEn: baseAnalysis.closingLineEn,
          excludeClosingTa: baseAnalysis.closingLineTa,
        })
      : baseAnalysis;

  const { newSettings, visualsChanged } = mergeRegeneratedSettings(baseSettings, settingsPatch, mode, versionAnalysis);

  const hostUserId = req.hostUserId!;
  const jobId = crypto.randomUUID();
  const label =
    versionLabel ||
    (mode === 'full'
      ? `v${nextVersionNumber} — Full Regeneration`
      : visualsChanged
        ? `v${nextVersionNumber} — Selective Visual & Style Update`
        : `v${nextVersionNumber} — Soundtrack Update`);

  await updateJob(hostUserId, jobId, videoId, {
    status: visualsChanged ? 'rendering_frames' : 'synthesizing_audio',
    progressPercent: 15,
    stageLabel: visualsChanged ? 'Starting selective visual regeneration...' : 'Updating soundtrack only...',
  });

  res.status(202).json({ jobId, videoId, versionNumber: nextVersionNumber });

  (async () => {
    let cleanupDir: string | null = null;
    try {
      let rendered;
      if (!visualsChanged) {
        const existingMp4Buffer = await storageProvider.getBuffer(activeVer.video_storage_key);
        const existingThumbBuffer = await storageProvider.getBuffer(activeVer.thumb_storage_key);
        rendered = await remuxMusicOnlyVideo({
          existingMp4Buffer,
          existingThumbBuffer,
          input,
          settings: newSettings,
          expectedSha256: video.original_message_sha256,
          width: activeVer.width,
          height: activeVer.height,
          onProgress: (patch) => {
            void updateJob(hostUserId, jobId, videoId, patch);
          },
        });
      } else {
        rendered = await renderFullAnimatedVideo({
          input,
          analysis: versionAnalysis,
          settings: newSettings,
          expectedSha256: video.original_message_sha256,
          onProgress: (patch) => {
            void updateJob(hostUserId, jobId, videoId, patch);
          },
        });
      }
      cleanupDir = rendered.cleanupDir;

      await updateJob(hostUserId, jobId, videoId, {
        status: 'uploading',
        progressPercent: 97,
        stageLabel: 'Saving new version...',
      });

      const { videoKey, thumbKey } = generateSafeStorageKeys(videoId, nextVersionNumber);
      await storageProvider.putFile(videoKey, rendered.localMp4Path, 'video/mp4');
      await storageProvider.putFile(thumbKey, rendered.localThumbPath, 'image/jpeg');

      const version = await db.addVideoVersion({
        videoId,
        versionNumber: nextVersionNumber,
        versionLabel: label,
        settings: newSettings,
        analysis: versionAnalysis,
        integrity: rendered.integrity,
        videoStorageKey: videoKey,
        thumbStorageKey: thumbKey,
        fileSizeBytes: rendered.fileSizeBytes,
        durationSeconds: newSettings.durationSeconds,
        width: rendered.width,
        height: rendered.height,
      });

      await updateJob(hostUserId, jobId, videoId, {
        status: 'completed',
        progressPercent: 100,
        stageLabel: 'Updated version ready!',
        versionId: version.id,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Regeneration failed';
      await updateJob(hostUserId, jobId, videoId, {
        status: 'failed',
        progressPercent: 0,
        stageLabel: 'Regeneration failed',
        error: msg,
        retryable: true,
      });
    } finally {
      if (cleanupDir) {
        fs.rmSync(cleanupDir, { recursive: true, force: true });
      }
      jobQueue.delete(jobId);
    }
  })();
});

app.post('/api/videos/:videoId/versions/:versionId/activate', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const versionId = String(req.params.versionId);
  const video = await db.getVideoById(videoId);
  if (!video || video.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const ok = await db.setActiveVersion(videoId, versionId);
  if (!ok) {
    res.status(404).json({ error: 'Version not found' });
    return;
  }
  const updated = await db.getVideoById(videoId);
  res.json({ video: updated ? await db.toVideoDTO(updated) : null });
});

// ---------------- HOST LIBRARY & VIDEO MEDIA ACCESS ----------------

app.get('/api/library', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const includeAll = req.query.includeAll === 'true';
  const videos = await db.listHostLibraryVideos(req.hostUserId!, includeAll);
  res.json({ videos });
});

app.get('/api/videos/:videoId', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const video = await db.getVideoById(String(req.params.videoId));
  if (!video || video.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const dto = await db.toVideoDTO(video, true);
  if (!dto) {
    res.status(404).json({ error: 'Video unavailable' });
    return;
  }
  res.json({ video: dto });
});

app.patch('/api/videos/:videoId/meta', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const { title } = req.body as { title?: string };
  if (!title || !title.trim()) {
    res.status(400).json({ error: 'Video title is required.' });
    return;
  }
  const ok = await db.updateVideoTitle(videoId, req.hostUserId!, title);
  if (!ok) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/videos/:videoId/duplicate', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const video = await db.getVideoById(videoId);
  if (!video || video.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const input = db.getVideoInput(video);
  input.originalMessage = video.original_message;
  const draft = await db.upsertDraft({
    hostUserId: req.hostUserId!,
    title: `${video.title || video.recipient_name} (Copy)`,
    stepIndex: 0,
    input,
  });
  res.status(201).json({ draft });
});

/**
 * Requirement 15: Remove from My Videos Library ONLY!
 * Leaves shared video files and recipient URL + password 100% active.
 */
app.delete('/api/videos/:videoId/library', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const ok = await db.removeFromHostLibrary(videoId, req.hostUserId!);
  if (!ok) {
    res.status(404).json({ error: 'Video not found in your library' });
    return;
  }
  res.json({ ok: true, shareStillActive: true });
});

/**
 * Permanent delete with confirmation: removes DB record, share link, and stored media objects.
 */
app.delete('/api/videos/:videoId', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const existingVideo = await db.getVideoById(videoId);
  if (!existingVideo || existingVideo.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const versions = await db.getVersionsForVideo(videoId);
  const keysToDelete = versions.flatMap((v) => [v.video_storage_key, v.thumb_storage_key]).filter(Boolean);

  const ok = await db.deleteVideoPermanently(videoId, req.hostUserId!);
  if (!ok) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  await Promise.allSettled(keysToDelete.map((key) => storageProvider.deleteFile(key)));
  res.json({ ok: true });
});

app.patch('/api/videos/:videoId/share-settings', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const { shareActive, shareExpiresAt, allowDownload, includeSenderInShare } = req.body as {
    shareActive?: boolean;
    shareExpiresAt?: string | null;
    allowDownload?: boolean;
    includeSenderInShare?: boolean;
  };
  const ok = await db.updateShareSettings(videoId, req.hostUserId!, {
    shareActive,
    shareExpiresAt,
    allowDownload,
    includeSenderInShare,
  });
  if (!ok) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const updated = await db.getVideoById(videoId);
  res.json({ video: updated ? await db.toVideoDTO(updated, true) : null });
});

app.get('/api/videos/:videoId/share-stats', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const video = await db.getVideoById(videoId);
  if (!video || video.host_user_id !== req.hostUserId) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const logs = await db.listShareAccessLogs(videoId, 25);
  res.json({
    shareAccessCount: Number(video.share_access_count ?? 0),
    lastAccessedAt: video.last_accessed_at ?? null,
    logs,
  });
});

app.patch('/api/videos/:videoId/share-password', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const { newPassword } = req.body as { newPassword?: string };
  if (!newPassword || newPassword.trim().length < 4) {
    res.status(400).json({ error: 'Password must be at least 4 characters.' });
    return;
  }
  const ok = await db.updateSharePassword(videoId, req.hostUserId!, hashPassword(newPassword));
  if (!ok) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  res.json({ ok: true });
});

app.patch('/api/videos/:videoId/language', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const videoId = String(req.params.videoId);
  const { uiLanguage } = req.body as { uiLanguage?: UILanguage };
  if (uiLanguage !== 'en' && uiLanguage !== 'ta') {
    res.status(400).json({ error: 'Language must be en or ta' });
    return;
  }
  const ok = await db.updateVideoLanguage(videoId, req.hostUserId!, uiLanguage);
  if (!ok) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/videos/:videoId/versions/:versionId/stream', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const video = await db.getVideoById(String(req.params.videoId));
  const version = await db.getVersionById(String(req.params.versionId));
  if (!video || !version || video.host_user_id !== req.hostUserId || version.video_id !== video.id) {
    res.status(404).json({ error: 'Video version not found' });
    return;
  }
  await streamStoredMp4(req, res, version.video_storage_key);
});

app.get('/api/videos/:videoId/versions/:versionId/download', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const video = await db.getVideoById(String(req.params.videoId));
  const version = await db.getVersionById(String(req.params.versionId));
  if (!video || !version || video.host_user_id !== req.hostUserId || version.video_id !== video.id) {
    res.status(404).json({ error: 'Video version not found' });
    return;
  }
  const fname = `vidan-for-${sanitizeDownloadFilename(video.recipient_name)}-v${version.version_number}.mp4`;
  await streamStoredMp4(req, res, version.video_storage_key, fname);
});

app.get('/api/videos/:videoId/versions/:versionId/thumbnail', requireHostAuth, async (req: AuthenticatedRequest, res) => {
  const video = await db.getVideoById(String(req.params.videoId));
  const version = await db.getVersionById(String(req.params.versionId));
  if (!video || !version || video.host_user_id !== req.hostUserId || version.video_id !== video.id) {
    res.status(404).json({ error: 'Thumbnail not found' });
    return;
  }
  try {
    const buf = await storageProvider.getBuffer(version.thumb_storage_key);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(buf);
  } catch {
    res.status(404).json({ error: 'Thumbnail missing' });
  }
});

// ---------------- RECIPIENT PASSWORD-PROTECTED SHARE ROUTES ----------------

app.get('/api/share/:slug/meta', async (req, res) => {
  const slug = String(req.params.slug);
  const video = await db.getVideoByShareSlug(slug);
  if (!video || Number(video.share_active) !== 1) {
    res.status(404).json({ error: 'Shared video not found or revoked' });
    return;
  }
  if (isShareExpired(video.share_expires_at)) {
    res.status(410).json({ error: 'This shared video link has expired.', shareExpired: true });
    return;
  }

  const activeVer = await db.getActiveVersionForVideo(video.id);
  if (!activeVer) {
    res.status(404).json({ error: 'Video is not ready yet' });
    return;
  }

  const unlocked = isShareUnlockedForRequest(req, slug, Number(video.password_version));
  if (!unlocked) {
    res.json({
      shareSlug: slug,
      requiresPassword: true,
      authenticated: false,
      uiLanguage: video.ui_language,
    });
    return;
  }

  const dto = db.toVersionDTO(activeVer);
  const welcomeMessage =
    video.ui_language === 'ta' ? dto.analysis.welcomeMessageTa : dto.analysis.welcomeMessageEn;
  const allowDownload = Number(video.allow_download ?? 1) === 1;
  const includeSender = Number(video.include_sender_in_share ?? 0) === 1;

  res.json({
    shareSlug: slug,
    requiresPassword: true,
    authenticated: true,
    allowDownload,
    expiresAt: video.share_expires_at ?? null,
    recipientName: video.recipient_name,
    senderName: includeSender ? video.sender_display_name || null : null,
    originalMessage: video.original_message,
    occasion: video.occasion,
    uiLanguage: video.ui_language,
    welcomeMessage,
    primaryEmotion: dto.analysis.primaryEmotion,
    palette: dto.settings.palette,
    durationSeconds: dto.durationSeconds,
    width: dto.width,
    height: dto.height,
    originalMessageSha256: video.original_message_sha256,
  });
});

app.post('/api/share/:slug/unlock', async (req, res) => {
  const slug = String(req.params.slug);
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`unlock:${clientIp}:${slug}`, 15, 5 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many password attempts. Please wait a few minutes and try again.' });
    return;
  }

  const video = await db.getVideoByShareSlug(slug);
  if (!video || Number(video.share_active) !== 1) {
    res.status(404).json({ error: 'Shared video not found' });
    return;
  }
  if (isShareExpired(video.share_expires_at)) {
    res.status(410).json({ error: 'This shared video link has expired.' });
    return;
  }

  const ipFingerprint = hashClientIp(clientIp);
  const uaHint = (req.get('user-agent') || '').slice(0, 80);

  const { password } = req.body as { password?: string };
  if (!password || !verifyPassword(password, video.share_password_hash)) {
    void db.recordShareAccess(video.id, 'failed_password', ipFingerprint, uaHint).catch(() => undefined);
    res.status(401).json({ error: 'Incorrect password' });
    return;
  }

  void db.recordShareAccess(video.id, 'unlocked', ipFingerprint, uaHint).catch(() => undefined);

  const cookieName = getShareCookieName(slug);
  const token = signSessionToken(
    { sub: slug, typ: 'share', ver: Number(video.password_version) },
    60 * 60 * 24 * 7
  );
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && req.secure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  res.json({ ok: true });
});

app.get('/api/share/:slug/video', async (req, res) => {
  const slug = String(req.params.slug);
  const video = await db.getVideoByShareSlug(slug);
  if (!video || Number(video.share_active) !== 1) {
    res.status(404).json({ error: 'Shared video not found' });
    return;
  }
  if (isShareExpired(video.share_expires_at)) {
    res.status(410).json({ error: 'This shared video link has expired.' });
    return;
  }

  if (!isShareUnlockedForRequest(req, slug, Number(video.password_version))) {
    res.status(401).json({ error: 'Password authentication required to access this video' });
    return;
  }

  const activeVer = await db.getActiveVersionForVideo(video.id);
  if (!activeVer) {
    res.status(404).json({ error: 'Video file unavailable' });
    return;
  }

  await streamStoredMp4(req, res, activeVer.video_storage_key);
});

app.get('/api/share/:slug/download', async (req, res) => {
  const slug = String(req.params.slug);
  const video = await db.getVideoByShareSlug(slug);
  if (!video || Number(video.share_active) !== 1) {
    res.status(404).json({ error: 'Shared video not found' });
    return;
  }
  if (isShareExpired(video.share_expires_at)) {
    res.status(410).json({ error: 'This shared video link has expired.' });
    return;
  }

  if (!isShareUnlockedForRequest(req, slug, Number(video.password_version))) {
    res.status(401).json({ error: 'Password authentication required to download this video' });
    return;
  }
  if (Number(video.allow_download ?? 1) === 0) {
    res.status(403).json({ error: 'Downloading has been disabled by the sender.' });
    return;
  }

  const activeVer = await db.getActiveVersionForVideo(video.id);
  if (!activeVer) {
    res.status(404).json({ error: 'Video file unavailable' });
    return;
  }

  const ipFingerprint = hashClientIp(req.ip || 'unknown');
  const uaHint = (req.get('user-agent') || '').slice(0, 80);
  void db.recordShareAccess(video.id, 'downloaded', ipFingerprint, uaHint).catch(() => undefined);

  const fname = `surprise-for-${sanitizeDownloadFilename(video.recipient_name)}.mp4`;
  await streamStoredMp4(req, res, activeVer.video_storage_key, fname);
});

// ---------------- PRODUCTION STATIC SPA & MEDIAPIPE WASM SERVING ----------------

const mediapipeWasmDir = path.resolve(process.cwd(), 'node_modules/@mediapipe/tasks-vision/wasm');
if (fs.existsSync(mediapipeWasmDir)) {
  app.use('/mediapipe/wasm', express.static(mediapipeWasmDir));
}

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(config.port, '0.0.0.0', () => {
  console.log(
    `[Vidan Studio] Server listening on http://0.0.0.0:${config.port} | db=${db.mode} | storage=${storageProvider.mode} | ffmpeg=${config.ffmpegPath ? 'OK' : 'MISSING'} | chromium=${config.chromiumPath ? 'OK' : 'MISSING'}`
  );
});

db.ready()
  .then(() => {
    console.log(`[Vidan Studio] Database ready (${db.mode})`);
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
  });
