import { describe, expect, it, vi, beforeEach } from "vitest";

const rpcResults = new Map<string, unknown>();
let rpcShouldThrow = false;
let getUserResult: { user: { id: string } | null } = { user: { id: "user-1" } };

function getUserResponse(result: { user: { id: string } | null }) {
  return { data: { user: result.user }, error: null };
}

const fakeFrom = {
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
  insert: vi.fn().mockRejectedValue(new Error("direct client writes are not allowed")),
};

vi.mock("@/lib/supabase", () => {
  const shared: any = {
    auth: { getUser: vi.fn(() => Promise.resolve(getUserResponse(getUserResult))) },
    from: vi.fn(() => fakeFrom),
    rpc: vi.fn((name: string) => {
      if (rpcShouldThrow) return Promise.reject(new Error("rpc down"));
      return Promise.resolve(rpcResults.get(name));
    }),
    channel: vi.fn(),
    removeChannel: vi.fn(),
  };
  return {
    supabase: shared,
    isSupabaseConfigured: true,
    isDevMode: () => false,
    // Plain function so it is not wiped between tests.
    requireSupabase: () => shared,
  };
});

import { createSupabaseWorldService } from "@/services/supabaseWorldService";
import { supabase } from "@/lib/supabase";
import type { PlacementErrorCode, PlacementResult } from "@/lib/types";

const WORLD_ID = "00000000-0000-0000-0000-000000000001";

function service() {
  return createSupabaseWorldService(WORLD_ID);
}

function expectFailure(result: PlacementResult, code: PlacementErrorCode) {
  expect(result.ok).toBe(false);
  if (result.ok) throw new Error("expected failure");
  expect(result.error).toBe(code);
}

beforeEach(() => {
  rpcResults.clear();
  rpcShouldThrow = false;
  getUserResult = { user: { id: "user-1" } };
  // Re-apply implementations explicitly so each test is isolated.
  (supabase as any).auth.getUser = vi.fn(() => Promise.resolve(getUserResponse(getUserResult)));
  (supabase as any).rpc = vi.fn((name: string) => {
    if (rpcShouldThrow) return Promise.resolve({ data: null, error: { message: "rpc down" } });
    return Promise.resolve({ data: rpcResults.get(name), error: null });
  });
  (supabase as any).from = vi.fn(() => fakeFrom);
  (fakeFrom as any).insert = vi.fn().mockRejectedValue(new Error("direct client writes are not allowed"));
  fakeFrom.select.mockReturnThis();
  fakeFrom.eq.mockReturnThis();
  fakeFrom.order.mockReturnThis();
  fakeFrom.limit.mockReturnThis();
  fakeFrom.maybeSingle.mockResolvedValue({ data: null, error: null });
});

describe("Supabase world service (mocked backend)", () => {
  it("maps fetched pixels to domain shapes", async () => {
    const rows = [
      { id: "p1", world_id: WORLD_ID, x: 1, y: 2, color: "#ef4444", user_id: "u1", created_at: "t1" },
    ];
    fakeFrom.order.mockResolvedValueOnce({ data: rows, error: null });
    fakeFrom.limit.mockReturnThis();

    const svc = service();
    const pixels = await svc.fetchPixels();
    expect(pixels).toEqual([
      { id: "p1", worldId: WORLD_ID, x: 1, y: 2, color: "#ef4444", userId: "u1", placedAt: "t1" },
    ]);
  });

  it("rejects invalid colours before touching the backend", async () => {
    const svc = service();
    const result = await svc.placePixel(1, 2, "not-a-colour");
    expectFailure(result, "invalid");
    expect(fakeFrom.insert).not.toHaveBeenCalled();
    expect((supabase as any).rpc).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated users", async () => {
    getUserResult = { user: null };
    const svc = service();
    const result = await svc.placePixel(1, 2, "#3b82f6");
    expectFailure(result, "unauthorized");
  });

  it("returns the placed pixel when the RPC succeeds", async () => {
    const pixelRow = { id: "p9", world_id: WORLD_ID, x: 5, y: 6, color: "#22c55e", user_id: "user-1", created_at: "t2" };
    rpcResults.set("place_pixel", [{ ok: true, pixel: pixelRow }]);
    const svc = service();
    const result = await svc.placePixel(5, 6, "#22c55e");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok");
    expect(result.pixel.id).toBe("p9");
    expect(result.pixel.x).toBe(5);
    expect(result.pixel.color).toBe("#22c55e");
    expect((supabase as any).rpc).toHaveBeenCalledWith("place_pixel", expect.objectContaining({ p_x: 5, p_y: 6, p_color: "#22c55e" }));
  });

  it("maps server cooldown rejections with retryAfter", async () => {
    rpcResults.set("place_pixel", [{ ok: false, error_code: "cooldown", message: "too fast", retry_after: 12 }]);
    const svc = service();
    const result = await svc.placePixel(1, 1, "#3b82f6");
    expectFailure(result, "cooldown");
    if (result.ok) throw new Error("unexpected success");
    expect(result.message).toBe("too fast");
    expect(result.retryAfter).toBe(12);
  });

  it("treats RPC failures as network errors", async () => {
    rpcShouldThrow = true;
    const svc = service();
    const result = await svc.placePixel(1, 1, "#3b82f6");
    expectFailure(result, "network");
  });

  it("never writes pixels directly via the client", async () => {
    rpcResults.set("place_pixel", [{ ok: true, pixel: { id: "p1", world_id: WORLD_ID, x: 0, y: 0, color: "#000000", user_id: "user-1", created_at: "t" } }]);
    const svc = service();
    await svc.placePixel(0, 0, "#000000");
    expect(fakeFrom.insert).not.toHaveBeenCalled();
  });
});
