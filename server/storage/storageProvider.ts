import fs from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { config } from '../config';

export interface StoredObjectStream {
  stream: Readable;
  contentLength: number;
  start: number;
  end: number;
  totalSize: number;
  isRange: boolean;
}

export interface StorageProvider {
  readonly mode: 'local_persistent' | 's3_remote';
  putFile(key: string, localFilePath: string, contentType: string): Promise<{ sizeBytes: number }>;
  getBuffer(key: string): Promise<Buffer>;
  getStream(key: string, rangeHeader?: string): Promise<StoredObjectStream>;
  exists(key: string): Promise<boolean>;
  deleteFile(key: string): Promise<void>;
}

class LocalPersistentStorage implements StorageProvider {
  public readonly mode = 'local_persistent' as const;
  private readonly baseDir: string;

  constructor(dataDir: string) {
    this.baseDir = path.join(dataDir, 'objects');
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  private resolveKey(key: string): string {
    const cleaned = key.replace(/^\/+/, '').replace(/\.\./g, '');
    const full = path.resolve(this.baseDir, cleaned);
    if (!full.startsWith(this.baseDir)) {
      throw new Error('Invalid storage key path');
    }
    return full;
  }

  public async putFile(key: string, localFilePath: string): Promise<{ sizeBytes: number }> {
    const dest = this.resolveKey(key);
    await fs.promises.mkdir(path.dirname(dest), { recursive: true });
    await fs.promises.copyFile(localFilePath, dest);
    const stat = await fs.promises.stat(dest);
    return { sizeBytes: stat.size };
  }

  public async getBuffer(key: string): Promise<Buffer> {
    const full = this.resolveKey(key);
    return fs.promises.readFile(full);
  }

  public async exists(key: string): Promise<boolean> {
    try {
      await fs.promises.access(this.resolveKey(key), fs.constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }

  public async deleteFile(key: string): Promise<void> {
    try {
      await fs.promises.rm(this.resolveKey(key), { force: true });
    } catch {
      // ignore missing file cleanup
    }
  }

  public async getStream(key: string, rangeHeader?: string): Promise<StoredObjectStream> {
    const full = this.resolveKey(key);
    const stat = await fs.promises.stat(full);
    const totalSize = stat.size;

    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      const [rawStart, rawEnd] = rangeHeader.replace('bytes=', '').split('-');
      const start = rawStart ? Number.parseInt(rawStart, 10) : 0;
      const end = rawEnd ? Math.min(Number.parseInt(rawEnd, 10), totalSize - 1) : totalSize - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        const stream = fs.createReadStream(full, { start: 0, end: Math.max(0, totalSize - 1) });
        return { stream, contentLength: totalSize, start: 0, end: totalSize - 1, totalSize, isRange: false };
      }
      const stream = fs.createReadStream(full, { start, end });
      return { stream, contentLength: end - start + 1, start, end, totalSize, isRange: true };
    }

    const stream = fs.createReadStream(full);
    return {
      stream,
      contentLength: totalSize,
      start: 0,
      end: Math.max(0, totalSize - 1),
      totalSize,
      isRange: false,
    };
  }
}

class S3RemoteStorage implements StorageProvider {
  public readonly mode = 's3_remote' as const;
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor() {
    if (!config.s3.bucket || !config.s3.accessKeyId || !config.s3.secretAccessKey) {
      throw new Error('S3 configuration incomplete');
    }
    const normalizedEndpoint = config.s3.endpoint
      ? /^https?:\/\//i.test(config.s3.endpoint)
        ? config.s3.endpoint
        : `https://${config.s3.endpoint}`
      : undefined;
    this.bucket = config.s3.bucket;
    this.client = new S3Client({
      region: config.s3.region,
      endpoint: normalizedEndpoint,
      forcePathStyle: config.s3.forcePathStyle,
      // Disable AWS SDK v3 default flexible trailing checksums that break Backblaze B2 streamed PutObject/Range requests
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: config.s3.accessKeyId,
        secretAccessKey: config.s3.secretAccessKey,
      },
    });
  }

  public async putFile(key: string, localFilePath: string, contentType: string): Promise<{ sizeBytes: number }> {
    const stat = await fs.promises.stat(localFilePath);
    const body = fs.createReadStream(localFilePath);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ContentLength: stat.size,
      })
    );
    return { sizeBytes: stat.size };
  }

  public async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return true;
    } catch {
      return false;
    }
  }

  public async deleteFile(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  public async getBuffer(key: string): Promise<Buffer> {
    const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    const chunks: Uint8Array[] = [];
    for await (const chunk of res.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  public async getStream(key: string, rangeHeader?: string): Promise<StoredObjectStream> {
    const head = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
    const totalSize = Number(head.ContentLength || 0);

    let start = 0;
    let end = Math.max(0, totalSize - 1);
    let isRange = false;
    let cleanRange: string | undefined;

    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      const [rawStart, rawEnd] = rangeHeader.replace('bytes=', '').split('-');
      const parsedStart = rawStart ? Number.parseInt(rawStart, 10) : 0;
      const parsedEnd = rawEnd ? Math.min(Number.parseInt(rawEnd, 10), totalSize - 1) : totalSize - 1;
      if (!Number.isNaN(parsedStart) && !Number.isNaN(parsedEnd) && parsedStart <= parsedEnd && parsedStart < totalSize) {
        start = parsedStart;
        end = parsedEnd;
        isRange = true;
        cleanRange = `bytes=${start}-${end}`;
      }
    }

    const res = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Range: cleanRange,
      })
    );

    return {
      stream: res.Body as Readable,
      contentLength: end - start + 1,
      start,
      end,
      totalSize,
      isRange,
    };
  }
}

export const storageProvider: StorageProvider = config.s3.enabled
  ? new S3RemoteStorage()
  : new LocalPersistentStorage(config.dataDir);
