/**
 * Selects the world service implementation based on the environment.
 *
 * Supabase mode: real persistence + realtime.
 * Dev mode: localStorage simulation, clearly labelled in the UI.
 */

import { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { createDevModeWorldService } from "@/lib/devMode";
import { createSupabaseWorldService } from "@/services/supabaseWorldService";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { DEFAULT_WORLD_ID } from "@/lib/utils";
import type { WorldService } from "@/services/worldService";

let supabaseService: WorldService | null = null;

export function useWorldService(): WorldService {
  // useAuth() ensures the auth session loads before the service is selected.
  useAuth();
  return useMemo(() => {
    if (isSupabaseConfigured && supabase) {
      if (!supabaseService) supabaseService = createSupabaseWorldService(DEFAULT_WORLD_ID);
      return supabaseService;
    }
    return createDevModeWorldService(DEFAULT_WORLD_ID);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
