import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  CORS_ORIGIN: z.string().optional().refine((value) => {
    if (!value) return true;

    return value.split(",").filter((origin) => origin.trim()).every((origin) => {
      try {
        const parsedOrigin = new URL(origin.trim());
        return ["http:", "https:"].includes(parsedOrigin.protocol)
          && parsedOrigin.pathname === "/"
          && !parsedOrigin.search
          && !parsedOrigin.hash
          && !parsedOrigin.username
          && !parsedOrigin.password;
      } catch {
        return false;
      }
    });
  }, "CORS origins must be valid HTTP or HTTPS origins without paths or credentials"),
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1_000).max(86_400_000).default(60_000),
  JSON_BODY_LIMIT_BYTES: z.coerce.number().int().min(1_024).max(10_485_760).default(1_048_576),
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
    trustProxyHops: parsed.TRUST_PROXY_HOPS,
    allowedOrigins,
    rateLimitMax: parsed.API_RATE_LIMIT_MAX,
    rateLimitWindowMs: parsed.API_RATE_LIMIT_WINDOW_MS,
    jsonBodyLimitBytes: parsed.JSON_BODY_LIMIT_BYTES,
  };
}
