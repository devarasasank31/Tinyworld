/**
 * Viewport transform: converts between grid coordinates (canvas cells) and
 * screen coordinates (pixels on the <canvas>), and handles zoom/pan state.
 *
 * Transform:
 *   screen = (grid - offset) * cellSize * zoom
 *   grid   = offset + screen / (cellSize * zoom)
 */

import {
  DEFAULT_GRID_WIDTH,
  DEFAULT_GRID_HEIGHT,
  MIN_ZOOM,
  MAX_ZOOM,
} from "@/lib/utils";
import type { ViewportState } from "@/lib/types";

export interface ViewportLike {
  offsetX: number;
  offsetY: number;
  zoom: number;
}

export interface WorldBounds {
  width: number;
  height: number;
}

export class Viewport implements ViewportLike {
  cellSize: number;
  offsetX: number;
  offsetY: number;
  zoomValue: number;

  constructor(
    canvasWidth: number,
    canvasHeight: number,
    cellSize: number,
    state: Partial<ViewportState> = {},
  ) {
    this.cellSize = cellSize;
    this.offsetX = state.offsetX ?? 0;
    this.offsetY = state.offsetY ?? 0;
    this.zoomValue = state.zoom ?? 1;
    this.fitToCanvas(canvasWidth, canvasHeight);
  }

  get state(): Readonly<ViewportState> {
    return {
      offsetX: this.offsetX,
      offsetY: this.offsetY,
      zoom: this.zoomValue,
    };
  }

  get zoom(): number {
    return this.zoomValue;
  }

  /** Centre the viewport on the middle of the world, scaled to fit the canvas. */
  fitToCanvas(canvasWidth: number, canvasHeight: number): void {
    const worldWidth = DEFAULT_GRID_WIDTH * this.cellSize;
    const worldHeight = DEFAULT_GRID_HEIGHT * this.cellSize;
    const scaleX = canvasWidth / worldWidth;
    const scaleY = canvasHeight / worldHeight;
    const fitZoom = Math.min(scaleX, scaleY, 1);
    this.zoomValue = fitZoom;
    this.offsetX =
      DEFAULT_GRID_WIDTH / 2 -
      canvasWidth / (this.cellSize * this.zoomValue) / 2;
    this.offsetY =
      DEFAULT_GRID_HEIGHT / 2 -
      canvasHeight / (this.cellSize * this.zoomValue) / 2;
  }

  /** Convert grid coordinates to screen coordinates. */
  gridToScreen(gx: number, gy: number): { x: number; y: number } {
    return {
      x: (gx - this.offsetX) * this.cellSize * this.zoomValue,
      y: (gy - this.offsetY) * this.cellSize * this.zoomValue,
    };
  }

  /** Convert screen coordinates to grid coordinates (floating point). */
  screenToGrid(sx: number, sy: number): { x: number; y: number } {
    return {
      x: this.offsetX + sx / (this.cellSize * this.zoomValue),
      y: this.offsetY + sy / (this.cellSize * this.zoomValue),
    };
  }

  /** Convert screen coordinates to snapped integer grid cell coordinates. */
  screenToCell(sx: number, sy: number): { x: number; y: number } {
    const g = this.screenToGrid(sx, sy);
    return { x: Math.floor(g.x), y: Math.floor(g.y) };
  }

  /** Pan by a screen-space delta (e.g. from a drag pointer move). */
  pan(dx: number, dy: number): void {
    this.offsetX -= dx / (this.cellSize * this.zoomValue);
    this.offsetY -= dy / (this.cellSize * this.zoomValue);
  }

  /**
   * Zoom by a factor, keeping the grid point under the given screen point
   * fixed in place (zoom-to-cursor).
   */
  zoomAt(factor: number, screenX: number, screenY: number): void {
    const nextZoom = Math.min(
      Math.max(this.zoomValue * factor, MIN_ZOOM),
      MAX_ZOOM,
    );
    if (nextZoom === this.zoomValue) return;
    const before = this.screenToGrid(screenX, screenY);
    this.zoomValue = nextZoom;
    const after = this.screenToGrid(screenX, screenY);
    this.offsetX += before.x - after.x;
    this.offsetY += before.y - after.y;
  }

  /**
   * Soft-clamp the viewport so the visible window never wanders completely
   * off the world. A small margin is allowed so edge cells stay reachable.
   */
  clamp(canvasWidth: number, canvasHeight: number, bounds: WorldBounds): void {
    const halfW = canvasWidth / (this.cellSize * this.zoomValue) / 2;
    const halfH = canvasHeight / (this.cellSize * this.zoomValue) / 2;
    const marginW = bounds.width * 0.5;
    const marginH = bounds.height * 0.5;
    this.offsetX = Math.max(
      Math.min(this.offsetX, bounds.width - halfW + marginW),
      -bounds.width + halfW - marginW,
    );
    this.offsetY = Math.max(
      Math.min(this.offsetY, bounds.height - halfH + marginH),
      -bounds.height + halfH - marginH,
    );
  }
}
