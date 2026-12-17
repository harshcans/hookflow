import { describe, expect, it } from "@jest/globals";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config/env.js";
import { createHttpServer } from "../src/server/http-server.js";

describe("createHttpServer", () => {
  it("applies the validated HTTP timeout settings", () => {
    const config = loadConfig({
      HTTP_REQUEST_TIMEOUT_MS: "40000",
      HTTP_HEADERS_TIMEOUT_MS: "20000",
      HTTP_KEEP_ALIVE_TIMEOUT_MS: "6000",
    });
    const server = createHttpServer(createApp(), config);

    expect(server.requestTimeout).toBe(40_000);
    expect(server.headersTimeout).toBe(20_000);
    expect(server.keepAliveTimeout).toBe(6_000);
    server.close();
  });
});
