/**
 * Daily community challenges. Verification is not automated — challenges are
 * invitations to build, not image-recognition claims.
 */

import { useEffect, useState, useCallback } from "react";
import { useWorldService } from "@/hooks/useWorldService";

export function useChallenges() {
  const service = useWorldService();
  const [challenges, setChallenges] = useState<ChallengeType[]>([]);
  const [loading, setLoading] = useState(true);

  type ChallengeType = {
    id: string;
    title: string;
    description: string;
    startsAt: string;
    endsAt: string;
    status: "upcoming" | "active" | "ended";
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await service.fetchChallenges();
      setChallenges(data);
    } catch (err) {
      console.error("Failed to load challenges", err);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = challenges.find((c) => c.status === "active");
  return { challenges, active, loading, refresh };
}
