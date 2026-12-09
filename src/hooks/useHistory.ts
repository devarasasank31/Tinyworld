/**
 * World snapshots: creation and history list.
 */

import { useEffect, useState, useCallback } from "react";
import { useWorldService } from "@/hooks/useWorldService";

export function useHistory() {
  const service = useWorldService();
  const [snapshots, setSnapshots] = useState<SnapshotType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  type SnapshotType = {
    id: string;
    worldId: string;
    snapshotData: Record<string, string>;
    pixelCount: number;
    createdAt: string;
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await service.fetchSnapshots();
      setSnapshots(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load snapshots");
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = useCallback(async () => {
    try {
      const snap = await service.createSnapshot();
      setSnapshots((prev) => [snap, ...prev]);
      return snap;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Snapshot failed";
      setError(msg);
      throw err;
    }
  }, [service]);

  return { snapshots, loading, error, refresh, create };
}
