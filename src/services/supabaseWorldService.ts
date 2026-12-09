/**
 * Supabase-backed implementation of WorldService.
 *
 * All writes go through trusted PostgreSQL functions (place_pixel,
 * create_world_snapshot) so the client can never bypass cooldowns, RLS, or
 * validation. Reads use ordinary Supabase queries; realtime uses the
 * postgres_changes broadcast on the pixels table.
 */

import { requireSupabase } from "@/lib/supabase";
import type {
  Pixel,
  PlacementResult,
  PlacementErrorCode,
  UserStats,
  ActivityEvent,
  WorldSnapshot,
  Challenge,
  ConnectionState,
} from "@/lib/types";
import { normaliseColor, isValidColor, DEFAULT_WORLD_ID } from "@/lib/utils";
import type { WorldService } from "./worldService";
import type { RealtimeChannel } from "@supabase/supabase-js";

const DEFAULT_LIMIT = 50;

function mapPixel(row: Record<string, unknown>): Pixel {
  return {
    id: String(row.id),
    worldId: String(row.world_id),
    x: Number(row.x),
    y: Number(row.y),
    color: String(row.color),
    userId: row.user_id == null ? null : String(row.user_id),
    placedAt: String(row.created_at),
  };
}

function mapStats(row: Record<string, unknown>): UserStats {
  return {
    userId: String(row.user_id),
    totalPixels: Number(row.total_pixels ?? 0),
    lastPlacedAt: row.last_placed_at ? String(row.last_placed_at) : null,
    updatedAt: String(row.updated_at ?? row.last_placed_at ?? ""),
  };
}

function mapActivity(row: Record<string, unknown>): ActivityEvent {
  return {
    id: row.id == null ? "" : String(row.id),
    worldId: row.world_id == null ? "" : String(row.world_id),
    pixelId: row.pixel_id == null ? "" : String(row.pixel_id),
    userId: row.user_id == null ? null : String(row.user_id),
    action: "placed",
    createdAt: row.created_at == null ? "" : String(row.created_at),
    username: row.username == null ? null : String(row.username),
    color: row.color == null ? null : String(row.color),
    x: row.x == null ? null : Number(row.x),
    y: row.y == null ? null : Number(row.y),
  };
}

