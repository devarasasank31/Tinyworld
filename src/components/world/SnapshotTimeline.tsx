/**
 * World history timeline: dated snapshots of the canvas.
 */

import React, { useState } from "react";
import { Clock, Play, Image } from "lucide-react";
import { useHistory } from "@/hooks/useHistory";
import { cn } from "@/lib/utils";
import { formatTimeAgo } from "@/lib/utils";

export function SnapshotTimeline() {
  const { snapshots, loading, error, create, refresh } = useHistory();
  const [viewing, setViewing] = useState<string | null>(null);

  if (loading) return <div className="h-24 flex items-center justify-center text-xs text-slate-500">Loading history…</div>;
  if (error) return <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">{error}</div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">World history</h3>
        <button
          type="button"
          onClick={() => { create().catch(() => {}); refresh(); }}
          className="text-[10px] font-mono text-blue-400 underline decoration-slate-700/40 decoration-1"
        >
          <Clock className="w-3 h-3 mr-1" /> Snapshot now
        </button>
      </div>

      <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
        {snapshots.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-4">No snapshots yet.</div>
        ) : (
          snapshots.map((snap) => (
            <button
              key={snap.id}
              type="button"
              onClick={() => setViewing(viewing === snap.id ? null : snap.id)}
              className={cn(
                "flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left text-xs border transition-colors",
                viewing === snap.id
                  ? "bg-blue-500/20 border-blue-500/40 text-blue-200"
                  : "border-charcoal-800 text-slate-400 hover:bg-charcoal-800/50 hover:text-slate-200",
              )}
            >
              <Image className="w-3 h-3 text-slate-500" />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate text-slate-200">Snapshot {snap.id.slice(-6)}</div>
                <div className="text-[10px] text-slate-500">{formatTimeAgo(snap.createdAt)} · {snap.pixelCount} pixels</div>
              </div>
              <Play className="w-3 h-3 text-slate-500 ml-auto" />
            </button>
          ))
        )}
      </div>

      {viewing && (
        <div className="pt-3 border-t border-charcoal-800">
          <div className="flex items-center gap-2 mb-2">
            <button
              type="button"
              onClick={() => setViewing(null)}
              className="text-[10px] text-slate-400 hover:text-white underline"
            >
              ← Back
            </button>
            <h4 className="text-xs font-semibold text-slate-200">Snapshot {viewing.slice(-6)}</h4>
          </div>
          <div className="rounded-lg bg-charcoal-950 border border-charcoal-800 overflow-hidden">
            <SnapshotCanvas snapshot={snapshots.find((s) => s.id === viewing)!} />
          </div>
        </div>
      )}
    </div>
  );
}

function SnapshotCanvas({ snapshot }: { snapshot: any }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 160;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, size, size);
    const data = snapshot.snapshotData || {};
    for (const [key, color] of Object.entries(data)) {
      const [x, y] = key.split(",").map(Number);
      if (x == null || y == null) continue;
      const sx = (x / 256) * size;
      const sy = (y / 256) * size;
      const w = Math.max(1, Math.ceil((x + 1) / 256 * size) - Math.floor(sx));
      const h = Math.max(1, Math.ceil((y + 1) / 256 * size) - Math.floor(sy));
      ctx.fillStyle = color as string;
      ctx.fillRect(sx, sy, w, h);
    }
  }, [snapshot]);
  return (
    <canvas ref={canvasRef} width="160" height="160" className="w-40 h-40" />
  );
}

