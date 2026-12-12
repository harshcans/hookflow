import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import healthRoutes from "./routes/health.routes.js";

export function createApp() {
  const app = express();
  const allowedOrigins = process.env.CORS_ORIGIN
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) ?? false;
  const rateLimitMax = Number.parseInt(process.env.API_RATE_LIMIT_MAX ?? "120", 10);

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: allowedOrigins }));
  app.use((request, response, next) => {
    request.id = randomUUID();
    response.setHeader("X-Request-Id", request.id);
    next();
  });
  app.use(express.json({ limit: "1mb" }));
  morgan.token("request-id", (request) => request.id);
  app.use(morgan(":request-id :method :url :status :response-time ms"));
  app.use(rateLimit({
    windowMs: 60_000,
    limit: rateLimitMax,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }));

  app.use(healthRoutes);

  app.use((_request, response) => {
    response.status(404).json({ error: "Route not found" });
  });

  app.use((error, _request, response, _next) => {
    if (error.type === "entity.parse.failed") {
      return response.status(400).json({ error: "Invalid JSON request body" });
    }
    if (error.type === "entity.too.large") {
      return response.status(413).json({ error: "Request body exceeds the 1 MB limit" });
    }

    console.error("Unhandled request error", error);
    const status = error.status ?? 500;
    response.status(status).json({
      error: status < 500 ? "Request could not be processed" : "Internal server error",
    });
  });

  return app;
}
