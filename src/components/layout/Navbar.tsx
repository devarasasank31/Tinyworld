/**
 * Top navigation: TinyWorld identity, main sections, identity + connection.
 */

import { Link, useLocation } from "react-router-dom";
import { Layout, Users, Clock, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Explore World", icon: Layout },
  { href: "/leaderboard", label: "Community", icon: Users },
  { href: "/history", label: "World History", icon: Clock },
];

export function Navbar() {
  const location = useLocation();
  const { userId, profile, isGuest, signOut, isDev } = useAuth();
  const { show } = useToast();

  return (
    <nav className="fixed top-0 left-0 right-0 h-14 border-b border-charcoal-800 bg-charcoal-950/80 backdrop-blur z-40">
      <div className="flex items-center justify-between h-full px-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex items-center justify-center w-5 h-5 bg-blue-500 rounded">
              <Layout className="w-3 h-3 text-charcoal-950" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">TinyWorld</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-xs font-medium uppercase tracking-wider text-slate-400">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "px-3 py-2 rounded-md transition-colors",
                    location.pathname === item.href
                      ? "bg-blue-500/20 text-blue-300"
                      : "hover:bg-charcoal-800/50 hover:text-slate-200",
                  )}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ConnectionStatus isDev={isDev} />
          {userId ? (
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-charcoal-800 border border-charcoal-600 flex items-center justify-center text-xs font-mono">
                  {(profile?.username ?? userId.slice(0, 6)).charAt(0).toUpperCase()}
                </div>
                <div className="text-sm text-slate-200 font-medium">
                  {profile?.username ?? (isGuest ? "Guest" : "You")}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="w-3 h-3 mr-1.5" /> Sign out
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => {}}>Join the world</Button>
          )}
          <button
            onClick={() => {}}
            className="md:hidden p-2 text-slate-400 hover:text-white"
            aria-label="Open menu"
            disabled
          >
            <div className="w-6 h-0.5 bg-slate-400 rounded mb-1.5 shadow-[0_0_0_rgb(255,255,255)_0px]" />
            <div className="w-6 h-0.5 bg-slate-400 rounded mb-1.5 shadow-[0_0_0_rgb(255,255,255)_0px]" />
            <div className="w-6 h-0.5 bg-slate-400 rounded shadow-[0_0_0_rgb(255,255,255)_0px]" />
          </button>
        </div>
      </div>
    </nav>
  );

  function handleSignOut() {
    signOut().catch((err) => {
      console.error(err);
      show("Could not sign out", "error");
    });
  }
}

function ConnectionStatus({ isDev }: { isDev: boolean }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-charcoal-900 border border-charcoal-700 text-xs">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
      <span className="text-slate-300">{isDev ? "Dev mode" : "Live"}</span>
      <Badge variant="secondary" className="ml-1">Supabase Realtime</Badge>
    </div>
  );
}
