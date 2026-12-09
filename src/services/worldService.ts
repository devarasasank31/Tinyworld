/**
 * World service interface.
 *
 * The application depends on this interface, not on Supabase directly. When
 * Supabase credentials are configured the Supabase implementation is used;
 * otherwise a local development implementation (browser storage) is used.
 * The dev mode is clearly labelled and never presented as production
 * multiplayer.
 */

import type {
  Pixel,
  PlacementResult,
  UserStats,
  ActivityEvent,
  WorldSnapshot,
  Challenge,
  ConnectionState,
} from "@/lib/types";

export interface WorldService {
  readonly worldId: string;
  readonly isDev: boolean;
  readonly guestId: string;
  readonly guestUsername: string | null;
  setGuestUsername(name: string): void;

  fetchPixels(): Promise<Pixel[]>;
  placePixel(x: number, y: number, color: string): Promise<PlacementResult>;
  fetchStats(userId: string): Promise<UserStats>;
  fetchActivity(limit?: number): Promise<ActivityEvent[]>;
  fetchLeaderboard(limit?: number): Promise<Array<{ userId: string; total: number; lastPlacedAt: string | null }>>;
  createSnapshot(): Promise<WorldSnapshot>;
  fetchSnapshots(): Promise<WorldSnapshot[]>;
  fetchChallenges(): Promise<Challenge[]>;

  subscribePixels(cb: (pixel: Pixel) => void): () => void;
  subscribeActivity(cb: (event: ActivityEvent) => void): () => void;
  subscribeStats(userId: string, cb: (stats: UserStats) => void): () => void;

  readonly connection: ConnectionState;
}
