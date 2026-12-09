/**
 * Recent activity: real placements from the world event stream.
 */

import { useEffect, useState } from "react";
import { useWorldService } from "@/hooks/useWorldService";
import type { ActivityEvent } from "@/lib/types";
import { formatTimeAgo, normaliseColor } from "@/lib/utils";

export function ActivityFeed({ limit = 12 }: { limit?: number } = {}) {
  const service = useWorldService();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    service.fetchActivity(limit).then((data: ActivityEvent[]) => {
      if (mounted) setEvents(data);
      setLoading(false);
    });
    const unsub = service.subscribeActivity((event: ActivityEvent) => {
      setEvents((prev) => [event, ...prev].slice(0, limit));
    });
    return () => {
      mounted = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, limit]);

  if (loading) return <div className="h-24 flex items-center justify-center text-xs text-slate-500">Loading activity…</div>;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Recent activity</h3>
      </div>
      {events.length === 0 ? (
        <div className="h-24 flex flex-col items-center justify-center text-xs text-slate-500">
          No activity yet. Be the first to place a pixel.
        </div>
      ) : (
        <div className="space-y-1">
          {events.map((e) => (
            <div key={e.id} className="flex items-start gap-2 px-2 py-1.5 rounded-lg bg-charcoal-900/40 border border-charcoal-800/60 text-xs">
              <div className="w-2 h-2 rounded-full mt-1.5 bg-slate-500" />
              <div className="flex flex-col leading-tight">
                <span className="text-slate-200">
                  {e.username ?? "Someone"} placed a pixel
                </span>
                <span className="text-slate-500">
                  at {e.x ?? "?"}, {e.y ?? "?"} · {formatTimeAgo(e.createdAt)}
                </span>
              </div>
              {e.color && normaliseColor(e.color) && (
                <div className="ml-auto mt-0.5 w-3 h-3 rounded border border-white/20" style={{ backgroundColor: e.color }} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
