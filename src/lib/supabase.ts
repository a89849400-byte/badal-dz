import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
)?.trim();

const providerOverride = (import.meta.env.VITE_API_PROVIDER as string | undefined)?.trim().toLowerCase();

export const isSupabaseConfigured = Boolean(rawUrl && rawKey && rawUrl.startsWith('http'));

export const ACTIVE_BACKEND: 'supabase' | 'local' =
  providerOverride === 'local'
    ? 'local'
    : isSupabaseConfigured
    ? 'supabase'
    : 'local';

export const supabase: SupabaseClient | null =
  ACTIVE_BACKEND === 'supabase' && rawUrl && rawKey
    ? createClient(rawUrl, rawKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
