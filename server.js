import "dotenv/config";
import { createApp } from "./src/app.js";
import { loadConfig } from "./src/config/env.js";

const { port } = loadConfig();
const app = createApp();

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`HookFlow API listening on port ${port}`);
});

function shutdown(signal) {
  console.log(`${signal} received; closing HTTP server`);
  server.close((error) => {
    if (error) {
      console.error("Error while closing HTTP server", error);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
