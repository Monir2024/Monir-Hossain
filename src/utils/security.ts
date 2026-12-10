/**
 * Client-Side Security Utilities for SHOTTOBARTA24 CMS
 * - Synchronous UTF-8 Salted SHA-256 Hashing (FIPS 180-4)
 * - Brute-Force Login Rate Limiting & Lockout
 * - Signed Session Token & Inactivity Auto-Logout
 * - URL & XSS Input Sanitization
 * - Password Strength Checker
 */

const APP_SALT = 'unmochon24_sec_v2';
const ATTEMPTS_KEY = 'unmochon24_login_attempts_v2';
const SESSION_KEY = 'unmochon24_session_token_v2';
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes idle auto-logout
const SESSION_MAX_LIFETIME_MS = 12 * 60 * 60 * 1000; // 12 hours absolute expiry
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 3 * 60 * 1000; // 3 minutes lockout

// Standard synchronous SHA-256 implementation (UTF-8 aware)
export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  let H0 = 0x6a09e667;
  let H1 = 0xbb67ae85;
  let H2 = 0x3c6ef372;
  let H3 = 0xa54ff53a;
  let H4 = 0x510e527f;
  let H5 = 0x9b05688c;
  let H6 = 0x1f83d9ab;
  let H7 = 0x5be0cd19;

  const l = bytes.length;
  const totalLen = Math.ceil((l + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[l] = 0x80;

  const bitLenHi = Math.floor((l * 8) / 0x100000000);
  const bitLenLo = (l * 8) >>> 0;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, bitLenHi, false);
  view.setUint32(totalLen - 4, bitLenLo, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = H0;
    let b = H1;
    let c = H2;
    let d = H3;
    let e = H4;
    let f = H5;
    let g = H6;
    let h = H7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H0 = (H0 + a) >>> 0;
    H1 = (H1 + b) >>> 0;
    H2 = (H2 + c) >>> 0;
    H3 = (H3 + d) >>> 0;
    H4 = (H4 + e) >>> 0;
    H5 = (H5 + f) >>> 0;
    H6 = (H6 + g) >>> 0;
    H7 = (H7 + h) >>> 0;
  }

  return [H0, H1, H2, H3, H4, H5, H6, H7]
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export function hashUserPassword(password: string, email: string): string {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();
  return sha256Hex(`${APP_SALT}:${cleanEmail}:${cleanPass}`);
}

export function verifyUserPassword(password: string, email: string, storedHash?: string, legacyPlaintext?: string): boolean {
  const cleanPass = (password || '').trim();
  if (!cleanPass) return false;
  if (storedHash) {
    return hashUserPassword(cleanPass, email) === storedHash;
  }
  if (legacyPlaintext) {
    return cleanPass === legacyPlaintext;
  }
  return false;
}

export interface PasswordStrengthResult {
  valid: boolean;
  level: 'weak' | 'medium' | 'strong';
  label: string;
  error?: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const pw = password.trim();
  if (pw.length < 8) {
    return {
      valid: false,
      level: 'weak',
      label: 'দুর্বল (কমপক্ষে ৮ অক্ষর প্রয়োজন)',
      error: 'নিরাপত্তার স্বার্থে পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
    };
  }
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasDigit = /\d/.test(pw);
  const hasSpecial = /[^A-Za-z0-9]/.test(pw);
  const score = [hasUpper, hasLower, hasDigit, hasSpecial].filter(Boolean).length;

  if (pw.length >= 8 && score >= 3) {
    return { valid: true, level: 'strong', label: 'শক্তিশালী পাসওয়ার্ড' };
  }
  if (score >= 2) {
    return { valid: true, level: 'medium', label: 'মাঝারি পাসওয়ার্ড' };
  }
  return { valid: true, level: 'weak', label: 'সাধারণ পাসওয়ার্ড (অক্ষর ও সংখ্যা মেশান)' };
}

// --- BRUTE-FORCE LOGIN RATE LIMITER ---
interface LoginAttemptState {
  count: number;
  lockedUntil: number;
  lastAttemptAt: number;
}

export function checkLoginLockout(): { locked: boolean; remainingSeconds: number; attemptsLeft: number } {
  if (typeof window === 'undefined') return { locked: false, remainingSeconds: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return { locked: false, remainingSeconds: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
    const state: LoginAttemptState = JSON.parse(raw);
    const now = Date.now();

    if (state.lockedUntil && now < state.lockedUntil) {
      return {
        locked: true,
        remainingSeconds: Math.ceil((state.lockedUntil - now) / 1000),
        attemptsLeft: 0,
      };
    }

    // Reset expired lockout or stale attempts (>15 mins old)
    if ((state.lockedUntil && now >= state.lockedUntil) || now - state.lastAttemptAt > 15 * 60 * 1000) {
      localStorage.removeItem(ATTEMPTS_KEY);
      return { locked: false, remainingSeconds: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
    }

    return {
      locked: false,
      remainingSeconds: 0,
      attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - state.count),
    };
  } catch {
    return { locked: false, remainingSeconds: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  }
}

export function recordFailedLoginAttempt(): { locked: boolean; remainingSeconds: number; attemptsLeft: number } {
  if (typeof window === 'undefined') return { locked: false, remainingSeconds: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  try {
    const now = Date.now();
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    let state: LoginAttemptState = raw
      ? JSON.parse(raw)
      : { count: 0, lockedUntil: 0, lastAttemptAt: now };

    if (state.lockedUntil && now >= state.lockedUntil) {
      state = { count: 0, lockedUntil: 0, lastAttemptAt: now };
    }

    state.count += 1;
    state.lastAttemptAt = now;

    if (state.count >= MAX_FAILED_ATTEMPTS) {
      state.lockedUntil = now + LOCKOUT_DURATION_MS;
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(state));
      return {
        locked: true,
        remainingSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
        attemptsLeft: 0,
      };
    }

    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(state));
    return {
      locked: false,
      remainingSeconds: 0,
      attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - state.count),
    };
  } catch {
    return { locked: false, remainingSeconds: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  }
}

export function clearFailedLoginAttempts(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(ATTEMPTS_KEY);
  }
}

// --- SIGNED SESSION TOKEN & INACTIVITY TIMEOUT ---
interface SessionTokenPayload {
  userId: string;
  role: string;
  issuedAt: number;
  lastActivityAt: number;
  expiresAt: number;
  sig: string;
}

function signSession(userId: string, role: string, issuedAt: number, expiresAt: number): string {
  return sha256Hex(`${APP_SALT}:session:${userId}:${role}:${issuedAt}:${expiresAt}`);
}

export function createAdminSession(userId: string, role: string): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  const expiresAt = now + SESSION_MAX_LIFETIME_MS;
  const payload: SessionTokenPayload = {
    userId,
    role,
    issuedAt: now,
    lastActivityAt: now,
    expiresAt,
    sig: signSession(userId, role, now, expiresAt),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
}

export function validateAdminSession(expectedUserId?: string): { valid: boolean; reason?: 'expired' | 'idle' | 'invalid' } {
  if (typeof window === 'undefined') return { valid: false, reason: 'invalid' };
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return { valid: false, reason: 'invalid' };
    const payload: SessionTokenPayload = JSON.parse(raw);

    if (expectedUserId && payload.userId !== expectedUserId) {
      return { valid: false, reason: 'invalid' };
    }

    const expectedSig = signSession(payload.userId, payload.role, payload.issuedAt, payload.expiresAt);
    if (payload.sig !== expectedSig) {
      return { valid: false, reason: 'invalid' };
    }

    const now = Date.now();
    if (now > payload.expiresAt) {
      return { valid: false, reason: 'expired' };
    }
    if (now - payload.lastActivityAt > SESSION_IDLE_TIMEOUT_MS) {
      return { valid: false, reason: 'idle' };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: 'invalid' };
  }
}

export function touchAdminSessionActivity(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const payload: SessionTokenPayload = JSON.parse(raw);
    const now = Date.now();
    if (now - payload.lastActivityAt > 15000) {
      payload.lastActivityAt = now;
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    }
  } catch {
    // ignore
  }
}

export function destroyAdminSession(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(SESSION_KEY);
  }
}

// --- URL & TEXT SANITIZATION ---
export function sanitizeSafeUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^(javascript|vbscript|data:text\/html):/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}
