import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { loadConfig } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";

export function createApp() {
  const app = express();
  const config = loadConfig();

  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxyHops);
  app.use(helmet());
  app.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });
  app.use(cors({ origin: config.allowedOrigins.length > 0 ? config.allowedOrigins : false }));
  app.use((request, response, next) => {
    request.id = randomUUID();
    response.setHeader("X-Request-Id", request.id);
    next();
  });
  app.use(express.json({ limit: config.jsonBodyLimitBytes }));
  morgan.token("request-id", (request) => request.id);
  const logFormat = config.nodeEnv === "production"
    ? ':request-id :remote-addr :method :url :status :res[content-length] :response-time ms ":referrer" ":user-agent"'
    : ":request-id :method :url :status :response-time ms";
  app.use(morgan(logFormat));
  app.use(rateLimit({
    windowMs: config.rateLimitWindowMs,
    limit: config.rateLimitMax,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (request) => request.path === "/health",
    handler: (request, response) => {
      response.status(429).json({
        error: "Too many requests. Please try again later.",
        requestId: request.id,
      });
    },
  }));

  app.use(healthRoutes);

  app.use((request, response) => {
    response.status(404).json({ error: "Route not found", requestId: request.id });
  });

  app.use((error, request, response, _next) => {
    if (error.type === "entity.parse.failed") {
      return response.status(400).json({ error: "Invalid JSON request body", requestId: request.id });
    }
    if (error.type === "entity.too.large") {
      return response.status(413).json({ error: "Request body exceeds the configured size limit", requestId: request.id });
    }

    console.error("Unhandled request error", error);
    const status = error.status ?? 500;
    response.status(status).json({
      error: status < 500 ? "Request could not be processed" : "Internal server error",
      requestId: request.id,
    });
  });

  return app;
}
