/**
 * World history page — explore dated snapshots of the canvas.
 */

import { Clock } from "lucide-react";
import { SnapshotTimeline } from "@/components/world/SnapshotTimeline";

export function HistoryPage() {
  return (
    <div className="p-6 md:p-10">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="w-6 h-6 text-blue-400" />
        <h1 className="text-2xl font-bold text-white tracking-tight">World History</h1>
      </div>
      <p className="text-slate-400 mb-8 max-w-xl">
        Snapshots of the shared canvas at points in time. Select a snapshot to
        explore how the world looked earlier.
      </p>
      <div className="max-w-3xl">
        <SnapshotTimeline />
      </div>
    </div>
  );
}
