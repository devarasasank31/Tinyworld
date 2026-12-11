/**
 * The interactive pixel world canvas.
 *
 * Pointer handling:
 *   - click / tap (no drag) on a cell → place the selected pixel
 *   - drag → pan the viewport
 *   - wheel → zoom toward the cursor
 *   - arrows → pan, + / - → zoom, 0 → reset view, e → toggle eraser
 *
 * Rendering is driven by an imperative requestAnimationFrame loop reading a
 * mutable pixel ref, so realtime updates never trigger a full React re-render
 * of the grid.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { CanvasRenderer } from "@/engine/renderer";
import { useViewport } from "@/hooks/useViewport";
import { usePixels } from "@/hooks/usePixels";
import { usePlacement } from "@/hooks/usePlacement";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import type { Pixel, ViewportState } from "@/lib/types";
import { isValidCoordinate } from "@/lib/utils";

const CLICK_THRESHOLD_PX = 4;

interface WorldCanvasProps {
  worldWidth?: number;
  worldHeight?: number;
  containerRef: RefObject<HTMLDivElement>;
  viewport: ViewportState;
  pan: ReturnType<typeof useViewport>["pan"];
  zoomAt: ReturnType<typeof useViewport>["zoomAt"];
  resetView: ReturnType<typeof useViewport>["resetView"];
  cellSize: number;
  color: string;
  eraser: boolean;
  onEraserChange?: (eraser: boolean) => void;
  onPixelPlaced?: (pixel: Pixel) => void;
}

export function WorldCanvas({
  worldWidth = 256,
  worldHeight = 256,
  containerRef,
  viewport,
  pan,
  zoomAt,
  resetView,
  cellSize = 4,
  color = "#3b82f6",
  eraser = false,
  onEraserChange,
  onPixelPlaced,
}: WorldCanvasProps) {
  const { userId } = useAuth();
  const { pixels, version } = usePixels();
  const { place } = usePlacement();
  const { show } = useToast();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const pixelsRef = useRef<Map<string, Pixel>>(pixels);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const isDraggingRef = useRef(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);
  const hoverScreenRef = useRef<{ x: number; y: number } | null>(null);

  // Keep the ref in sync without React re-rendering the grid on each pixel.
  useEffect(() => {
    pixelsRef.current = pixels;
  }, [pixels, version]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    rendererRef.current = new CanvasRenderer(canvas);
    rendererRef.current.resize(canvas.clientWidth, canvas.clientHeight);
    return () => {
      const frame = renderFrameRef.current;
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const renderFrameRef = useRef<number | null>(null);
  const draw = useCallback(() => {
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!renderer || !canvas) return;
    renderer.resize(canvas.clientWidth, canvas.height);
    const hover = hoverScreenRef.current;
    renderer.draw(pixelsRef.current, {
      worldWidth,
      worldHeight,
      cellSize,
      viewport,
      hoverCell: hover ? { x: Math.floor(hover.x), y: Math.floor(hover.y) } : undefined,
    });
    renderFrameRef.current = requestAnimationFrame(draw);
  }, [cellSize, worldWidth, worldHeight, viewport]);

  useEffect(() => {
    renderFrameRef.current = requestAnimationFrame(draw);
    return () => {
      const frame = renderFrameRef.current;
      if (frame) cancelAnimationFrame(frame);
      renderFrameRef.current = null;
    };
    // Intentional: the loop reads mutable refs; restart on viewport/cellSize change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Convert screen coordinates to snapped integer grid cell coordinates. */
  const screenToCell = useCallback(
    (sx: number, sy: number) => {
      const { offsetX, offsetY, zoom } = viewport;
      const cellW = cellSize * zoom;
      return {
        x: Math.floor(offsetX + sx / cellW),
        y: Math.floor(offsetY + sy / cellW),
      };
    },
    [viewport, cellSize],
  );

  /** Convert grid coordinates to screen coordinates (for hover readout). */
  const gridToScreen = useCallback(
    (gx: number, gy: number) => {
      const { offsetX, offsetY, zoom } = viewport;
      const cellW = cellSize * zoom;
      return {
        x: (gx - offsetX) * cellW,
        y: (gy - offsetY) * cellW,
      };
    },
    [viewport, cellSize],
  );

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    isDraggingRef.current = false;
    setIsDrawing(false);
    try {
      canvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture may fail (e.g. synthesized pointer events); placement
      // does not depend on it.
    }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cell = screenToCell(e.clientX - rect.left, e.clientY - rect.top);
    if (!cell) return;
    hoverScreenRef.current = cell;
    setHoverCoord(cell);

    const start = pointerStartRef.current;
    if (!start) return;
    if (Math.abs(e.clientX - start.x) > CLICK_THRESHOLD_PX || Math.abs(e.clientY - start.y) > CLICK_THRESHOLD_PX) {
      isDraggingRef.current = true;
    }
  }, [screenToCell]);

  const onPointerUp = useCallback(async (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wasDrag = isDraggingRef.current;
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    isDraggingRef.current = false;
    setIsDrawing(false);
    if (wasDrag || !start) return;
    if (Math.abs(e.clientX - start.x) > CLICK_THRESHOLD_PX || Math.abs(e.clientY - start.y) > CLICK_THRESHOLD_PX) return;

    const cell = screenToCell(e.clientX - rect.left, e.clientY - rect.top);
    if (!cell) return;
    if (!isValidCoordinate(cell.x, 0, worldWidth) || !isValidCoordinate(cell.y, 0, worldHeight)) return;
    if (!userId) {
      show("Sign in to place pixels", "info");
      return;
    }

    const placeColor = eraser ? "#0b1120" : color;
    setIsDrawing(true);
    const result = await place(cell.x, cell.y, placeColor);
    if (!result) return;
    if (result.ok) {
      show("Pixel placed", "success");
      onPixelPlaced?.(result.pixel);
    } else if (result.message) {
      show(result.message, "error");
    }
  }, [screenToCell, userId, eraser, color, place, show, onPixelPlaced, worldWidth, worldHeight]);

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
      zoomAt(zoomFactor, e.clientX - rect.left, e.clientY - rect.top);
    },
    [zoomAt],
  );

  // Keyboard controls.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case "ArrowLeft": pan(-20, 0); e.preventDefault(); break;
        case "ArrowRight": pan(20, 0); e.preventDefault(); break;
        case "ArrowUp": pan(0, -20); e.preventDefault(); break;
        case "ArrowDown": pan(0, 20); e.preventDefault(); break;
        case "=": case "+": zoomAt(1.2, window.innerWidth / 2, window.innerHeight / 2); e.preventDefault(); break;
        case "-": zoomAt(0.8333, window.innerWidth / 2, window.innerHeight / 2); e.preventDefault(); break;
        case "0": resetView(); e.preventDefault(); break;
        case "e": case "E": onEraserChange?.(!eraser); e.preventDefault(); break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pan, zoomAt, resetView]);

  return (
    <div
      ref={containerRef}
      className="flex-1 relative bg-charcoal-950 overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { pointerStartRef.current = null; isDraggingRef.current = false; }}
      onPointerLeave={() => { hoverScreenRef.current = null; setHoverCoord(null); }}
      onWheel={onWheel}
      style={{ touchAction: "none" }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block" />
      {hoverCoord && hoverScreenRef.current && (
        <div className="absolute z-20 pointer-events-none text-[10px] font-mono text-blue-200 drop-shadow-md"
             style={{
               left: gridToScreen(hoverCoord.x, hoverCoord.y).x + 8,
               top: gridToScreen(hoverCoord.x, hoverCoord.y).y + 8,
             }}>
          {hoverCoord.x}, {hoverCoord.y}
        </div>
      )}
      <div className="absolute inset-0 bg-black/20 pointer-events-none transition-opacity duration-200"
           style={{ opacity: isDrawing ? 0.15 : 0 }} />
    </div>
  );
}
