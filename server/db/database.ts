import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { config } from '../config';
import type {
  EmotionAnalysis,
  IntegrityVerification,
  RenderJobStatus,
  SceneVisualSettings,
  UILanguage,
  VideoInputPayload,
  VideoRecordDTO,
  VideoVersionDTO,
} from '../../shared/types';

export interface DbUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
}

export interface DbVideoRow {
  id: string;
  host_user_id: string;
  share_slug: string;
  recipient_name: string;
  relationship: string;
  purpose: string;
  occasion: string;
  original_message: string;
  original_message_sha256: string;
  input_json: string;
  ui_language: UILanguage;
  share_password_hash: string;
  password_version: number;
  in_host_library: number;
  share_active: number;
  created_at: string;
  updated_at: string;
}

export interface DbVideoVersionRow {
  id: string;
  video_id: string;
  version_number: number;
  version_label: string;
  settings_json: string;
  analysis_json: string;
  integrity_json: string;
  video_storage_key: string;
  thumb_storage_key: string;
  file_size_bytes: number;
  duration_seconds: number;
  width: number;
  height: number;
  is_active: number;
  created_at: string;
}

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

class AppDatabase {
  public readonly mode: 'sqlite_local' | 'postgres_remote';
  public isReady = false;
  public initError: string | null = null;
  private sqlite: DatabaseSync | null = null;
  private pgPool: pg.Pool | null = null;
  private readonly readyPromise: Promise<void>;

  constructor() {
    if (config.databaseUrl) {
      this.mode = 'postgres_remote';
      this.pgPool = new pg.Pool({
        connectionString: config.databaseUrl,
        ssl: config.databaseUrl.includes('localhost') || config.databaseUrl.includes('127.0.0.1')
          ? undefined
          : { rejectUnauthorized: false },
        max: 10,
        connectionTimeoutMillis: 15000,
        idleTimeoutMillis: 10000,
        keepAlive: true,
      });
      this.pgPool.on('error', (err) => {
        console.warn('[Vidan Studio DB Pool] Idle connection closed/recycled:', err.message);
      });
      this.readyPromise = this.migratePostgres();
    } else {
      this.mode = 'sqlite_local';
      this.readyPromise = this.initSqlite();
    }
  }

  public async ready(): Promise<void> {
    return this.readyPromise;
  }

  private async initSqlite(): Promise<void> {
    const { DatabaseSync: SqliteDatabaseSync } = await import('node:sqlite');
    this.sqlite = new SqliteDatabaseSync(config.sqlitePath);
    this.sqlite.exec('PRAGMA journal_mode = WAL;');
    this.sqlite.exec('PRAGMA foreign_keys = ON;');
    this.migrateSqlite();
    this.isReady = true;
  }

