# HookFlow

HookFlow is a backend project for accepting application events and delivering them to webhook endpoints. I’m building it as a modular Node.js service with an Express API, PostgreSQL, Prisma, Redis, and a separate background worker.

## What I have built so far

- Set up the project to use JavaScript ES modules on Node.js 24.
- Added an Express API entry point with basic security middleware and a health route.
- Added a separate worker entry point for future delivery jobs.
- Aligned Prisma CLI and client on stable Prisma 7, with the PostgreSQL adapter and `pg` driver.
- Added example environment settings and local PostgreSQL/Redis services with Docker Compose.

The event, authentication, database schema, queue, delivery, retry, and dead-letter features are still planned work. I’ll implement and verify them in small learning milestones.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set local secrets. Do not commit `.env`.
3. Start PostgreSQL and Redis with `docker compose up -d postgres redis`.
4. Start the API with `npm run dev`.
5. Check `http://localhost:3000/health`; the expected response is `{"status":"ok","service":"hookflow-api"}`.

The same process liveness check is available at `/health/live` for hosting probes. It confirms the API process responds; it does not check PostgreSQL or Redis readiness yet.

The worker entry point can be run with `npm run worker`, but it does not process jobs yet. The Prisma schema and migrations will be added in the database milestone.

## API configuration

The API validates its settings at startup. The main options in `.env.example` are:

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Port used by the API server | `3000` |
| `HTTP_REQUEST_TIMEOUT_MS` | Maximum time allowed for a complete request | `30000` |
| `HTTP_HEADERS_TIMEOUT_MS` | Maximum time allowed to receive request headers; keep this at or below the request timeout | `15000` |
| `HTTP_KEEP_ALIVE_TIMEOUT_MS` | How long an idle keep-alive connection stays open | `5000` |
| `HTTP_SHUTDOWN_TIMEOUT_MS` | Time to wait for graceful shutdown before closing active connections | `10000` |
| `TRUST_PROXY_HOPS` | Number of trusted proxy hops, used to read the client IP safely behind a known proxy | `0` |
| `CORS_ORIGIN` | Comma-separated HTTP or HTTPS origins allowed to read API responses in browsers | unset |
| `API_RATE_LIMIT_MAX` | Requests allowed from one client IP during the configured window (maximum `100000`) | `120` |
| `API_RATE_LIMIT_WINDOW_MS` | Rate-limit window duration in milliseconds | `60000` |
| `JSON_BODY_LIMIT_BYTES` | Maximum size of a JSON request body | `1048576` |

Only set `TRUST_PROXY_HOPS` to match the actual proxy chain in the hosting environment. Trusting more proxies than the app runs behind can make client IP-based controls unreliable.

On `SIGINT` or `SIGTERM`, the API stops accepting new connections and closes idle connections. If shutdown is requested again, active connections are closed immediately. If the configured port is already occupied, startup reports the bind error and exits with a failure status.

Health probes on `/health` are excluded from the per-IP rate limit so hosting checks continue to work during client traffic spikes. Production request logs include the request ID, client address, response status and size, response time, referrer, and user agent. Use the `X-Request-Id` response header to match an API error to its log entry.

## Learn and build roadmap

1. Project foundation and local development setup
2. PostgreSQL data model and first Prisma migration
3. Authentication and organization permissions
4. API keys and endpoint management
5. Event validation and idempotency
6. BullMQ queue and background worker
7. Signed webhook delivery, retries, and dead-letter handling
8. Tests, API docs, security hardening, and deployment preparation

Each milestone should leave a working checkpoint and a focused Git commit. Commit messages describe the change in my own words.


## Contributing
Please open a focused pull request for each change and include a concise description of the behavior it improves.
