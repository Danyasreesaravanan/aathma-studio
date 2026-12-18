import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { config } from '../config';

const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function sha256Text(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export function generateShareSlug(): string {
  return crypto.randomBytes(12).toString('base64url');
}

interface SignedPayload {
  sub: string;
  typ: 'host' | 'share';
  ver?: number;
  exp: number;
}

export function signSessionToken(payload: Omit<SignedPayload, 'exp'>, ttlSeconds: number): string {
  const full: SignedPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', config.appSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SignedPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  try {
    const expectedSig = crypto.createHmac('sha256', config.appSecret).update(encoded).digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export const HOST_COOKIE_NAME = 'aathma_host_session';

export function getShareCookieName(shareSlug: string): string {
  const safeSlug = shareSlug.replace(/[^a-zA-Z0-9_-]/g, '');
  return `aathma_share_${safeSlug}`;
}

export interface AuthenticatedRequest extends Request {
  hostUserId?: string;
}

export function requireHostAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = req.cookies?.[HOST_COOKIE_NAME] as string | undefined;
  const verified = verifySessionToken(token);
  if (!verified || verified.typ !== 'host' || !verified.sub) {
    res.status(401).json({ error: 'Host authentication required' });
    return;
  }
  req.hostUserId = verified.sub;
  next();
}

export function getHostIdFromRequest(req: Request): string | null {
  const token = req.cookies?.[HOST_COOKIE_NAME] as string | undefined;
  const verified = verifySessionToken(token);
  if (!verified || verified.typ !== 'host' || !verified.sub) return null;
  return verified.sub;
}

export function isShareUnlockedForRequest(req: Request, shareSlug: string, currentPasswordVersion: number): boolean {
  const cookieName = getShareCookieName(shareSlug);
  const token = req.cookies?.[cookieName] as string | undefined;
  const verified = verifySessionToken(token);
  if (!verified || verified.typ !== 'share') return false;
  return verified.sub === shareSlug && verified.ver === currentPasswordVersion;
}
