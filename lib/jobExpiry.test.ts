import { describe, it, expect } from "vitest";
import { isPastDeadline } from "./jobExpiry";

describe("isPastDeadline", () => {
  const now = new Date("2026-08-16T12:00:00.000Z");

  it("returns false when there's no deadline", () => {
    expect(isPastDeadline(null, now)).toBe(false);
    expect(isPastDeadline(undefined, now)).toBe(false);
  });

  it("returns true for a date-only deadline in the past", () => {
    expect(isPastDeadline("2026-08-01", now)).toBe(true);
  });

  it("returns false for a date-only deadline in the future", () => {
    expect(isPastDeadline("2026-09-01", now)).toBe(false);
  });

  it("returns false for a full ISO timestamp later the same day", () => {
    expect(isPastDeadline("2026-08-16T18:00:00.000Z", now)).toBe(false);
  });

  it("returns true for a full ISO timestamp earlier the same day", () => {
    expect(isPastDeadline("2026-08-16T06:00:00.000Z", now)).toBe(true);
  });

  it("treats an unparseable string as not expired, rather than throwing", () => {
    expect(isPastDeadline("not-a-date", now)).toBe(false);
  });
});
