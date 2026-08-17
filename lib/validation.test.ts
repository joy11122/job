import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
  reportSchema,
  nearbyQuerySchema,
} from "./validation";

describe("registerSchema", () => {
  it("accepts a valid seeker registration", () => {
    const result = registerSchema.safeParse({
      name: "Rafiul Islam",
      email: "rafiul@example.com",
      phone: "01712345678",
      password: "Demo1234!",
      role: "seeker",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = registerSchema.safeParse({
      name: "Rafiul Islam",
      email: "rafiul@example.com",
      password: "short",
      role: "seeker",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a phone number that isn't a valid BD mobile number", () => {
    const result = registerSchema.safeParse({
      name: "Rafiul Islam",
      email: "rafiul@example.com",
      phone: "12345",
      password: "Demo1234!",
      role: "seeker",
    });
    expect(result.success).toBe(false);
  });

  it("allows an empty phone (optional field)", () => {
    const result = registerSchema.safeParse({
      name: "Rafiul Islam",
      email: "rafiul@example.com",
      phone: "",
      password: "Demo1234!",
      role: "seeker",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid role", () => {
    const result = registerSchema.safeParse({
      name: "Rafiul Islam",
      email: "rafiul@example.com",
      password: "Demo1234!",
      role: "admin",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("rejects a malformed email", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "x" });
    expect(result.success).toBe(false);
  });
});

describe("reportSchema", () => {
  it("accepts a known reason with no details", () => {
    expect(reportSchema.safeParse({ reason: "scam" }).success).toBe(true);
  });

  it("rejects an unknown reason", () => {
    expect(reportSchema.safeParse({ reason: "not-a-real-reason" }).success).toBe(false);
  });

  it("rejects details over 500 characters", () => {
    const result = reportSchema.safeParse({
      reason: "spam",
      details: "x".repeat(501),
    });
    expect(result.success).toBe(false);
  });
});

describe("nearbyQuerySchema", () => {
  it("coerces string query params to numbers", () => {
    const result = nearbyQuerySchema.safeParse({ lat: "22.8158", lng: "89.5657" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.lat).toBe(22.8158);
      expect(result.data.lng).toBe(89.5657);
      expect(result.data.radius).toBe(100); // default
    }
  });

  it("rejects an out-of-range latitude", () => {
    const result = nearbyQuerySchema.safeParse({ lat: "200", lng: "89.5657" });
    expect(result.success).toBe(false);
  });

  it("rejects a radius above the 50km cap", () => {
    const result = nearbyQuerySchema.safeParse({
      lat: "22.8158",
      lng: "89.5657",
      radius: "60000",
    });
    expect(result.success).toBe(false);
  });
});
