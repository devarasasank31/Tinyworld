/**
 * Pixel world state: initial load + realtime subscription.
 *
 * Pixel data lives in a mutable ref so realtime updates can redraw the canvas
 * without React re-rendering the whole grid. A version counter bumps whenever
 * the map changes so UI that depends on counts (stats, activity) can re-render
 * cheaply.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import type { Pixel } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useWorldService } from "@/hooks/useWorldService";

export function usePixels() {
  const { userId } = useAuth();
  const service = useWorldService();
  const [version, setVersion] = useState(0);
  const pixelsRef = useRef<Map<string, Pixel>>(new Map());
  const loadedRef = useRef(false);

  const setPixels = useCallback((pixels: Pixel[]) => {
    const map = new Map<string, Pixel>();
    for (const p of pixels) map.set(`${p.x},${p.y}`, p);
    pixelsRef.current = map;
    setVersion((v) => v + 1);
    loadedRef.current = true;
  }, []);

  const applyPixel = useCallback((pixel: Pixel) => {
    const map = pixelsRef.current;
    const key = `${pixel.x},${pixel.y}`;
    const before = map.get(key);
    if (before && before.id === pixel.id) return; // dedupe: same placement echo
    map.set(key, pixel);
    pixelsRef.current = map;
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (loadedRef.current) return;
    service.fetchPixels().then(setPixels).catch((err: unknown) => {
      console.error("Failed to load pixels", err);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const unsub = service.subscribePixels(applyPixel);
    return unsub;
  }, [service]);

  return {
    pixels: pixelsRef.current,
    version,
    pixelCount: pixelsRef.current.size,
    service,
    userId,
  };
}
