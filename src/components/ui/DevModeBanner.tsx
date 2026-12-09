/**
 * Banner shown when the app runs in local development mode (no Supabase
 * credentials). Clearly states this is NOT production multiplayer.
 */

import { AlertTriangle } from "lucide-react";
import { isDevMode } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function DevModeBanner() {
  if (!isDevMode()) return null;
  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 text-center">
      <div className={cn("max-w-md rounded-xl border border-amber-500/50 bg-amber-500/10 text-amber-200 shadow-2xl")}>
        <div className="flex items-start gap-3 p-4">
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-amber-300">Development mode</h3>
            <p className="text-sm text-amber-200/80 mt-1">
              No Supabase credentials are configured. Pixels are saved in this
              browser only and updates are simulated between tabs. This is not
              production multiplayer — add VITE_SUPABASE_URL and
              VITE_SUPABASE_ANON_KEY to enable real persistence and realtime
              collaboration.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
