/**
 * Small, dependency-free utilities.
 */

export function cn(...classes: (string | false | undefined | null)[]): string {
  return classes.filter(Boolean).join(" ");
}

const HEX6 = /^#([0-9a-fA-F]{6})$/;
const HEX3 = /^#([0-9a-fA-F]{3})$/;

/** Normalise a colour string to #RRGGBB. Returns null for invalid input. */
export function normaliseColor(color: string): HexColor | null {
  if (typeof color !== "string") return null;
  const m6 = color.match(HEX6);
  if (m6) return `#${m6[1].toLowerCase()}`;
  const m3 = color.match(HEX3);
  if (m3) {
    return `#${m3[1][0]}${m3[1][0]}${m3[1][1]}${m3[1][1]}${m3[1][2]}${m3[1][2]}`.toLowerCase();
  }
  return null;
}

export function isValidColor(color: unknown): color is HexColor {
  return normaliseColor(String(color ?? "")) !== null;
}

/**
 * Validate that a grid coordinate is a finite integer within [min, max).
 */
export function isValidCoordinate(
  value: unknown,
  min: number,
  max: number,
): value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  if (!Number.isInteger(value)) return false;
  return value >= min && value < max;
}

export function gridKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseGridKey(key: string): { x: number; y: number } {
  const [x, y] = key.split(",").map(Number);
  return { x, y };
}

export function formatTimeAgo(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function debounce<Args extends unknown[]>(
  func: (...args: Args) => void,
  waitMs: number,
): ((...args: Args) => void) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      func(...args);
      timer = null;
    }, waitMs);
  };
}

export const DEFAULT_COOLDOWN_SECONDS = 30;
export const DEFAULT_GRID_WIDTH = 256;
export const DEFAULT_GRID_HEIGHT = 256;
export const DEFAULT_CELL_SIZE = 4;
export const DEFAULT_WORLD_ID = "00000000-0000-0000-0000-000000000001";
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 8;
export const DEFAULT_ZOOM = 1.5;

export type HexColor = string;
