/**
 * Zoom controls, reset view and the placement cooldown timer for the current user.
 */

import { useEffect, useState } from "react";
import { Minus, Plus, RotateCw, MousePointer2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useStats } from "@/hooks/useStats";

interface ToolbarProps {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  zoom: number;
}

export function Toolbar({ zoomIn, zoomOut, resetView, zoom }: ToolbarProps) {
  const { userId } = useAuth();
  const { stats, loading } = useStats();
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!userId || !stats?.lastPlacedAt) {
      setRemaining(0);
      return;
    }
    const tick = () => {
      const lastPlaced = stats.lastPlacedAt;
      const elapsed = lastPlaced ? (Date.now() - Date.parse(lastPlaced)) / 1000 : 0;
      setRemaining(Math.max(0, Math.ceil(30 - elapsed)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [userId, stats?.lastPlacedAt]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={zoomOut} title="Zoom out">
          <Minus className="w-4 h-4" />
        </Button>
        <span className="w-10 text-xs font-mono text-slate-300">{Math.round(zoom * 100)}%</span>
        <Button variant="ghost" size="sm" onClick={zoomIn} title="Zoom in">
          <Plus className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={resetView} title="Reset view">
          <RotateCw className="w-4 h-4" />
        </Button>
      </div>

      {userId ? (
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-charcoal-900/50 border border-charcoal-800 text-xs">
          <MousePointer2 className="w-3.5 h-3.5" />
          <span>
            {loading
              ? "Loading your stats…"
              : remaining > 0
              ? `Next pixel in ${remaining}s`
              : "Ready to place"}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-charcoal-900/50 border border-charcoal-800 text-xs text-slate-500">
          <span>Sign in to place pixels</span>
        </div>
      )}
    </div>
  );
}
