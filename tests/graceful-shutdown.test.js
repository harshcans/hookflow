import { createServer } from "node:http";
import { describe, expect, it } from "@jest/globals";
import { closeHttpServer } from "../src/server/graceful-shutdown.js";

describe("closeHttpServer", () => {
  it("closes an HTTP server and reuses the same shutdown operation", async () => {
    const server = createServer((_request, response) => response.end("ok"));
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

    const firstShutdown = closeHttpServer(server);
    const secondShutdown = closeHttpServer(server);
    expect(secondShutdown).toBe(firstShutdown);

    await firstShutdown;
    expect(server.listening).toBe(false);
  });
});
