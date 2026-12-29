import { getSupabaseConfig } from '../pvp/pvpService';

export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  };
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // unix epoch ms
  user: AuthUser;
}

const SESSION_KEY = 'chess-maxx-auth-session';

function readStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.accessToken === 'string' &&
      typeof parsed.refreshToken === 'string' &&
      typeof parsed.expiresAt === 'number' &&
      parsed.user?.id
    ) {
      return parsed as AuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) window.localStorage.removeItem(SESSION_KEY);
    else window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

function parseHashTokens(): { accessToken: string; refreshToken: string; expiresIn: number } | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash || !hash.includes('access_token=')) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const expiresIn = Number(params.get('expires_in') ?? '3600');
  if (!accessToken || !refreshToken) return null;
  // Remove tokens cleanly from URL bar
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}`,
  );
  return { accessToken, refreshToken, expiresIn: Number.isFinite(expiresIn) ? expiresIn : 3600 };
}

async function fetchAuthUser(url: string, apiKey: string, accessToken: string): Promise<AuthUser | null> {
  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as AuthUser;
  } catch {
    return null;
  }
}

async function refreshAuthSession(
  url: string,
  apiKey: string,
  refreshToken: string,
): Promise<AuthSession | null> {
  try {
    const res = await fetch(
      `${url.replace(/\/+$/, '')}/auth/v1/token?grant_type=refresh_token`,
      {
        method: 'POST',
        headers: {
          apikey: apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
      user: AuthUser;
    };
    const next: AuthSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + (data.expires_in - 30) * 1000,
      user: data.user,
    };
    saveSession(next);
    return next;
  } catch {
    return null;
  }
}

export async function bootstrapAuthSession(): Promise<AuthSession | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const fromHash = parseHashTokens();
  if (fromHash) {
    const user = await fetchAuthUser(cfg.url, cfg.apiKey, fromHash.accessToken);
    if (user) {
      const session: AuthSession = {
        accessToken: fromHash.accessToken,
        refreshToken: fromHash.refreshToken,
        expiresAt: Date.now() + (fromHash.expiresIn - 30) * 1000,
        user,
      };
      saveSession(session);
      return session;
    }
  }

  const stored = readStoredSession();
  if (!stored) return null;

  if (stored.expiresAt <= Date.now()) {
    const refreshed = await refreshAuthSession(cfg.url, cfg.apiKey, stored.refreshToken);
    if (!refreshed) {
      saveSession(null);
      return null;
    }
    return refreshed;
  }

  return stored;
}

export function startGoogleSignIn(): { ok: boolean; error?: string } {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  const authorizeUrl =
    `${cfg.url.replace(/\/+$/, '')}/auth/v1/authorize` +
    `?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  window.location.assign(authorizeUrl);
  return { ok: true };
}

export async function signOutAuth(accessToken: string | null): Promise<void> {
  saveSession(null);
  const cfg = getSupabaseConfig();
  if (!cfg || !accessToken) return;
  try {
    await fetch(`${cfg.url.replace(/\/+$/, '')}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: cfg.apiKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    // Ignore logout network failures after clearing local session
  }
}