export function createSupabaseWorldService(worldId: string = DEFAULT_WORLD_ID): WorldService {
  const client = requireSupabase();

  let connectionStatus: ConnectionState = { status: "connecting" };
  const connectionListeners = new Set<(status: ConnectionState) => void>();
  const notifyConnection = (status: ConnectionState) => {
    connectionStatus = status;
    for (const cb of connectionListeners) cb(status);
  };

  let channel: RealtimeChannel | null = null;
  let activityChannel: RealtimeChannel | null = null;
  const statsChannels = new Map<string, RealtimeChannel>();

  function subscribePixelsImpl(cb: (pixel: Pixel) => void): () => void {
    channel = client
      .channel(`world-pixels-${worldId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "pixels",
          filter: `world_id=eq.${worldId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          cb(mapPixel(payload.new));
        },
      )
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          notifyConnection({ status: "connected" });
        } else if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          notifyConnection({ status: "disconnected" });
        } else {
          notifyConnection({ status: "connecting" });
        }
      });

    return () => {
      if (channel) client.removeChannel(channel);
      channel = null;
      notifyConnection({ status: "disconnected" });
    };
  }

  function subscribeActivityImpl(cb: (event: ActivityEvent) => void): () => void {
    activityChannel = client
      .channel(`world-activity-${worldId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "pixel_events",
          filter: `world_id=eq.${worldId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          cb(mapActivity(payload.new));
        },
      )
      .subscribe(() => {
        // Activity channel is best-effort; connection state reported via pixel channel.
      });
    return () => {
      if (activityChannel) client.removeChannel(activityChannel);
      activityChannel = null;
    };
  }

  function subscribeStatsImpl(userId: string, cb: (stats: UserStats) => void): () => void {
    const ch = client
      .channel(`user-stats-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "user_stats",
          filter: `user_id=eq.${userId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          cb(mapStats(payload.new));
        },
      )
      .subscribe(() => {
        // best-effort
      });
    statsChannels.set(userId, ch);
    return () => {
      if (ch) client.removeChannel(ch);
      statsChannels.delete(userId);
    };
  }

  return {
    worldId,
    isDev: false,
    guestId: "",
    guestUsername: null,
    setGuestUsername: () => {
      // no-op in Supabase mode; display name lives in profiles
    },
    async fetchPixels(): Promise<Pixel[]> {
      const { data, error } = await client
        .from("pixels")
        .select("*")
        .eq("world_id", worldId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map(mapPixel);
    },
    async placePixel(x: number, y: number, color: string): Promise<PlacementResult> {
      const normalised = normaliseColor(color);
      if (!normalised || !isValidColor(normalised)) {
        return { ok: false, error: "invalid", message: "Invalid colour." };
      }

      const { data: authData } = await client.auth.getUser();
      const userId = authData.user?.id ?? null;
      if (!userId) {
        return { ok: false, error: "unauthorized", message: "Sign in to place pixels." };
      }

      const { data, error } = await client.rpc("place_pixel", {
        p_world_id: worldId,
        p_x: x,
        p_y: y,
        p_color: normalised,
        p_user_id: userId,
      });

      if (error) {
        return { ok: false, error: "network", message: error.message || "Placement failed." };
      }

      const result = data?.[0];
      if (!result || !(result as Record<string, unknown>).ok) {
        const record = result as Record<string, unknown> | undefined;
        return {
          ok: false,
          error: ((record?.error_code as PlacementErrorCode) || "unknown") as PlacementErrorCode,
          message: (record?.message as string) || "Placement was not accepted.",
          retryAfter: record?.retry_after ? Number(record.retry_after) : undefined,
        };
      }

      return {
        ok: true,
        pixel: mapPixel((result as Record<string, unknown>).pixel as Record<string, unknown>),
      };
    },
    async fetchStats(userId: string): Promise<UserStats> {
      const { data, error } = await client
        .from("user_stats")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return data ? mapStats(data as Record<string, unknown>) : { userId, totalPixels: 0, lastPlacedAt: null, updatedAt: "" };
    },
    async fetchActivity(limit = DEFAULT_LIMIT): Promise<ActivityEvent[]> {
      const { data, error } = await client
        .from("pixel_events")
        .select("*, pixels!inner (x, y, color)")
        .eq("world_id", worldId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []).map((row: Record<string, unknown>) => {
        const base = mapActivity(row);
        const pixelsRow = row.pixels as Record<string, unknown> | null;
        return {
          ...base,
          x: pixelsRow?.x ? Number(pixelsRow.x) : null,
          y: pixelsRow?.y ? Number(pixelsRow.y) : null,
          color: pixelsRow?.color ? String(pixelsRow.color) : null,
        };
      });
    },
    async fetchLeaderboard(limit = 20) {
      const { data, error } = await client
        .from("user_stats")
        .select("user_id, total_pixels, last_placed_at")
        .order("total_pixels", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []).map((row: Record<string, unknown>) => ({
        userId: String(row.user_id),
        total: Number(row.total_pixels ?? 0),
        lastPlacedAt: row.last_placed_at ? String(row.last_placed_at) : null,
      }));
    },
    async createSnapshot(): Promise<WorldSnapshot> {
      const { data, error } = await client.rpc("create_world_snapshot", {
        p_world_id: worldId,
      });
      if (error) throw error;
      return data?.[0] ?? data;
    },
    async fetchSnapshots(): Promise<WorldSnapshot[]> {
      const { data, error } = await client
        .from("world_snapshots")
        .select("*")
        .eq("world_id", worldId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        worldId: String(row.world_id),
        snapshotData: (row.snapshot_data as Record<string, string>) ?? {},
        pixelCount: Number(row.pixel_count ?? 0),
        createdAt: String(row.created_at),
      }));
    },
    async fetchChallenges(): Promise<Challenge[]> {
      const now = new Date().toISOString();
      const { data, error } = await client.from("challenges").select("*").order("starts_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        title: String(row.title),
        description: String(row.description),
        startsAt: String(row.starts_at),
        endsAt: String(row.ends_at),
        status: row.starts_at && String(row.starts_at) > now ? "upcoming" : row.ends_at && String(row.ends_at) < now ? "ended" : "active",
      }));
    },
    subscribePixels: subscribePixelsImpl,
    subscribeActivity: subscribeActivityImpl,
    subscribeStats: subscribeStatsImpl,
    get connection(): ConnectionState {
      return connectionStatus;
    },
  };
}
