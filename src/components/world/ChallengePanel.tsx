import { useState } from "react";

/**
 * Daily community challenges. No image-recognition claims — these are
 * invitations to build, shown with instructions.
 */

import { Star, Target } from "lucide-react";
import { useChallenges } from "@/hooks/useChallenges";
import { cn } from "@/lib/utils";

export function ChallengePanel() {
  const { challenges, loading } = useChallenges();
  const [selected, setSelected] = useState<string | null>(null);

  if (loading) return <div className="h-24 flex items-center justify-center text-xs text-slate-500">Loading challenges…</div>;

  const list = challenges.length ? challenges : [
    { id: "demo-1", title: "Build a tree", description: "Grow a tree anywhere in the world.", status: "active" as const },
    { id: "demo-2", title: "Smiley face", description: "Create a classic yellow smiley face.", status: "active" as const },
    { id: "demo-3", title: "Five-colour build", description: "Build something using only five colours.", status: "active" as const },
  ];

  return (
    <div className="px-3 py-3 rounded-xl bg-charcoal-900/50 border border-charcoal-800">
      <div className="flex items-center gap-2 mb-3">
        <Star className="w-4 h-4 text-yellow-400" />
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Community challenges</h3>
      </div>
      <div className="space-y-2">
        {list.map((challenge) => (
          <button
            key={challenge.id}
            type="button"
            onClick={() => setSelected(selected === challenge.id ? null : challenge.id)}
            className={cn(
              "flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left text-sm transition-colors border",
              selected === challenge.id
                ? "bg-blue-500/20 border-blue-500/40 text-blue-200"
                : "border-charcoal-800 text-slate-400 hover:bg-charcoal-800/50 hover:text-slate-200",
            )}
          >
            <Target className="w-3 h-3 text-slate-500" />
            <div>
              <div className="font-medium text-slate-200">{challenge.title}</div>
              <div className="text-[10px] text-slate-500">{challenge.description}</div>
            </div>
            <span className="ml-auto text-[10px] font-mono text-slate-500">
              {challenge.status}
            </span>
          </button>
        ))}
        {selected && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-charcoal-950 border border-charcoal-800 text-xs text-slate-300">
            <div className="font-medium mb-1">How to complete</div>
            <p>{list.find((c) => c.id === selected)?.description}</p>
            <div className="mt-2 text-[10px] text-slate-500">
              Tip: pick colours from the palette and place pixels near each other to build the shape.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
