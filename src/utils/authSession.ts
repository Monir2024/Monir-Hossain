import { auth } from '../services/firebase';

// In-memory server-verified Bearer token (never persisted in localStorage/sessionStorage)
let serverSessionToken: string | null = null;
let serverSessionExpiresAt = 0;

export function setServerSessionToken(token: string | null, expiresInSeconds = 12 * 3600): void {
  if (!token || typeof token !== 'string') {
    serverSessionToken = null;
    serverSessionExpiresAt = 0;
    return;
  }
  serverSessionToken = token.trim();
  serverSessionExpiresAt = Date.now() + expiresInSeconds * 1000;
}

export function getServerSessionToken(): string | null {
  if (!serverSessionToken) return null;
  if (serverSessionExpiresAt && Date.now() >= serverSessionExpiresAt - 15000) {
    serverSessionToken = null;
    serverSessionExpiresAt = 0;
    return null;
  }
  return serverSessionToken;
}

export function clearServerSessionToken(): void {
  serverSessionToken = null;
  serverSessionExpiresAt = 0;
}

export function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getServerSessionToken();
  if (token) {
    return {
      ...extra,
      Authorization: `Bearer ${token}`,
    };
  }
  return { ...extra };
}

export async function exchangeFirebaseIdTokenForSession(idToken: string): Promise<boolean> {
  if (!idToken) return false;
  try {
    const res = await fetch('/api/auth/session/firebase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firebaseIdToken: idToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data?.success && data?.sessionToken) {
      setServerSessionToken(data.sessionToken, data.expiresInSeconds || 12 * 3600);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function ensureServerSessionReady(): Promise<boolean> {
  if (getServerSessionToken()) return true;
  try {
    const user = auth.currentUser;
    if (user && user.emailVerified) {
      const idToken = await user.getIdToken();
      return await exchangeFirebaseIdTokenForSession(idToken);
    }
  } catch {
    // Ignore client refresh error
  }
  return false;
}
