import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';

if (process.env.DISABLE_DOTENV !== 'true' && typeof process.loadEnvFile === 'function') {
  for (const filename of ['.env.local', '.env']) {
    const envPath = path.resolve(process.cwd(), filename);
    if (fs.existsSync(envPath)) {
      try {
        process.loadEnvFile(envPath);
      } catch {
        // ignore invalid or unreadable env file
      }
    }
  }
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  appSecret: string;
  publicBaseUrl: string | null;
  dataDir: string;
  sqlitePath: string;
  databaseUrl: string | null;
  ffmpegPath: string | null;
  chromiumPath: string | null;
  ollamaUrl: string;
  ollamaModel: string | null;
  s3: {
    enabled: boolean;
    endpoint: string | null;
    region: string;
    bucket: string | null;
    accessKeyId: string | null;
    secretAccessKey: string | null;
    forcePathStyle: boolean;
  };
}

function findOrCreateSecret(dataDir: string): string {
  if (process.env.APP_SECRET && process.env.APP_SECRET.length >= 16) {
    return process.env.APP_SECRET;
  }
  const secretFile = path.join(dataDir, '.app_secret');
  try {
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

export function detectChromiumExecutable(): string | null {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
        ]
      : [
          '/usr/bin/chromium',
          '/usr/bin/chromium-browser',
          '/usr/bin/google-chrome',
          '/usr/bin/google-chrome-stable',
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function isValidExecutable(filePath: string | null | undefined): filePath is string {
  if (!filePath) return false;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 10_000) {
      return false;
    }
    if (process.platform !== 'win32') {
      fs.accessSync(filePath, fs.constants.X_OK);
    }
    execFileSync(filePath, ['-version'], { stdio: 'ignore', timeout: 8000 });
    return true;
  } catch {
    return false;
  }
}

export function detectFfmpegExecutable(): string | null {
  if (isValidExecutable(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  if (typeof ffmpegStatic === 'string' && isValidExecutable(ffmpegStatic)) {
    return ffmpegStatic;
  }
  const npmInstallerCandidates = [
    path.resolve(process.cwd(), 'node_modules', '@ffmpeg-installer', `${process.platform}-${process.arch}`, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'),
    path.resolve(process.cwd(), 'node_modules', 'ffmpeg-static', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'),
  ];
  for (const c of npmInstallerCandidates) {
    if (isValidExecutable(c)) return c;
  }
  const unixCandidates = ['/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg'];
  for (const c of unixCandidates) {
    if (isValidExecutable(c)) return c;
  }
  // Check PATH
  try {
    const cmd = process.platform === 'win32' ? 'where.exe' : 'which';
    const out = execFileSync(cmd, ['ffmpeg'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split(/\r?\n/)[0]
      ?.trim();
    if (isValidExecutable(out)) return out;
  } catch {
    // ignore
  }
  // Check Python imageio-ffmpeg bundled binary if installed
  try {
    const pyBin = process.platform === 'win32' ? 'py' : 'python3';
    const out = execFileSync(pyBin, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (isValidExecutable(out)) return out;
  } catch {
    // ignore
  }
  return null;
}

const resolvedDataDir = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
fs.mkdirSync(resolvedDataDir, { recursive: true });

const s3Bucket = process.env.S3_BUCKET?.trim() || null;
const s3AccessKeyId = process.env.S3_ACCESS_KEY_ID?.trim() || null;
const s3SecretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim() || null;

export const config: AppConfig = {
  port: Number(process.env.PORT || 3001),
  nodeEnv: process.env.NODE_ENV || 'development',
  appSecret: findOrCreateSecret(resolvedDataDir),
  publicBaseUrl: process.env.PUBLIC_BASE_URL?.trim().replace(/\/+$/, '') || null,
  dataDir: resolvedDataDir,
  sqlitePath: path.join(resolvedDataDir, 'aathma.db'),
  databaseUrl: process.env.DATABASE_URL?.trim() || null,
  ffmpegPath: detectFfmpegExecutable(),
  chromiumPath: detectChromiumExecutable(),
  ollamaUrl: (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, ''),
  ollamaModel: process.env.OLLAMA_MODEL?.trim() || null,
  s3: {
    enabled: Boolean(s3Bucket && s3AccessKeyId && s3SecretAccessKey),
    endpoint: process.env.S3_ENDPOINT?.trim() || null,
    region: process.env.S3_REGION?.trim() || 'us-east-1',
    bucket: s3Bucket,
    accessKeyId: s3AccessKeyId,
    secretAccessKey: s3SecretAccessKey,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
  },
};
