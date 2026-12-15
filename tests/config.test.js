import { describe, expect, it } from "@jest/globals";
import { loadConfig } from "../src/config/env.js";

describe("loadConfig", () => {
  it("uses safe development defaults", () => {
    expect(loadConfig({})).toEqual({
      nodeEnv: "development",
      port: 3000,
      trustProxyHops: 0,
      allowedOrigins: [],
      rateLimitMax: 120,
      rateLimitWindowMs: 60_000,
      jsonBodyLimitBytes: 1_048_576,
    });
  });

  it("parses valid values and normalizes allowed origins", () => {
    expect(loadConfig({
      NODE_ENV: "production",
      PORT: "8080",
      TRUST_PROXY_HOPS: "1",
      CORS_ORIGIN: "https://app.example.com, https://admin.example.com ",
      API_RATE_LIMIT_MAX: "50",
      API_RATE_LIMIT_WINDOW_MS: "30000",
    })).toEqual({
      nodeEnv: "production",
      port: 8080,
      trustProxyHops: 1,
      allowedOrigins: ["https://app.example.com", "https://admin.example.com"],
      rateLimitMax: 50,
      rateLimitWindowMs: 30_000,
      jsonBodyLimitBytes: 1_048_576,
    });
  });

  it("rejects invalid ports and rate limits", () => {
    expect(() => loadConfig({ PORT: "70000" })).toThrow();
    expect(() => loadConfig({ TRUST_PROXY_HOPS: "6" })).toThrow();
    expect(() => loadConfig({ API_RATE_LIMIT_MAX: "0" })).toThrow();
    expect(() => loadConfig({ API_RATE_LIMIT_WINDOW_MS: "500" })).toThrow();
    expect(() => loadConfig({ JSON_BODY_LIMIT_BYTES: "999" })).toThrow();
    expect(() => loadConfig({ CORS_ORIGIN: "ftp://app.example.com" })).toThrow();
    expect(() => loadConfig({ CORS_ORIGIN: "https://app.example.com/private" })).toThrow();
  });
});
