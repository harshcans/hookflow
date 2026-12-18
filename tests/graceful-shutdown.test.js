import { createServer } from "node:http";
import { describe, expect, it, jest } from "@jest/globals";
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

  it("force-closes connections when graceful shutdown exceeds its deadline", async () => {
    const server = {
      close: () => {},
      closeIdleConnections: () => {},
      closeAllConnections: jest.fn(),
    };

    await expect(closeHttpServer(server, 20))
      .rejects.toThrow("HTTP server did not close within 20 ms");
    expect(server.closeAllConnections).toHaveBeenCalledTimes(1);
  });
});
