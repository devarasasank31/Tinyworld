/**
 * Guest identity / sign-in prompt. Minimal friction: anonymous identity is
 * created automatically; email/password account is optional.
 */

import { useState } from "react";
import { UserPlus, LogIn, Mail, Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function AuthPrompt({ onClose }: { onClose: () => void }) {
  const { signInAnonymously, signInWithPassword, signUpWithPassword, isDev, loading } = useAuth();
  const [mode, setMode] = useState<"guest" | "account" | "signup">("guest");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  const handleGuest = async () => {
    setError("");
    const { error: err } = await signInAnonymously();
    if (err) setError(err);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const { error: err } = await signInWithPassword(email, password);
    if (err) setError(err);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const { error: err } = await signUpWithPassword(email, password, username || undefined);
    if (err) setError(err);
  };

  return (
    <div className="fixed inset-0 z-[50] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-xl bg-charcoal-900 border border-charcoal-700 shadow-2xl overflow-hidden">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-white">Join TinyWorld</h2>
            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">Close</button>
          </div>

          <div className="flex gap-1 mb-6 border-b border-charcoal-800 pb-2">
            <button
              type="button"
              onClick={() => setMode("guest")}
              className={cn("flex-1 py-2 text-sm transition-colors", mode === "guest" ? "text-blue-400 border-b-2 border-blue-400" : "text-slate-500 hover:text-slate-200")}
            >
              <UserPlus className="w-3 h-3 mr-1.5" /> Continue as guest
            </button>
            <button
              type="button"
              onClick={() => setMode("account")}
              className={cn("flex-1 py-2 text-sm transition-colors", mode === "account" ? "text-blue-400 border-b-2 border-blue-400" : "text-slate-500 hover:text-slate-200")}
            >
              <LogIn className="w-3 h-3 mr-1.5" /> Existing account
            </button>
          </div>

          {mode === "guest" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                No account needed. A persistent anonymous identity is created for
                you so your contributions are remembered.
              </p>
              {isDev && (
                <div className="rounded bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200">
                  Development mode: identity is stored in this browser only.
                </div>
              )}
              <Button onClick={handleGuest} loading={loading} className="w-full">
                Continue as guest
              </Button>
            </div>
          )}

          {mode === "account" && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Email</label>
                <Mail className="w-3 h-3 text-slate-500" />{" "}
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-charcoal-950 border border-charcoal-700 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Password</label>
                <Lock className="w-3 h-3 text-slate-500" />{" "}
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-charcoal-950 border border-charcoal-700 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <Button type="submit" loading={loading} className="w-full">Sign in</Button>
              <p className="text-[10px] text-slate-500 text-center">Don't have an account?{" "}
                <button type="button" onClick={() => setMode("signup")} className="text-blue-400 hover:text-blue-300 underline">Create one</button>
              </p>
            </form>
          )}

          {mode === "signup" && (
            <form onSubmit={handleSignup} className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Display name</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-charcoal-950 border border-charcoal-700 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-charcoal-950 border border-charcoal-700 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-charcoal-950 border border-charcoal-700 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <Button type="submit" loading={loading} className="w-full">Create account</Button>
              <p className="text-[10px] text-slate-500 text-center">Already have an account?{" "}
                <button type="button" onClick={() => setMode("account")} className="text-blue-400 hover:text-blue-300 underline">Sign in</button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
