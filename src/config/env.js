import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  CORS_ORIGIN: z.string().optional(),
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
});

export function loadConfig(environment = process.env) {
  const parsed = environmentSchema.parse(environment);
  const allowedOrigins = parsed.CORS_ORIGIN
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) ?? [];

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    allowedOrigins,
    rateLimitMax: parsed.API_RATE_LIMIT_MAX,
  };
}
