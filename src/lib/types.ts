/**
 * Shared application types.
 *
 * These describe the domain model used by the frontend. Database rows coming
 * from Supabase are mapped into these shapes at the service layer so the rest
 * of the app never depends on Supabase's own row types.
 */

import type { HexColor } from "./utils";

export type PixelId = string;
export type UserId = string;
export type WorldId = string;

export interface Pixel {
  id: PixelId;
  worldId: WorldId;
  x: number;
  y: number;
  color: HexColor;
  userId: UserId | null;
  placedAt: string; // ISO-8601 timestamp
}

export type PlacementErrorCode = "cooldown" | "invalid" | "unauthorized" | "network" | "unknown";

export interface PlacementSuccess {
  ok: true;
  pixel: Pixel;
  retryAfter?: never;
}

export interface PlacementFailure {
  ok: false;
  error: PlacementErrorCode;
  message: string;
  retryAfter?: number; // seconds remaining, only for cooldown
}

export type PlacementResult = PlacementSuccess | PlacementFailure;

export interface UserStats {
  userId: UserId;
  totalPixels: number;
  lastPlacedAt: string | null;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  worldId: WorldId;
  pixelId: PixelId;
  userId: UserId | null;
  action: "placed";
  createdAt: string;
  username: string | null;
  color: HexColor | null;
  x: number | null;
  y: number | null;
}

export interface WorldSnapshot {
  id: string;
  worldId: WorldId;
  snapshotData: Record<string, HexColor>; // keyed as "x,y"
  pixelCount: number;
  createdAt: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  status: "upcoming" | "active" | "ended";
}

export interface Profile {
  id: UserId;
  username: string | null;
  avatarUrl: string | null;
  isGuest: boolean;
  createdAt: string;
}

export interface ViewportState {
  offsetX: number; // grid-space x of the canvas origin
  offsetY: number; // grid-space y of the canvas origin
  zoom: number;
}

export interface ConnectionState {
  status: "connected" | "connecting" | "disconnected" | "dev";
}

export interface PlacementCooldown {
  remainingSeconds: number;
  ready: boolean;
}
