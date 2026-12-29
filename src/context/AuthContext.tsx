import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSupabaseConfig } from '../pvp/pvpService';
import { savePlayerName } from '../pvp/pvpUtils';
import { loadStreaks, type StreakStats } from '../utils/streaks';
import {
  bootstrapAuthSession,
  signOutAuth,
  startGoogleSignIn,
  type AuthSession,
  type AuthUser,
} from '../auth/supabaseAuth';
import {
  buildDefaultDisplayName,
  buildDefaultHandle,
  fetchProfileById,
  updateProfileStats,
  uploadAvatarImage,
  upsertProfile,
  type PlayerProfile,
} from '../auth/profileService';

interface AuthContextValue {
  user: AuthUser | null;
  profile: PlayerProfile | null;
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => { ok: boolean; error?: string };
  signOut: () => Promise<void>;
  saveProfile: (input: {
    displayName: string;
    handle: string;
    avatarUrl: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  uploadAvatar: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  syncStats: (streaks: StreakStats) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isConfigured = useMemo(() => getSupabaseConfig() !== null, []);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const s = await bootstrapAuthSession();
      if (!active) return;
      setSession(s);
      if (s?.user?.id) {
        const existing = await fetchProfileById(s.user.id);
        if (!active) return;
        if (existing) {
          setProfile(existing);
          savePlayerName(existing.displayName);
        } else {
          const meta = s.user.user_metadata;
          const displayName = buildDefaultDisplayName(meta?.full_name ?? meta?.name);
          const handle = buildDefaultHandle(meta?.full_name ?? meta?.name ?? 'player', s.user.id);
          const avatarUrl = meta?.avatar_url ?? meta?.picture ?? null;
          const created = await upsertProfile(s.accessToken, {
            id: s.user.id,
            displayName,
            handle,
            avatarUrl,
            streaks: loadStreaks(),
          });
          if (active && created.profile) {
            setProfile(created.profile);
            savePlayerName(created.profile.displayName);
          }
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const signInWithGoogle = useCallback(() => startGoogleSignIn(), []);

  const signOut = useCallback(async () => {
    await signOutAuth(session?.accessToken ?? null);
    setSession(null);
    setProfile(null);
  }, [session?.accessToken]);

  const saveProfile = useCallback(
    async (input: { displayName: string; handle: string; avatarUrl: string | null }) => {
      if (!session?.user?.id) return { ok: false, error: 'Sign in first.' };
      const res = await upsertProfile(session.accessToken, {
        id: session.user.id,
        displayName: input.displayName,
        handle: input.handle,
        avatarUrl: input.avatarUrl,
        streaks: loadStreaks(),
      });
      if (res.ok && res.profile) {
        setProfile(res.profile);
        savePlayerName(res.profile.displayName);
      }
      return { ok: res.ok, error: res.error };
    },
    [session],
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!session?.user?.id) return { ok: false, error: 'Sign in first.' };
      return uploadAvatarImage(session.accessToken, session.user.id, file);
    },
    [session],
  );

  const syncStats = useCallback(
    async (streaks: StreakStats) => {
      if (!session?.user?.id) return;
      await updateProfileStats(session.accessToken, session.user.id, streaks);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              winStreak: streaks.currentWinStreak,
              loseStreak: streaks.currentLoseStreak,
              bestStreak: streaks.bestWinStreak,
              totalWins: streaks.totalWins,
              totalLosses: streaks.totalLosses,
            }
          : prev,
      );
    },
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      profile,
      loading,
      isConfigured,
      signInWithGoogle,
      signOut,
      saveProfile,
      uploadAvatar,
      syncStats,
    }),
    [session, profile, loading, isConfigured, signInWithGoogle, signOut, saveProfile, uploadAvatar, syncStats],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
