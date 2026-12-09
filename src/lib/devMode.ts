/**
 * Local development mode fallback.
 *
 * Used when no Supabase credentials are configured. Pixel state is persisted
 * in the browser's localStorage and changes are broadcast to other tabs
 * through the window `storage` event plus an in-memory EventTarget. This lets
 * you develop and test the full interaction flow (placement, cooldown,
 * refresh persistence, cross-tab "multiplayer") without a Supabase project.
 *
 * This is a development simulation only. It is never presented to users as
 * real multiplayer, and a banner is rendered whenever the app runs in this
 * mode.
 */

import type {
  Pixel,
  PlacementResult,
  UserStats,
  ActivityEvent,
  Challenge,
  WorldSnapshot,
} from "./types";
import {
  normaliseColor,
  gridKey,
  DEFAULT_COOLDOWN_SECONDS,
  DEFAULT_WORLD_ID,
} from "./utils";

const PIXELS_KEY = "tw:pixels";
const LAST_PLACED_KEY = "tw:last_placed";
const GUEST_ID_KEY = "tw:guest_id";
const USERNAME_KEY = "tw:username";

type DevPixel = Pixel & { _v?: number }; // _v = monotonic write version (last-write-wins)

const COOLDOWN_SECONDS = DEFAULT_COOLDOWN_SECONDS;

function nowIso(): string {
  return new Date().toISOString();
}

function parsePixels(raw: string | null): Map<string, DevPixel> {
  const map = new Map<string, DevPixel>();
  if (!raw) return map;
  try {
    const arr = JSON.parse(raw) as DevPixel[];
    for (const p of arr) map.set(gridKey(p.x, p.y), p);
  } catch {
    // ignore corrupt storage
  }
  return map;
}

function savePixels(map: Map<string, DevPixel>): void {
  localStorage.setItem(PIXELS_KEY, JSON.stringify([...map.values()]));
}

let pixelMap = parsePixels(localStorage.getItem(PIXELS_KEY));
const pixelSubscribers = new Set<(pixel: DevPixel) => void>();
const activitySubscribers = new Set<(event: ActivityEvent) => void>();
const statsSubscribers = new Set<(stats: UserStats) => void>();
let lastPlacedAt: number | null = null;
try {
  const raw = localStorage.getItem(LAST_PLACED_KEY);
  lastPlacedAt = raw ? Number(raw) : null;
} catch {
  lastPlacedAt = null;
}
let guestId: string = localStorage.getItem(GUEST_ID_KEY) ?? `dev-${crypto.randomUUID()}`;
try {
  if (!localStorage.getItem(GUEST_ID_KEY)) localStorage.setItem(GUEST_ID_KEY, guestId);
} catch {
  /* storage unavailable */
}

/**
 * Test-only reset: clears all in-memory and persisted dev-mode state so tests
 * are isolated from one another.
 */
export function resetDevModeState(): void {
  pixelMap.clear();
  savePixels(pixelMap);
  lastPlacedAt = null;
  try {
    localStorage.removeItem(LAST_PLACED_KEY);
    localStorage.removeItem(GUEST_ID_KEY);
    localStorage.removeItem(USERNAME_KEY);
    localStorage.removeItem(PIXELS_KEY);
    localStorage.removeItem("tw:write_version");
  } catch {
    /* storage unavailable */
  }
  writeVersion = 0;
  guestId = `dev-${crypto.randomUUID()}`;
  try {
    localStorage.setItem(GUEST_ID_KEY, guestId);
  } catch {
    /* storage unavailable */
  }
}

let writeVersion = 0;
try {
  const raw = localStorage.getItem("tw:write_version");
  writeVersion = raw ? Number(raw) : 0;
} catch {
  writeVersion = 0;
}

