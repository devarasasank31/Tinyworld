/**
 * Leaderboard of most active contributors (real persisted records only).
 */

import { useEffect, useState, useCallback } from "react";
import { useWorldService } from "@/hooks/useWorldService";

export function useLeaderboard(limit = 20) {
  const service = useWorldService();
  const [entries, setEntries] = useState<Array<{ userId: string; total: number; lastPlacedAt: string | null }>>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await service.fetchLeaderboard(limit);
      setEntries(data);
    } catch (err) {
      console.error("Failed to load leaderboard", err);
    } finally {
      setLoading(false);
    }
  }, [service, limit]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { entries, loading, refresh };
}
