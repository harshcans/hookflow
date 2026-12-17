import { createServer } from "node:http";
import { describe, expect, it } from "@jest/globals";
import { listenHttpServer } from "../src/server/listen.js";

describe("listenHttpServer", () => {
  it("reports a clear bind error when the port is already occupied", async () => {
    const occupiedServer = createServer();
    await listenHttpServer(occupiedServer, 0, "127.0.0.1");
    const { port } = occupiedServer.address();
    const contender = createServer();

    try {
      await expect(listenHttpServer(contender, port, "127.0.0.1"))
        .rejects.toMatchObject({ code: "EADDRINUSE" });
    } finally {
      await new Promise((resolve) => occupiedServer.close(resolve));
    }
  });
});
