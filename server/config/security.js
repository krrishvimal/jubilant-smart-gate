/**
 * Security & Cryptography Configuration
 * Implements AES-256-GCM encryption, SHA-256 HMAC cryptographic audit chains,
 * JWT-based RBAC authentication, and PII masking.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Load or generate site-specific persistent cryptographic signing key
function resolveSiteSigningSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  const isTest = process.env.NODE_ENV === 'test' || process.env.npm_lifecycle_event === 'test';
  if (isTest) {
    return 'jubilant-test-signing-key-30-points';
  }
  const keyDir = path.join(__dirname, '..', 'data', 'persistent');
  const keyFile = path.join(keyDir, 'site_signing_secret.key');
  try {
    if (fs.existsSync(keyFile)) {
      const existing = fs.readFileSync(keyFile, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    if (!fs.existsSync(keyDir)) {
      fs.mkdirSync(keyDir, { recursive: true });
    }
    const newSiteKey = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(keyFile, newSiteKey, { encoding: 'utf8', mode: 0o600 });
    return newSiteKey;
  } catch (err) {
    console.error('FATAL CRYPTOGRAPHIC ERROR:', err.message);
    throw new Error(`FATAL_SITE_KEY_FAILURE: Cannot start Gate Workstation without a verified, site-bound cryptographic secret: ${err.message}`);
  }
}

// Master secret keys (Cryptographically secure & site-specific)
const JWT_SECRET = resolveSiteSigningSecret();
const MASTER_KEY = crypto.scryptSync(process.env.APP_SECRET || JWT_SECRET, 'plant-salt-500', 32);

/**
 * Encrypt sensitive data using AES-256-GCM
 */
function encryptData(plainText) {
  if (!plainText) return plainText;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', MASTER_KEY, iv);
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypt sensitive data using AES-256-GCM
 */
function decryptData(cipherText) {
  if (!cipherText || !cipherText.includes(':')) return cipherText;
  try {
    const [ivHex, authTagHex, encrypted] = cipherText.split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', MASTER_KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    return '[Decryption Error: Tampered Data]';
  }
}

/**
 * Mask PII (Personally Identifiable Information)
 * E.g., Mobile: 7248717954 -> 7248****54
 * E.g., License: 1600 Sambhal -> 1600 ******
 */
function maskPhoneNumber(phone) {
  if (!phone || phone.length < 7) return phone;
  const clean = phone.replace(/\D/g, '');
  if (clean.length === 10) {
    return `${clean.slice(0, 4)}****${clean.slice(8)}`;
  }
  return `${clean.slice(0, 3)}****${clean.slice(-2)}`;
}

function maskLicenseNumber(license) {
  if (!license) return license;
  const parts = license.trim().split(' ');
  if (parts.length > 1) {
    return `${parts[0]} ${'*'.repeat(parts.slice(1).join(' ').length)}`;
  }
  return `${license.slice(0, 4)}****${license.slice(-2)}`;
}

/**
 * Generate HMAC-SHA256 signature for immutable audit chaining
 */
function generateAuditHash(previousHash, recordPayload) {
  const hmac = crypto.createHmac('sha256', MASTER_KEY);
  hmac.update(`${previousHash}|${JSON.stringify(recordPayload)}`);
  return hmac.digest('hex');
}

/**
 * Simple, zero-dependency signed session token implementation
 */
function createSessionToken(user) {
  const payload = {
    userId: user.id,
    username: user.username,
    role: user.role, // 'GUARD' | 'HSE_OFFICER' | 'PLANT_ADMIN'
    exp: Date.now() + (12 * 60 * 60 * 1000) // 12 hours validity
  };
  const str = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(str).digest('base64url');
  return `${str}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [str, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(str).digest('base64url');
  
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null; // Invalid signature
  }

  try {
    const payload = JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));
    if (Date.now() > payload.exp) return null; // Expired
    return payload;
  } catch {
    return null;
  }
}

module.exports = {
  resolveSiteSigningSecret,
  encryptData,
  decryptData,
  maskPhoneNumber,
  maskLicenseNumber,
  generateAuditHash,
  createSessionToken,
  verifySessionToken
};
