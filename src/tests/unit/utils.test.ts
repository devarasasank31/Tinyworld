import { describe, expect, it } from "vitest";
import {
  normaliseColor,
  isValidColor,
  isValidCoordinate,
  gridKey,
  parseGridKey,
} from "@/lib/utils";

describe("normaliseColor", () => {
  it("keeps valid 6-digit hex lowercased", () => {
    expect(normaliseColor("#FF00AA")).toBe("#ff00aa");
  });
  it("expands 3-digit hex", () => {
    expect(normaliseColor("#F0A")).toBe("#ff00aa");
  });
  it("rejects invalid colours", () => {
    expect(normaliseColor("red")).toBeNull();
    expect(normaliseColor("#gggggg")).toBeNull();
    expect(normaliseColor("#12")).toBeNull();
  });
});

describe("isValidColor", () => {
  it("accepts #RRGGBB strings", () => {
    expect(isValidColor("#3b82f6")).toBe(true);
  });
  it("rejects everything else", () => {
    expect(isValidColor(null)).toBe(false);
    expect(isValidColor(undefined)).toBe(false);
    expect(isValidColor("")).toBe(false);
  });
});

describe("isValidCoordinate", () => {
  it("accepts integers in range", () => {
    expect(isValidCoordinate(0, 0, 256)).toBe(true);
    expect(isValidCoordinate(255, 0, 256)).toBe(true);
  });
  it("rejects out of range, non-integers and non-numbers", () => {
    expect(isValidCoordinate(256, 0, 256)).toBe(false);
    expect(isValidCoordinate(-1, 0, 256)).toBe(false);
    expect(isValidCoordinate(10.5, 0, 256)).toBe(false);
    expect(isValidCoordinate("10", 0, 256)).toBe(false);
  });
});

describe("gridKey / parseGridKey", () => {
  it("round-trips coordinates", () => {
    for (let x = 0; x < 256; x += 17) {
      for (let y = 0; y < 256; y += 31) {
        expect(parseGridKey(gridKey(x, y))).toEqual({ x, y });
      }
    }
  });
});
