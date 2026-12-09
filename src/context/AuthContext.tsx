/**
 * Authentication context.
 *
 * Supports two identity modes:
 *   1. Supabase Auth — anonymous sign-in for guests (persistent UUID identity)
 *      plus optional email/password registration and login.
 *   2. Local development mode — a locally generated guest id stored in
 *      localStorage, labelled as development only.
 *
 * Private tokens and secrets are never exposed to components; they live only
 * in the Supabase client module.
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { supabase, isDevMode } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

interface AuthContextValue {
  userId: string | null;
  profile: Profile | null;
  isGuest: boolean;
  loading: boolean;
  isDev: boolean;
  signInAnonymously: () => Promise<{ error: string | null }>;
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithPassword: (email: string, password: string, username?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateUsername: (username: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      // Local development mode: persistent anonymous guest identity.
      let guestId = localStorage.getItem("tw:guest_id");
      if (!guestId) {
        guestId = `dev-${crypto.randomUUID()}`;
        try { localStorage.setItem("tw:guest_id", guestId); } catch { /* noop */ }
      }
      let username = localStorage.getItem("tw:username") || null;
      setUserId(guestId);
      setProfile({ id: guestId, username, avatarUrl: null, isGuest: true, createdAt: new Date().toISOString() });
      setLoading(false);
      return;
    }

    // Supabase: restore session, then listen for auth changes.
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error || !data?.session) {
        await signInAnonymouslyImpl();
        return;
      }
      setUserId(data.session.user.id);
      await refreshProfile(data.session.user.id, false);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT") {
        setUserId(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      if (session?.user) {
        setUserId(session.user.id);
        await refreshProfile(session.user.id, false);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function refreshProfile(id: string, isGuest: boolean): Promise<void> {
    if (!supabase) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    setProfile(data
      ? {
          id: data.id,
          username: data.username ?? null,
          avatarUrl: data.avatar_url ?? null,
          isGuest: data.is_guest ?? false,
          createdAt: data.created_at,
        }
      : { id, username: null, avatarUrl: null, isGuest, createdAt: new Date().toISOString() });
  }

  async function signInAnonymouslyImpl(): Promise<{ error: string | null }> {
    if (!supabase) return { error: "Supabase not configured" };
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) return { error: error.message };
      if (data.user) {
        setUserId(data.user.id);
        await refreshProfile(data.user.id, true);
      }
      return { error: null };
    } finally {
      setLoading(false);
    }
  }

  async function signInWithPasswordImpl(email: string, password: string): Promise<{ error: string | null }> {
    if (!supabase) return { error: "Supabase not configured" };
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error?.message ?? null };
    } finally {
      setLoading(false);
    }
  }

  async function signUpWithPasswordImpl(email: string, password: string, username?: string): Promise<{ error: string | null }> {
    if (!supabase) return { error: "Supabase not configured" };
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { username } } });
      return { error: error?.message ?? null };
    } finally {
      setLoading(false);
    }
  }

  async function signOutImpl(): Promise<void> {
    setLoading(true);
    try {
      if (supabase) await supabase.auth.signOut();
      setUserId(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }

  async function updateUsernameImpl(username: string): Promise<{ error: string | null }> {
    if (!supabase || !userId) return { error: "Not signed in" };
    const trimmed = username.trim();
    if (!trimmed) return { error: "Username cannot be empty" };
    const { error } = await supabase.from("profiles").upsert({ id: userId, username: trimmed });
    if (!error) {
      setProfile({ ...profile!, username: trimmed });
    }
    return { error: error?.message ?? null };
  }

  const value: AuthContextValue = {
    userId,
    profile,
    isGuest: !!(profile?.isGuest),
    loading,
    isDev: isDevMode(),
    signInAnonymously: signInAnonymouslyImpl,
    signInWithPassword: signInWithPasswordImpl,
    signUpWithPassword: signUpWithPasswordImpl,
    signOut: signOutImpl,
    updateUsername: updateUsernameImpl,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
