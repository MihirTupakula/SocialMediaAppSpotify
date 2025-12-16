import crypto from 'crypto';
import { env } from '../config';

/**
 * Token Encryption Service
 * 
 * Uses AES-256-GCM for encrypting Spotify OAuth tokens.
 * Encryption key must be set in SPOTIFY_TOKEN_ENCRYPTION_KEY environment variable.
 * 
 * Generate key with: openssl rand -hex 32
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const TAG_LENGTH = 16; // 128 bits

function getEncryptionKey(): Buffer {
  const keyHex = env.SPOTIFY_TOKEN_ENCRYPTION_KEY;
  
  if (!keyHex) {
    throw new Error(
      'SPOTIFY_TOKEN_ENCRYPTION_KEY environment variable is required. ' +
      'Generate with: openssl rand -hex 32'
    );
  }
  
  if (keyHex.length !== 64) {
    throw new Error(
      'SPOTIFY_TOKEN_ENCRYPTION_KEY must be 64 hex characters (32 bytes). ' +
      'Generate with: openssl rand -hex 32'
    );
  }
  
  return Buffer.from(keyHex, 'hex');
}

export interface EncryptedToken {
  encrypted: string;
  iv: string;
  tag: string;
}

/**
 * Encrypt a token string
 */
export function encryptToken(token: string): EncryptedToken {
  if (!token) {
    throw new Error('Token cannot be empty');
  }
  
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const tag = cipher.getAuthTag();
  
  return {
    encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
  };
}

/**
 * Decrypt a token string
 */
export function decryptToken(encryptedToken: EncryptedToken): string {
  if (!encryptedToken.encrypted || !encryptedToken.iv || !encryptedToken.tag) {
    throw new Error('Invalid encrypted token format');
  }
  
  const key = getEncryptionKey();
  const iv = Buffer.from(encryptedToken.iv, 'hex');
  const tag = Buffer.from(encryptedToken.tag, 'hex');
  
  if (iv.length !== IV_LENGTH) {
    throw new Error('Invalid IV length');
  }
  
  if (tag.length !== TAG_LENGTH) {
    throw new Error('Invalid tag length');
  }
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  
  let decrypted = decipher.update(encryptedToken.encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Migrate plaintext token to encrypted format
 * Use this for one-time migration of existing tokens
 */
export function migratePlaintextToken(plaintextToken: string): EncryptedToken {
  return encryptToken(plaintextToken);
}

