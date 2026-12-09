/**
 * Application shell: navigation, dev-mode banner, toasts and route outlet.
 */

import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { DevModeBanner } from "@/components/ui/DevModeBanner";
import { ToastProvider } from "@/components/ui/Toast";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-charcoal-950 text-slate-200 selection:bg-blue-500/30">
      <DevModeBanner />
      <ToastProvider>
        <Navbar />
        <main className="flex-1 relative pt-14">
          {children}
        </main>
      </ToastProvider>
    </div>
  );
}
