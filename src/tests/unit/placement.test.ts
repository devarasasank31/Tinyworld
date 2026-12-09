import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { createDevModeWorldService, resetDevModeState } from "@/lib/devMode";
import type { PlacementResult } from "@/lib/types";

const WORLD_ID = "00000000-0000-0000-0000-000000000001";

function service() {
  return createDevModeWorldService(WORLD_ID);
}

function advancePastCooldown() {
  vi.setSystemTime(Date.now() + 31_000);
}

describe("dev mode placement", () => {
  let now = 1_700_000_000_000;

  beforeEach(() => {
    now = 1_700_000_000_000;
    vi.useFakeTimers();
    vi.setSystemTime(now);
    resetDevModeState();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("places a valid pixel and persists it", async () => {
    const svc = service();
    const result = await svc.placePixel(10, 20, "#ef4444");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected success");
    expect(result.pixel.x).toBe(10);
    expect(result.pixel.y).toBe(20);
    expect(result.pixel.color).toBe("#ef4444");
    expect(result.pixel.userId).toBe(svc.guestId);

    const all = await svc.fetchPixels();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe(result.pixel.id);
  });

  it("rejects invalid colours", async () => {
    const svc = service();
    const result = await svc.placePixel(1, 2, "not-a-colour");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("unexpected success");
    expect(result.error).toBe("invalid");
  });

  it("normalises 3-digit hex colours", async () => {
    advancePastCooldown();
    const svc = service();
    const result = await svc.placePixel(3, 4, "#F0A");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected success");
    expect(result.pixel.color).toBe("#ff00aa");
  });

  it("enforces cooldown server-side", async () => {
    const svc = service();
    const first = await svc.placePixel(1, 1, "#3b82f6");
    expect(first.ok).toBe(true);

    const second = await svc.placePixel(2, 2, "#3b82f6");
    expect(second.ok).toBe(false);
    if (second.ok) throw new Error("unexpected success");
    expect(second.error).toBe("cooldown");
    expect(second.retryAfter).toBeGreaterThan(0);

    vi.setSystemTime(now + 31_000);
    const third = await svc.placePixel(3, 3, "#3b82f6");
    expect(third.ok).toBe(true);
  });

  it("applies last-write-wins to the same cell", async () => {
    advancePastCooldown();
    const svc = service();
    await svc.placePixel(5, 5, "#ef4444");
    advancePastCooldown();
    await svc.placePixel(5, 5, "#22c55e");

    const all = await svc.fetchPixels();
    expect(all).toHaveLength(1);
    expect(all[0].color).toBe("#22c55e");
  });

  it("tracks stats per user", async () => {
    advancePastCooldown();
    const svc = service();
    await svc.placePixel(1, 1, "#ef4444");
    advancePastCooldown();
    await svc.placePixel(2, 2, "#3b82f6");

    const stats = await svc.fetchStats(svc.guestId);
    expect(stats.totalPixels).toBe(2);
  });
});

describe("placement result typing", () => {
  it("success shape has pixel and ok true", () => {
    const result: PlacementResult = {
      ok: true,
      pixel: { id: "x", worldId: "w", x: 0, y: 0, color: "#000000", userId: null, placedAt: "t" },
    };
    expect(result.ok).toBe(true);
  });
});
