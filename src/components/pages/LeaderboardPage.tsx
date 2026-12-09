/**
 * Community leaderboard page — real persisted contribution records only.
 */

import { Trophy } from "lucide-react";
import { LeaderboardBoard } from "@/components/world/LeaderboardBoard";

export function LeaderboardPage() {
  return (
    <div className="p-6 md:p-10">
      <div className="flex items-center gap-2 mb-6">
        <Trophy className="w-6 h-6 text-yellow-400" />
        <h1 className="text-2xl font-bold text-white tracking-tight">Leaderboard</h1>
      </div>
      <p className="text-slate-400 mb-8 max-w-xl">
        Most active contributors in TinyWorld. Rankings are computed from real
        placement records — no simulated users, no invented data.
      </p>
      <div className="max-w-2xl">
        <LeaderboardBoard limit={50} />
      </div>
    </div>
  );
}
