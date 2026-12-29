import { createLocalPreviewTransport } from './localPreviewTransport';
import { createSupabaseTransport } from './supabaseTransport';
import type { PvpTransport } from './types';

let cachedTransport: PvpTransport | null = null;

export function getSupabaseConfig(): { url: string; apiKey: string } | null {
  const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const apiKey = String(
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
      import.meta.env.VITE_SUPABASE_ANON_KEY ??
      '',
  ).trim();
  if (
    !url ||
    !apiKey ||
    url.includes('YOUR_PROJECT_REF') ||
    apiKey.includes('YOUR_KEY') ||
    apiKey.includes('YOUR_SUPABASE_ANON_KEY')
  ) {
    return null;
  }
  return { url, apiKey };
}

/**
 * Returns the active PvP room transport:
 * - Supabase Postgres + Realtime when VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
 *   (or legacy VITE_SUPABASE_ANON_KEY) are configured.
 * - Local Preview (BroadcastChannel + localStorage) automatically when unconfigured.
 */
export function getPvpTransport(): PvpTransport {
  if (cachedTransport) return cachedTransport;
  const cfg = getSupabaseConfig();
  cachedTransport = cfg
    ? createSupabaseTransport(cfg.url, cfg.apiKey)
    : createLocalPreviewTransport();
  return cachedTransport;
}
