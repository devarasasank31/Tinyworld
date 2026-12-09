import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createDevModeWorldService, resetDevModeState } from "@/lib/devMode";

const WORLD_ID = "00000000-0000-0000-0000-000000000001";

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

describe("snapshots", () => {
  it("serialises the current canvas and restores it", async () => {
    const svc = createDevModeWorldService(WORLD_ID);
    await svc.placePixel(1, 2, "#ef4444");
    vi.setSystemTime(now + 31_000);
    now += 31_000;
    await svc.placePixel(3, 4, "#3b82f6");

    const snap = await svc.createSnapshot();
    expect(snap.pixelCount).toBe(2);
    expect(snap.snapshotData["1,2"]).toBe("#ef4444");
    expect(snap.snapshotData["3,4"]).toBe("#3b82f6");
    expect(typeof snap.createdAt).toBe("string");

    const snaps = await svc.fetchSnapshots();
    expect(snaps).toHaveLength(1);
    expect(snaps[0].id).toBe(snap.id);

    vi.setSystemTime(now + 31_000);
    now += 31_000;
    await svc.placePixel(1, 2, "#ffffff");
    const snap2 = await svc.createSnapshot();
    expect(snap2.snapshotData["1,2"]).toBe("#ffffff");
    const all = await svc.fetchSnapshots();
    expect(all).toHaveLength(2);
    expect(all[0].id).toBe(snap2.id); // newest first
  });
});
