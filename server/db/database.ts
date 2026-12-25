import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { config } from '../config';
import type {
  EmotionAnalysis,
  IntegrityVerification,
  RenderJobStatus,
  SceneVisualSettings,
  ShareAccessLogDTO,
  UILanguage,
  VideoDraftDTO,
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
  title?: string | null;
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
  share_expires_at?: string | null;
  allow_download?: number | null;
  include_sender_in_share?: number | null;
  sender_display_name?: string | null;
  share_access_count?: number | null;
  last_accessed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbDraftRow {
  id: string;
  host_user_id: string;
  title: string;
  step_index: number;
  input_json: string;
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

      CREATE TABLE IF NOT EXISTS video_drafts (
        id TEXT PRIMARY KEY,
        host_user_id TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        step_index INTEGER NOT NULL DEFAULT 0,
        input_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS share_access_logs (
        id TEXT PRIMARY KEY,
        video_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        ip_fingerprint TEXT NOT NULL,
        user_agent_hint TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_videos_host_library ON videos(host_user_id, in_host_library, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_videos_slug ON videos(share_slug);
      CREATE INDEX IF NOT EXISTS idx_versions_video ON video_versions(video_id, version_number DESC);
      CREATE INDEX IF NOT EXISTS idx_drafts_host ON video_drafts(host_user_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_access_logs_video ON share_access_logs(video_id, created_at DESC);
    `);

    const cols = (this.sqlite!.prepare('PRAGMA table_info(videos)').all() as Array<{ name: string }>).map(
      (c) => c.name
    );
    const additions: Array<[string, string]> = [
      ['title', 'TEXT'],
      ['share_expires_at', 'TEXT'],
      ['allow_download', 'INTEGER NOT NULL DEFAULT 1'],
      ['include_sender_in_share', 'INTEGER NOT NULL DEFAULT 0'],
      ['sender_display_name', 'TEXT'],
      ['share_access_count', 'INTEGER NOT NULL DEFAULT 0'],
      ['last_accessed_at', 'TEXT'],
    ];
    for (const [col, def] of additions) {
      if (!cols.includes(col)) {
        this.sqlite!.exec(`ALTER TABLE videos ADD COLUMN ${col} ${def};`);
      }
    }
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

      CREATE TABLE IF NOT EXISTS video_drafts (
        id TEXT PRIMARY KEY,
        host_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL DEFAULT '',
        step_index INTEGER NOT NULL DEFAULT 0,
        input_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS share_access_logs (
        id TEXT PRIMARY KEY,
        video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
        event_type TEXT NOT NULL,
        ip_fingerprint TEXT NOT NULL,
        user_agent_hint TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      ALTER TABLE videos ADD COLUMN IF NOT EXISTS title TEXT;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS share_expires_at TEXT;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS allow_download INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS include_sender_in_share INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS sender_display_name TEXT;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS share_access_count INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE videos ADD COLUMN IF NOT EXISTS last_accessed_at TEXT;

      CREATE INDEX IF NOT EXISTS idx_videos_host_library ON videos(host_user_id, in_host_library, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_videos_slug ON videos(share_slug);
      CREATE INDEX IF NOT EXISTS idx_versions_video ON video_versions(video_id, version_number DESC);
      CREATE INDEX IF NOT EXISTS idx_drafts_host ON video_drafts(host_user_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_access_logs_video ON share_access_logs(video_id, created_at DESC);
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
    title?: string;
    senderDisplayName?: string;
    input: VideoInputPayload;
    originalMessageSha256: string;
    sharePasswordHash: string;
  }): Promise<DbVideoRow> {
    const now = new Date().toISOString();
    const resolvedTitle =
      params.title?.trim() ||
      params.input.optional?.videoTitle?.trim() ||
      `${params.input.recipientName.trim()} — ${params.input.occasion.trim()}`;
    await this.execute(
      `INSERT INTO videos (
        id, host_user_id, share_slug, title, recipient_name, relationship, purpose, occasion,
        original_message, original_message_sha256, input_json, ui_language,
        share_password_hash, password_version, in_host_library, share_active,
        allow_download, include_sender_in_share, sender_display_name, share_access_count,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, 1, 0, ?, 0, ?, ?)`,
      [
        params.id,
        params.hostUserId,
        params.shareSlug,
        resolvedTitle,
        params.input.recipientName,
        params.input.relationship,
        params.input.purpose,
        params.input.occasion,
        params.input.originalMessage,
        params.originalMessageSha256,
        JSON.stringify(params.input),
        params.input.uiLanguage,
        params.sharePasswordHash,
        params.senderDisplayName ?? null,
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

  public async listHostLibraryVideos(hostUserId: string, includeUnfinished = false): Promise<VideoRecordDTO[]> {
    const sql = includeUnfinished
      ? `SELECT v.* FROM videos v WHERE v.host_user_id = ? AND v.in_host_library = 1 ORDER BY v.created_at DESC`
      : `SELECT v.* FROM videos v
         WHERE v.host_user_id = ? AND v.in_host_library = 1
           AND EXISTS (SELECT 1 FROM video_versions vv WHERE vv.video_id = v.id)
         ORDER BY v.created_at DESC`;
    const rows = await this.queryAll<DbVideoRow>(sql, [hostUserId]);
    const out: VideoRecordDTO[] = [];
    for (const r of rows) {
      const dto = await this.toVideoDTO(r, includeUnfinished);
      if (dto) out.push(dto);
    }
    return out;
  }

  public async deleteVideoPermanently(videoId: string, hostUserId: string): Promise<boolean> {
    const changes = await this.execute(
      'DELETE FROM videos WHERE id = ? AND host_user_id = ?',
      [videoId, hostUserId]
    );
    await this.execute('DELETE FROM render_jobs WHERE video_id = ? AND host_user_id = ?', [videoId, hostUserId]);
    return changes > 0;
  }

  public async updateVideoTitle(videoId: string, hostUserId: string, title: string): Promise<boolean> {
    const changes = await this.execute(
      'UPDATE videos SET title = ?, updated_at = ? WHERE id = ? AND host_user_id = ?',
      [title.trim().slice(0, 120), new Date().toISOString(), videoId, hostUserId]
    );
    return changes > 0;
  }

  public async updateShareSettings(
    videoId: string,
    hostUserId: string,
    patch: {
      shareActive?: boolean;
      shareExpiresAt?: string | null;
      allowDownload?: boolean;
      includeSenderInShare?: boolean;
    }
  ): Promise<boolean> {
    const video = await this.getVideoById(videoId);
    if (!video || video.host_user_id !== hostUserId) return false;
    const shareActive = patch.shareActive !== undefined ? (patch.shareActive ? 1 : 0) : Number(video.share_active);
    const shareExpiresAt =
      patch.shareExpiresAt !== undefined ? patch.shareExpiresAt : (video.share_expires_at ?? null);
    const allowDownload =
      patch.allowDownload !== undefined
        ? patch.allowDownload
          ? 1
          : 0
        : Number(video.allow_download ?? 1);
    const includeSender =
      patch.includeSenderInShare !== undefined
        ? patch.includeSenderInShare
          ? 1
          : 0
        : Number(video.include_sender_in_share ?? 0);

    const changes = await this.execute(
      `UPDATE videos SET
        share_active = ?, share_expires_at = ?, allow_download = ?,
        include_sender_in_share = ?, updated_at = ?
       WHERE id = ? AND host_user_id = ?`,
      [shareActive, shareExpiresAt, allowDownload, includeSender, new Date().toISOString(), videoId, hostUserId]
    );
    return changes > 0;
  }

  public async recordShareAccess(
    videoId: string,
    eventType: 'unlocked' | 'failed_password' | 'downloaded',
    ipFingerprint: string,
    userAgentHint: string
  ): Promise<void> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await this.execute(
      `INSERT INTO share_access_logs (id, video_id, event_type, ip_fingerprint, user_agent_hint, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, videoId, eventType, ipFingerprint.slice(0, 32), userAgentHint.slice(0, 80), now]
    );
    if (eventType === 'unlocked') {
      await this.execute(
        'UPDATE videos SET share_access_count = COALESCE(share_access_count, 0) + 1, last_accessed_at = ? WHERE id = ?',
        [now, videoId]
      );
    }
  }

  public async listShareAccessLogs(videoId: string, limit = 25): Promise<ShareAccessLogDTO[]> {
    const rows = await this.queryAll<{
      id: string;
      event_type: ShareAccessLogDTO['eventType'];
      ip_fingerprint: string;
      user_agent_hint: string;
      created_at: string;
    }>(
      'SELECT id, event_type, ip_fingerprint, user_agent_hint, created_at FROM share_access_logs WHERE video_id = ? ORDER BY created_at DESC LIMIT ?',
      [videoId, limit]
    );
    return rows.map((r) => ({
      id: r.id,
      eventType: r.event_type,
      ipFingerprint: r.ip_fingerprint,
      userAgentHint: r.user_agent_hint,
      createdAt: r.created_at,
    }));
  }

  public async listDrafts(hostUserId: string): Promise<VideoDraftDTO[]> {
    const rows = await this.queryAll<DbDraftRow>(
      'SELECT * FROM video_drafts WHERE host_user_id = ? ORDER BY updated_at DESC LIMIT 30',
      [hostUserId]
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      stepIndex: Number(r.step_index),
      input: JSON.parse(r.input_json) as VideoInputPayload,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async upsertDraft(params: {
    id?: string;
    hostUserId: string;
    title: string;
    stepIndex: number;
    input: VideoInputPayload;
  }): Promise<VideoDraftDTO | null> {
    const now = new Date().toISOString();
    const id = params.id || crypto.randomUUID();
    const existingAny = params.id
      ? await this.queryOne<DbDraftRow>('SELECT * FROM video_drafts WHERE id = ?', [params.id])
      : null;
    if (existingAny && existingAny.host_user_id !== params.hostUserId) {
      return null;
    }
    const existing = existingAny;
    if (existing) {
      await this.execute(
        'UPDATE video_drafts SET title = ?, step_index = ?, input_json = ?, updated_at = ? WHERE id = ? AND host_user_id = ?',
        [params.title, params.stepIndex, JSON.stringify(params.input), now, id, params.hostUserId]
      );
      return {
        id,
        title: params.title,
        stepIndex: params.stepIndex,
        input: params.input,
        createdAt: existing.created_at,
        updatedAt: now,
      };
    }
    await this.execute(
      `INSERT INTO video_drafts (id, host_user_id, title, step_index, input_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, params.hostUserId, params.title, params.stepIndex, JSON.stringify(params.input), now, now]
    );
    return {
      id,
      title: params.title,
      stepIndex: params.stepIndex,
      input: params.input,
      createdAt: now,
      updatedAt: now,
    };
  }

  public async deleteDraft(id: string, hostUserId: string): Promise<boolean> {
    const changes = await this.execute('DELETE FROM video_drafts WHERE id = ? AND host_user_id = ?', [id, hostUserId]);
    return changes > 0;
  }

  public async listActiveJobs(hostUserId: string): Promise<Array<RenderJobStatus & { hostUserId: string }>> {
    const rows = await this.queryAll<{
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
    }>(
      `SELECT * FROM render_jobs WHERE host_user_id = ? AND status NOT IN ('completed', 'failed') ORDER BY updated_at DESC LIMIT 10`,
      [hostUserId]
    );
    return rows.map((row) => ({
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
    }));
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

  public async toVideoDTO(row: DbVideoRow, allowWithoutVersions = false): Promise<VideoRecordDTO | null> {
    const versions = (await this.getVersionsForVideo(row.id)).map((v) => this.toVersionDTO(v));
    if (versions.length === 0 && !allowWithoutVersions) return null;
    const activeVersion = versions.find((v) => v.isActive) || versions[0] || null;
    const latestJob = await this.queryOne<{
      status: RenderJobStatus['status'];
      error: string | null;
    }>('SELECT status, error FROM render_jobs WHERE video_id = ? ORDER BY updated_at DESC LIMIT 1', [row.id]);
    return {
      id: row.id,
      shareSlug: row.share_slug,
      title: row.title || `${row.recipient_name} — ${row.occasion}`,
      recipientName: row.recipient_name,
      relationship: row.relationship,
      purpose: row.purpose,
      occasion: row.occasion,
      originalMessage: row.original_message,
      originalMessageSha256: row.original_message_sha256,
      uiLanguage: row.ui_language,
      inHostLibrary: Number(row.in_host_library) === 1,
      shareActive: Number(row.share_active) === 1,
      shareExpiresAt: row.share_expires_at ?? null,
      allowDownload: Number(row.allow_download ?? 1) === 1,
      includeSenderInShare: Number(row.include_sender_in_share ?? 0) === 1,
      senderDisplayName: row.sender_display_name ?? null,
      shareAccessCount: Number(row.share_access_count ?? 0),
      lastAccessedAt: row.last_accessed_at ?? null,
      hasPassword: Boolean(row.share_password_hash),
      latestJobStatus: latestJob?.status ?? (activeVersion ? 'completed' : null),
      latestJobError: latestJob?.error ?? null,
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
