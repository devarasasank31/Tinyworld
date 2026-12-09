/**
 * Contribution statistics for the current user.
 */

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useWorldService } from "@/hooks/useWorldService";
import type { UserStats } from "@/lib/types";

export function useStats() {
  const { userId } = useAuth();
  const service = useWorldService();
  const [stats, setStats] = useState<{ totalPixels: number; lastPlacedAt: string | null } | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const s = await service.fetchStats(userId);
      setStats({ totalPixels: s.totalPixels, lastPlacedAt: s.lastPlacedAt });
    } catch (err) {
      console.error("Failed to load stats", err);
    } finally {
      setLoading(false);
    }
  }, [service, userId]);

  useEffect(() => {
    refresh();
    let unsub: (() => void) | undefined;
    if (userId) {
      unsub = service.subscribeStats(userId, (s: UserStats) => {
        setStats({ totalPixels: s.totalPixels, lastPlacedAt: s.lastPlacedAt });
      });
    }
    return () => unsub?.();
  }, [service, userId]);

  return { stats, loading, refresh };
}
