import { createServer } from "node:http";

export function createHttpServer(app, config) {
  const server = createServer(app);
  server.requestTimeout = config.httpRequestTimeoutMs;
  server.headersTimeout = config.httpHeadersTimeoutMs;
  server.keepAliveTimeout = config.httpKeepAliveTimeoutMs;
  return server;
}
