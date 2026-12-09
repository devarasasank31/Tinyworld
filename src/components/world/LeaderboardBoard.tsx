/**
 * Leaderboard of most active contributors from real persisted records.
 */

import { useState } from "react";
import { Trophy, User } from "lucide-react";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { formatTimeAgo } from "@/lib/utils";

export function LeaderboardBoard({ limit = 10 }: { limit?: number } = {}) {
  const { entries, loading, refresh } = useLeaderboard(limit);
  const { userId } = useAuth();
  const [view, setView] = useState<"top" | "around">("top");

  const myEntry = entries.find((e) => e.userId === userId);
  const myRank = userId ? entries.findIndex((e) => e.userId === userId) + 1 : null;

  if (loading) return <div className="h-48 flex items-center justify-center text-xs text-slate-500">Loading leaderboard…</div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Leaderboard</h3>
        <button
          type="button"
          onClick={() => setView(view === "top" ? "around" : "top")}
          className="text-[10px] text-slate-500 hover:text-white underline decoration-slate-700/40 decoration-1"
        >
          {view === "top" ? "Your rank" : "Top contributors"}
        </button>
      </div>

      <div className="space-y-1">
        {entries.map((entry, i) => {
          const isMe = entry.userId === userId;
          const showRank = view === "top" ? i < 5 : true;
          return (
            <div key={entry.userId} className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-xs border", isMe ? "bg-blue-500/10 border-blue-500/30" : "border-transparent hover:bg-charcoal-800/50")}>
              <span className={`w-5 text-mono ${isMe ? "text-blue-400 font-bold" : "text-slate-500"}`}>
                #{showRank ? i + 1 : "—"}
              </span>
              <div className="flex items-center gap-1.5 flex-1">
                <User className="w-3 h-3 text-slate-500" />
                <span className={cn(isMe ? "font-bold text-slate-200" : "text-slate-300")}>
                  {entry.userId.slice(0, 7)}…
                </span>
              </div>
              <span className="text-mono text-slate-200">{entry.total}</span>
            </div>
          );
        })}
      </div>

      {myRank && (
        <div className="px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-xs text-blue-200">
          <Trophy className="w-3 h-3 mr-1.5" /> Your rank: <span className="font-bold">#{myRank}</span>{" "}
          ({myEntry?.total ?? 0} pixels, {myEntry?.lastPlacedAt ? formatTimeAgo(myEntry.lastPlacedAt) : "—"})
        </div>
      )}

      <button
        type="button"
        onClick={refresh}
        className="w-full px-3 py-1.5 rounded-lg text-xs text-blue-400 hover:text-blue-300 underline decoration-slate-700/40 decoration-1"
      >
        Refresh
      </button>
    </div>
  );
}
