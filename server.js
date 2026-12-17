import "dotenv/config";
import { createApp } from "./src/app.js";
import { loadConfig } from "./src/config/env.js";
import { closeHttpServer } from "./src/server/graceful-shutdown.js";
import { createHttpServer } from "./src/server/http-server.js";

const config = loadConfig();
const { port } = config;
const app = createApp();
const server = createHttpServer(app, config);
let shutdownPromise;

server.listen(port, "0.0.0.0", () => {
  console.log(`HookFlow API listening on port ${port}`);
});

function shutdown(signal) {
  if (shutdownPromise) {
    server.closeAllConnections?.();
    return;
  }

  console.log(`${signal} received; closing HTTP server`);
  shutdownPromise = closeHttpServer(server).catch((error) => {
    console.error("Error while closing HTTP server", error);
    process.exitCode = 1;
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
