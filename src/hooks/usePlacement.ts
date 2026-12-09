/**
 * Pixel placement: validation, submission, duplicate protection and error
 * handling. Cooldown is enforced by the server (Supabase RPC) or by the
 * dev-mode service; the UI countdown is derived from user stats.
 */

import { useCallback, useRef, useState } from "react";
import type { PlacementResult } from "@/lib/types";
import { isValidColor, isValidCoordinate, normaliseColor } from "@/lib/utils";
import { useWorldService } from "@/hooks/useWorldService";

export function usePlacement() {
  const service = useWorldService();
  const [lastError, setLastError] = useState<string | null>(null);
  const pendingRef = useRef<string | null>(null); // in-flight request id (duplicate protection)

  const place = useCallback(
    async (x: number, y: number, color: string): Promise<PlacementResult | null> => {
      if (!isValidCoordinate(x, 0, 256) || !isValidCoordinate(y, 0, 256)) {
        const msg = "Invalid coordinates.";
        setLastError(msg);
        return { ok: false, error: "invalid", message: msg };
      }
      if (!isValidColor(color)) {
        const msg = "Invalid colour.";
        setLastError(msg);
        return { ok: false, error: "invalid", message: msg };
      }
      if (pendingRef.current) {
        return { ok: false, error: "network", message: "A placement is already in progress." };
      }

      const normalised = normaliseColor(color) ?? color;
      const requestId = `${x},${y},${normalised},${Date.now()}`;
      pendingRef.current = requestId;
      setLastError(null);

      try {
        const result = await service.placePixel(x, y, normalised);
        if (requestId !== pendingRef.current) return result; // stale request

        if (!result.ok) {
          setLastError(result.message);
          return result;
        }
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Placement failed.";
        setLastError(msg);
        return { ok: false, error: "network", message: msg };
      } finally {
        if (pendingRef.current === requestId) pendingRef.current = null;
      }
    },
    [service],
  );

  return { place, lastError, clearError: () => setLastError(null), isPending: () => pendingRef.current !== null };
}