  private migrateSqlite(): void {
    this.sqlite!.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS videos (
        id TEXT PRIMARY KEY,
        host_user_id TEXT NOT NULL,
        share_slug TEXT NOT NULL UNIQUE,
        recipient_name TEXT NOT NULL,
        relationship TEXT NOT NULL,
        purpose TEXT NOT NULL,
        occasion TEXT NOT NULL,
        original_message TEXT NOT NULL,
        original_message_sha256 TEXT NOT NULL,
        input_json TEXT NOT NULL,
        ui_language TEXT NOT NULL DEFAULT 'en',
        share_password_hash TEXT NOT NULL,
        password_version INTEGER NOT NULL DEFAULT 1,
        in_host_library INTEGER NOT NULL DEFAULT 1,
        share_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS video_versions (
        id TEXT PRIMARY KEY,
        video_id TEXT NOT NULL,
        version_number INTEGER NOT NULL,
        version_label TEXT NOT NULL,
        settings_json TEXT NOT NULL,
        analysis_json TEXT NOT NULL,
        integrity_json TEXT NOT NULL,
        video_storage_key TEXT NOT NULL,
        thumb_storage_key TEXT NOT NULL,
        file_size_bytes INTEGER NOT NULL,
        duration_seconds REAL NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS render_jobs (
        id TEXT PRIMARY KEY,
        video_id TEXT NOT NULL,
        host_user_id TEXT NOT NULL,
        status TEXT NOT NULL,
        progress_percent INTEGER NOT NULL,
        stage_label TEXT NOT NULL,
        current_frame INTEGER,
        total_frames INTEGER,
        error TEXT,
        retryable INTEGER DEFAULT 1,
        version_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_videos_host_library ON videos(host_user_id, in_host_library, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_videos_slug ON videos(share_slug);
      CREATE INDEX IF NOT EXISTS idx_versions_video ON video_versions(video_id, version_number DESC);
    `);
  }

  private async migratePostgres(): Promise<void> {
    const ddl = `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS videos (
        id TEXT PRIMARY KEY,
        host_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        share_slug TEXT NOT NULL UNIQUE,
        recipient_name TEXT NOT NULL,
        relationship TEXT NOT NULL,
        purpose TEXT NOT NULL,
        occasion TEXT NOT NULL,
        original_message TEXT NOT NULL,
        original_message_sha256 TEXT NOT NULL,
        input_json TEXT NOT NULL,
        ui_language TEXT NOT NULL DEFAULT 'en',
        share_password_hash TEXT NOT NULL,
        password_version INTEGER NOT NULL DEFAULT 1,
        in_host_library INTEGER NOT NULL DEFAULT 1,
        share_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS video_versions (
        id TEXT PRIMARY KEY,
        video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
        version_number INTEGER NOT NULL,
        version_label TEXT NOT NULL,
        settings_json TEXT NOT NULL,
        analysis_json TEXT NOT NULL,
        integrity_json TEXT NOT NULL,
        video_storage_key TEXT NOT NULL,
        thumb_storage_key TEXT NOT NULL,
        file_size_bytes BIGINT NOT NULL,
        duration_seconds DOUBLE PRECISION NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS render_jobs (
        id TEXT PRIMARY KEY,
        video_id TEXT NOT NULL,
        host_user_id TEXT NOT NULL,
        status TEXT NOT NULL,
        progress_percent INTEGER NOT NULL,
        stage_label TEXT NOT NULL,
        current_frame INTEGER,
        total_frames INTEGER,
        error TEXT,
        retryable INTEGER DEFAULT 1,
        version_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_videos_host_library ON videos(host_user_id, in_host_library, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_videos_slug ON videos(share_slug);
      CREATE INDEX IF NOT EXISTS idx_versions_video ON video_versions(video_id, version_number DESC);
    `;
    let lastErr: unknown;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await this.pgPool!.query(ddl);
        this.isReady = true;
        this.initError = null;
        return;
      } catch (err) {
        lastErr = err;
        this.initError = err instanceof Error ? err.message : String(err);
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }
    throw lastErr;
  }

  private async pgQuery(sql: string, params: Array<string | number | null>) {
    const pgSql = toPgPlaceholders(sql);
    try {
      return await this.pgPool!.query(pgSql, params);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/ECONNRESET|EPIPE|ETIMEDOUT|Connection terminated|terminating connection/i.test(msg)) {
        return await this.pgPool!.query(pgSql, params);
      }
      throw err;
    }
  }

  private async queryOne<T>(sql: string, params: Array<string | number | null>): Promise<T | null> {
    await this.ready();
    if (this.pgPool) {
      const res = await this.pgQuery(sql, params);
      return (res.rows[0] as T | undefined) || null;
    }
    const row = this.sqlite!.prepare(sql).get(...params) as T | undefined;
    return row || null;
  }

  private async queryAll<T>(sql: string, params: Array<string | number | null>): Promise<T[]> {
    await this.ready();
    if (this.pgPool) {
      const res = await this.pgQuery(sql, params);
      return res.rows as T[];
    }
    return this.sqlite!.prepare(sql).all(...params) as unknown as T[];
  }

  private async execute(sql: string, params: Array<string | number | null>): Promise<number> {
    await this.ready();
    if (this.pgPool) {
      const res = await this.pgQuery(sql, params);
      return res.rowCount ?? 0;
    }
    const res = this.sqlite!.prepare(sql).run(...params);
    return Number(res.changes);
  }

  public async createUser(email: string, name: string, passwordHash: string): Promise<DbUser> {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const normalizedEmail = email.trim().toLowerCase();
    await this.execute(
      'INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, normalizedEmail, name.trim(), passwordHash, createdAt]
    );
    return { id, email: normalizedEmail, name: name.trim(), password_hash: passwordHash, created_at: createdAt };
  }

  public async findUserByEmail(email: string): Promise<DbUser | null> {
    return this.queryOne<DbUser>('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  }

  public async findUserById(id: string): Promise<DbUser | null> {
    return this.queryOne<DbUser>('SELECT * FROM users WHERE id = ?', [id]);
  }

  public async createVideoRecord(params: {
    id: string;
    hostUserId: string;
    shareSlug: string;
    input: VideoInputPayload;
    originalMessageSha256: string;
    sharePasswordHash: string;
  }): Promise<DbVideoRow> {
    const now = new Date().toISOString();
    await this.execute(
      `INSERT INTO videos (
        id, host_user_id, share_slug, recipient_name, relationship, purpose, occasion,
        original_message, original_message_sha256, input_json, ui_language,
        share_password_hash, password_version, in_host_library, share_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, ?, ?)`,
      [
        params.id,
        params.hostUserId,
        params.shareSlug,
        params.input.recipientName,
        params.input.relationship,
        params.input.purpose,
        params.input.occasion,
        params.input.originalMessage,
        params.originalMessageSha256,
        JSON.stringify(params.input),
        params.input.uiLanguage,
        params.sharePasswordHash,
        now,
        now,
      ]
    );
    return (await this.getVideoById(params.id))!;
  }

  public async addVideoVersion(params: {
    videoId: string;
    versionNumber: number;
    versionLabel: string;
    settings: SceneVisualSettings;
    analysis: EmotionAnalysis;
    integrity: IntegrityVerification;
    videoStorageKey: string;
    thumbStorageKey: string;
    fileSizeBytes: number;
    durationSeconds: number;
    width: number;
    height: number;
  }): Promise<DbVideoVersionRow> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.execute('UPDATE video_versions SET is_active = 0 WHERE video_id = ?', [params.videoId]);
    await this.execute(
      `INSERT INTO video_versions (
        id, video_id, version_number, version_label, settings_json, analysis_json, integrity_json,
        video_storage_key, thumb_storage_key, file_size_bytes, duration_seconds, width, height, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        id,
        params.videoId,
        params.versionNumber,
        params.versionLabel,
        JSON.stringify(params.settings),
        JSON.stringify(params.analysis),
        JSON.stringify(params.integrity),
        params.videoStorageKey,
        params.thumbStorageKey,
        params.fileSizeBytes,
        params.durationSeconds,
        params.width,
        params.height,
        now,
      ]
    );
    await this.execute('UPDATE videos SET updated_at = ? WHERE id = ?', [now, params.videoId]);
    return (await this.getVersionById(id))!;
  }

  public async setActiveVersion(videoId: string, versionId: string): Promise<boolean> {
    const ver = await this.getVersionById(versionId);
    if (!ver || ver.video_id !== videoId) return false;
    await this.execute('UPDATE video_versions SET is_active = 0 WHERE video_id = ?', [videoId]);
    await this.execute('UPDATE video_versions SET is_active = 1 WHERE id = ?', [versionId]);
    await this.execute('UPDATE videos SET updated_at = ? WHERE id = ?', [new Date().toISOString(), videoId]);
    return true;
  }

  public async getVideoById(id: string): Promise<DbVideoRow | null> {
    return this.queryOne<DbVideoRow>('SELECT * FROM videos WHERE id = ?', [id]);
  }

  public async getVideoByShareSlug(slug: string): Promise<DbVideoRow | null> {
    return this.queryOne<DbVideoRow>('SELECT * FROM videos WHERE share_slug = ?', [slug]);
  }

  public async getVersionById(id: string): Promise<DbVideoVersionRow | null> {
    return this.queryOne<DbVideoVersionRow>('SELECT * FROM video_versions WHERE id = ?', [id]);
  }

  public async getVersionsForVideo(videoId: string): Promise<DbVideoVersionRow[]> {
    return this.queryAll<DbVideoVersionRow>(
      'SELECT * FROM video_versions WHERE video_id = ? ORDER BY version_number DESC',
      [videoId]
    );
  }

  public async getActiveVersionForVideo(videoId: string): Promise<DbVideoVersionRow | null> {
    const row = await this.queryOne<DbVideoVersionRow>(
      'SELECT * FROM video_versions WHERE video_id = ? AND is_active = 1 ORDER BY version_number DESC LIMIT 1',
      [videoId]
    );
    if (row) return row;
    return this.queryOne<DbVideoVersionRow>(
      'SELECT * FROM video_versions WHERE video_id = ? ORDER BY version_number DESC LIMIT 1',
      [videoId]
    );
  }

  public async listHostLibraryVideos(hostUserId: string): Promise<VideoRecordDTO[]> {
    const rows = await this.queryAll<DbVideoRow>(
      `SELECT v.* FROM videos v
       WHERE v.host_user_id = ? AND v.in_host_library = 1
         AND EXISTS (SELECT 1 FROM video_versions vv WHERE vv.video_id = v.id)
       ORDER BY v.created_at DESC`,
      [hostUserId]
    );
    const out: VideoRecordDTO[] = [];
    for (const r of rows) {
      const dto = await this.toVideoDTO(r);
      if (dto) out.push(dto);
    }
    return out;
  }

  public async removeFromHostLibrary(videoId: string, hostUserId: string): Promise<boolean> {
    const changes = await this.execute(
      'UPDATE videos SET in_host_library = 0, updated_at = ? WHERE id = ? AND host_user_id = ?',
      [new Date().toISOString(), videoId, hostUserId]
    );
    return changes > 0;
  }

  public async updateSharePassword(videoId: string, hostUserId: string, newPasswordHash: string): Promise<boolean> {
    const changes = await this.execute(
      'UPDATE videos SET share_password_hash = ?, password_version = password_version + 1, updated_at = ? WHERE id = ? AND host_user_id = ?',
      [newPasswordHash, new Date().toISOString(), videoId, hostUserId]
    );
    return changes > 0;
  }

  public async updateVideoLanguage(videoId: string, hostUserId: string, lang: UILanguage): Promise<boolean> {
    const changes = await this.execute(
      'UPDATE videos SET ui_language = ?, updated_at = ? WHERE id = ? AND host_user_id = ?',
      [lang, new Date().toISOString(), videoId, hostUserId]
    );
    return changes > 0;
  }

  public getVideoInput(video: DbVideoRow): VideoInputPayload {
    return JSON.parse(video.input_json) as VideoInputPayload;
  }

  public toVersionDTO(row: DbVideoVersionRow): VideoVersionDTO {
    return {
      id: row.id,
      videoId: row.video_id,
      versionNumber: Number(row.version_number),
      versionLabel: row.version_label,
      settings: JSON.parse(row.settings_json) as SceneVisualSettings,
      analysis: JSON.parse(row.analysis_json) as EmotionAnalysis,
      integrity: JSON.parse(row.integrity_json) as IntegrityVerification,
      fileSizeBytes: Number(row.file_size_bytes),
      durationSeconds: Number(row.duration_seconds),
      width: Number(row.width),
      height: Number(row.height),
      createdAt: row.created_at,
      isActive: Number(row.is_active) === 1,
    };
  }

  public async toVideoDTO(row: DbVideoRow): Promise<VideoRecordDTO | null> {
    const versions = (await this.getVersionsForVideo(row.id)).map((v) => this.toVersionDTO(v));
    if (versions.length === 0) return null;
    const activeVersion = versions.find((v) => v.isActive) || versions[0];
    return {
      id: row.id,
      shareSlug: row.share_slug,
      recipientName: row.recipient_name,
      relationship: row.relationship,
      purpose: row.purpose,
      occasion: row.occasion,
      originalMessage: row.original_message,
      originalMessageSha256: row.original_message_sha256,
      uiLanguage: row.ui_language,
      inHostLibrary: Number(row.in_host_library) === 1,
      shareActive: Number(row.share_active) === 1,
      hasPassword: Boolean(row.share_password_hash),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      activeVersion,
      versions,
    };
  }

  public async upsertRenderJob(job: RenderJobStatus & { hostUserId: string }): Promise<void> {
    const now = new Date().toISOString();
    const existing = await this.queryOne<{ id: string }>('SELECT id FROM render_jobs WHERE id = ?', [job.jobId]);
    if (existing) {
      await this.execute(
        `UPDATE render_jobs SET
          status = ?, progress_percent = ?, stage_label = ?,
          current_frame = ?, total_frames = ?, error = ?, retryable = ?,
          version_id = ?, updated_at = ?
         WHERE id = ?`,
        [
          job.status,
          job.progressPercent,
          job.stageLabel,
          job.currentFrame ?? null,
          job.totalFrames ?? null,
          job.error ?? null,
          job.retryable === false ? 0 : 1,
          job.versionId ?? null,
          now,
          job.jobId,
        ]
      );
    } else {
      await this.execute(
        `INSERT INTO render_jobs (
          id, video_id, host_user_id, status, progress_percent, stage_label,
          current_frame, total_frames, error, retryable, version_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          job.jobId,
          job.videoId,
          job.hostUserId,
          job.status,
          job.progressPercent,
          job.stageLabel,
          job.currentFrame ?? null,
          job.totalFrames ?? null,
          job.error ?? null,
          job.retryable === false ? 0 : 1,
          job.versionId ?? null,
          now,
          now,
        ]
      );
    }
  }

  public async getRenderJob(jobId: string): Promise<(RenderJobStatus & { hostUserId: string }) | null> {
    const row = await this.queryOne<{
      id: string;
      video_id: string;
      host_user_id: string;
      status: RenderJobStatus['status'];
      progress_percent: number;
      stage_label: string;
      current_frame: number | null;
      total_frames: number | null;
      error: string | null;
      retryable: number;
      version_id: string | null;
    }>('SELECT * FROM render_jobs WHERE id = ?', [jobId]);
    if (!row) return null;
    return {
      jobId: row.id,
      videoId: row.video_id,
      hostUserId: row.host_user_id,
      status: row.status,
      progressPercent: Number(row.progress_percent),
      stageLabel: row.stage_label,
      currentFrame: row.current_frame !== null ? Number(row.current_frame) : undefined,
      totalFrames: row.total_frames !== null ? Number(row.total_frames) : undefined,
      error: row.error ?? undefined,
      retryable: Number(row.retryable) === 1,
      versionId: row.version_id ?? undefined,
    };
  }
}

export const db = new AppDatabase();
