/**
 * Curated colour palette with custom picker, eraser and selected-colour
 * preview. Fully keyboard navigable (native button focus).
 */

import { useState } from "react";
import { Palette, Eraser } from "lucide-react";
import { cn } from "@/lib/utils";

const PALETTE: string[] = [
  "#ef4444", "#22c55e", "#3b82f6", "#eab308", "#a855f7",
  "#ec4899", "#06b6d4", "#f97316", "#ffffff", "#000000",
  "#64748b", "#f1f5f9",
];

interface ColorPaletteProps {
  color: string;
  eraser: boolean;
  onColorChange: (color: string) => void;
  onEraserChange: (eraser: boolean) => void;
}

export function ColorPalette({ color, eraser, onColorChange, onEraserChange }: ColorPaletteProps) {
  const [custom, setCustom] = useState(color);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Colour</span>
        <div className="flex gap-1">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              className={cn(
                "w-6 h-6 rounded-sm border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-transform active:scale-90",
                c === color && "ring-2 ring-white ring-offset-2 ring-offset-charcoal-950",
              )}
              style={{ backgroundColor: c }}
              onClick={() => {
                setCustom(c);
                onColorChange(c);
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-400 font-medium cursor-pointer">
          <Palette className="w-3 h-3" />
          Custom
          <input
            type="color"
            value={custom}
            onChange={(e) => {
              const v = e.target.value;
              setCustom(v);
              onColorChange(v);
            }}
            className="w-6 h-6 p-0 border-0 rounded bg-transparent cursor-pointer accent-blue-500"
          />
        </label>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          className={cn(
            "flex-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors border",
            eraser
              ? "bg-blue-500/20 border-blue-500/40 text-blue-300"
              : "bg-charcoal-800 border-charcoal-700 text-slate-300 hover:bg-charcoal-700",
          )}
          onClick={() => onEraserChange(!eraser)}
        >
          <Eraser className="w-3.5 h-3.5 mr-2" /> {eraser ? "Eraser on" : "Eraser"}
        </button>
      </div>
    </div>
  );
}
