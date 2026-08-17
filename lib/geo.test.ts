import { describe, it, expect } from "vitest";
import { haversineMeters, formatDistance, paginate } from "./geo";

describe("haversineMeters", () => {
  it("returns ~0 for identical points", () => {
    expect(haversineMeters(22.8158, 89.5657, 22.8158, 89.5657)).toBeCloseTo(0, 3);
  });

  it("is symmetric", () => {
    const a = haversineMeters(22.8158, 89.5657, 22.82, 89.57);
    const b = haversineMeters(22.82, 89.57, 22.8158, 89.5657);
    expect(a).toBeCloseTo(b, 6);
  });

  it("matches a known distance within a small tolerance", () => {
    // Roughly 1 degree of latitude ≈ 111.32 km at the equator.
    const meters = haversineMeters(0, 0, 1, 0);
    expect(meters).toBeGreaterThan(110000);
    expect(meters).toBeLessThan(112000);
  });

  it("increases monotonically with actual separation", () => {
    const near = haversineMeters(22.8158, 89.5657, 22.816, 89.5659);
    const far = haversineMeters(22.8158, 89.5657, 22.9, 89.7);
    expect(far).toBeGreaterThan(near);
  });
});

describe("formatDistance", () => {
  it("rounds sub-km distances to whole meters, no false precision", () => {
    expect(formatDistance(82.384928)).toBe("82 m away");
    expect(formatDistance(999.6)).toBe("1000 m away");
  });

  it("switches to km with one decimal place at 1000m and above", () => {
    expect(formatDistance(1000)).toBe("1.0 km away");
    expect(formatDistance(2500)).toBe("2.5 km away");
  });

  it("rounds the smallest distances down to 0 m, not negative or blank", () => {
    expect(formatDistance(0.4)).toBe("0 m away");
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 45 }, (_, i) => i); // [0, 1, ..., 44]

  it("returns the first page by default page size", () => {
    expect(paginate(items, 1, 20)).toEqual(items.slice(0, 20));
  });

  it("returns the correct slice for a middle page", () => {
    expect(paginate(items, 2, 20)).toEqual(items.slice(20, 40));
  });

  it("returns a partial final page", () => {
    expect(paginate(items, 3, 20)).toEqual(items.slice(40, 45));
  });

  it("returns an empty array for a page past the end", () => {
    expect(paginate(items, 4, 20)).toEqual([]);
  });

  it("clamps page numbers below 1 to page 1", () => {
    expect(paginate(items, 0, 20)).toEqual(items.slice(0, 20));
    expect(paginate(items, -5, 20)).toEqual(items.slice(0, 20));
  });

  it("handles an empty input array", () => {
    expect(paginate([], 1, 20)).toEqual([]);
  });
});
