import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("GET /health", () => {
  it("returns the API health status", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "hookflow-api" });
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("supports an explicit liveness probe path", async () => {
    const response = await request(createApp()).get("/health/live");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "hookflow-api" });
  });

  it("supports HEAD checks without returning a response body", async () => {
    const response = await request(createApp()).head("/health/live");

    expect(response.status).toBe(200);
    expect(response.text).toBeUndefined();
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("unknown routes", () => {
  it("returns a JSON 404 response", async () => {
    const response = await request(createApp()).get("/missing");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Route not found", requestId: response.headers["x-request-id"] });
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("invalid request JSON", () => {
  it("returns a clear 400 response", async () => {
    const response = await request(createApp())
      .post("/health")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Invalid JSON request body",
      requestId: response.headers["x-request-id"],
    });
  });
});

describe("security headers", () => {
  it("hides Express details and sets Helmet headers", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
  });
});

describe("request IDs", () => {
  it("returns a generated request ID in the response headers", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("generates a different ID for each request", async () => {
    const app = createApp();
    const first = await request(app).get("/health");
    const second = await request(app).get("/health");

    expect(first.headers["x-request-id"]).not.toBe(second.headers["x-request-id"]);
  });
});

describe("oversized request JSON", () => {
  it("returns a clear 413 response", async () => {
    const largePayload = JSON.stringify({ data: "x".repeat(1024 * 1024) });
    const response = await request(createApp())
      .post("/health")
      .set("Content-Type", "application/json")
      .send(largePayload);

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      error: "Request body exceeds the configured size limit",
      requestId: response.headers["x-request-id"],
    });
  });

  it("uses the configured JSON body limit", async () => {
    const previousLimit = process.env.JSON_BODY_LIMIT_BYTES;
    process.env.JSON_BODY_LIMIT_BYTES = "1024";

    try {
      const payload = JSON.stringify({ data: "x".repeat(1_100) });
      const response = await request(createApp())
        .post("/health")
        .set("Content-Type", "application/json")
        .send(payload);

      expect(response.status).toBe(413);
    } finally {
      if (previousLimit === undefined) delete process.env.JSON_BODY_LIMIT_BYTES;
      else process.env.JSON_BODY_LIMIT_BYTES = previousLimit;
    }
  });
});

describe("CORS configuration", () => {
  it("trims spaces around configured allowed origins", async () => {
    const previousOrigins = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = "https://app.example.com, https://admin.example.com ";

    try {
      const response = await request(createApp())
        .get("/health")
        .set("Origin", "https://admin.example.com");

      expect(response.headers["access-control-allow-origin"]).toBe("https://admin.example.com");
    } finally {
      if (previousOrigins === undefined) {
        delete process.env.CORS_ORIGIN;
      } else {
        process.env.CORS_ORIGIN = previousOrigins;
      }
    }
  });

  it("does not allow origins outside the configured list", async () => {
    const previousOrigins = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = "https://app.example.com";

    try {
      const response = await request(createApp())
        .get("/health")
        .set("Origin", "https://untrusted.example.net");

      expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    } finally {
      if (previousOrigins === undefined) {
        delete process.env.CORS_ORIGIN;
      } else {
        process.env.CORS_ORIGIN = previousOrigins;
      }
    }
  });

  it("answers preflight requests for an allowed origin", async () => {
    const previousOrigins = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = "https://app.example.com";

    try {
      const response = await request(createApp())
        .options("/health")
        .set("Origin", "https://app.example.com")
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "authorization, content-type");

      expect(response.status).toBe(204);
      expect(response.headers["access-control-allow-origin"]).toBe("https://app.example.com");
      expect(response.headers["access-control-allow-methods"]).toContain("POST");
      expect(response.headers["access-control-allow-headers"]).toContain("authorization");
      expect(response.headers["access-control-allow-headers"]).toContain("content-type");
    } finally {
      if (previousOrigins === undefined) {
        delete process.env.CORS_ORIGIN;
      } else {
        process.env.CORS_ORIGIN = previousOrigins;
      }
    }
  });

  it("does not grant preflight access to an untrusted origin", async () => {
    const previousOrigins = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = "https://app.example.com";

    try {
      const response = await request(createApp())
        .options("/health")
        .set("Origin", "https://untrusted.example.net")
        .set("Access-Control-Request-Method", "POST");

      expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    } finally {
      if (previousOrigins === undefined) delete process.env.CORS_ORIGIN;
      else process.env.CORS_ORIGIN = previousOrigins;
    }
  });
});

describe("API rate limiting", () => {
  it("enforces the configured request limit", async () => {
    const previousLimit = process.env.API_RATE_LIMIT_MAX;
    process.env.API_RATE_LIMIT_MAX = "2";

    try {
      const app = createApp();
      await request(app).get("/missing");
      await request(app).get("/missing");
      const response = await request(app).get("/missing");

      expect(response.status).toBe(429);
      expect(response.body).toEqual({
        error: "Too many requests. Please try again later.",
        requestId: response.headers["x-request-id"],
      });
      expect(response.headers["ratelimit-policy"]).toBeDefined();
      expect(response.headers.ratelimit).toBeDefined();
    } finally {
      if (previousLimit === undefined) {
        delete process.env.API_RATE_LIMIT_MAX;
      } else {
        process.env.API_RATE_LIMIT_MAX = previousLimit;
      }
    }
  });

  it("uses trusted proxy client IPs when configured", async () => {
    const previousHops = process.env.TRUST_PROXY_HOPS;
    const previousLimit = process.env.API_RATE_LIMIT_MAX;
    process.env.TRUST_PROXY_HOPS = "1";
    process.env.API_RATE_LIMIT_MAX = "1";

    try {
      const app = createApp();
      const first = await request(app).get("/missing").set("X-Forwarded-For", "203.0.113.10");
      const second = await request(app).get("/missing").set("X-Forwarded-For", "198.51.100.20");

      expect(first.status).toBe(404);
      expect(second.status).toBe(404);
    } finally {
      if (previousHops === undefined) delete process.env.TRUST_PROXY_HOPS;
      else process.env.TRUST_PROXY_HOPS = previousHops;
      if (previousLimit === undefined) delete process.env.API_RATE_LIMIT_MAX;
      else process.env.API_RATE_LIMIT_MAX = previousLimit;
    }
  });

  it("keeps health checks available after a client reaches its limit", async () => {
    const previousLimit = process.env.API_RATE_LIMIT_MAX;
    process.env.API_RATE_LIMIT_MAX = "1";

    try {
      const app = createApp();
      await request(app).get("/missing");
      const limited = await request(app).get("/missing");
      const health = await request(app).get("/health");

      expect(limited.status).toBe(429);
      expect(health.status).toBe(200);
    } finally {
      if (previousLimit === undefined) {
        delete process.env.API_RATE_LIMIT_MAX;
      } else {
        process.env.API_RATE_LIMIT_MAX = previousLimit;
      }
    }
  });

  it("allows requests again after the configured window expires", async () => {
    const previousLimit = process.env.API_RATE_LIMIT_MAX;
    const previousWindow = process.env.API_RATE_LIMIT_WINDOW_MS;
    process.env.API_RATE_LIMIT_MAX = "1";
    process.env.API_RATE_LIMIT_WINDOW_MS = "1000";

    try {
      const app = createApp();
      const first = await request(app).get("/missing");
      const blocked = await request(app).get("/missing");
      await new Promise((resolve) => setTimeout(resolve, 1_100));
      const afterWindow = await request(app).get("/missing");

      expect(first.status).toBe(404);
      expect(blocked.status).toBe(429);
      expect(afterWindow.status).toBe(404);
    } finally {
      if (previousLimit === undefined) delete process.env.API_RATE_LIMIT_MAX;
      else process.env.API_RATE_LIMIT_MAX = previousLimit;
      if (previousWindow === undefined) delete process.env.API_RATE_LIMIT_WINDOW_MS;
      else process.env.API_RATE_LIMIT_WINDOW_MS = previousWindow;
    }
  });
});
