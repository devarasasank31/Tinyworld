/// <reference types="vite/client" />

import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * True when real Supabase credentials are configured.
 *
 * When false the app runs in clearly labelled local development mode: pixels
 * persist in browser storage and updates are broadcast between tabs through
 * the storage event. This mode is never presented to users as production
 * multiplayer — a banner is rendered whenever the app runs in this mode.
 */
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project") &&
    !supabaseAnonKey.includes("your-anon"),
);

/** Supabase client, or null when running in local development mode. */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const isDevMode = () => !isSupabaseConfigured;

/** Required by the world service: throws a clear error when Supabase is absent. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}
