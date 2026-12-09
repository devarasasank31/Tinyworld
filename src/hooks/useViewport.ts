/**
 * Zoom and pan state for the canvas.
 *
 * Wires pointer and wheel events to the Viewport transform and keeps the
 * canvas sized to its container (handling device pixel ratio).
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Viewport } from "@/engine/viewport";
import type { ViewportState } from "@/lib/types";
import { DEFAULT_CELL_SIZE, DEFAULT_ZOOM, DEFAULT_GRID_WIDTH, DEFAULT_GRID_HEIGHT } from "@/lib/utils";

export interface UseViewportOptions {
  cellSize?: number;
  onViewportChange?(state: ViewportState): void;
}

export function useViewport({ cellSize = DEFAULT_CELL_SIZE, onViewportChange }: UseViewportOptions = {}) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const viewportRef = useRef<Viewport | null>(null);
  const [state, setState] = useState<ViewportState>({ offsetX: 0, offsetY: 0, zoom: DEFAULT_ZOOM });
  const containerRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onViewportChange);
  onChangeRef.current = onViewportChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const vp = new Viewport(container.clientWidth, container.clientHeight, cellSize, state);
    viewportRef.current = vp;
    setState(vp.state);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setDimensions({ width, height });
      vp.fitToCanvas(width, height);
      vp.clamp(width, height, { width: DEFAULT_GRID_WIDTH, height: DEFAULT_GRID_HEIGHT });
      setState(vp.state);
      onChangeRef.current?.(vp.state);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [cellSize]);

  const pan = useCallback((dx: number, dy: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    vp.pan(dx, dy);
    vp.clamp(dimensions.width, dimensions.height, { width: DEFAULT_GRID_WIDTH, height: DEFAULT_GRID_HEIGHT });
    setState(vp.state);
    onChangeRef.current?.(vp.state);
  }, [dimensions]);

  const zoomAt = useCallback((factor: number, screenX: number, screenY: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    vp.zoomAt(factor, screenX, screenY);
    vp.clamp(dimensions.width, dimensions.height, { width: DEFAULT_GRID_WIDTH, height: DEFAULT_GRID_HEIGHT });
    setState(vp.state);
    onChangeRef.current?.(vp.state);
  }, [dimensions]);

  const resetView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    vp.fitToCanvas(dimensions.width, dimensions.height);
    vp.clamp(dimensions.width, dimensions.height, { width: DEFAULT_GRID_WIDTH, height: DEFAULT_GRID_HEIGHT });
    setState(vp.state);
    onChangeRef.current?.(vp.state);
  }, [dimensions]);

  return {
    containerRef,
    viewport: state,
    viewportInstance: viewportRef.current,
    pan,
    zoomAt,
    resetView,
    cellSize,
  };
}
