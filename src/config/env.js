import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  HTTP_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  HTTP_HEADERS_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  HTTP_KEEP_ALIVE_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
  HTTP_SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(120_000).default(10_000),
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
  API_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(100_000).default(120),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1_000).max(86_400_000).default(60_000),
  JSON_BODY_LIMIT_BYTES: z.coerce.number().int().min(1_024).max(10_485_760).default(1_048_576),
}).superRefine((settings, context) => {
  if (settings.HTTP_HEADERS_TIMEOUT_MS > settings.HTTP_REQUEST_TIMEOUT_MS) {
    context.addIssue({
      code: "custom",
      path: ["HTTP_HEADERS_TIMEOUT_MS"],
      message: "Must not exceed HTTP_REQUEST_TIMEOUT_MS",
    });
  }
});

export function loadConfig(environment = process.env) {
  const parsed = environmentSchema.parse(environment);
  const allowedOrigins = parsed.CORS_ORIGIN
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) ?? [];
  const uniqueAllowedOrigins = [...new Set(allowedOrigins)];

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    httpRequestTimeoutMs: parsed.HTTP_REQUEST_TIMEOUT_MS,
    httpHeadersTimeoutMs: parsed.HTTP_HEADERS_TIMEOUT_MS,
    httpKeepAliveTimeoutMs: parsed.HTTP_KEEP_ALIVE_TIMEOUT_MS,
    httpShutdownTimeoutMs: parsed.HTTP_SHUTDOWN_TIMEOUT_MS,
    trustProxyHops: parsed.TRUST_PROXY_HOPS,
    allowedOrigins: uniqueAllowedOrigins,
    rateLimitMax: parsed.API_RATE_LIMIT_MAX,
    rateLimitWindowMs: parsed.API_RATE_LIMIT_WINDOW_MS,
    jsonBodyLimitBytes: parsed.JSON_BODY_LIMIT_BYTES,
  };
}