function statsFor(userId: string): UserStats {
  let total = 0;
  let last: string | null = null;
  for (const p of pixelMap.values()) {
    if (p.userId === userId) {
      total += 1;
      if (!last || p.placedAt > last) last = p.placedAt;
    }
  }
  return {
    userId,
    totalPixels: total,
    lastPlacedAt: last,
    updatedAt: last ?? nowIso(),
  };
}

function activityForPixel(p: DevPixel, username: string | null): ActivityEvent {
  return {
    id: `dev-${p.id}`,
    worldId: p.worldId,
    pixelId: p.id,
    userId: p.userId,
    action: "placed",
    createdAt: p.placedAt,
    username,
    color: p.color,
    x: p.x,
    y: p.y,
  };
}

function notifyPixel(p: DevPixel): void {
  for (const cb of pixelSubscribers) cb(p);
}

function notifyActivity(event: ActivityEvent): void {
  for (const cb of activitySubscribers) cb(event);
}

function notifyStats(userId: string): void {
  for (const cb of statsSubscribers) cb(statsFor(userId));
}

/**
 * Create the dev-mode world service. All methods mirror the real service
 * interface but operate on localStorage.
 */
export function createDevModeWorldService(worldId: string = DEFAULT_WORLD_ID) {
  const guestUsername = localStorage.getItem(USERNAME_KEY) || null;

  function cooldownReady(): { ready: boolean; remainingSeconds: number } {
    if (!lastPlacedAt) return { ready: true, remainingSeconds: 0 };
    const elapsed = (Date.now() - lastPlacedAt) / 1000;
    const remaining = Math.ceil(COOLDOWN_SECONDS - elapsed);
    return { ready: remaining <= 0, remainingSeconds: Math.max(0, remaining) };
  }

  async function fetchPixels(): Promise<Pixel[]> {
    return Promise.resolve([...pixelMap.values()]);
  }

  async function placePixel(
    x: number,
    y: number,
    color: string,
  ): Promise<PlacementResult> {
    const normalised = normaliseColor(color);
    if (!normalised) {
      return { ok: false, error: "invalid", message: "Invalid colour." };
    }
    const ready = cooldownReady();
    if (!ready.ready) {
      return {
        ok: false,
        error: "cooldown",
        message: `Please wait ${ready.remainingSeconds}s before placing another pixel.`,
        retryAfter: ready.remainingSeconds,
      };
    }

    lastPlacedAt = Date.now();
    try {
      localStorage.setItem(LAST_PLACED_KEY, String(lastPlacedAt));
    } catch {
      /* storage unavailable */
    }

    const pixel: DevPixel = {
      id: crypto.randomUUID(),
      worldId,
      x,
      y,
      color: normalised,
      userId: guestId,
      placedAt: nowIso(),
      _v: ++writeVersion,
    };

    pixelMap.set(gridKey(x, y), pixel);
    savePixels(pixelMap);

    try {
      localStorage.setItem("tw:write_version", String(writeVersion));
    } catch {
      /* storage unavailable */
    }

    notifyPixel(pixel);
    notifyStats(guestId);
    notifyActivity(activityForPixel(pixel, guestUsername));

    return { ok: true, pixel };
  }

  async function fetchStats(userId: string): Promise<UserStats> {
    return Promise.resolve(statsFor(userId));
  }

  async function fetchActivity(limit = 50): Promise<ActivityEvent[]> {
    // Rebuild activity from pixels sorted by placedAt (dev approximation).
    const events: ActivityEvent[] = [];
    for (const p of pixelMap.values()) {
      events.push(activityForPixel(p, guestUsername));
    }
    events.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
    return Promise.resolve(events.slice(0, limit));
  }

  async function fetchLeaderboard(limit = 20) {
    const counts = new Map<string, { userId: string; total: number; lastPlacedAt: string | null }>();
    for (const p of pixelMap.values()) {
      if (!p.userId) continue;
      const cur = counts.get(p.userId) ?? { userId: p.userId, total: 0, lastPlacedAt: null };
      cur.total += 1;
      if (!cur.lastPlacedAt || p.placedAt > cur.lastPlacedAt) cur.lastPlacedAt = p.placedAt;
      counts.set(p.userId, cur);
    }
    return Promise.resolve(
      [...counts.values()]
        .sort((a, b) => b.total - a.total)
        .slice(0, limit),
    );
  }

  async function createSnapshot(): Promise<WorldSnapshot> {
    const snapshotData: Record<string, string> = {};
    for (const [key, p] of pixelMap) snapshotData[key] = p.color;
    const snapshot: WorldSnapshot = {
      id: `snap-${crypto.randomUUID()}`,
      worldId,
      snapshotData,
      pixelCount: pixelMap.size,
      createdAt: nowIso(),
    };
    try {
      const key = `tw:snapshot:${snapshot.id}`;
      const previous = JSON.parse(localStorage.getItem(key) || "[]");
      previous.unshift(snapshot);
      localStorage.setItem(key, JSON.stringify(previous.slice(0, 50)));
    } catch {
      /* storage unavailable */
    }
    return Promise.resolve(snapshot);
  }

  async function fetchSnapshots(): Promise<WorldSnapshot[]> {
    try {
      const all = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith("tw:snapshot:")) {
          all.push(...JSON.parse(localStorage.getItem(key) || "[]"));
        }
      }
      all.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      return Promise.resolve(all);
    } catch {
      return Promise.resolve([]);
    }
  }

  async function fetchChallenges(): Promise<Challenge[]> {
    return Promise.resolve([
      {
        id: "chal-1",
        title: "Build a tree",
        description: "Place pixels to grow a tree somewhere in the world.",
        startsAt: "2026-01-01T00:00:00Z",
        endsAt: "2099-12-31T23:59:59Z",
        status: "active",
      },
      {
        id: "chal-2",
        title: "Smiley face",
        description: "Create a classic yellow smiley face.",
        startsAt: "2026-01-01T00:00:00Z",
        endsAt: "2099-12-31T23:59:59Z",
        status: "active",
      },
      {
        id: "chal-3",
        title: "Five-colour build",
        description: "Build something using only five colours.",
        startsAt: "2026-01-01T00:00:00Z",
        endsAt: "2099-12-31T23:59:59Z",
        status: "active",
      },
    ]);
  }

  // Cross-tab "realtime": localStorage writes dispatch a storage event in other tabs.
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("storage", (event) => {
      if (event.key === PIXELS_KEY && event.newValue) {
        const next = parsePixels(event.newValue);
        // Apply only newly added / changed pixels (last-write-wins).
        for (const [key, p] of next) {
          const current = pixelMap.get(key);
          if (!current || p._v !== undefined && current._v !== undefined && p._v > current._v) {
            pixelMap.set(key, p);
            notifyPixel(p);
          }
        }
        pixelMap = next;
        savePixels(pixelMap);
      }
      if (event.key === LAST_PLACED_KEY && event.newValue) {
        lastPlacedAt = Number(event.newValue);
      }
    });
  }

  return {
    worldId,
    isDev: true,
    guestId,
    guestUsername,
    setGuestUsername: (name: string) => {
      localStorage.setItem(USERNAME_KEY, name);
    },
    fetchPixels,
    placePixel,
    fetchStats,
    fetchActivity,
    fetchLeaderboard,
    createSnapshot,
    fetchSnapshots,
    fetchChallenges,
    cooldownReady,
    subscribePixels: (cb: (pixel: DevPixel) => void) => {
      pixelSubscribers.add(cb);
      return () => pixelSubscribers.delete(cb);
    },
    subscribeActivity: (cb: (event: ActivityEvent) => void) => {
      activitySubscribers.add(cb);
      return () => activitySubscribers.delete(cb);
    },
    subscribeStats: (_userId: string, cb: (stats: UserStats) => void) => {
      statsSubscribers.add(cb);
      return () => statsSubscribers.delete(cb);
    },
    connection: { status: "dev" as const },
  };
}
