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

The worker entry point can be run with `npm run worker`, but it does not process jobs yet. The Prisma schema and migrations will be added in the database milestone.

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
