import crypto from 'node:crypto';
import { env } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function resolveEncryptionKey() {
  const rawKey = env.INTIMACY_ENCRYPTION_KEY;
  if (rawKey) {
    if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
      return Buffer.from(rawKey, 'hex');
    }
    const b64 = Buffer.from(rawKey, 'base64');
    if (b64.length === 32) {
      return b64;
    }
    return crypto.createHash('sha256').update(rawKey, 'utf8').digest();
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('INTIMACY_ENCRYPTION_KEY must be configured in production');
  }

  // Deterministic dev/test key derived from JWT secret outside the database
  return crypto.scryptSync(env.JWT_ACCESS_SECRET, 'my-rupee-spend-intimacy-salt', 32);
}

const KEY_BUFFER = resolveEncryptionKey();

export function encryptText(plainText) {
  if (plainText === null || plainText === undefined || plainText === '') {
    return null;
  }
  const text = String(plainText);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY_BUFFER, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  };
}

export function decryptText(payload) {
  if (!payload || !payload.iv || !payload.tag || !payload.data) {
    return '';
  }
  const iv = Buffer.from(payload.iv, 'base64');
  const tag = Buffer.from(payload.tag, 'base64');
  const encrypted = Buffer.from(payload.data, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, KEY_BUFFER, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

export function encryptStringArray(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }
  const cleaned = items.map((x) => String(x || '').trim()).filter(Boolean);
  if (cleaned.length === 0) return null;
  return encryptText(JSON.stringify(cleaned));
}

export function decryptStringArray(payload) {
  if (!payload) return [];
  try {
    const raw = decryptText(payload);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
