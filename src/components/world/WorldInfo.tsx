/**
 * World information: total pixels, contributors, your contributions, last updated.
 */

import { useMemo, type ComponentType, type SVGProps } from "react";
import { Users, Clock, Layers, User as UserIcon } from "lucide-react";
import { usePixels } from "@/hooks/usePixels";
import { useStats } from "@/hooks/useStats";
import { Badge } from "@/components/ui/Badge";
import { formatTimeAgo } from "@/lib/utils";

export function WorldInfo() {
  const { pixels } = usePixels();
  const { stats, loading } = useStats();

  const allPixels = Array.from(pixels.values());
  const contributors = useMemo(() => new Set(allPixels.map((p) => p.userId).filter(Boolean)).size, [allPixels]);
  const lastPlaced = useMemo(() => {
    let latest: string | null = null;
    for (const p of allPixels) if (!latest || p.placedAt > latest) latest = p.placedAt;
    return latest;
  }, [allPixels]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">World</h3>
        <Badge variant="secondary">Live</Badge>
      </div>

      <div className="grid gap-2">
        <StatRow icon={Layers} label="Pixels placed" value={pixels.size} />
        <StatRow icon={Users} label="Contributors" value={contributors} />
        <StatRow icon={UserIcon} label="Your pixels" value={stats ? stats.totalPixels : loading ? "…" : 0} />
        <StatRow
          icon={Clock}
          label="Last updated"
          value={lastPlaced ? formatTimeAgo(lastPlaced) : "—"}
        />
      </div>

      <div className="pt-2 border-t border-charcoal-800 text-xs text-slate-500">
        One shared canvas. Every pixel is persisted and broadcast in real time.
      </div>
    </div>
  );
}

function StatRow({ icon: Icon, label, value }: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string; value: number | string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-charcoal-900/40 border border-charcoal-800/60">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-500" />
        <span className="text-xs text-slate-400">{label}</span>
      </div>
      <span className="text-sm font-mono text-slate-200">{value}</span>
    </div>
  );
}
