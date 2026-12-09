/**
 * Main world page: the canvas centrepiece with toolbar, palette and info panels.
 * The viewport hook is owned here so the toolbar and canvas share one transform.
 */

import { useState } from "react";
import { WorldCanvas } from "@/components/canvas/WorldCanvas";
import { Toolbar } from "@/components/toolbar/Toolbar";
import { ColorPalette } from "@/components/palette/ColorPalette";
import { WorldInfo } from "@/components/world/WorldInfo";
import { ActivityFeed } from "@/components/world/ActivityFeed";
import { ChallengePanel } from "@/components/world/ChallengePanel";
import { useViewport } from "@/hooks/useViewport";

export function WorldPage() {
  const [color, setColor] = useState("#3b82f6");
  const [eraser, setEraser] = useState(false);
  const {
    containerRef,
    viewport,
    viewportInstance,
    pan,
    zoomAt,
    resetView,
    cellSize,
  } = useViewport({ cellSize: 4 });

  return (
    <div className="flex flex-col h-full">
      <div ref={containerRef} className="flex-1 relative min-h-[56vh] md:min-h-[calc(100vh-7rem)]">
        <WorldCanvas
          containerRef={containerRef}
          viewportInstance={viewportInstance}
          pan={pan}
          zoomAt={zoomAt}
          resetView={resetView}
          cellSize={cellSize}
          color={color}
          eraser={eraser}
          onEraserChange={setEraser}
        />
        <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2 w-full max-w-xs">
          <Toolbar zoomIn={() => zoomAt(1.2, window.innerWidth / 2, window.innerHeight / 2)} zoomOut={() => zoomAt(0.8333, window.innerWidth / 2, window.innerHeight / 2)} resetView={resetView} zoom={viewport.zoom} />
          <ColorPalette
            color={color}
            eraser={eraser}
            onColorChange={setColor}
            onEraserChange={setEraser}
          />
        </div>
      </div>

      <aside className="hidden md:flex md:flex-col md:w-80 gap-6 p-4 border-l border-charcoal-800 bg-charcoal-900/40 backdrop-blur">
        <WorldInfo />
        <ActivityFeed limit={10} />
        <ChallengePanel />
      </aside>
    </div>
  );
}
