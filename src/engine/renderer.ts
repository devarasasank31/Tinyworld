/**
 * Canvas rendering engine.
 *
 * Draws the sparse pixel grid onto a single <canvas> element using viewport
 * culling: only cells inside the visible screen region are walked. The grid
 * is never turned into DOM elements, and React does not re-render when pixels
 * change — the caller owns a pixel map and asks the renderer to redraw.
 */

import type { Pixel } from "@/lib/types";
import type { ViewportLike } from "./viewport";

export interface RenderOptions {
  worldWidth: number;
  worldHeight: number;
  cellSize: number;
  viewport: ViewportLike;
  highlightCell?: { x: number; y: number };
  hoverCell?: { x: number; y: number };
}

const GRID_LINE_COLOR = "#1f2a3a";
const CELL_STROKE = "rgba(255, 255, 255, 0.06)";
const HIGHLIGHT_STROKE = "#22d3ee";
const HOVER_STROKE = "rgba(34, 211, 238, 0.35)";
const BG_COLOR = "#0b1120";

// Grid lines are only crisp enough to draw above this effective cell size.
const MIN_CELL_FOR_GRID_LINES = 2;

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.resize(canvas.clientWidth, canvas.clientHeight);
  }

  resize(clientWidth: number, clientHeight: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(clientWidth * dpr));
    const height = Math.max(1, Math.floor(clientHeight * dpr));
    if (this.width === width && this.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.width = width;
    this.height = height;
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.canvas.style.width = `${clientWidth}px`;
    this.canvas.style.height = `${clientHeight}px`;
  }

  /** Draw the full frame: background, grid lines, pixel cells, indicators. */
  draw(pixels: Map<string, Pixel>, options: RenderOptions): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const { cellSize, viewport, worldWidth, worldHeight } = options;

    ctx.save();
    this.ctx?.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.restore();

    // Background.
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, this.width, this.height);

    const effCell = cellSize * viewport.zoom;
    const halfW = this.width / 2;
    const halfH = this.height / 2;

    // Visible grid range (inclusive bounds), clamped to the world.
    const minX = Math.floor(viewport.offsetX - halfW / effCell) - 1;
    const maxX = Math.min(
      worldWidth - 1,
      Math.ceil(viewport.offsetX + halfW / effCell) + 1,
    );
    const minY = Math.floor(viewport.offsetY - halfH / effCell) - 1;
    const maxY = Math.min(
      worldHeight - 1,
      Math.ceil(viewport.offsetY + halfH / effCell) + 1,
    );

    // Faint grid lines (only when cells are large enough to matter).
    if (effCell >= MIN_CELL_FOR_GRID_LINES) {
      ctx.beginPath();
      ctx.strokeStyle = GRID_LINE_COLOR;
      ctx.lineWidth = 1;
      for (let gx = minX; gx <= maxX; gx++) {
        const sx = (gx - viewport.offsetX) * effCell;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this.height);
      }
      for (let gy = minY; gy <= maxY; gy++) {
        const sy = (gy - viewport.offsetY) * effCell;
        ctx.moveTo(0, sy);
        ctx.lineTo(this.width, sy);
      }
      ctx.stroke();
    }

    // Pixel cells (only occupied cells inside the visible range).
    ctx.lineWidth = Math.max(0.5, effCell * 0.08);
    for (let gx = minX; gx <= maxX; gx++) {
      for (let gy = minY; gy <= maxY; gy++) {
        const pixel = pixels.get(`${gx},${gy}`);
        if (!pixel) continue;
        const sx = (gx - viewport.offsetX) * effCell;
        const sy = (gy - viewport.offsetY) * effCell;
        const size = effCell;
        if (sx + size < 0 || sx > this.width || sy + size < 0 || sy > this.height) continue;

        ctx.fillStyle = pixel.color;
        ctx.fillRect(sx, sy, size, size);
        ctx.strokeStyle = CELL_STROKE;
        ctx.strokeRect(sx, sy, size, size);

        if (
          options.highlightCell &&
          options.highlightCell.x === gx &&
          options.highlightCell.y === gy
        ) {
          ctx.strokeStyle = HIGHLIGHT_STROKE;
          ctx.lineWidth = Math.max(1, effCell * 0.16);
          ctx.strokeRect(sx, sy, size, size);
          ctx.lineWidth = Math.max(0.5, effCell * 0.08);
        }

        if (
          options.hoverCell &&
          options.hoverCell.x === gx &&
          options.hoverCell.y === gy &&
          !(options.highlightCell &&
            options.highlightCell.x === gx &&
            options.highlightCell.y === gy)
        ) {
          ctx.strokeStyle = HOVER_STROKE;
          ctx.lineWidth = Math.max(1, effCell * 0.12);
          ctx.strokeRect(sx, sy, size, size);
          ctx.lineWidth = Math.max(0.5, effCell * 0.08);
        }
      }
    }
  }

  /** Clear to background (useful while the canvas is not yet ready). */
  clear(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
