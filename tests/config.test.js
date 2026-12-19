import { describe, expect, it } from "@jest/globals";
import { loadConfig } from "../src/config/env.js";

describe("loadConfig", () => {
  it("uses safe development defaults", () => {
    expect(loadConfig({})).toEqual({
      nodeEnv: "development",
      port: 3000,
      httpRequestTimeoutMs: 30_000,
      httpHeadersTimeoutMs: 15_000,
      httpKeepAliveTimeoutMs: 5_000,
      httpShutdownTimeoutMs: 10_000,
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
      HTTP_REQUEST_TIMEOUT_MS: "40000",
      HTTP_HEADERS_TIMEOUT_MS: "20000",
      HTTP_KEEP_ALIVE_TIMEOUT_MS: "6000",
      HTTP_SHUTDOWN_TIMEOUT_MS: "15000",
      TRUST_PROXY_HOPS: "1",
      CORS_ORIGIN: "https://app.example.com, https://admin.example.com ",
      API_RATE_LIMIT_MAX: "50",
      API_RATE_LIMIT_WINDOW_MS: "30000",
    })).toEqual({
      nodeEnv: "production",
      port: 8080,
      httpRequestTimeoutMs: 40_000,
      httpHeadersTimeoutMs: 20_000,
      httpKeepAliveTimeoutMs: 6_000,
      httpShutdownTimeoutMs: 15_000,
      trustProxyHops: 1,
      allowedOrigins: ["https://app.example.com", "https://admin.example.com"],
      rateLimitMax: 50,
      rateLimitWindowMs: 30_000,
      jsonBodyLimitBytes: 1_048_576,
    });
  });

  it("removes repeated origins from the allowlist", () => {
    const config = loadConfig({
      CORS_ORIGIN: "https://app.example.com, https://app.example.com",
    });

    expect(config.allowedOrigins).toEqual(["https://app.example.com"]);
  });

  it("rejects invalid ports and rate limits", () => {
    expect(() => loadConfig({ PORT: "70000" })).toThrow();
    expect(() => loadConfig({ HTTP_REQUEST_TIMEOUT_MS: "10000", HTTP_HEADERS_TIMEOUT_MS: "20000" })).toThrow();
    expect(() => loadConfig({ HTTP_SHUTDOWN_TIMEOUT_MS: "500" })).toThrow();
    expect(() => loadConfig({ TRUST_PROXY_HOPS: "6" })).toThrow();
    expect(() => loadConfig({ API_RATE_LIMIT_MAX: "0" })).toThrow();
    expect(() => loadConfig({ API_RATE_LIMIT_MAX: "100001" })).toThrow();
    expect(() => loadConfig({ API_RATE_LIMIT_WINDOW_MS: "500" })).toThrow();
    expect(() => loadConfig({ JSON_BODY_LIMIT_BYTES: "999" })).toThrow();
    expect(() => loadConfig({ CORS_ORIGIN: "ftp://app.example.com" })).toThrow();
    expect(() => loadConfig({ CORS_ORIGIN: "https://app.example.com/private" })).toThrow();
  });
});
