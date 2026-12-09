import { describe, expect, it } from "vitest";
import { Viewport } from "@/engine/viewport";

function makeViewport(w = 800, h = 600, cellSize = 4) {
  return new Viewport(w, h, cellSize);
}

describe("Viewport transforms", () => {
  it("gridToScreen and screenToGrid are inverses", () => {
    const vp = makeViewport();
    const gx = 100.3;
    const gy = 250.7;
    const screen = vp.gridToScreen(gx, gy);
    const back = vp.screenToGrid(screen.x, screen.y);
    expect(back.x).toBeCloseTo(gx, 4);
    expect(back.y).toBeCloseTo(gy, 4);
  });

  it("screenToCell floors to integer coordinates", () => {
    const vp = makeViewport();
    vp.offsetX = 10;
    vp.offsetY = 20;
    vp.zoomValue = 2;
    const screen = vp.gridToScreen(30, 40);
    expect(vp.screenToCell(screen.x, screen.y)).toEqual({ x: 30, y: 40 });
  });

  it("zoomAt keeps the grid point under the cursor fixed", () => {
    const vp = makeViewport(800, 600, 4);
    vp.offsetX = 50;
    vp.offsetY = 60;
    vp.zoomValue = 1;
    const cursor = { x: 400, y: 300 };
    const before = vp.screenToGrid(cursor.x, cursor.y);
    vp.zoomAt(2, cursor.x, cursor.y);
    const after = vp.screenToGrid(cursor.x, cursor.y);
    expect(after.x).toBeCloseTo(before.x, 4);
    expect(after.y).toBeCloseTo(before.y, 4);
    expect(vp.zoom).toBe(2);
  });

  it("zoom is clamped", () => {
    const vp = makeViewport();
    vp.zoomAt(100, 100, 100);
    expect(vp.zoom).toBeLessThanOrEqual(8);
    vp.zoomAt(0.001, 100, 100);
    expect(vp.zoom).toBeGreaterThanOrEqual(0.5);
  });

  it("pan moves the viewport in the opposite direction", () => {
    const vp = makeViewport();
    const before = { ...vp.state };
    vp.pan(100, 0);
    expect(vp.offsetX).toBe(before.offsetX - 100 / (4 * vp.state.zoom));
  });

  it("fitToCanvas centres the world", () => {
    const vp = new Viewport(800, 600, 4);
    const screenCentre = vp.gridToScreen(128, 128);
    expect(screenCentre.x).toBeCloseTo(400, 0);
    expect(screenCentre.y).toBeCloseTo(300, 0);
  });
});
