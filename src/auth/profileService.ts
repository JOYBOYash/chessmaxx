import { getSupabaseConfig } from '../pvp/pvpService';
import { sanitizePlayerName } from '../pvp/pvpUtils';
import type { StreakStats } from '../utils/streaks';

export interface PlayerProfile {
  id: string;
  displayName: string;
  handle: string;
  avatarUrl: string | null;
  winStreak: number;
  loseStreak: number;
  bestStreak: number;
  totalWins: number;
  totalLosses: number;
}

interface ProfileRow {
  id: string;
  display_name: string;
  handle: string;
  avatar_url: string | null;
  win_streak: number;
  lose_streak: number;
  best_streak: number;
  total_wins: number;
  total_losses: number;
}

export function sanitizeHandle(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16);
}

export function buildDefaultHandle(seedName: string, userId: string): string {
  const base = sanitizeHandle(seedName).slice(0, 10) || 'player';
  const suffix = userId.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 4) || '0001';
  const merged = `${base}_${suffix}`.slice(0, 16);
  return merged.length >= 3 ? merged : `cm_${suffix}`;
}

export function buildDefaultDisplayName(rawName: string | undefined): string {
  const cleaned = sanitizePlayerName(rawName ?? '');
  return cleaned || 'Player';
}

function rowToProfile(row: ProfileRow): PlayerProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    handle: row.handle,
    avatarUrl: row.avatar_url ?? null,
    winStreak: Number(row.win_streak ?? 0),
    loseStreak: Number(row.lose_streak ?? 0),
    bestStreak: Number(row.best_streak ?? 0),
    totalWins: Number(row.total_wins ?? 0),
    totalLosses: Number(row.total_losses ?? 0),
  };
}

export async function fetchProfileById(userId: string): Promise<PlayerProfile | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${cfg.url.replace(/\/+$/, '')}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*`,
      {
        method: 'GET',
        headers: {
          apikey: cfg.apiKey,
          Authorization: `Bearer ${cfg.apiKey}`,
        },
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as ProfileRow[];
    return rows.length ? rowToProfile(rows[0]) : null;
  } catch {
    return null;
  }
}

export async function upsertProfile(
  accessToken: string,
  payload: {
    id: string;
    displayName: string;
    handle: string;
    avatarUrl: string | null;
    streaks?: StreakStats;
  },
): Promise<{ ok: boolean; profile?: PlayerProfile; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) return { ok: false, error: 'Supabase is not configured.' };

  const displayName = sanitizePlayerName(payload.displayName);
  const handle = sanitizeHandle(payload.handle);
  if (!displayName) return { ok: false, error: 'Enter a display name (letters or _ * - @).' };
  if (handle.length < 3) return { ok: false, error: 'Handle needs at least 3 letters or numbers.' };

  const body: Record<string, unknown> = {
    id: payload.id,
    display_name: displayName,
    handle,
    avatar_url: payload.avatarUrl,
    updated_at: new Date().toISOString(),
  };

  if (payload.streaks) {
    body.win_streak = payload.streaks.currentWinStreak;
    body.lose_streak = payload.streaks.currentLoseStreak;
    body.best_streak = payload.streaks.bestWinStreak;
    body.total_wins = payload.streaks.totalWins;
    body.total_losses = payload.streaks.totalLosses;
  }

  try {
    const res = await fetch(`${cfg.url.replace(/\/+$/, '')}/rest/v1/profiles?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: cfg.apiKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(body),
    });

    if (res.status === 409) {
      return { ok: false, error: 'That handle is already taken.' };
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      if (txt.includes('23505') || txt.toLowerCase().includes('handle')) {
        return { ok: false, error: 'That handle is already taken.' };
      }
      return { ok: false, error: 'Could not save profile. Try again.' };
    }

    const rows = (await res.json()) as ProfileRow[];
    return rows.length ? { ok: true, profile: rowToProfile(rows[0]) } : { ok: false, error: 'Empty response.' };
  } catch {
    return { ok: false, error: 'Network error while saving profile.' };
  }
}

export async function updateProfileStats(
  accessToken: string,
  userId: string,
  streaks: StreakStats,
): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) return;
  try {
    await fetch(
      `${cfg.url.replace(/\/+$/, '')}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: cfg.apiKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          win_streak: streaks.currentWinStreak,
          lose_streak: streaks.currentLoseStreak,
          best_streak: streaks.bestWinStreak,
          total_wins: streaks.totalWins,
          total_losses: streaks.totalLosses,
          updated_at: new Date().toISOString(),
        }),
      },
    );
  } catch {
    // Non-critical background stat sync
  }
}

async function compressAvatarFile(file: File): Promise<Blob> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image'));
      el.src = imgUrl;
    });
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - minSide) / 2;
    const sy = (img.naturalHeight - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86),
    );
    return blob ?? file;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export async function uploadAvatarImage(
  accessToken: string,
  userId: string,
  file: File,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) return { ok: false, error: 'Supabase is not configured.' };
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please choose an image file.' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Image must be smaller than 5 MB.' };
  }

  try {
    const blob = await compressAvatarFile(file);
    const path = `${userId}/avatar.jpg`;
    const base = cfg.url.replace(/\/+$/, '');
    const res = await fetch(`${base}/storage/v1/object/avatars/${path}`, {
      method: 'POST',
      headers: {
        apikey: cfg.apiKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'image/jpeg',
        'x-upsert': 'true',
      },
      body: blob,
    });
    if (!res.ok) {
      return { ok: false, error: 'Could not upload avatar.' };
    }
    return {
      ok: true,
      url: `${base}/storage/v1/object/public/avatars/${path}?t=${Date.now()}`,
    };
  } catch {
    return { ok: false, error: 'Upload failed. Try another image.' };
  }
}
